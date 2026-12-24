import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const token = searchParams.get("token");

    if (
      !token ||
      typeof token !== "string" ||
      token.trim() === "" ||
      token === "undefined"
    ) {
      return Response.json(
        { message: "Invalid or missing verification token" },
        { status: 400 },
      );
    }

    const trimmedToken = token.trim();

    const user = await prisma.user.findFirst({
      where: {
        emailVerifyToken: trimmedToken,
      },
    });

    if (!user) {
      return Response.json(
        { message: "Invalid verification link. Please request a new email." },
        { status: 400 },
      );
    }

    if (user.isVerified) {
      return Response.json(
        { message: "Email is already verified" },
        { status: 200 },
      );
    }

    if (!user.emailVerifyExpiry || user.emailVerifyExpiry < new Date()) {
      return Response.json(
        { message: "Verification link has expired. Please request a new email." },
        { status: 400 },
      );
    }

    await prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        isVerified: true,
        emailVerifyToken: null,
        emailVerifyExpiry: null,
        emailVerifyOtpHash: null,
        emailVerifyOtpExpiry: null,
        emailVerifyOtpAttempts: 0,
      },
    });

    return Response.json({
      success: true,
      message: "Email verified successfully",
    });
  } catch (error) {
    console.error("Verification error:", error);

    return Response.json({ message: "Verification failed" }, { status: 500 });
  }
}
