const DIFFICULTY_STYLE: Record<string, string> = {
  EASY: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/30",
  MEDIUM: "bg-amber-500/10 text-amber-400 ring-amber-500/30",
  HARD: "bg-rose-500/10 text-rose-400 ring-rose-500/30",
};

const pill =
  "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset";

export function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const key = difficulty.toUpperCase();
  const label = key.charAt(0) + key.slice(1).toLowerCase();

  return (
    <span
      className={`${pill} ${DIFFICULTY_STYLE[key] ?? "bg-slate-500/10 text-slate-300 ring-slate-500/30"}`}
    >
      {label}
    </span>
  );
}

export const VERDICT_LABEL: Record<string, string> = {
  ACCEPTED: "Accepted",
  WRONG_ANSWER: "Wrong Answer",
  TIME_LIMIT_EXCEEDED: "Time Limit Exceeded",
  MEMORY_LIMIT_EXCEEDED: "Memory Limit Exceeded",
  OUTPUT_LIMIT_EXCEEDED: "Output Limit Exceeded",
  RUNTIME_ERROR: "Runtime Error",
  COMPILATION_ERROR: "Compilation Error",
};

// Verdict if the judge finished, otherwise where the submission is in the queue.
export function VerdictBadge({
  verdict,
  status,
}: {
  verdict: string | null | undefined;
  status?: string;
}) {
  if (verdict) {
    const style =
      verdict === "ACCEPTED"
        ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/30"
        : "bg-rose-500/10 text-rose-400 ring-rose-500/30";

    return <span className={`${pill} ${style}`}>{VERDICT_LABEL[verdict] ?? verdict}</span>;
  }

  const failed = status === "QUEUE_FAILED" || status === "JUDGE_FAILED";
  const label =
    status === "QUEUE_FAILED"
      ? "Queue failed"
      : status === "JUDGE_FAILED"
        ? "Judge error"
        : status === "RUNNING"
          ? "Running"
          : "In queue";

  return (
    <span className={`${pill} bg-sky-500/10 text-sky-300 ring-sky-500/30`}>
      {failed ? label : `${label}...`}
    </span>
  );
}
