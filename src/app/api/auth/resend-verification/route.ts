import { prisma } from "@/lib/prisma";
import sendVerificationEmail from "../register/sendVerificationEmail";
import sendVerificationEmailOtp from "../register/sendVerificationEmailOTP";
import { formatWait, hitRateLimit, tooManyRequests } from "@/lib/rateLimit";

// Stops someone from flooding another person's inbox.
const MAX_EMAILS = 5;
const EMAIL_WINDOW_SECONDS = 15 * 60;

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    // Validate email
    if (!email || typeof email !== "string") {
      return Response.json(
        {
          message: "Email is required",
        },
        { status: 400 },
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find user
    const user = await prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
    });

    if (!user) {
      return Response.json(
        {
          message: "User not found",
        },
        { status: 404 },
      );
    }

    // Check if already verified
    if (user.isVerified) {
      return Response.json(
        {
          message: "Email already verified",
        },
        { status: 400 },
      );
    }

    const limit = await hitRateLimit(`verify-email:${user.id}`, MAX_EMAILS, EMAIL_WINDOW_SECONDS);

    if (!limit.allowed) {
      return tooManyRequests(
        `Too many emails requested. Try again in ${formatWait(limit.retryAfter)}.`,
        limit.retryAfter,
      );
    }

    // Generate and persist new token + send email (invalidates prior token)
    await sendVerificationEmail(user.id, user.email);
    await sendVerificationEmailOtp(user.id, user.email);

    return Response.json(
      {
        success: true,
        message: "Verification email resent successfully",
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Resend verification error:", error);

    return Response.json(
      {
        message: "Failed to resend verification email",
      },
      { status: 500 },
    );
  }
}
