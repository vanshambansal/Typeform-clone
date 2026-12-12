"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, api } from "@/lib/api";
import type { DraftResponse, FormDefinition } from "@/lib/forms";
import { defaultConfig } from "@/lib/forms";

function serialize(draft: FormDefinition): string {
  // Optional defaults and object-key order are not edits. Compare canonical
  // JSON so server-added defaults cannot cause an endless save loop.
  return JSON.stringify(
    {
      ...draft,
      config: draft.config ?? defaultConfig,
      questions: draft.questions.map((question) => ({
        ...question,
        rules: question.rules ?? [],
      })),
    },
    (_key, value) =>
      value && typeof value === "object" && !Array.isArray(value)
        ? Object.fromEntries(
            Object.keys(value)
              .sort()
              .map((key) => [key, value[key]]),
          )
        : value,
  );
}

export function useAutosave(
  id: string,
  draft: FormDefinition,
  initial: DraftResponse,
  onSaved: (result: DraftResponse) => void,
) {
  const [savedJson, setSavedJson] = useState(() => serialize(initial.draft));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const latest = useRef(draft);
  const acknowledged = useRef(serialize(initial.draft));
  const revision = useRef(initial.revision);
  const blocked = useRef<Error | null>(null);
  const inFlight = useRef<Promise<void> | null>(null);
  const mounted = useRef(true);
  const dirty = serialize(draft) !== savedJson;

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
    const sentJson = serialize(snapshot);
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
        if (!remote || serialize(remote.draft) !== sentJson) throw original;
        response = remote;
      }
      revision.current = response.revision;
      acknowledged.current = serialize(response.draft);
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
    while (serialize(latest.current) !== acknowledged.current) await saveOne();
    return revision.current;
  }, [saveOne]);

  useEffect(() => {
    latest.current = draft;
    if (serialize(draft) === acknowledged.current || blocked.current) return;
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
