// Messages between the browser and the HD voice worker (livekit-agent/main.ts), sent as
// LiveKit data packets. Shared so both sides agree on the shape.

export const VOICE_TOPIC = "ducky";

// Worker -> browser
export type WorkerMessage =
  | { t: "heard"; text: string } // the student finished a sentence
  | { t: "user_speaking" } // the student started talking (cut in, or just spoke)
  | { t: "state"; state: "listening" | "thinking" | "speaking" | "idle" };

// Browser -> worker
export type BrowserMessage =
  | { t: "say"; text: string } // speak Ducky's reply
  | { t: "stop" }; // shut up now

export function encodeMessage(message: WorkerMessage | BrowserMessage): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(JSON.stringify(message));
}

export function decodeMessage<T extends WorkerMessage | BrowserMessage>(
  payload: Uint8Array,
): T | null {
  try {
    const value = JSON.parse(new TextDecoder().decode(payload));
    return value && typeof value.t === "string" ? (value as T) : null;
  } catch {
    return null;
  }
}
