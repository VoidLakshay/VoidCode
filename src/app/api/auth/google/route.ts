import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";

// Step 1 of "Continue with Google": send the browser to Google's consent screen.
// A random `state` is kept in a short-lived cookie and checked in the callback,
// so a callback that this browser did not start is rejected.
export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = process.env.GOOGLE_CALLBACK_URL;

  if (!clientId || !redirectUri) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", req.nextUrl.origin));
  }

  const state = randomBytes(16).toString("hex");

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("prompt", "select_account");

  const response = NextResponse.redirect(url);

  // Lax: the callback is a top-level GET coming back from google.com.
  const cookie = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 10 * 60,
  };

  response.cookies.set("oauth_state", state, cookie);

  // Where to go after login. Same-site relative paths only.
  const next = req.nextUrl.searchParams.get("next");
  if (next && next.startsWith("/") && !next.startsWith("//")) {
    response.cookies.set("oauth_next", next, cookie);
  }

  return response;
}
