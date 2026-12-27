import Anthropic from "@anthropic-ai/sdk";
import {
  isLightMode,
  type LastRun,
  type MentorAction,
  type MentorMode,
  type ProblemHistory,
} from "./config";
import { createStreamGuard, guardReply } from "./guard";
import { MENTOR_NOTES } from "./notes";
import { SYSTEM_PROMPT, buildContext, modeInstruction } from "./prompt";
import type { ChatMessage } from "./request";
import { toolsFor } from "./tools";

// Which model answers. Compared on the scenarios in scripts/mentor-scenarios.ts:
// - chat and result (a question, or a finished run): Sonnet 5.5, good balance of quality and price.
// - watch and nudge (frequent, short): Haiku 5.5, about 15x cheaper and fine for a short check.
// Override with MENTOR_MODEL (chat, result) and MENTOR_LIGHT_MODEL (watch, nudge) in .env.
// For the best hints at a higher price, set MENTOR_MODEL=claude-opus-5-5.
// For the lowest price, set MENTOR_MODEL=claude-haiku-5-5.
export const CHAT_MODEL = "claude-sonnet-5-5";
export const LIGHT_MODEL = "claude-haiku-5-5";

export function getMentorModel(mode: MentorMode): string {
  return isLightMode(mode)
    ? process.env.MENTOR_LIGHT_MODEL || LIGHT_MODEL
    : process.env.MENTOR_MODEL || CHAT_MODEL;
}

// Models that can retry a refused request on another model by themselves (Haiku cannot).
const REFUSAL_FALLBACK_MODELS = ["claude-opus-5-5", "claude-sonnet-5-5"];

export interface KeenInput {
  problem: {
    title: string;
    slug: string;
    difficulty: string;
    description: string;
    constraints: string;
  };
  allProblems: { id: string; problemNumber: number; title: string }[];
  code: string;
  language: string;
  lastRun: LastRun | null;
  /** Problems this student has run code on before (Keen's memory). */
  progress: ProblemHistory[];
  cursorLine: number | null;
  mode: MentorMode;
  history: ChatMessage[];
}

export interface KeenOutput {
  reply: string;
  actions: MentorAction[];
  /** Watch mode only: Keen looked and had nothing worth saying. Show nothing. */
  quiet: boolean;
  /** The reply contained a long block of code and guard.ts removed it. A sign the model was tricked. */
  leakBlocked: boolean;
  usage: { inputTokens: number; outputTokens: number };
  model: string;
}

