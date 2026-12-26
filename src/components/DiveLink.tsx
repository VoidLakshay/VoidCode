"use client";

import gsap from "gsap";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, type MouseEvent } from "react";

const ARRIVE_WITHIN = 3500; // ms; the browser gives up on a view transition after 4 s
const SETTLE = 90; // ms for the new page to finish starting up, so the dive itself does not stutter

// A pill link. Hover: an arrow slides in. Click: the arrow flies off, the pill squeezes into a
// circle, and the camera dives through that circle into the next page (see "Dive" in globals.css).
// Ctrl/Cmd/Shift/middle click and reduced motion behave like a plain link.
export default function DiveLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const seat = useRef<HTMLSpanElement>(null);
  const pill = useRef<HTMLAnchorElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const arrow = useRef<SVGSVGElement>(null);
  const busy = useRef(false);
  const arrived = useRef<(() => void) | null>(null);

  // This link leaving the page is the moment the next page is in place.
  useLayoutEffect(() => () => arrived.current?.(), []);

  function dive() {
    const root = document.documentElement;
    const box = pill.current?.getBoundingClientRect();
    if (!box || !document.startViewTransition) return router.push(href);

    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty("--dive-x", `${x}px`);
    root.style.setProperty("--dive-y", `${y}px`);
    root.style.setProperty("--dive-from", `${box.width / 2}px`);
    root.style.setProperty("--dive-to", `${far}px`);
    root.classList.add("diving");

    const transition = document.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          arrived.current = () => setTimeout(resolve, SETTLE);
          setTimeout(resolve, ARRIVE_WITHIN);
          router.push(href);
        }),
    );
    transition.ready.catch(() => {}); // skipped, for example in a hidden tab: the page still changes
    transition.finished
      .catch(() => {})
      .finally(() => {
        root.classList.remove("diving");
        reset();
      });
  }

  // Only matters when the next page never came: give the button back.
  function reset() {
    busy.current = false;
    const parts = [seat.current, pill.current, label.current, slot.current, arrow.current];
    gsap.set(parts.filter(Boolean), { clearProps: "all" });
  }

  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    if (busy.current || !pill.current) return;
    busy.current = true;

    // Freeze the size so it can be animated, and hold the place so the neighbours stay put.
    const { offsetWidth: width, offsetHeight: height } = pill.current;
    gsap.set(seat.current, { width });
    gsap.set(pill.current, { width, height, flex: "none", transition: "none" });
    gsap.set(slot.current, { overflow: "visible" });
    gsap
      .timeline({ onComplete: dive })
      .to(arrow.current, { x: 70, opacity: 0, duration: 0.26, ease: "power3.in" })
      .to(label.current, { opacity: 0, duration: 0.12, ease: "power1.out" }, 0.03)
      .to(
        pill.current,
        { width: height, paddingLeft: 0, paddingRight: 0, duration: 0.34, ease: "power3.inOut" },
        0.19,
      )
      .to(
        pill.current,
        { scale: 0.92, duration: 0.09, yoyo: true, repeat: 1, ease: "power1.inOut" },
        ">-0.04",
      );
  }

  return (
    <span ref={seat} className="inline-flex justify-center">
      <Link
        ref={pill}
        href={href}
        onClick={onClick}
        className={`group inline-flex items-center justify-center whitespace-nowrap rounded-full border border-ink px-6 py-3 text-sm font-medium transition-[transform,background-color,color] duration-200 ease-out hover:scale-105 active:scale-95 ${className}`}
      >
        <span ref={label}>{children}</span>
        <span
          ref={slot}
          className="inline-flex w-0 overflow-hidden opacity-0 transition-[width,opacity,margin] duration-200 ease-out group-hover:ml-2 group-hover:w-4 group-hover:opacity-100"
        >
          <svg
            ref={arrow}
            aria-hidden
            viewBox="0 0 16 16"
            className="h-4 w-4 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 8h11M9 4l4 4-4 4" />
          </svg>
        </span>
      </Link>
    </span>
  );
}
