"use client";

import Link from "next/link";
import { useState } from "react";
import AuthCard, { Field, FormMessage } from "@/components/AuthCard";

// Step 1: ask for a reset OTP. Step 2: OTP + new password in one request.
export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"email" | "reset" | "done">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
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

  async function onSendOtp(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { ok, data } = await post("/api/auth/send-reset-otp", { email });

      if (!ok) {
        setError(data.message ?? "Could not send the code");
        return;
      }

      setStep("reset");
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  async function onReset(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { ok, data } = await post("/api/auth/verify-reset-otp", { email, otp, newPassword });

      if (!ok) {
        setError(data.message ?? "Could not reset the password");
        return;
      }

      setStep("done");
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  if (step === "done") {
    return (
      <AuthCard title="Password changed" subtitle="You can login with your new password.">
        <Link href="/login" className="btn-primary w-full">
          Login
        </Link>
      </AuthCard>
    );
  }

  if (step === "reset") {
    return (
      <AuthCard title="Set a new password" subtitle={`Enter the 6 digit code we sent to ${email}.`}>
        <form onSubmit={onReset} className="space-y-4">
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
          <Field
            label="New password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />

          {error && <FormMessage kind="error">{error}</FormMessage>}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Saving..." : "Change password"}
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              setStep("email");
            }}
            className="w-full text-sm text-slate-400 hover:text-slate-200"
          >
            Use a different email
          </button>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Forgot your password?"
      subtitle="We will email you a 6 digit code."
      footer={
        <Link href="/login" className="text-ink underline underline-offset-4 hover:opacity-70">
          Back to login
        </Link>
      }
    >
      <form onSubmit={onSendOtp} className="space-y-4">
        <Field
          label="Email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        {error && <FormMessage kind="error">{error}</FormMessage>}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Sending..." : "Send code"}
        </button>
      </form>
    </AuthCard>
  );
}
