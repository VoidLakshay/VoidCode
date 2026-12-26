import type { MentorMode } from "./config";

export type ChatMessage = { role: "user" | "assistant"; content: string };

export interface MentorRequest {
  problemId: string;
  code: string;
  language: string;
  cursorLine: number | null;
  mode: MentorMode;
  history: ChatMessage[];
}

const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 2000;
const MAX_CODE_CHARS = 20000;

function toInt(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

function parseMessages(value: unknown, needsStudentLast: boolean): ChatMessage[] | null {
  if (!Array.isArray(value) || value.length > MAX_MESSAGES) {
    return null;
  }

  if (value.length === 0) {
    return needsStudentLast ? null : [];
  }

  const messages: ChatMessage[] = [];

  for (const item of value) {
    if (
      typeof item !== "object" ||
      item === null ||
      !("role" in item) ||
      !("content" in item) ||
      (item.role !== "user" && item.role !== "assistant") ||
      typeof item.content !== "string" ||
      !item.content.trim() ||
      (item.role === "user" && item.content.length > MAX_MESSAGE_CHARS)
    ) {
      return null;
    }

    // Keen's own older replies are only shortened: refusing them would block the whole chat.
    messages.push({ role: item.role, content: item.content.slice(0, MAX_MESSAGE_CHARS) });
  }

  // The chat can start with Keen's own nudge. The API wants the first turn from the student,
  // so put a short placeholder in front instead of rejecting the whole request.
  if (messages[0].role !== "user") {
    messages.unshift({ role: "user", content: "(The student opened the problem.)" });
  }

  // A chat turn ends with the student's question. For the other modes the server adds the turn.
  if (needsStudentLast && messages[messages.length - 1].role !== "user") {
    return null;
  }

  return messages;
}

// Turns the raw JSON body into a checked request, or says what was wrong.
export function parseRequest(body: unknown): MentorRequest | { error: string; status: number } {
  if (typeof body !== "object" || body === null) {
    return { error: "Invalid input", status: 400 };
  }

  const b = body as Record<string, unknown>;

  const mode: MentorMode =
    b.mode === "watch" || b.mode === "nudge" || b.mode === "result" ? b.mode : "chat";

  const history = parseMessages(b.messages, mode === "chat");

  if (
    typeof b.problemId !== "string" ||
    typeof b.code !== "string" ||
    typeof b.language !== "string" ||
    !history
  ) {
    return { error: "Invalid input", status: 400 };
  }

  if (b.code.length > MAX_CODE_CHARS) {
    return { error: "Code is too long", status: 400 };
  }

  return {
    problemId: b.problemId,
    code: b.code,
    language: b.language,
    cursorLine: toInt(b.cursorLine),
    mode,
    history,
  };
}
