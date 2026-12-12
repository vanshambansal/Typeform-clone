"use client";

import { useEffect } from "react";

export function useCreatorAppearance() {
  useEffect(() => {
    try {
      document.documentElement.dataset.theme =
        localStorage.getItem("creator-appearance") ?? "light";
    } catch {
      document.documentElement.dataset.theme = "light";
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
