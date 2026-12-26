"use client";

import { useSyncExternalStore } from "react";

// The theme lives on <html data-theme="light">; no attribute means dark, the default.
// layout.tsx restores the saved choice before the first paint.
export type Theme = "dark" | "light";

const root = () => document.documentElement;
const read = (): Theme => (root().dataset.theme === "light" ? "light" : "dark");

function subscribe(changed: () => void) {
  const observer = new MutationObserver(changed);
  observer.observe(root(), { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, read, () => "dark");
}

export function toggleTheme() {
  const next: Theme = read() === "light" ? "dark" : "light";
  const apply = () => {
    if (next === "light") root().dataset.theme = "light";
    else delete root().dataset.theme;
  };
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Storage is blocked: the choice just lasts until the page is reloaded.
  }

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !document.startViewTransition) return apply();
  // The new theme wipes in from the bottom; see "Theme switch" in globals.css.
  root().classList.add("theme-switching");
  document
    .startViewTransition(apply)
    .finished.finally(() => root().classList.remove("theme-switching"));
}
