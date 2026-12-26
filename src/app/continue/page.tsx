import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyAccessToken } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";

// Sends a logged-in user to the problem they last submitted, or to the list if there is none.
export default async function ContinuePage() {
  const token = (await cookies()).get("accessToken")?.value;
  let userId: string | undefined;
  try {
    if (token) userId = verifyAccessToken(token).id;
  } catch {
    // Expired: the list works without a session.
  }

  const last =
    userId &&
    (await prisma.submission.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { problemId: true },
    }));
  redirect(last ? `/problems/${last.problemId}` : "/problems");
}
