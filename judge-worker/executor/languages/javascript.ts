import type { LanguageConfig } from "../../types";

// Plain stdin/stdout program, like the other languages.
// Read input with require("fs").readFileSync(0, "utf8") or readline,
// and print the answer with console.log.
export const javascriptConfig: LanguageConfig = {
  image: "node:22-alpine",
  fileName: "main.js",
  runCommand: ["node", "main.js"],
};
