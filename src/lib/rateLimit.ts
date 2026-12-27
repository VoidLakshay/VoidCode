import { prisma } from "@/lib/prisma";

export interface RateLimitResult {
  allowed: boolean;
  /** Seconds until the counter starts again from zero. */
  retryAfter: number;
}

// Counts one use of `key` and says if it is still within `limit` per `windowSeconds`.
//
// The counter lives in Postgres, not in memory: on Vercel every request can land on a different
// server, so a counter in memory would not be shared. It is a single SQL statement, so two
// requests at the same moment cannot both take the last free slot.
export async function hitRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const [row] = await prisma.$queryRaw<{ count: number; retryAfter: number }[]>`
    INSERT INTO "RateLimit" AS r ("key", "count", "resetAt")
    VALUES (${key}, 1, now() + make_interval(secs => ${windowSeconds}::double precision))
    ON CONFLICT ("key") DO UPDATE SET
      "count"   = CASE WHEN r."resetAt" <= now() THEN 1 ELSE r."count" + 1 END,
      "resetAt" = CASE WHEN r."resetAt" <= now() THEN EXCLUDED."resetAt" ELSE r."resetAt" END
    RETURNING "count", ceil(extract(epoch FROM "resetAt" - now()))::int AS "retryAfter"
  `;

  return { allowed: row.count <= limit, retryAfter: row.retryAfter };
}

export async function clearRateLimit(key: string): Promise<void> {
  await prisma.rateLimit.deleteMany({ where: { key } });
}

/** "45 seconds", "12 minutes" or "3 hours", for messages shown to the user. */
export function formatWait(seconds: number): string {
  const [value, unit] =
    seconds < 60
      ? [seconds, "second"]
      : seconds < 3600
        ? [Math.ceil(seconds / 60), "minute"]
        : [Math.ceil(seconds / 3600), "hour"];

  return `${value} ${unit}${value === 1 ? "" : "s"}`;
}

export function tooManyRequests(message: string, retryAfter: number): Response {
  return Response.json(
    { message },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}
