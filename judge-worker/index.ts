import "dotenv/config";
import amqp from "amqplib";
import { prisma } from "@/lib/prisma"; 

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

  try {
    const data = JSON.parse(message.content.toString());

    const { submissionId } = data;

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

    channel.ack(message);
  } catch (error) {
    console.error("Worker processing error:", error);
  }
});
}

startWorker().catch((error) => {
  console.error("Judge worker failed:", error);
  process.exit(1);
});