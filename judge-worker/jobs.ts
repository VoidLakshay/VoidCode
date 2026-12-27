import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

// The Submission row is the source of truth, RabbitMQ only says "look at this id".
// A message may arrive twice or never, a worker may die half way: every step below is one
// atomic UPDATE, so a submission still gets exactly one result.
//
//   QUEUED -> RUNNING (lease) -> COMPLETED
//     ^          |
//     |          v  the judge failed or the worker died
//     +------ retry, and after MAX_ATTEMPTS: JUDGE_FAILED (kept with its last error)

export const MAX_ATTEMPTS = 3;
const LEASE_SECONDS = 30;
const HEARTBEAT_MS = 10_000;
const RETRY_DELAYS_SECONDS = [2, 10]; // after the 1st and the 2nd failure
const REPUBLISH_SECONDS = 60; // a message not picked up for this long may be lost

export interface Job {
  id: string;
  problemId: string;
  sourceCode: string;
  language: string;
  attempts: number;
  /** Fencing token: goes up with every claim, so an older worker can be recognised. */
  leaseToken: number;
}

// Takes the submission if nobody else has it. Null: already done, taken, or waiting for a retry.
export async function claimJob(id: string): Promise<Job | null> {
  const [job] = await prisma.$queryRaw<Job[]>`
    UPDATE "Submission" SET
      "status"        = 'RUNNING',
      "attempts"      = "attempts" + 1,
      "leaseToken"    = "leaseToken" + 1,
      "leaseUntil"    = now() + make_interval(secs => ${LEASE_SECONDS}::double precision),
      "verdict"       = NULL,
      "executionTime" = NULL,
      "updatedAt"     = now() AT TIME ZONE 'UTC'
    WHERE "id" = ${id} AND "status" = 'QUEUED' AND "nextRunAt" <= now()
    RETURNING "id", "problemId", "sourceCode", "language", "attempts", "leaseToken"
  `;

  return job ?? null;
}

// Keeps the lease alive while a long submission runs. Returns the function that stops it.
export function startHeartbeat(job: Job): () => void {
  const timer = setInterval(() => {
    prisma.$executeRaw`
      UPDATE "Submission"
      SET "leaseUntil" = now() + make_interval(secs => ${LEASE_SECONDS}::double precision)
      WHERE "id" = ${job.id} AND "status" = 'RUNNING' AND "leaseToken" = ${job.leaseToken}
    `.catch((error) => console.error("Heartbeat failed:", job.id, error));
  }, HEARTBEAT_MS);

  return () => clearInterval(timer);
}

export interface JobResult {
  verdict: string;
  executionTime: number;
  details: Prisma.InputJsonValue;
}

// False: this worker lost its lease and another one owns the submission now. Nothing is written.
export async function completeJob(job: Job, result: JobResult): Promise<boolean> {
  const { count } = await prisma.submission.updateMany({
    where: { id: job.id, status: "RUNNING", leaseToken: job.leaseToken },
    data: { ...result, status: "COMPLETED", leaseUntil: null, lastError: null },
  });

  return count === 1;
}

// The judge itself broke (never the student's code): try again later, or give up.
export async function failJob(
  job: Job,
  error: unknown,
): Promise<"retry" | "gave up" | "lost lease"> {
  const giveUp = job.attempts >= MAX_ATTEMPTS;
  const delay = RETRY_DELAYS_SECONDS[job.attempts - 1] ?? 0;

  const { count } = await prisma.submission.updateMany({
    where: { id: job.id, status: "RUNNING", leaseToken: job.leaseToken },
    data: {
      status: giveUp ? "JUDGE_FAILED" : "QUEUED",
      nextRunAt: new Date(Date.now() + delay * 1000),
      publishedAt: null,
      leaseUntil: null,
      lastError: String(error instanceof Error ? error.message : error).slice(0, 1000),
    },
  });

  return count === 0 ? "lost lease" : giveUp ? "gave up" : "retry";
}

// Runs every few seconds in every worker. Frees submissions of dead workers, then returns the ids
// that need a (new) message: retries that are due, and rows whose message was never sent or got lost.
export async function takeUnpublished(): Promise<string[]> {
  await prisma.$executeRaw`
    UPDATE "Submission" SET
      "status"      = CASE WHEN "attempts" >= ${MAX_ATTEMPTS} THEN 'JUDGE_FAILED' ELSE 'QUEUED' END,
      "publishedAt" = NULL,
      "leaseUntil"  = NULL,
      "lastError"   = 'The worker stopped while judging'
    WHERE "status" = 'RUNNING' AND ("leaseUntil" IS NULL OR "leaseUntil" < now())
  `;

  // SKIP LOCKED: two workers never take the same row.
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    UPDATE "Submission" SET "publishedAt" = now()
    WHERE "id" IN (
      SELECT "id" FROM "Submission"
      WHERE "status" = 'QUEUED' AND "nextRunAt" <= now() AND (
        "publishedAt" < now() - make_interval(secs => ${REPUBLISH_SECONDS}::double precision)
        -- Give the website a moment to send the first message itself.
        OR ("publishedAt" IS NULL AND ("attempts" > 0 OR "nextRunAt" < now() - interval '5 seconds'))
      )
      ORDER BY "nextRunAt"
      LIMIT 50
      FOR UPDATE SKIP LOCKED
    )
    RETURNING "id"
  `;

  return rows.map((row) => row.id);
}
