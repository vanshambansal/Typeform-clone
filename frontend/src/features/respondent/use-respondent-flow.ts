"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ApiError } from "@/lib/api";
import { nextQuestionIndex, questionPath } from "@/lib/branching";
import {
  validateAnswer,
  type Answers,
  type AnswerValue,
  type FormDefinition,
} from "@/lib/forms";

export function useRespondentFlow(
  definition: FormDefinition,
  onSubmit: (answers: Answers) => Promise<void>,
  selectionDelay: number,
  initialAnswers: Answers = {},
) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [direction, setDirection] = useState(1);
  const [phase, setPhase] = useState<
    "answering" | "submitting" | "uncertain" | "done"
  >("answering");
  const [submitError, setSubmitError] = useState("");
  const [transitioning, setTransitioning] = useState(false);
  const pendingAdvance = useRef<ReturnType<typeof setTimeout> | null>(null);
  const question = definition.questions[index];
  const path = questionPath(definition, answers);
  const last =
    nextQuestionIndex(definition, index, answers) >=
    definition.questions.length;
  const locked = phase !== "answering" || transitioning;

  useEffect(
    () => () => {
      if (pendingAdvance.current) clearTimeout(pendingAdvance.current);
    },
    [],
  );

  function navigate(next: number) {
    next =
      next > index
        ? nextQuestionIndex(definition, index, answers)
        : definition.questions.indexOf(
            path[Math.max(0, path.indexOf(question) - 1)],
          );
    if (
      locked ||
      next === index ||
      next < 0 ||
      next >= definition.questions.length
    )
      return;
    if (next > index) {
      const error = validateAnswer(question, answers[question.id]);
      if (error) {
        setErrors((current) => ({ ...current, [question.id]: error }));
        return;
      }
    }
    setDirection(next > index ? 1 : -1);
    setIndex(next);
    setTransitioning(true);
    setSubmitError("");
  }

  function answerChanged(value: AnswerValue) {
    setAnswers((current) => {
      const updated = { ...current, [question.id]: value };
      const visited = new Set(
        questionPath(definition, updated).map((item) => item.id),
      );
      return Object.fromEntries(
        Object.entries(updated).filter(([id]) => visited.has(id)),
      );
    });
    setErrors((current) => ({ ...current, [question.id]: "" }));
  }

  function commitSelection(value?: AnswerValue) {
    const next = nextQuestionIndex(definition, index, {
      ...answers,
      ...(value !== undefined ? { [question.id]: value } : {}),
    });
    if (locked || next >= definition.questions.length) return;
    if (pendingAdvance.current) clearTimeout(pendingAdvance.current);
    // Lock immediately so a quick OK/arrow press cannot skip a second question
    // while the selection-feedback delay is still running.
    setTransitioning(true);
    pendingAdvance.current = setTimeout(() => {
      setDirection(1);
      setIndex(next);
      pendingAdvance.current = null;
    }, selectionDelay);
  }

  async function submit() {
    if (phase === "submitting" || phase === "done" || transitioning) return;
    const invalid: Record<string, string> = {};
    for (const item of path) {
      const error = validateAnswer(item, answers[item.id]);
      if (error) invalid[item.id] = error;
    }
    if (Object.keys(invalid).length) {
      setErrors(invalid);
      setIndex(definition.questions.findIndex((item) => invalid[item.id]));
      return;
    }
    setPhase("submitting");
    setSubmitError("");
    try {
      const ids = new Set(path.map((item) => item.id));
      await onSubmit(
        Object.fromEntries(
          Object.entries(answers).filter(([id]) => ids.has(id)),
        ),
      );
      setPhase("done");
    } catch (error) {
      const apiError = error instanceof ApiError ? error : null;
      const fields = Object.fromEntries(
        (apiError?.fieldErrors ?? [])
          .filter((item) => item.question_id)
          .map((item) => [item.question_id!, item.message]),
      );
      const first = definition.questions.findIndex((item) => fields[item.id]);
      if (first >= 0) {
        setErrors(fields);
        setIndex(first);
      }
      setSubmitError(
        error instanceof Error
          ? error.message
          : "We couldn't send your response. Please try again.",
      );
      // A transport/server failure may already have committed. Freeze the same
      // answers/key for retry; definite validation failures can be corrected.
      setPhase(
        !apiError || apiError.status === 0 || apiError.status >= 500
          ? "uncertain"
          : "answering",
      );
    }
  }

  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing || locked || !question) return;
    const target = event.target as HTMLElement;
    if (target.closest('[role="combobox"], [role="listbox"], [role="option"]'))
      return;
    if (
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !["INPUT", "TEXTAREA"].includes(target.tagName)
    ) {
      const key = event.key.toLowerCase();
      let selection: AnswerValue | undefined;
      if (question.type === "yes_no" && ["y", "n"].includes(key))
        selection = key === "y";
      if (question.type === "multiple_choice" && /^[a-z]$/.test(key))
        selection = question.options[key.charCodeAt(0) - 97]?.id;
      if (selection !== undefined) {
        event.preventDefault();
        answerChanged(selection);
        commitSelection(selection);
        return;
      }
    }
    if (event.key === "Enter") {
      if (target.tagName === "TEXTAREA" && !event.ctrlKey && !event.metaKey)
        return;
      if (target.tagName === "BUTTON") return;
      event.preventDefault();
      if (last && (event.ctrlKey || event.metaKey)) void submit();
      else if (last) return;
      else navigate(index + 1);
    } else if (
      !["INPUT", "TEXTAREA"].includes(target.tagName) &&
      ["ArrowDown", "ArrowUp"].includes(event.key)
    ) {
      event.preventDefault();
      navigate(index + (event.key === "ArrowDown" ? 1 : -1));
    }
  }

  return {
    progressCurrent: path.indexOf(question) + 1,
    progressTotal: path.length,
    index,
    answers,
    errors,
    direction,
    phase,
    submitError,
    transitioning,
    question,
    last,
    locked,
    navigate,
    submit,
    keyboard,
    answerChanged,
    commitSelection,
    completeTransition: () => setTransitioning(false),
  };
}