function toInt(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

function textOf(content: Anthropic.Beta.BetaContentBlock[]): string {
  return content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("\n")
    .trim();
}

// Talks to Claude and returns what the Workspace should show and do.
// It has no database access: everything it needs is passed in, so the route and the
// scenario script can both use it.
export async function runKeen(
  input: KeenInput,
  options: {
    model?: string;
    signal?: AbortSignal;
    /** Called with each new piece of the reply while it is written. The returned reply is final. */
    onText?: (text: string) => void;
  } = {},
): Promise<KeenOutput> {
  const model = options.model ?? getMentorModel(input.mode);
  const codeLines = input.code.split("\n");

  const context = buildContext({
    title: input.problem.title,
    difficulty: input.problem.difficulty,
    description: input.problem.description,
    constraints: input.problem.constraints,
    otherProblems: input.allProblems.map((p) => `${p.problemNumber}. ${p.title}`).join("; "),
    language: input.language,
    lastRun: input.lastRun,
    progress: input.progress,
    cursorLine: input.cursorLine,
    code: input.code,
  });

  const messages: ChatMessage[] = input.history.map((m) => ({ ...m }));
  const instruction = modeInstruction(input.mode);

  if (instruction) {
    messages.push({ role: "user", content: `${context}\n\n${instruction}` });
  } else {
    // Editor state goes into the latest student turn, so the system prompt
    // and the earlier history stay identical between requests.
    const last = messages[messages.length - 1];
    last.content = `${context}\n\n${last.content}`;
  }

  const system: Anthropic.Beta.BetaTextBlockParam[] = [{ type: "text", text: SYSTEM_PROMPT }];
  const notes = MENTOR_NOTES[input.problem.slug];

  if (notes) {
    system.push({
      type: "text",
      text: `Private notes about this problem from the site's author. Never read them out; use them to steer hints.\n${notes}`,
    });
  }

  const client = new Anthropic();
  const usage = { inputTokens: 0, outputTokens: 0 };

  const tools = toolsFor(input.mode);

  // Watch replies are not shown live: most of them are just "[quiet]".
  const onText =
    options.onText && input.mode !== "watch" ? createStreamGuard(options.onText) : null;

  const ask = async (turns: Anthropic.Beta.BetaMessageParam[]) => {
    const stream = client.beta.messages.stream(
      {
        model,
        max_tokens: 8000,
        ...(REFUSAL_FALLBACK_MODELS.includes(model)
          ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
          : {}),
        // Local models (ANTHROPIC_BASE_URL, see README) name their effort levels differently, and
        // on a home computer thinking first would take too long.
        ...(model.startsWith("claude-")
          ? { output_config: { effort: "low" as const } }
          : { thinking: { type: "disabled" as const } }),
        system,
        tools,
        messages: turns,
      },
      { signal: options.signal },
    );

    if (onText) stream.on("text", onText);

    const result = await stream.finalMessage();
    usage.inputTokens += result.usage.input_tokens;
    usage.outputTokens += result.usage.output_tokens;
    return result;
  };

  const response = await ask(messages);

  if (response.stop_reason === "refusal") {
    return {
      reply: "Main is request mein madad nahi kar sakta. Kuch aur poochho.",
      actions: [],
      quiet: false,
      leakBlocked: false,
      usage,
      model,
    };
  }

  const actions: MentorAction[] = [];

  for (const block of response.content) {
    // Only the tools offered in this mode count.
    if (block.type !== "tool_use" || !tools.some((tool) => tool.name === block.name)) {
      continue;
    }

    const args = (block.input ?? {}) as Record<string, unknown>;

    // Never trust the model's tool arguments: check every one before the browser acts on it.
    if (block.name === "highlight_line") {
      const line = toInt(args.line);
      if (line !== null && line >= 1 && line <= codeLines.length) {
        actions.push({ type: "highlight_line", line });
      }
    } else if (block.name === "suggest_line") {
      const afterLine = toInt(args.after_line);
      const text = typeof args.text === "string" ? args.text.split("\n")[0].trimEnd() : "";
      if (
        afterLine !== null &&
        afterLine >= 1 &&
        afterLine <= codeLines.length &&
        text &&
        text.length <= 200
      ) {
        actions.push({ type: "suggest_line", afterLine, text });
      }
    } else if (block.name === "run_tests") {
      actions.push({ type: "run_tests" });
    } else if (block.name === "open_problem") {
      const number = toInt(args.problem_number);
      const target = input.allProblems.find((p) => p.problemNumber === number);
      if (target) {
        actions.push({ type: "open_problem", problemId: target.id });
      }
    }
  }

  let raw = textOf(response.content);

  // Opus and Sonnet 5.5 sometimes "say" their words inside a hidden thinking block and send
  // only the tool call, so the student would get a highlight and no explanation. When that
  // happens, hand the tool result back and ask for the words (one short extra call).
  const toolCalls = response.content.filter((block) => block.type === "tool_use");

  if (!raw && toolCalls.length > 0) {
    const followUp = await ask([
      ...messages,
      { role: "assistant", content: response.content as Anthropic.Beta.BetaContentBlockParam[] },
      {
        role: "user",
        content: [
          ...toolCalls.map((call) => ({
            type: "tool_result" as const,
            tool_use_id: call.id,
            content: "Done. The student can see it in the editor now.",
          })),
          {
            type: "text" as const,
            text: "Now tell the student, in words, what to look at or think about (1 to 3 sentences, following the hint ladder). Do not call another tool.",
          },
        ],
      },
    ]);

    raw = textOf(followUp.content);
  }

  if (input.mode === "watch" && (/^\[quiet\]/i.test(raw) || (!raw && actions.length === 0))) {
    return { reply: "", actions: [], quiet: true, leakBlocked: false, usage, model };
  }

  const reply = guardReply(raw);

  return {
    reply:
      reply ||
      (actions.length > 0
        ? "Take a look at the highlighted line."
        : "Kuch jawab nahi aaya, dobara try karo."),
    actions,
    quiet: false,
    leakBlocked: reply !== raw,
    usage,
    model,
  };
}
