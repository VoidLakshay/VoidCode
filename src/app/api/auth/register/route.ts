import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";
import sendVerificationEmail from "./sendVerificationEmail";
import sendVerificationEmailOtp from "./sendVerificationEmailOTP";

export async function POST(req: Request) {
  try {
    let rawText = "";
    try {
      rawText = await req.text();
    } catch {
      // ignore
    }

    let body: Record<string, unknown> = {};
    if (rawText && rawText.trim() !== "") {
      try {
        body = JSON.parse(rawText);
      } catch {
        try {
          // Auto-repair common mistake: missing commas between lines in JSON
          const repaired = rawText.replace(/"\s*\r?\n\s*"/g, '",\n"');
          body = JSON.parse(repaired);
        } catch {
          try {
            const params = new URLSearchParams(rawText);
            const parsed = Object.fromEntries(params.entries());
            if (Object.keys(parsed).length > 0) {
              body = parsed;
            }
          } catch {
            return Response.json(
              { error: "Invalid JSON body. Please ensure valid JSON formatting." },
              { status: 400 }
            );
          }
        }
      }
    }

    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch {
        // ignore
      }
    }

    // Safely extract fields with case/whitespace tolerance
    let email: unknown = body?.email;
    let name: unknown = body?.name;
    let userName: unknown = body?.userName ?? body?.username;
    let password: unknown = body?.password;

    if (typeof body === "object" && body !== null) {
      for (const [key, value] of Object.entries(body)) {
        const cleanKey = key.trim().toLowerCase();
        if (cleanKey === "email" && !email) email = value;
        if (cleanKey === "name" && !name) name = value;
        if ((cleanKey === "username" || cleanKey === "user_name") && !userName) userName = value;
        if (cleanKey === "password" && !password) password = value;
      }
    }

    const finalUserName =
      (typeof userName === "string" ? userName.trim() : "") ||
      (typeof name === "string" ? name.trim() : "");

    if (!email || typeof email !== "string" || email.trim() === "") {
      return Response.json({ error: "Email is required" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existingUser) {
      return Response.json({ error: "User already exists" }, { status: 400 });
    }

    if (!password || typeof password !== "string" || password.length < 8) {
      return Response.json(
        { error: "Password too short (minimum 8 characters)" },
        { status: 400 }
      );
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create the user
    const user = await prisma.user.create({
      data: {
        name: typeof name === "string" ? name.trim() : finalUserName,
        userName: finalUserName || "user",
        email: normalizedEmail,
        password: hashedPassword,
      },
      select: {
        id: true,
        name: true,
        userName: true,
        email: true,
        isVerified: true,
        photoUrl: true,
        createdAt: true,
      },
    });

    // Send both verification link and OTP emails
    // The account exists now. If the mail server is down, still answer "created": the next screen
    // has a resend button, while an error here would leave the user with "User already exists".
    let emailSent = true;
    try {
      await sendVerificationEmail(user.id, user.email);
      await sendVerificationEmailOtp(user.id, user.email);
    } catch (error) {
      emailSent = false;
      console.error("Verification email failed:", error);
    }

    return Response.json(
      {
        message: "Registration successful. Please verify your email.",
        user,
        emailSent,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);

    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
