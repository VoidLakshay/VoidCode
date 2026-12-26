import { prisma } from "@/lib/prisma";
import type { LastRun, ProblemHistory } from "@/agent/config";
import type { SubmissionDetails } from "@/lib/submissionDetails";

const RECENT_SUBMISSIONS = 100;

// What Keen remembers about a student. It is built from their submissions, so it survives a
// reload or a new device, and there is no second copy of the data to keep in sync.
export async function loadStudentProgress(
  userId: string,
  problemId: string,
  currentCode: string,
): Promise<{ lastRun: LastRun | null; history: ProblemHistory[] }> {
  const [last, recent] = await Promise.all([
    prisma.submission.findFirst({
      where: { userId, problemId, status: "COMPLETED" },
      orderBy: { createdAt: "desc" },
      select: { verdict: true, details: true, sourceCode: true },
    }),
    prisma.submission.findMany({
      where: { userId, status: "COMPLETED" },
      orderBy: { createdAt: "desc" },
      take: RECENT_SUBMISSIONS,
      select: { problemId: true, verdict: true, problem: { select: { title: true } } },
    }),
  ]);

  // Newest first, so the first row seen for a problem holds its latest verdict.
  const byProblem = new Map<string, ProblemHistory>();

  for (const row of recent) {
    const verdict = row.verdict ?? "UNKNOWN";
    let entry = byProblem.get(row.problemId);

    if (!entry) {
      entry = {
        title: row.problem.title,
        isCurrent: row.problemId === problemId,
        solved: false,
        runs: 0,
        lastVerdict: verdict,
      };
      byProblem.set(row.problemId, entry);
    }

    entry.runs += 1;
    entry.solved ||= verdict === "ACCEPTED";
  }

  return {
    lastRun: last && {
      verdict: last.verdict ?? "UNKNOWN",
      // Written by the judge worker. Hidden tests carry no input or output in here.
      details: last.details as unknown as SubmissionDetails | null,
      codeChanged: last.sourceCode !== currentCode,
    },
    history: [...byProblem.values()],
  };
}
