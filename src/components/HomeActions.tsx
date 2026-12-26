"use client";

import { useSyncExternalStore } from "react";
import { useAuth } from "@/components/AuthProvider";
import DiveLink from "@/components/DiveLink";
import { lastProblem } from "@/lib/lastProblem";

const never = () => () => {};

export default function HomeActions() {
  const { user, loading } = useAuth();
  const last = useSyncExternalStore(never, lastProblem, () => null);
  // Back to where they stopped. /continue knows it from their submissions when this browser does
  // not. Guests log in first.
  const resume = last ? `/problems/${last}` : "/continue";
  const start = user ? resume : `/login?next=${encodeURIComponent(resume)}`;

  return (
    // Hidden until we know who it is, so "Create account" never flashes at someone logged in.
    <div className={`mt-8 flex flex-wrap justify-center gap-3 ${loading ? "invisible" : "pop"}`}>
      <DiveLink href={start} className="bg-ink text-paper">
        Start solving
      </DiveLink>
      {!user && (
        <DiveLink href="/login" className="hover:bg-ink hover:text-paper">
          Create account
        </DiveLink>
      )}
    </div>
  );
}
