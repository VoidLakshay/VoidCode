import type { MentorAction, MentorEvent, MentorMode } from "./config";
import type { ChatMessage } from "./request";
import { apiFetch } from "@/lib/apiFetch";

// Browser side of /api/mentor: sends the question and reads the streamed answer.

export interface MentorQuestion {
  problemId: string;
  code: string;
  language: string;
  cursorLine?: number;
  mode: MentorMode;
  messages: ChatMessage[];
}

export type MentorAnswer =
  | { ok: true; reply: string; actions: MentorAction[]; quiet: boolean }
  | { ok: false; status: number; message: string };

const UNAVAILABLE = "Keen is not available right now.";

// `onText` gets the reply so far, every time a new piece arrives.
// The resolved `reply` is the final text, already checked by guard.ts: always show that one last.
export async function askKeen(
  question: MentorQuestion,
  options: { signal: AbortSignal; onText: (textSoFar: string) => void },
): Promise<MentorAnswer> {
  const res = await apiFetch("/api/mentor", {
    method: "POST",
    signal: options.signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(question),
  });

  // Refused before Keen started (login, limits, bad input): plain JSON, not a stream.
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    return { ok: false, status: res.status, message: data.message ?? UNAVAILABLE };
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let text = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    // One JSON event per line. The last piece may be half a line: keep it for the next round.
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const event = JSON.parse(line) as MentorEvent;

      if (event.type === "text") {
        text += event.text;
        options.onText(text);
      } else if (event.type === "done") {
        return { ok: true, reply: event.reply, actions: event.actions, quiet: event.quiet };
      } else {
        return { ok: false, status: event.status, message: event.message };
      }
    }
  }

  // The connection closed before the "done" event.
  return { ok: false, status: 502, message: UNAVAILABLE };
}
