"use client";

import { useEffect } from "react";
import NotFound from "@/app/not-found";
import { setLastProblem } from "@/lib/lastProblem";

// The remembered problem may be gone: forget it, or "Start solving" would lead here every time.
export default function ProblemNotFound() {
  useEffect(() => setLastProblem(null), []);
  return <NotFound />;
}
