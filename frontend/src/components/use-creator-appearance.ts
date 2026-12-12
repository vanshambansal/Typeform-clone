"use client";

import { useEffect } from "react";

export function useCreatorAppearance() {
  useEffect(() => {
    try {
      document.documentElement.dataset.theme =
        localStorage.getItem("creator-appearance") ??
        (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    } catch {
      /* System styling remains available when storage is blocked. */
    }
  }, []);
  return () => {
    const next =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("creator-appearance", next);
    } catch {
      /* Optional preference storage. */
    }
  };
}
