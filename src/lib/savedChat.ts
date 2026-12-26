import type { ChatMessage } from "@/agent/request";

// Keeps the chat with Keen across reloads, in this browser, per student and per problem.
// The student's id is part of the key: on a shared computer nobody sees someone else's chat.

const MAX_SAVED_MESSAGES = 40;

const keyFor = (userId: string, problemId: string) => `voidcode:chat:${userId}:${problemId}`;

export function loadChat(userId: string, problemId: string): ChatMessage[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(keyFor(userId, problemId)) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return []; // Corrupt or blocked storage: start with an empty chat.
  }
}

export function saveChat(userId: string, problemId: string, messages: ChatMessage[]): void {
  try {
    localStorage.setItem(
      keyFor(userId, problemId),
      JSON.stringify(messages.slice(-MAX_SAVED_MESSAGES)),
    );
  } catch {
    // Storage full or blocked: not worth bothering the student.
  }
}

export function forgetChat(userId: string, problemId: string): void {
  try {
    localStorage.removeItem(keyFor(userId, problemId));
  } catch {
    // Nothing to forget then.
  }
}
