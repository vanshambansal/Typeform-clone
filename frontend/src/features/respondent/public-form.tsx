"use client";

import { useEffect, useRef, useState } from "react";
import { ErrorState, LoadingState } from "@/components/brand";
import { api } from "@/lib/api";
import type { Answers, PublishedForm } from "@/lib/forms";
import { FormRunner } from "./form-runner";
import { useProgressSave } from "./use-progress-save";

export function PublicForm({ slug }: { slug: string }) {
  const [form, setForm] = useState<PublishedForm | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api
      .publicForm(slug, controller.signal)
      .then(setForm)
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => controller.abort();
  }, [slug]);
  if (error)
    return (
      <div className="unavailable-form">
        <ErrorState message={error} retry={() => location.reload()} />
      </div>
    );
  if (!form)
    return (
      <div className="unavailable-form">
        <LoadingState label="Opening your form…" />
      </div>
    );
  return <ConnectedForm key={form.version_id} slug={slug} form={form} />;
}

function ConnectedForm({ slug, form }: { slug: string; form: PublishedForm }) {
  const storageKey = `typeform-response:${slug}:${form.version_id}`;
  const [sessionId, setSessionId] = useState(() => {
    try {
      return sessionStorage.getItem(storageKey) ?? crypto.randomUUID();
    } catch {
      return crypto.randomUUID();
    }
  });
  const [initial, setInitial] = useState<Answers | null>(null);
  const requestKey = useRef<string | null>(null);
  const progress = useProgressSave(slug, form.version_id, sessionId);
  useEffect(() => {
    let active = true;
    api
      .progress(slug, sessionId)
      .then((result) => {
        if (!active) return;
        if (result.completed || result.version_id !== form.version_id) {
          setSessionId(crypto.randomUUID());
          setInitial({});
        } else
          setInitial(
            Object.fromEntries(
              result.answers.map((answer) => [
                answer.question_id,
                answer.value,
              ]),
            ),
          );
      })
      .catch(() => {
        if (active) setInitial({});
      });
    try {
      sessionStorage.setItem(storageKey, sessionId);
    } catch {
      /* Progress still works without browser storage. */
    }
    return () => {
      active = false;
    };
  }, [slug, sessionId, storageKey, form.version_id]);
  async function submit(answers: Answers) {
    requestKey.current ??= crypto.randomUUID();
    await api.submit(slug, {
      version_id: form.version_id,
      request_key: requestKey.current,
      session_id: sessionId,
      answers: Object.entries(answers).map(([question_id, value]) => ({
        question_id,
        value,
      })),
    });
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      /* Optional storage. */
    }
  }
  if (initial === null)
    return <LoadingState label="Checking saved progress…" />;
  return (
    <FormRunner
      definition={form.definition}
      initialAnswers={initial}
      onAnswersChange={progress.changed}
      progressStatus={progress.status}
      onSubmit={submit}
    />
  );
}
