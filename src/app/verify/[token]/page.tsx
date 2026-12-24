"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";

type VerificationState = "loading" | "success" | "error";

interface VerifyResponse {
  success?: boolean;
  message?: string;
}

export default function VerifyEmailPage() {
  const params = useParams();
  const router = useRouter();

  // Support both lowercase 'token' and uppercase 'Token' in case of routing conventions
  const rawToken =
    params?.token ??
    (params as Record<string, string | string[] | undefined> | null)?.Token;
  const token =
    typeof rawToken === "string"
      ? rawToken.trim()
      : Array.isArray(rawToken) && typeof rawToken[0] === "string"
        ? rawToken[0].trim()
        : undefined;

  const isInvalidToken = !token || token === "undefined";

  const [state, setState] = useState<VerificationState>("loading");
  const [message, setMessage] = useState("Verifying your email...");

  // Keep track of the active verification promise per token to prevent duplicate calls in React Strict Mode
  const activeVerificationRef = useRef<{
    token: string;
    promise: Promise<{ ok: boolean; data: VerifyResponse }>;
  } | null>(null);

  useEffect(() => {
    // Only trigger async verification if a valid token is present
    if (isInvalidToken) {
      return;
    }

    let isMounted = true;

    async function executeVerification(currentToken: string) {
      // Reuse existing promise if already in flight or created for this token
      if (
        !activeVerificationRef.current ||
        activeVerificationRef.current.token !== currentToken
      ) {
        const fetchPromise = fetch(
          `/api/auth/verify-email?token=${encodeURIComponent(currentToken)}`,
          {
            method: "GET",
            cache: "no-store",
          },
        )
          .then(async (response) => {
            const data: VerifyResponse = await response.json();
            return { ok: response.ok, data };
          })
          .catch(() => {
            return {
              ok: false,
              data: {
                message:
                  "Something went wrong while verifying your email. Please try again.",
              },
            };
          });

        activeVerificationRef.current = {
          token: currentToken,
          promise: fetchPromise,
        };
      }

      try {
        const result = await activeVerificationRef.current.promise;

        if (!isMounted) return;

        if (!result.ok) {
          setState("error");
          setMessage(
            result.data.message ||
              "Invalid verification link. Please request a new email.",
          );
          return;
        }

        setState("success");
        setMessage(result.data.message || "Email verified successfully!");

        setTimeout(() => {
          router.replace("/login");
        }, 1500);
      } catch {
        if (!isMounted) return;
        setState("error");
        setMessage(
          "Something went wrong while verifying your email. Please try again.",
        );
      }
    }

    void executeVerification(token);

    return () => {
      isMounted = false;
    };
  }, [token, isInvalidToken, router]);

  const currentState = isInvalidToken ? "error" : state;
  const currentMessage = isInvalidToken
    ? "Invalid verification link. Please request a new email."
    : message;

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-950 px-4 text-white">
      <section className="w-full max-w-md rounded-2xl border border-gray-800 bg-gray-900 p-8 text-center">
        <div className="mb-4 text-4xl">
          {currentState === "success"
            ? "✅"
            : currentState === "error"
              ? "❌"
              : "✉️"}
        </div>

        <h1 className="mb-3 text-2xl font-bold">
          {currentState === "success"
            ? "Email Verified"
            : currentState === "error"
              ? "Verification Failed"
              : "Email Verification"}
        </h1>

        <p role="status" aria-live="polite" className="text-gray-300">
          {currentMessage}
        </p>

        {currentState === "error" && (
          <button
            type="button"
            onClick={() => router.replace("/login")}
            className="mt-6 rounded-lg bg-white px-5 py-2 font-medium text-gray-950 transition hover:bg-gray-200"
          >
            Go to Login
          </button>
        )}
      </section>
    </main>
  );
}