import "dotenv/config";
import amqp from "amqplib";

import { prisma } from "@/lib/prisma";
import { executeJavaScript } from "./executor/docker";
import { judgeTestCase } from "./judge";

async function executeSubmission(
  language: string,
  sourceCode: string,
  input: string,
) {
  switch (language) {
    case "JAVASCRIPT":
      return executeJavaScript({
        language,
        sourceCode,
        input,
        timeLimit: 2000,
        memoryLimit: 128,
      });

    default:
      throw new Error(`Unsupported language: ${language}`);
  }
}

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
        select: {
          id: true,
          input: true,
          expectedOutput: true,
          isHidden: true,
        },
      });

      console.log("Problem:", problem.title);

      console.log("Test cases:", testCases.length);

      console.log(
        "Hidden test cases:",
        testCases.filter((testCase) => testCase.isHidden).length,
      );

      console.log(
        "Public test cases:",
        testCases.filter((testCase) => !testCase.isHidden).length,
      );

      if (testCases.length === 0) {
        console.error(
          "No test cases found for problem:",
          submission.problemId,
        );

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

      for (const testCase of testCases) {
        console.log("Running test case:", testCase.id);

        const executionResult = await executeSubmission(
          submission.language,
          submission.sourceCode,
          testCase.input,
        );

        totalExecutionTime += executionResult.executionTime;

        const judgeResult = judgeTestCase(
          executionResult,
          testCase.expectedOutput,
        );

        console.log("Test result:", {
          testCaseId: testCase.id,
          verdict: judgeResult.verdict,
          executionTime: executionResult.executionTime,
        });

        if (judgeResult.verdict !== "ACCEPTED") {
          finalVerdict = judgeResult.verdict;

          console.log("Submission failed:", finalVerdict);

          break;
        }
      }

      await prisma.submission.update({
        where: {
          id: submission.id,
        },
        data: {
          status: "COMPLETED",
          verdict: finalVerdict,
          executionTime: totalExecutionTime,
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

          console.log(
            "Submission marked as RUNTIME_ERROR:",
            submissionId,
          );
        } catch (dbError) {
          console.error(
            "Failed to update submission after worker error:",
            dbError,
          );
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