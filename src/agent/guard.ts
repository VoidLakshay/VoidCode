// Last line of defence on the way out: even if the model is talked into it, a long block of code
// never reaches the student. Short snippets (a one-line hint) are fine.

const MAX_CODE_BLOCK_LINES = 6;
const REFUSAL_TEXT = "(I will not paste a whole solution. Let us work it out step by step.)";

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
