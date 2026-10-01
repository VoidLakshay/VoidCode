import { executeJavaScript } from "./executor/docker";

async function main() {
  const result = await executeJavaScript({
    language: "JAVASCRIPT",
 sourceCode: `
  const arrays = [];

  while (true) {
    arrays.push(new Array(1024 * 1024).fill("x"));
  }
`,
    input: "",
    timeLimit: 2000,
    memoryLimit: 128,
  });

  console.log("Execution result:");
  console.log(result);
}

main().catch((error) => {
  console.error("Test failed:", error);
  process.exit(1);
});