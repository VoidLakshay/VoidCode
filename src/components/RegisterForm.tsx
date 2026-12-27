"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import AuthCard, { Field, FormMessage } from "@/components/AuthCard";
import GoogleButton from "@/components/GoogleButton";

// Step 1: create the account. Step 2: enter the OTP that was emailed
// (the email also contains a verify link; either one works).
// /register?verify=<email> jumps straight to step 2 for people who never verified.
export default function RegisterForm() {
  const verifyEmail = useSearchParams().get("verify");

  const [step, setStep] = useState<"form" | "otp" | "done">(verifyEmail ? "otp" : "form");
  const [name, setName] = useState("");
  const [userName, setUserName] = useState("");
  const [email, setEmail] = useState(verifyEmail ?? "");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  async function post(url: string, body: unknown) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  }

  async function onRegister(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { ok, data } = await post("/api/auth/register", { name, userName, email, password });

      if (!ok) {
        setError(data.error ?? data.message ?? "Registration failed");
        return;
      }

      if (data.emailSent === false) {
        setError("Your account is ready, but the email could not be sent. Ask for a new code.");
      }

      setStep("otp");
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  async function onVerify(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    try {
      const { ok, data } = await post("/api/auth/verify-otp", { email, otp });

      if (!ok) {
        setError(data.message ?? "Verification failed");
        return;
      }

      setStep("done");
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  async function onResend() {
    setError("");
    setInfo("");

    try {
      const { ok, data } = await post("/api/auth/resend-verification", { email });

      if (ok) {
        setInfo("Sent a new code and link.");
      } else {
        setError(data.message ?? "Resend failed");
      }
    } catch {
      setError("Network error");
    }
  }

  if (step === "done") {
    return (
      <AuthCard title="Email verified" subtitle="Your account is ready.">
        <Link href="/login" className="btn-primary w-full">
          Login
        </Link>
      </AuthCard>
    );
  }

  if (step === "otp") {
    return (
      <AuthCard
        title="Verify your email"
        subtitle={
          email
            ? `We sent a 6 digit code and a verify link to ${email}. Use either one.`
            : "Enter your email and the 6 digit code we sent you."
        }
      >
        <form onSubmit={onVerify} className="space-y-4">
          {verifyEmail !== null && (
            <Field
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
          <Field
            label="6 digit code"
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            pattern="\d{6}"
            placeholder="123456"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          />

          {error && <FormMessage kind="error">{error}</FormMessage>}
          {info && <FormMessage kind="info">{info}</FormMessage>}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Verifying..." : "Verify"}
          </button>
          <button
            type="button"
            onClick={() => void onResend()}
            disabled={!email}
            className="w-full text-sm text-slate-400 hover:text-slate-200 disabled:opacity-50"
          >
            Send a new code
          </button>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Free. Takes a minute."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="text-ink underline underline-offset-4 hover:opacity-70">
            Login
          </Link>
        </>
      }
    >
      <GoogleButton label="Sign up with Google" />

      <form onSubmit={onRegister} className="space-y-4">
        <Field
          label="Name"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Field
          label="Username"
          required
          autoComplete="username"
          value={userName}
          onChange={(e) => setUserName(e.target.value)}
        />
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
          minLength={8}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <FormMessage kind="error">{error}</FormMessage>}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Creating account..." : "Sign up"}
        </button>
      </form>
    </AuthCard>
  );
}
