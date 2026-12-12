"use client";
import { useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("workspace-view-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("workspace-view-change", callback);
    window.removeEventListener("storage", callback);
  };
}
function readView(): "list" | "grid" {
  try {
    return localStorage.getItem("workspace-view") === "grid" ? "grid" : "list";
  } catch {
    return "list";
  }
}
export function useWorkspaceView() {
  const view = useSyncExternalStore(subscribe, readView, () => "list" as const);
  function changeView(next: "list" | "grid") {
    try {
      localStorage.setItem("workspace-view", next);
    } catch {
      /* Optional preference. */
    }
    window.dispatchEvent(new Event("workspace-view-change"));
  }
  return { view, changeView };
}
