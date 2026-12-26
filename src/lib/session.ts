import { prisma } from "@/lib/prisma";
import { verifyAccessToken } from "@/lib/jwt";

// Who is calling this API route? Returns null when nobody is logged in (or the token expired).
export function getUserId(req: Request): string | null {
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

// Admin-only routes start with:
//   const denied = await requireAdmin(req);
//   if (denied) return denied;
// The role is read from the database, not the token, so removing an admin works at once.
export async function requireAdmin(req: Request): Promise<Response | null> {
  const userId = getUserId(req);

  if (!userId) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });

  if (user?.role !== "ADMIN") {
    return Response.json({ message: "Admins only" }, { status: 403 });
  }

  return null;
}
