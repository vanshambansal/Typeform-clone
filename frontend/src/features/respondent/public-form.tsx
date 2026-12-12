"use client";

import { useEffect, useRef, useState } from "react";
import { ErrorState, LoadingState } from "@/components/brand";
import { api } from "@/lib/api";
import type { Answers, PublishedForm } from "@/lib/forms";
import { FormRunner } from "./form-runner";

export function PublicForm({ slug }: { slug: string }) {
  const [form, setForm] = useState<PublishedForm | null>(null);
  const [error, setError] = useState("");
  const requestKey = useRef<string | null>(null);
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
  async function submit(answers: Answers) {
    if (!form) return;
    requestKey.current ??= crypto.randomUUID();
    await api.submit(slug, {
      version_id: form.version_id,
      request_key: requestKey.current,
      answers: Object.entries(answers).map(([question_id, value]) => ({
        question_id,
        value,
      })),
    });
  }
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
  return <FormRunner definition={form.definition} onSubmit={submit} />;
}
