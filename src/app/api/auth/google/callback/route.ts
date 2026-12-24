import { randomBytes, timingSafeEqual } from "crypto";
import bcrypt from "bcrypt";
import { NextRequest, NextResponse } from "next/server";
import { generateAccessToken, generateRefreshToken } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";

interface GoogleProfile {
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

function sameString(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

// Step 2: Google sends the user back here with ?code=...&state=...
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const fail = (reason: string) => {
    const response = NextResponse.redirect(new URL(`/login?error=${reason}`, origin));
    response.cookies.delete("oauth_state");
    response.cookies.delete("oauth_next");
    return response;
  };

  try {
    const params = req.nextUrl.searchParams;

    // The user pressed "Cancel" on Google's screen.
    if (params.get("error")) {
      return fail("google_cancelled");
    }

    const code = params.get("code");
    const state = params.get("state");
    const savedState = req.cookies.get("oauth_state")?.value;

    if (!code || !state || !savedState || !sameString(state, savedState)) {
      console.error("Google login: state check failed", {
        hasCode: !!code,
        hasState: !!state,
        hasSavedStateCookie: !!savedState,
      });
      return fail("google_failed");
    }

    // 1. Trade the code for an access token (server to server, uses the secret).
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      // Google explains itself, for example invalid_client or redirect_uri_mismatch.
      const detail = await tokenRes.json().catch(() => ({}));
      console.error(
        "Google token exchange failed:",
        tokenRes.status,
        detail?.error,
        detail?.error_description,
      );
      return fail("google_failed");
    }

    const { access_token: googleToken } = (await tokenRes.json()) as { access_token?: string };

    if (!googleToken) {
      return fail("google_failed");
    }

    // 2. Ask Google who this is.
    const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${googleToken}` },
    });

    if (!profileRes.ok) {
      return fail("google_failed");
    }

    const profile = (await profileRes.json()) as GoogleProfile;
    const email = profile.email?.toLowerCase();

    // Only trust an email that Google itself has verified.
    if (!email || profile.email_verified !== true) {
      return fail("google_unverified");
    }

    // 3. Find or create the user.
    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      const userName =
        email
          .split("@")[0]
          .replace(/[^a-z0-9_]/g, "")
          .slice(0, 20) || "user";

      user = await prisma.user.create({
        data: {
          name: profile.name?.trim() || userName,
          userName,
          email,
          // The column is required, but a Google user never types it: store an unguessable hash.
          password: await bcrypt.hash(randomBytes(32).toString("hex"), 10),
          isVerified: true,
          photoUrl: profile.picture ?? "",
        },
      });
    } else if (!user.isVerified) {
      // Someone registered this email with a password but never verified it. Google has now
      // proved who owns it, so verify the account, and throw away the password that was set
      // by whoever registered first (it may not have been the owner).
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          isVerified: true,
          password: await bcrypt.hash(randomBytes(32).toString("hex"), 10),
          emailVerifyToken: null,
          emailVerifyExpiry: null,
          emailVerifyOtpHash: null,
          emailVerifyOtpExpiry: null,
          emailVerifyOtpAttempts: 0,
          photoUrl: user.photoUrl || (profile.picture ?? ""),
        },
      });
    }

    // 4. Same session cookies as the email login.
    const accessToken = generateAccessToken({ id: user.id });
    const refreshToken = generateRefreshToken({ id: user.id });

    await prisma.user.update({ where: { id: user.id }, data: { refreshToken } });

    const next = req.cookies.get("oauth_next")?.value;
    const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/problems";

    const response = NextResponse.redirect(new URL(target, origin));

    response.cookies.set("accessToken", accessToken, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
      maxAge: 15 * 60,
    });
    response.cookies.set("refreshToken", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    response.cookies.delete("oauth_state");
    response.cookies.delete("oauth_next");

    return response;
  } catch (error) {
    console.error("Google login error:", error);
    return fail("google_failed");
  }
}
