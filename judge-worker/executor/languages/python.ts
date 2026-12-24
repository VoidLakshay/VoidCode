import type { LanguageConfig } from "../../types";

// Plain stdin/stdout program: read with input() / sys.stdin, print the answer.
export const pythonConfig: LanguageConfig = {
  image: "python:3.12-alpine",
  fileName: "main.py",
  runCommand: ["python", "-B", "main.py"],
};
