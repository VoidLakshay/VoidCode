"use client";

import Link from "next/link";
import { useState } from "react";
import AuthCard, { Field, FormMessage } from "@/components/AuthCard";
import GoogleButton from "@/components/GoogleButton";

const GOOGLE_ERRORS: Record<string, string> = {
  google_cancelled: "Google sign-in was cancelled.",
  google_failed: "Google sign-in failed. Please try again.",
  google_unverified: "Google says this email is not verified, so we cannot use it.",
  google_not_configured: "Google sign-in is not set up on this server yet.",
};

export default function LoginForm({ errorCode, next }: { errorCode?: string; next?: string }) {
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : undefined;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(errorCode ? (GOOGLE_ERRORS[errorCode] ?? "") : "");
  const [unverified, setUnverified] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setUnverified(false);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.message ?? "Login failed");
        setUnverified(res.status === 403);
        return;
      }

      // Full reload so the navbar picks up the session.
      window.location.href = safeNext ?? "/continue";
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Login to continue solving."
      footer={
        <>
          New here?{" "}
          <Link href="/register" className="text-ink underline underline-offset-4 hover:opacity-70">
            Create an account
          </Link>
        </>
      }
    >
      <GoogleButton next={safeNext} label="Continue with Google" />

      <form onSubmit={onSubmit} className="space-y-4">
        <Field
          label="Email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="Password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <div className="text-right text-xs">
          <Link href="/forgot-password" className="text-slate-400 hover:text-slate-200">
            Forgot password?
          </Link>
        </div>

        {error && <FormMessage kind="error">{error}</FormMessage>}
        {unverified && (
          <p className="text-sm text-slate-400">
            <Link
              href={`/register?verify=${encodeURIComponent(email)}`}
              className="text-ink underline underline-offset-4 hover:opacity-70"
            >
              Enter your verification code
            </Link>
          </p>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>
    </AuthCard>
  );
}
