import { Prisma, type Submission } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyAccessToken } from "@/lib/jwt";
import { publishSubmission } from "@/lib/rabbitmq";
import { formatWait, hitRateLimit, tooManyRequests } from "@/lib/rateLimit";

const SUBMISSIONS_PER_MINUTE = 10;
const MAX_CODE_LENGTH = 64 * 1024;

function queued(submission: Submission): Response {
  const { id, problemId, language, status, createdAt } = submission;

  return Response.json(
    {
      message: "Submission queued successfully",
      submission: { id, problemId, language, status, createdAt },
    },
    { status: 201 },
  );
}

export async function POST(req: Request) {
  try {
    // 1. Get access token from cookie
    const token = req.headers
      .get("cookie")
      ?.split("; ")
      .find((cookie) => cookie.startsWith("accessToken="))
      ?.split("=")[1];

    if (!token) {
      return Response.json(
        {
          message: "Unauthorized",
        },
        { status: 401 },
      );
    }

    // 2. Verify token and get user ID
    let userId: string;

    try {
      const payload = verifyAccessToken(token);
      userId = payload.id;
    } catch {
      return Response.json(
        {
          message: "Invalid or expired access token",
        },
        { status: 401 },
      );
    }

    // 3. Parse request body
    const body = await req.json();

    const { problemId, code, language } = body;

    // 4. Validate required fields
    if (
      typeof problemId !== "string" ||
      typeof code !== "string" ||
      typeof language !== "string"
    ) {
      return Response.json(
        {
          message: "Invalid input",
        },
        { status: 400 },
      );
    }

    // 5. Clean input
    const cleanProblemId = problemId.trim();
    const cleanLanguage = language.trim().toUpperCase();

    // Don't modify source code
    const cleanCode = code;

    // 6. Check empty values
    if (!cleanProblemId || !cleanCode.trim() || !cleanLanguage) {
      return Response.json(
        {
          message: "All fields are required",
        },
        { status: 400 },
      );
    }

    if (cleanCode.length > MAX_CODE_LENGTH) {
      return Response.json({ message: "Your code is too long (64 KB at most)" }, { status: 413 });
    }

    // 7. Validate language
    const allowedLanguages = [
      "PYTHON",
      "JAVASCRIPT",
      "JAVA",
      "C++",
    ];

    if (!allowedLanguages.includes(cleanLanguage)) {
      return Response.json(
        {
          message: "Invalid language",
        },
        { status: 400 },
      );
    }

    // The browser sends the same key when it repeats a request (a dropped connection, a new login
    // token). Then answer with the submission that already exists.
    const idempotencyKey = req.headers.get("idempotency-key");

    if (idempotencyKey !== null && !/^[\w-]{8,64}$/.test(idempotencyKey)) {
      return Response.json({ message: "Invalid Idempotency-Key" }, { status: 400 });
    }

    const findExisting = () =>
      idempotencyKey
        ? prisma.submission.findUnique({
            where: { userId_idempotencyKey: { userId, idempotencyKey } },
          })
        : null;

    const existing = await findExisting();

    if (existing) {
      return queued(existing);
    }

    // 8. Check if problem exists
    const problem = await prisma.problem.findUnique({
      where: {
        id: cleanProblemId,
      },
      select: {
        id: true,
      },
    });

    if (!problem) {
      return Response.json(
        {
          message: "Problem not found",
        },
        { status: 404 },
      );
    }

    // 9. Every submission starts Docker containers, so limit them per user
    const limit = await hitRateLimit(`submit:${userId}`, SUBMISSIONS_PER_MINUTE, 60);

    if (!limit.allowed) {
      return tooManyRequests(
        `Too many runs. Try again in ${formatWait(limit.retryAfter)}.`,
        limit.retryAfter,
      );
    }

    // 10. Create submission
    let submission: Submission;

    try {
      submission = await prisma.submission.create({
        data: {
          userId,
          problemId: cleanProblemId,
          sourceCode: cleanCode,
          language: cleanLanguage,
          status: "QUEUED",
          idempotencyKey,
        },
      });
    } catch (error) {
      // P2002: the same request arrived twice at the same moment and the other one was first.
      const winner =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
          ? await findExisting()
          : null;

      if (!winner) throw error;

      return queued(winner);
    }

    // The row is the job. If RabbitMQ is down the submission is not lost: the judge worker finds
    // rows without publishedAt and sends them itself (judge-worker/jobs.ts).
    try {
      await publishSubmission(submission.id);
      await prisma.submission.updateMany({
        where: { id: submission.id, publishedAt: null, attempts: 0 },
        data: { publishedAt: new Date() },
      });
    } catch (error) {
      console.error("Failed to publish submission, the worker will pick it up:", error);
    }

    // 11. Response
    return queued(submission);
  } catch (error) {
    console.error("Create submission error:", error);

    return Response.json(
      {
        message: "Internal Server Error",
      },
      { status: 500 },
    );
  }
}


export async function GET(req: Request) {
  try {
    // 1. Get access token from cookie
    const token = req.headers
      .get("cookie")
      ?.split("; ")
      .find((cookie) => cookie.startsWith("accessToken="))
      ?.split("=")[1];

    if (!token) {
      return Response.json(
        {
          message: "Unauthorized",
        },
        { status: 401 },
      );
    }

    // 2. Verify token and get user ID
    let userId: string;

    try {
      const payload = verifyAccessToken(token);
      userId = payload.id;
    } catch {
      return Response.json(
        {
          message: "Invalid or expired access token",
        },
        { status: 401 },
      );
    }

    // 3. Get pagination parameters
    const { searchParams } = new URL(req.url);

    const page = Number(searchParams.get("page") ?? "1");
    const limit = Number(searchParams.get("limit") ?? "10");

    // 4. Validate pagination parameters
    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1
    ) {
      return Response.json(
        {
          message: "Page and limit must be positive integers",
        },
        { status: 400 },
      );
    }

    // Prevent very large requests
    const MAX_LIMIT = 50;

    if (limit > MAX_LIMIT) {
      return Response.json(
        {
          message: `Limit cannot exceed ${MAX_LIMIT}`,
        },
        { status: 400 },
      );
    }

    // 5. Calculate how many records to skip
    const skip = (page - 1) * limit;

    // 6. Fetch submissions + total count
    const [submissions, total] = await prisma.$transaction([
      prisma.submission.findMany({
        where: {
          userId,
        },
        select: {
          id: true,
          problemId: true,
          language: true,
          status: true,
          verdict: true,
          executionTime: true,
          memoryUsed: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: limit,
      }),

      prisma.submission.count({
        where: {
          userId,
        },
      }),
    ]);

    // 7. Calculate pagination information
    const totalPages = Math.ceil(total / limit);
    const hasMore = page < totalPages;

    // 8. Response
    return Response.json(
      {
        message: "Submissions fetched successfully",
        submissions,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasMore,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Fetch submissions error:", error);

    return Response.json(
      {
        message: "Internal Server Error",
      },
      { status: 500 },
    );
  }
}


