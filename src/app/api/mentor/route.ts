import Anthropic from "@anthropic-ai/sdk";
import {
  CHAT_CALLS_PER_DAY,
  LIGHT_CALLS_PER_DAY,
  isLightMode,
  type MentorEvent,
} from "@/agent/config";
import { runKeen } from "@/agent/keen";
import { parseRequest } from "@/agent/request";
import { prisma } from "@/lib/prisma";
import { formatWait, hitRateLimit, tooManyRequests } from "@/lib/rateLimit";
import { getUserId } from "@/lib/session";
import { loadStudentProgress } from "@/lib/studentProgress";

// Thin wrapper: login check, daily limit, load the problem and the student's progress, call Keen.
// The agent lives in src/agent.
//
// Everything that can be refused before Keen starts is a normal JSON error. After that the answer
// is a stream with one JSON event per line (MentorEvent), read by src/agent/client.ts.

const DAY_SECONDS = 24 * 60 * 60;

function describeError(error: unknown): { status: number; message: string } {
  if (error instanceof Anthropic.AuthenticationError) {
    console.error("Mentor: Anthropic credentials missing or invalid");
    return { status: 503, message: "Mentor is not configured (missing ANTHROPIC_API_KEY)" };
  }

  if (error instanceof Anthropic.RateLimitError) {
    return { status: 429, message: "Mentor is busy, try again in a moment" };
  }

  console.error("Mentor error:", error);
  return { status: 500, message: "Internal Server Error" };
}

export async function POST(req: Request) {
  try {
    const userId = getUserId(req);

    if (!userId) {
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

    // Every call costs money. The browser has its own softer limits, but anyone can skip those.
    const light = isLightMode(parsed.mode);
    const limit = await hitRateLimit(
      `${light ? "mentor-light" : "mentor-chat"}:${userId}`,
      light ? LIGHT_CALLS_PER_DAY : CHAT_CALLS_PER_DAY,
      DAY_SECONDS,
    );

    if (!limit.allowed) {
      return tooManyRequests(
        `You have used all of today's questions for Keen. Try again in ${formatWait(limit.retryAfter)}.`,
        limit.retryAfter,
      );
    }

    const progress = await loadStudentProgress(userId, parsed.problemId, parsed.code);

    // Aborts when the browser gives up (the student interrupted): the call to Claude is
    // cancelled too, so an abandoned question stops costing money.
    const hangUp = new AbortController();
    const signal = AbortSignal.any([req.signal, hangUp.signal]);
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: MentorEvent) => {
          if (!signal.aborted) {
            controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
          }
        };

        try {
          const result = await runKeen(
            {
              problem,
              allProblems,
              code: parsed.code,
              language: parsed.language,
              lastRun: progress.lastRun,
              progress: progress.history,
              cursorLine: parsed.cursorLine,
              mode: parsed.mode,
              history: parsed.history,
            },
            { signal, onText: (text) => send({ type: "text", text }) },
          );

          send({
            type: "done",
            reply: result.reply,
            actions: result.actions,
            quiet: result.quiet,
          });
        } catch (error) {
          // When the student interrupted, nobody is waiting for this answer.
          if (!signal.aborted) {
            send({ type: "error", ...describeError(error) });
          }
        }

        // A cancelled stream is already closed.
        if (!hangUp.signal.aborted) {
          controller.close();
        }
      },
      cancel() {
        hangUp.abort();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        // no-transform: compression would hold the text back until the end.
        "Cache-Control": "no-store, no-transform",
      },
    });
  } catch (error) {
    const { status, message } = describeError(error);
    return Response.json({ message }, { status });
  }
}
