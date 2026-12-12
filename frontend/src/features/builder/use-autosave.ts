"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, api } from "@/lib/api";
import type { DraftResponse, FormDefinition } from "@/lib/forms";

export function useAutosave(
  id: string,
  draft: FormDefinition,
  initial: DraftResponse,
  onSaved: (result: DraftResponse) => void,
) {
  const [savedJson, setSavedJson] = useState(() =>
    JSON.stringify(initial.draft),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const latest = useRef(draft);
  const acknowledged = useRef(JSON.stringify(initial.draft));
  const revision = useRef(initial.revision);
  const blocked = useRef<Error | null>(null);
  const inFlight = useRef<Promise<void> | null>(null);
  const mounted = useRef(true);
  const dirty = JSON.stringify(draft) !== savedJson;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const saveOne = useCallback(async () => {
    if (inFlight.current) return inFlight.current;
    if (blocked.current) throw blocked.current;
    const snapshot = structuredClone(latest.current);
    const sentJson = JSON.stringify(snapshot);
    if (sentJson === acknowledged.current) return;
    setSaving(true);
    const operation = (async () => {
      let response: DraftResponse;
      try {
        response = await api.save(id, revision.current, snapshot);
      } catch (original) {
        // A lost acknowledgement can look like a failed save. Recover only if
        // the server contains exactly the batch we sent, never by merging tabs.
        const recoverable =
          original instanceof ApiError &&
          (original.status === 0 ||
            original.status === 409 ||
            original.status >= 500);
        const remote = recoverable
          ? await api.draft(id).catch(() => null)
          : null;
        if (!remote || JSON.stringify(remote.draft) !== sentJson)
          throw original;
        response = remote;
      }
      revision.current = response.revision;
      acknowledged.current = JSON.stringify(response.draft);
      if (mounted.current) {
        setSavedJson(acknowledged.current);
        setError(null);
        onSaved(response);
      }
    })();
    inFlight.current = operation;
    try {
      await operation;
    } catch (failure) {
      const value =
        failure instanceof Error
          ? failure
          : new Error("Your changes couldn't be saved.");
      blocked.current = value;
      if (mounted.current) setError(value);
      throw value;
    } finally {
      inFlight.current = null;
      if (mounted.current) setSaving(false);
    }
  }, [id, onSaved]);

  const flush = useCallback(async () => {
    if (blocked.current) throw blocked.current;
    if (inFlight.current) await inFlight.current;
    while (JSON.stringify(latest.current) !== acknowledged.current)
      await saveOne();
    return revision.current;
  }, [saveOne]);

  useEffect(() => {
    latest.current = draft;
    if (JSON.stringify(draft) === acknowledged.current || blocked.current)
      return;
    const timer = setTimeout(() => {
      void flush().catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [draft, flush]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const retry = useCallback(async () => {
    blocked.current = null;
    setError(null);
    return flush();
  }, [flush]);
  return {
    dirty,
    saving,
    error,
    flush,
    retry,
    status: error ? "error" : saving ? "saving" : dirty ? "unsaved" : "saved",
  } as const;
}
