// Numbers and shared types for Ducky. Used by the server (ducky.ts) and the Workspace UI.

// --- When Ducky speaks first
export const IDLE_NUDGE_SECONDS = 35;
export const MAX_NUDGES_PER_PROBLEM = 3;

// --- Watch mode: Ducky looks at the code while the student types
export const WATCH_QUIET_SECONDS = 5; // typing pause before Ducky looks
export const WATCH_MIN_GAP_SECONDS = 25; // never look more often than this
export const WATCH_MIN_CHANGE_CHARS = 12; // ignore tiny edits
export const MAX_WATCH_REVIEWS_PER_PROBLEM = 10; // hard cap, keeps the cost predictable

// --- Voice call
export const CALL_SILENCE_MS = 1500; // quiet this long = the question is finished
export const CALL_IDLE_HANGUP_MS = 2 * 60 * 1000; // hang up if nobody says anything

// chat: the student asked. nudge: they went quiet. watch: they are typing, Ducky checks.
export type MentorMode = "chat" | "nudge" | "watch";

export type MentorAction =
  | { type: "highlight_line"; line: number }
  | { type: "suggest_line"; afterLine: number; text: string }
  | { type: "run_tests" }
  | { type: "open_problem"; problemId: string };
