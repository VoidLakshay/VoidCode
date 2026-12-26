"use client";

import { toggleTheme } from "@/components/theme";

// Based on "Skiper 26" from Skiper UI by @gurvinder-singh02 (https://gxuri.me), used under its free
// licence, which asks for this credit. Original concept: https://github.com/rudrodip/theme-toggle-effect
export default function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Switch between light and dark"
      title="Switch theme"
      className="theme-toggle size-8 shrink-0 rounded-full bg-black transition-transform duration-300 active:scale-90"
    >
      <svg viewBox="0 0 240 240" fill="none" aria-hidden>
        <g>
          <path
            d="M120 67.5C149.25 67.5 172.5 90.75 172.5 120C172.5 149.25 149.25 172.5 120 172.5"
            fill="white"
          />
          <path
            d="M120 67.5C90.75 67.5 67.5 90.75 67.5 120C67.5 149.25 90.75 172.5 120 172.5"
            fill="black"
          />
        </g>
        <path
          d="M120 3.75C55.5 3.75 3.75 55.5 3.75 120C3.75 184.5 55.5 236.25 120 236.25C184.5 236.25 236.25 184.5 236.25 120C236.25 55.5 184.5 3.75 120 3.75ZM120 214.5V172.5C90.75 172.5 67.5 149.25 67.5 120C67.5 90.75 90.75 67.5 120 67.5V25.5C172.5 25.5 214.5 67.5 214.5 120C214.5 172.5 172.5 214.5 120 214.5Z"
          fill="white"
        />
      </svg>
    </button>
  );
}
