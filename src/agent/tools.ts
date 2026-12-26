import type Anthropic from "@anthropic-ai/sdk";
import type { MentorMode } from "./config";

export const TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: "highlight_line",
    description: "Highlight one line of the student's code in the editor.",
    strict: true,
    input_schema: {
      type: "object",
      properties: { line: { type: "integer", description: "1-based line number" } },
      required: ["line"],
      additionalProperties: false,
    },
  },
  {
    name: "suggest_line",
    description:
      "Show ONE line of code as ghost text after the given line. The student accepts it with Tab. Last rung of the hint ladder only.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        after_line: { type: "integer", description: "1-based line the new line goes after" },
        text: { type: "string", description: "The single line of code, no newline" },
      },
      required: ["after_line", "text"],
      additionalProperties: false,
    },
  },
  {
    name: "run_tests",
    description:
      "Submit the student's current code against the tests. Use when the student asks you to run or check it.",
    strict: true,
    input_schema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "open_problem",
    description: "Open another practice problem by its number from the problem list.",
    strict: true,
    input_schema: {
      type: "object",
      properties: { problem_number: { type: "integer" } },
      required: ["problem_number"],
      additionalProperties: false,
    },
  },
];

// Watch and result turns were not asked for, so Keen may only point at a line there. It must not
// write code or switch problems, and running the tests after a result would loop forever.
const POINTING_TOOLS = TOOLS.filter((tool) => tool.name === "highlight_line");

export function toolsFor(mode: MentorMode): Anthropic.Beta.BetaTool[] {
  return mode === "watch" || mode === "result" ? POINTING_TOOLS : TOOLS;
}
