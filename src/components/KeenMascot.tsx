"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { createKeenPainter, type KeenPainter } from "@/components/keenGl";

// Keen, rendered from a 3D model (scripts/meerkat3d). He sleeps curled up; when the mouse moves
// anywhere in his section he gets up, says something, and follows it with his head. If the mouse
// stops he glances around, then goes back to sleep. Click him and he hops.
// GSAP drives the big moves; the head is steered straight from the mouse on every screen refresh.
const WAKE_SECONDS = 0.75;
const SLEEP_SECONDS = 1.1;
const SLEEP_AFTER = 7; // seconds after the mouse last moved in his section

const LINES = ["I'm up, I'm up!", "Psst. Look at line 4.", "Need a hint?", "No spoilers. Promise."];

// How quickly the head turns: after the mouse, and when he just looks around.
const CHASE = 30;
const GLANCE = 9;

const clamp = gsap.utils.clamp;

// His size comes from CSS (.keen-mascot). onRise hears how far up he is: 0 asleep, 1 standing.
export default function KeenMascot({ onRise }: { onRise?: (up: number) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubbleRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const bubble = bubbleRef.current;
    if (!box || !canvas || !bubble) return;
    const zone = box.closest("section") ?? box;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let closed = false;
    let painter: KeenPainter | undefined;

    // up: 0 asleep, 1 standing. gaze: how much he follows the mouse.
    // y, stretch: the hop, in px and as squash and stretch.
    const keen = { up: 0, gaze: 0, y: 0, stretch: 1 };
    // Where the mouse is (or where he glances), and where the head points now. -1 .. 1.
    const mouse = { x: 0, y: 0, fresh: false };
    const aim = { yaw: 0, pitch: 0 };
    const head = { yaw: 0, pitch: 0, yawSpeed: 0, pitchSpeed: 0 };
    let pace = CHASE;
    let breathing = 0;
    let motion: gsap.core.Timeline | undefined;
    let awake = false;
    let wanted = false; // the mouse came by before the frames had loaded
    let shown = "";

    // Keep the canvas as sharp as the screen at whatever size the page gives him.
    function fit() {
      const dpr = Math.min(window.devicePixelRatio, 2);
      painter?.resize(Math.round(box!.clientWidth * dpr), Math.round(box!.clientHeight * dpr));
      shown = "";
    }
    const sizes = new ResizeObserver(fit);

    createKeenPainter(canvas, () => closed)
      .then((made) => {
        if (!made) return;
        if (closed) return made.destroy();
        painter = made;
        fit();
        sizes.observe(box);
        painter.draw(0, 0, 0);
        canvas.style.background = "none";
        if (wanted) getUp();
      })
      .catch(() => {}); // he just stays asleep

    // A spring without bounce: starts gently, stops gently, same at 60, 120 or 144 Hz.
    function turn(axis: "yaw" | "pitch", seconds: number) {
      const speed = `${axis}Speed` as const;
      const gap = head[axis] - aim[axis];
      const push = (head[speed] + pace * gap) * seconds;
      const fade = Math.exp(-pace * seconds);
      head[speed] = (head[speed] - pace * push) * fade;
      head[axis] = aim[axis] + (gap + push) * fade;
    }

    function render(_time: number, delta: number) {
      const seconds = delta / 1000;
      if (mouse.fresh) {
        mouse.fresh = false;
        pace = CHASE;
        const r = box!.getBoundingClientRect();
        // The real angle from his eyes to the mouse, so the head keeps pace with the pointer.
        const angle = (d: number, most: number) => clamp(-1, 1, Math.atan2(d, 380) / most);
        aim.yaw = angle(mouse.x - (r.left + r.width * 0.37), 1.15);
        aim.pitch = angle(mouse.y - (r.top + r.height * 0.15), 0.9);
      }
      if (still) Object.assign(head, aim);
      else {
        turn("yaw", seconds);
        turn("pitch", seconds);
      }

      // Breathing: slow and deep asleep, barely there while standing.
      if (!still) {
        const wide = 1 + (1 - keen.stretch) * 0.6;
        breathing += seconds * (1.75 + keen.up * 0.5);
        const breath = Math.sin(breathing) * (0.016 - keen.up * 0.0125);
        canvas!.style.transform = `translate3d(0, ${keen.y}px, 0) scale(${wide * (1 + breath * 0.25)}, ${keen.stretch * (1 + breath)})`;
      }
      if (!painter) return;
      const yaw = head.yaw * keen.gaze;
      const pitch = head.pitch * keen.gaze;
      const key = `${keen.up.toFixed(4)} ${yaw.toFixed(3)} ${pitch.toFixed(3)}`;
      if (key === shown) return;
      shown = key;
      onRise?.(keen.up);
      painter.draw(keen.up, yaw, pitch);
    }

    const sleepTimer = gsap.delayedCall(SLEEP_AFTER, lieDown).pause();

    // Mouse is still: look around like a lookout would.
    const glance = gsap.delayedCall(1.4, () => {
      pace = GLANCE;
      aim.yaw = gsap.utils.random(-0.8, 0.8);
      aim.pitch = gsap.utils.random(-0.5, 0.3);
      glance.delay(gsap.utils.random(0.7, 1.6)).restart(true);
    });
    glance.pause();

    let line = 0;
    let talk: gsap.core.Timeline | undefined;
    function say() {
      const text = LINES[line++ % LINES.length];
      talk?.kill();
      talk = gsap.timeline();
      // Let the old line fade before the new one comes.
      if (Number(gsap.getProperty(bubble, "opacity")) > 0 && bubble!.textContent)
        talk.to(bubble, { autoAlpha: 0, duration: still ? 0 : 0.16, ease: "sine.inOut" });
      talk.call(() => void (bubble!.textContent = text));
      if (still) {
        talk.set(bubble, { autoAlpha: 1 }).set(bubble, { autoAlpha: 0 }, "+=2.6");
        return;
      }
      talk
        .set(bubble, { scale: 0.8, y: 12, rotation: 3 })
        .to(bubble, { autoAlpha: 1, duration: 0.35, ease: "sine.inOut" })
        .to(bubble, { scale: 1, y: 0, rotation: 0, duration: 0.65, ease: "back.inOut(1.2)" }, "<")
        .to(
          bubble,
          { autoAlpha: 0, scale: 0.94, y: -6, duration: 0.4, ease: "sine.inOut" },
          "+=2.2",
        );
    }

    // Crouch, jump, land with a squash, wobble back into shape.
    function hop() {
      const height = box!.clientHeight * 0.12;
      const t = gsap.timeline();
      if (still) return t;
      return t
        .to(keen, { stretch: 0.88, duration: 0.09, ease: "power2.out" })
        .to(keen, { y: -height, stretch: 1.09, duration: 0.2, ease: "power2.out" })
        .to(keen, { y: 0, stretch: 1.04, duration: 0.17, ease: "power2.in" })
        .to(keen, { stretch: 0.87, duration: 0.07, ease: "power1.out" })
        .to(keen, { stretch: 1, duration: 0.8, ease: "elastic.out(1.1, 0.35)" });
    }

    function getUp() {
      wanted = true;
      if (!painter) return;
      sleepTimer.restart(true);
      glance.delay(1.4).restart(true);
      if (awake) return;
      awake = true;
      box!.dataset.pose = "awake";
      motion?.kill();
      const height = 1 - keen.up; // less than 1 if he was only halfway down
      const rise = still ? 0 : Math.max(0.3, WAKE_SECONDS * height);
      motion = gsap
        .timeline()
        .to(keen, { up: 1, y: 0, duration: rise, ease: "sine.inOut" })
        .to(keen, { gaze: 1, duration: still ? 0 : 0.5, ease: "power2.inOut" }, rise)
        .call(say, undefined, rise + 0.15);
      if (still) return;
      // One movement: he stretches as he rises and settles once he is up.
      motion
        .to(
          keen,
          { stretch: 1 + 0.05 * height, duration: rise * 0.6, ease: "sine.inOut" },
          rise * 0.4,
        )
        .to(keen, { stretch: 1, duration: 0.7, ease: "elastic.out(1, 0.55)" }, rise);
    }

    function lieDown() {
      awake = false;
      wanted = false;
      glance.pause();
      motion?.kill();
      // Look ahead again, then settle.
      motion = gsap
        .timeline({ onComplete: () => void (box!.dataset.pose = "asleep") })
        .to(keen, { gaze: 0, y: 0, stretch: 1, duration: still ? 0 : 0.5, ease: "power2.inOut" })
        .to(keen, {
          up: 0,
          duration: still ? 0 : SLEEP_SECONDS * keen.up,
          ease: "sine.inOut",
        });
    }

    function onMove(e: PointerEvent) {
      if (!zone.contains(e.target as Node)) return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.fresh = true;
      getUp();
    }

    function onClick() {
      if (!awake || keen.up < 1 || keen.y < -1) return; // not while he is in the air
      motion?.kill();
      motion = hop().to(keen, { gaze: 1, duration: 0.3, ease: "power2.inOut" }, 0);
      say();
    }

    box.addEventListener("click", onClick);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    gsap.ticker.add(render);
    return () => {
      closed = true;
      sizes.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      box.removeEventListener("click", onClick);
      gsap.ticker.remove(render);
      talk?.kill();
      glance.kill();
      motion?.kill();
      sleepTimer.kill();
      gsap.killTweensOf(keen);
      painter?.destroy();
    };
  }, [onRise]);

  return (
    <div
      ref={boxRef}
      className="keen-mascot"
      data-pose="asleep"
      role="img"
      aria-label="Keen the meerkat"
    >
      <canvas ref={canvasRef} className="keen-canvas" />
      <span ref={bubbleRef} className="keen-bubble" aria-hidden />
      <span className="keen-zzz">
        <span className="keen-z">z</span>
        <span className="keen-z keen-z2">z</span>
        <span className="keen-z keen-z3">Z</span>
      </span>
    </div>
  );
}
