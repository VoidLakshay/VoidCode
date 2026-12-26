"use client";

import { useCallback, useRef } from "react";
import KeenMascot from "@/components/KeenMascot";

// "VoidCode" with Keen as the i. Curled up he is wider than a letter, so the two halves of the
// word make room for him; as he stands up they close in and he becomes the letter.
export default function VoidWordmark() {
  const wordRef = useRef<HTMLSpanElement>(null);
  const onRise = useCallback((up: number) => {
    wordRef.current?.style.setProperty("--up", up.toFixed(4));
  }, []);

  return (
    <h1>
      <span className="sr-only">VoidCode</span>
      <span ref={wordRef} className="wordmark" aria-hidden>
        <span className="wordmark-left">Vo</span>
        <span className="wordmark-i">
          <KeenMascot onRise={onRise} />
        </span>
        <span className="wordmark-right">dCode</span>
      </span>
    </h1>
  );
}
