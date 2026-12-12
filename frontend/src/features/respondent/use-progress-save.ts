"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { Answers } from "@/lib/forms";

export function useProgressSave(
  slug: string,
  versionId: string,
  sessionId: string,
) {
  const latest = useRef<Answers>({});
  const acknowledged = useRef("");
  const inFlight = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  const [status, setStatus] = useState("Valid answers save as you go");
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const save = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      while (
        mounted.current &&
        JSON.stringify(latest.current) !== acknowledged.current
      ) {
        const snapshot = structuredClone(latest.current);
        await api.saveProgress(slug, versionId, sessionId, snapshot);
        acknowledged.current = JSON.stringify(snapshot);
      }
      if (mounted.current) setStatus("Progress saved in this browser session");
    } catch {
      if (mounted.current)
        setStatus("Progress couldn't be saved. You can still submit.");
    } finally {
      inFlight.current = false;
    }
  }, [slug, versionId, sessionId]);
  const changed = useCallback(
    (answers: Answers) => {
      latest.current = answers;
      if (!Object.keys(answers).length) return;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void save(), 650);
    },
    [save],
  );
  return { changed, status };
}
