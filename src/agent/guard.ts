// Last line of defence on the way out: even if the model is talked into it, a long block of code
// never reaches the student. Short snippets (a one-line hint) are fine.

const MAX_CODE_BLOCK_LINES = 6;
const REFUSAL_TEXT = "(I will not paste a whole solution. Let us work it out step by step.)";

// The reply is also shown while it is being written. Only the finished text can be checked, so
// the live text stops at the first code block; guardReply() then decides about the full reply.
export function createStreamGuard(emit: (text: string) => void): (text: string) => void {
  let held = "";
  let stopped = false;

  return (text) => {
    if (stopped) return;
    held += text;

    const fence = held.indexOf("```");
    stopped = fence !== -1;

    // A trailing backtick may be the start of a fence: hold it back until the next piece.
    const end = stopped ? fence : held.length - (held.match(/`+$/)?.[0].length ?? 0);

    if (end > 0) emit(held.slice(0, end));
    held = held.slice(end);
  };
}

export function guardReply(reply: string): string {
  let safe = reply.replace(/```[\s\S]*?```/g, (block) => {
    const lines = block.split("\n").length - 2;
    return lines > MAX_CODE_BLOCK_LINES ? REFUSAL_TEXT : block;
  });

  // A fence that never closes: cut everything after it.
  if ((safe.match(/```/g) ?? []).length % 2 === 1) {
    const start = safe.lastIndexOf("```");
    if (safe.slice(start).split("\n").length - 1 > MAX_CODE_BLOCK_LINES) {
      safe = `${safe.slice(0, start)}${REFUSAL_TEXT}`;
    }
  }

  return safe.trim();
}
