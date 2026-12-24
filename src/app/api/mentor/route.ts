import Anthropic from "@anthropic-ai/sdk";
import { prisma } from "@/lib/prisma";
import { verifyAccessToken } from "@/lib/jwt";
import { runDucky } from "@/agent/ducky";
import { parseRequest } from "@/agent/request";

// Thin wrapper: login check, load the problem, call Ducky. The agent lives in src/agent.

function getUserId(req: Request): string | null {
  const token = req.headers
    .get("cookie")
    ?.split("; ")
    .find((cookie) => cookie.startsWith("accessToken="))
    ?.split("=")[1];

  if (!token) {
    return null;
  }

  try {
    return verifyAccessToken(token).id;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  try {
    if (!getUserId(req)) {
      return Response.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = parseRequest(body);

    if ("error" in parsed) {
      return Response.json({ message: parsed.error }, { status: parsed.status });
    }

    // Problem text comes from the DB, never from the client.
    // Test cases are deliberately not loaded, so hidden tests cannot leak.
    const [problem, allProblems] = await Promise.all([
      prisma.problem.findUnique({
        where: { id: parsed.problemId },
        select: {
          title: true,
          slug: true,
          difficulty: true,
          description: true,
          constraints: true,
        },
      }),
      prisma.problem.findMany({
        orderBy: { problemNumber: "asc" },
        select: { id: true, problemNumber: true, title: true },
      }),
    ]);

    if (!problem) {
      return Response.json({ message: "Problem not found" }, { status: 404 });
    }

    // req.signal fires when the browser gives up (the student interrupted): the call to
    // Claude is cancelled too, so an abandoned question stops costing money.
    const result = await runDucky(
      {
        problem,
        allProblems,
        code: parsed.code,
        language: parsed.language,
        verdict: parsed.verdict,
        cursorLine: parsed.cursorLine,
        mode: parsed.mode,
        history: parsed.history,
      },
      { signal: req.signal },
    );

    return Response.json({ reply: result.reply, actions: result.actions, quiet: result.quiet });
  } catch (error) {
    // The student interrupted. Nobody is waiting for this answer.
    if (req.signal.aborted) {
      return new Response(null, { status: 499 });
    }

    if (error instanceof Anthropic.AuthenticationError) {
      console.error("Mentor: Anthropic credentials missing or invalid");

      return Response.json(
        { message: "Mentor is not configured (missing ANTHROPIC_API_KEY)" },
        { status: 503 },
      );
    }

    if (error instanceof Anthropic.RateLimitError) {
      return Response.json({ message: "Mentor is busy, try again in a moment" }, { status: 429 });
    }

    console.error("Mentor error:", error);

    return Response.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
