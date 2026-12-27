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
const RECONNECT_MS = 5000;

// How many submissions are judged at the same time. More needs more CPU and memory.
const CONCURRENCY = Math.max(1, Number(process.env.JUDGE_CONCURRENCY) || 2);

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

// Judges one submission. Throws when the judge itself fails, never because of the student's code.
async function judgeSubmission(submissionId: string): Promise<void> {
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

    return;
  }

  // RabbitMQ delivers a message again when the connection dropped before our ack.
  if (submission.status === "COMPLETED") {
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
    throw new Error(`Problem not found: ${submission.problemId}`);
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
    throw new Error(`No test cases for problem: ${submission.problemId}`);
  }

  let finalVerdict = "ACCEPTED";
  let totalExecutionTime = 0;
  const details: SubmissionDetails = { total: testCases.length, tests: [] };

  const language = LANGUAGES[submission.language];

  if (!language) {
    // The caller marks the submission as JUDGE_FAILED.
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
}

async function handleMessage(content: string): Promise<void> {
  let submissionId: string | undefined;

  try {
    submissionId = JSON.parse(content).submissionId;

    if (!submissionId) {
      console.error("Invalid message: submissionId missing");
      return;
    }

    console.log("Received submission:", submissionId);
    await judgeSubmission(submissionId);
  } catch (error) {
    console.error("Worker processing error:", error);

    if (!submissionId) {
      return;
    }

    // Don't leave it stuck in RUNNING, and don't blame the student: no verdict.
    try {
      await prisma.submission.updateMany({
        where: { id: submissionId, status: { not: "COMPLETED" } },
        data: { status: "JUDGE_FAILED", verdict: null },
      });
    } catch (dbError) {
      console.error("Failed to update submission after worker error:", dbError);
    }
  }
}

// Connects and resolves once the connection is lost.
async function runWorker(url: string): Promise<void> {
  const connection = await amqp.connect(url);

  const closed = new Promise<void>((resolve) => connection.on("close", () => resolve()));
  // Without a listener, a lost connection would crash the process.
  connection.on("error", (error) => console.error("RabbitMQ connection error:", error.message));

  const channel = await connection.createChannel();
  let channelOpen = true;
  channel.on("error", (error) => console.error("RabbitMQ channel error:", error.message));
  channel.on("close", () => {
    channelOpen = false;
    connection.close().catch(() => {}); // Start again with a new connection.
  });

  await channel.assertQueue("submission_queue", {
    durable: true,
  });

  // RabbitMQ keeps the rest in the queue until one of these is acked.
  await channel.prefetch(CONCURRENCY);

  await channel.consume("submission_queue", async (message) => {
    if (!message) {
      return;
    }

    await handleMessage(message.content.toString());

    // After a lost connection RabbitMQ sends the message again, so there is nothing to ack.
    if (channelOpen) {
      channel.ack(message);
    }
  });

  console.log(`Judge worker started (${CONCURRENCY} at a time). Waiting for submissions...`);

  await closed;
}

async function startWorker() {
  const url = process.env.RABBITMQ_URL;

  if (!url) {
    throw new Error("RABBITMQ_URL is not defined");
  }

  for (;;) {
    try {
      await runWorker(url);
      console.error("RabbitMQ connection closed.");
    } catch (error) {
      console.error(
        "Could not connect to RabbitMQ:",
        error instanceof Error ? error.message : error,
      );
    }

    console.log(`Trying again in ${RECONNECT_MS / 1000} seconds...`);
    await new Promise((resolve) => setTimeout(resolve, RECONNECT_MS));
  }
}

startWorker().catch((error) => {
  console.error("Judge worker failed:", error);
  process.exit(1);
});
