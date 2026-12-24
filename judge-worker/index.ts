import "dotenv/config";
import amqp from "amqplib";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { cleanupSubmission, prepareSubmission, runPrepared } from "./executor/docker";
import { javascriptConfig } from "./executor/languages/javascript";
import { pythonConfig } from "./executor/languages/python";
import { javaConfig } from "./executor/languages/java";
import { cppConfig } from "./executor/languages/cpp";
import type { LanguageConfig } from "./types";
import type { SubmissionDetails } from "@/lib/submissionDetails";
import { judgeTestCase } from "./judge";

const MEMORY_LIMIT_MB = 128;

// Keep stored output small: a runaway program must not bloat the database.
function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}\n... (cut)` : text;
}

const LANGUAGES: Record<string, { config: LanguageConfig; timeLimit: number }> = {
  JAVASCRIPT: { config: javascriptConfig, timeLimit: 2000 },
  PYTHON: { config: pythonConfig, timeLimit: 2000 },
  JAVA: { config: javaConfig, timeLimit: 3000 }, // JVM starts slowly
  "C++": { config: cppConfig, timeLimit: 2000 },
};

async function startWorker() {
  if (!process.env.RABBITMQ_URL) {
    throw new Error("RABBITMQ_URL is not defined");
  }

  const connection = await amqp.connect(process.env.RABBITMQ_URL);

  const channel = await connection.createChannel();

  await channel.assertQueue("submission_queue", {
    durable: true,
  });

  console.log("Judge worker started...");
  console.log("Waiting for submissions...");

  channel.consume("submission_queue", async (message) => {
    if (!message) {
      return;
    }

    let submissionId: string | undefined;

    try {
      const data = JSON.parse(message.content.toString());

      submissionId = data.submissionId;

      if (!submissionId) {
        console.error("Invalid message: submissionId missing");

        channel.ack(message);
        return;
      }

      console.log("Received submission:", submissionId);

      const submission = await prisma.submission.findUnique({
        where: {
          id: submissionId,
        },
        select: {
          id: true,
          userId: true,
          problemId: true,
          sourceCode: true,
          language: true,
          status: true,
        },
      });

      if (!submission) {
        console.error("Submission not found:", submissionId);

        channel.ack(message);
        return;
      }

      console.log("Submission found:");

      console.log({
        id: submission.id,
        problemId: submission.problemId,
        language: submission.language,
        status: submission.status,
      });

      // QUEUED → RUNNING
      await prisma.submission.update({
        where: {
          id: submission.id,
        },
        data: {
          status: "RUNNING",
          verdict: null,
          executionTime: null,
        },
      });

      const problem = await prisma.problem.findUnique({
        where: {
          id: submission.problemId,
        },
        select: {
          id: true,
          title: true,
          description: true,
          difficulty: true,
          constraints: true,
        },
      });

      if (!problem) {
        console.error("Problem not found:", submission.problemId);

        await prisma.submission.update({
          where: {
            id: submission.id,
          },
          data: {
            status: "COMPLETED",
            verdict: "RUNTIME_ERROR",
          },
        });

        channel.ack(message);
        return;
      }

      const testCases = await prisma.testCase.findMany({
        where: {
          problemId: submission.problemId,
        },
        // Public examples first, so a failure shows something the student can see.
        orderBy: [{ isHidden: "asc" }, { id: "asc" }],
        select: {
          id: true,
          input: true,
          expectedOutput: true,
          isHidden: true,
        },
      });

      console.log("Problem:", problem.title);

      console.log("Test cases:", testCases.length);

      console.log("Hidden test cases:", testCases.filter((testCase) => testCase.isHidden).length);

      console.log("Public test cases:", testCases.filter((testCase) => !testCase.isHidden).length);

      if (testCases.length === 0) {
        console.error("No test cases found for problem:", submission.problemId);

        await prisma.submission.update({
          where: {
            id: submission.id,
          },
          data: {
            status: "COMPLETED",
            verdict: "RUNTIME_ERROR",
          },
        });

        channel.ack(message);
        return;
      }

      let finalVerdict = "ACCEPTED";
      let totalExecutionTime = 0;
      const details: SubmissionDetails = { total: testCases.length, tests: [] };

      const language = LANGUAGES[submission.language];

      if (!language) {
        // Caught below: submission is marked RUNTIME_ERROR.
        throw new Error(`Unsupported language: ${submission.language}`);
      }

      const baseRequest = {
        language: submission.language,
        sourceCode: submission.sourceCode,
        input: "",
        timeLimit: language.timeLimit,
        memoryLimit: MEMORY_LIMIT_MB,
      };

      // Write the file and compile ONCE, then reuse for every test case.
      const prepared = await prepareSubmission(baseRequest, language.config);

      try {
        if (prepared.compileError) {
          finalVerdict = "COMPILATION_ERROR";
          details.compileError = clip(
            prepared.compileError.stderr || prepared.compileError.stdout,
            4000,
          );

          console.log("Compilation failed:", prepared.compileError.stderr);
        } else {
          for (const [index, testCase] of testCases.entries()) {
            console.log("Running test case:", testCase.id);

            const executionResult = await runPrepared(
              { ...baseRequest, input: testCase.input },
              prepared,
            );

            totalExecutionTime += executionResult.executionTime;

            const judgeResult = judgeTestCase(executionResult, testCase.expectedOutput);

            console.log("Test result:", {
              testCaseId: testCase.id,
              verdict: judgeResult.verdict,
              executionTime: executionResult.executionTime,
            });

            details.tests.push({
              n: index + 1,
              hidden: testCase.isHidden,
              verdict: judgeResult.verdict,
              timeMs: executionResult.executionTime,
              // Only public tests may show their data.
              ...(testCase.isHidden || judgeResult.verdict === "ACCEPTED"
                ? {}
                : {
                    input: clip(testCase.input, 1000),
                    expected: clip(testCase.expectedOutput, 1000),
                    output: clip(executionResult.stdout, 1000),
                    stderr: clip(executionResult.stderr, 1500),
                  }),
            });

            if (judgeResult.verdict !== "ACCEPTED") {
              finalVerdict = judgeResult.verdict;

              console.log("Submission failed:", finalVerdict);

              break;
            }
          }
        }
      } finally {
        await cleanupSubmission(prepared);
      }

      await prisma.submission.update({
        where: {
          id: submission.id,
        },
        data: {
          status: "COMPLETED",
          verdict: finalVerdict,
          executionTime: totalExecutionTime,
          details: details as unknown as Prisma.InputJsonValue,
        },
      });

      console.log("Submission completed:", {
        submissionId: submission.id,
        verdict: finalVerdict,
        executionTime: totalExecutionTime,
      });

      channel.ack(message);
    } catch (error) {
      console.error("Worker processing error:", error);

      // If we know which submission failed,
      // don't leave it stuck in RUNNING.
      if (submissionId) {
        try {
          await prisma.submission.update({
            where: {
              id: submissionId,
            },
            data: {
              status: "COMPLETED",
              verdict: "RUNTIME_ERROR",
            },
          });

          console.log("Submission marked as RUNTIME_ERROR:", submissionId);
        } catch (dbError) {
          console.error("Failed to update submission after worker error:", dbError);
        }
      }

      // Message has been handled.
      channel.ack(message);
    }
  });
}

startWorker().catch((error) => {
  console.error("Judge worker failed:", error);
  process.exit(1);
});
