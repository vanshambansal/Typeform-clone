"use client";

import { SunMoon } from "lucide-react";
import { useEffect } from "react";

export function AppearanceToggle() {
  useEffect(() => {
    try {
      document.documentElement.dataset.theme =
        localStorage.getItem("creator-appearance") ??
        (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    } catch {
      /* System styling remains available when storage is blocked. */
    }
  }, []);
  return (
    <button
      className="icon-button"
      aria-label="Toggle dark mode"
      title="Toggle light or dark appearance"
      onClick={() => {
        const next =
          document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem("creator-appearance", next);
        } catch {
          /* Optional preference storage. */
        }
      }}
    >
      <SunMoon size={18} />
    </button>
  );
}
