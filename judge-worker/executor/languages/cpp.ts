import type { LanguageConfig } from "../../types";

// Plain stdin/stdout program: read with cin, print the answer.
export const cppConfig: LanguageConfig = {
  image: "gcc:14",
  fileName: "main.cpp",
  compileCommand: "g++ -O2 -std=c++17 -o main main.cpp",
  runCommand: ["./main"],
};
