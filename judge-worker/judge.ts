import type { ExecutionResult } from "./types";

export type Verdict =
  | "ACCEPTED"
  | "WRONG_ANSWER"
  | "TIME_LIMIT_EXCEEDED"
  | "RUNTIME_ERROR"
  | "COMPILATION_ERROR"
  | "MEMORY_LIMIT_EXCEEDED"
  | "OUTPUT_LIMIT_EXCEEDED";

interface JudgeTestResult {
  verdict: Verdict;
  executionResult: ExecutionResult;
}

function normalizeOutput(output: string): string {
  return output.trim();
}

export function judgeTestCase(
  executionResult: ExecutionResult,
  expectedOutput: string,
): JudgeTestResult {
  // Execution itself failed
  if (executionResult.status !== "SUCCESS") {
    return {
      verdict: executionResult.status,
      executionResult,
    };
  }

  const actual = normalizeOutput(executionResult.stdout);
  const expected = normalizeOutput(expectedOutput);

  if (actual === expected) {
    return {
      verdict: "ACCEPTED",
      executionResult,
    };
  }

  return {
    verdict: "WRONG_ANSWER",
    executionResult,
  };
}