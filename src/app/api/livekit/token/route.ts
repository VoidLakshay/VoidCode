import { NextRequest } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { prisma } from "@/lib/prisma";
import { verifyAccessToken } from "@/lib/jwt";

// Gives the browser a short-lived ticket to join its own private voice room (HD voice).
// HD voice costs money per minute, so for now only admins may use it. The check is here on
// the server: hiding the button in the UI would not stop someone calling this URL directly.
export async function POST(req: NextRequest) {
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

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, role: true },
  });
  if (!user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return Response.json({ message: "HD voice is admin only for now." }, { status: 403 });
  }

  const url = process.env.LIVEKIT_URL;
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  if (!url || !apiKey || !apiSecret) {
    return Response.json({ message: "HD voice is not configured." }, { status: 503 });
  }

  // One private room per user and session: nobody else can join it with this ticket.
  const room = `ducky-${user.id}-${Date.now().toString(36)}`;
  const ticket = new AccessToken(apiKey, apiSecret, {
    identity: user.id,
    name: user.name,
    ttl: "10m",
  });
  ticket.addGrant({
    room,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  return Response.json({ token: await ticket.toJwt(), url, room });
}
