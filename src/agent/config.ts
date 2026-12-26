import type { SubmissionDetails } from "@/lib/submissionDetails";

// Numbers and shared types for Keen. Used by the server (keen.ts) and the Workspace UI.

// --- When Keen speaks first
export const IDLE_NUDGE_SECONDS = 35;
export const MAX_NUDGES_PER_PROBLEM = 3;

// --- Watch mode: Keen looks at the code while the student types
export const WATCH_QUIET_SECONDS = 5; // typing pause before Keen looks
export const WATCH_MIN_GAP_SECONDS = 25; // never look more often than this
export const WATCH_MIN_CHANGE_CHARS = 12; // ignore tiny edits
export const MAX_WATCH_REVIEWS_PER_PROBLEM = 10; // hard cap, keeps the cost predictable

// --- Daily limits per student, enforced on the server (src/app/api/mentor/route.ts)
export const CHAT_CALLS_PER_DAY = 150; // questions and run results (the bigger model)
export const LIGHT_CALLS_PER_DAY = 150; // nudges and watch (the cheap model)

// --- Voice call
export const CALL_SILENCE_MS = 1500; // quiet this long = the question is finished
export const CALL_IDLE_HANGUP_MS = 2 * 60 * 1000; // hang up if nobody says anything

// chat: the student asked. nudge: they went quiet. watch: they are typing, Keen checks.
// result: their code was just judged, Keen talks about the outcome.
export type MentorMode = "chat" | "nudge" | "watch" | "result";

/** Frequent, short checks: they use the cheap model and have their own daily limit. */
export function isLightMode(mode: MentorMode): boolean {
  return mode === "nudge" || mode === "watch";
}

/** The student's latest judged run on the open problem. */
export interface LastRun {
  verdict: string;
  /** Null when the judge recorded no test results (it failed before running the code). */
  details: SubmissionDetails | null;
  /** The code in the editor is no longer the code that was judged. */
  codeChanged: boolean;
}

/** One problem the student has run code on. Keen's memory of the student is a list of these. */
export interface ProblemHistory {
  title: string;
  isCurrent: boolean;
  solved: boolean;
  runs: number;
  lastVerdict: string;
}

/** What /api/mentor streams, one JSON object per line. Ends with "done" or "error". */
export type MentorEvent =
  | { type: "text"; text: string }
  | { type: "done"; reply: string; actions: MentorAction[]; quiet: boolean }
  | { type: "error"; status: number; message: string };

export type MentorAction =
  | { type: "highlight_line"; line: number }
  | { type: "suggest_line"; afterLine: number; text: string }
  | { type: "run_tests" }
  | { type: "open_problem"; problemId: string };
