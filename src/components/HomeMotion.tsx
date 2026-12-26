"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect } from "react";

// Motion for the home page: Lenis scrolling on GSAP's clock, and blocks marked data-reveal that
// rise in as they scroll into view.
// Home page only: the workspace has its own scrolling panels and editor.
export default function HomeMotion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({ lerp: 0.22 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);

    const motion = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((group) => {
        // Already on screen: hiding it now to bring it back would only flicker.
        if (group.getBoundingClientRect().top < window.innerHeight) return;
        gsap.from(group.children, {
          y: 40,
          scale: 0.96,
          autoAlpha: 0,
          duration: 0.8,
          ease: "power3.out",
          stagger: 0.09,
          scrollTrigger: { trigger: group, start: "top 88%", once: true },
        });
      });
    });

    return () => {
      motion.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return null;
}
