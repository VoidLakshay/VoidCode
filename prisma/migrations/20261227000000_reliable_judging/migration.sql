-- Retry, lease and idempotency for submissions. See judge-worker/jobs.ts.
ALTER TABLE "Submission"
  ADD COLUMN "attempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "leaseToken" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "leaseUntil" TIMESTAMPTZ(3),
  ADD COLUMN "nextRunAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "publishedAt" TIMESTAMPTZ(3),
  ADD COLUMN "lastError" TEXT,
  ADD COLUMN "idempotencyKey" TEXT;

-- NULL keys never clash, so older rows are fine.
CREATE UNIQUE INDEX "Submission_userId_idempotencyKey_key" ON "Submission"("userId", "idempotencyKey");
CREATE INDEX "Submission_status_nextRunAt_idx" ON "Submission"("status", "nextRunAt");
