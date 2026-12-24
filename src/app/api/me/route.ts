import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAccessToken } from "@/lib/jwt";

// Who is logged in, plus which problems they solved / tried.
// Used by the navbar and the problem list.
export async function GET(req: NextRequest) {
  const token = req.cookies.get("accessToken")?.value;

  if (!token) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  let userId: string;

  try {
    userId = verifyAccessToken(token).id;
  } catch {
    return Response.json({ message: "Invalid or expired access token" }, { status: 401 });
  }

  const [user, accepted, attempted] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, userName: true, email: true, photoUrl: true, role: true },
    }),
    prisma.submission.findMany({
      where: { userId, verdict: "ACCEPTED" },
      distinct: ["problemId"],
      select: { problemId: true },
    }),
    prisma.submission.findMany({
      where: { userId },
      distinct: ["problemId"],
      select: { problemId: true },
    }),
  ]);

  if (!user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  return Response.json({
    user,
    solved: accepted.map((s) => s.problemId),
    attempted: attempted.map((s) => s.problemId),
  });
}
