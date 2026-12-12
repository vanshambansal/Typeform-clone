"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCheck,
  LoaderCircle,
} from "lucide-react";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { PoweredBy } from "@/components/brand";
import { QuestionInput } from "@/components/questions/question-input";
import { type Answers, type FormDefinition } from "@/lib/forms";
import { cn } from "@/lib/utils";
import { useRespondentFlow } from "./use-respondent-flow";

interface Props {
  definition: FormDefinition;
  preview?: boolean;
  onSubmit: (answers: Answers) => Promise<void>;
}

export function FormRunner({ definition, preview = false, onSubmit }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const {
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
    completeTransition,
  } = useRespondentFlow(definition, onSubmit, reducedMotion ? 0 : 180);
  function focusAnswer() {
    requestAnimationFrame(() =>
      stage.current
        ?.querySelector<HTMLElement>("[data-answer-input]")
        ?.focus({ preventScroll: true }),
    );
  }
  useEffect(() => {
    const timer = setTimeout(
      () =>
        stage.current
          ?.querySelector<HTMLElement>("[data-answer-input]")
          ?.focus({ preventScroll: true }),
      0,
    );
    return () => clearTimeout(timer);
  }, []);

  if (phase === "done")
    return (
      <div className="respondent-screen thank-you" data-testid="thank-you">
        <div className="thank-you-mark">
          <CheckCheck size={32} />
        </div>
        <h1>Thanks for your time.</h1>
        <p>
          {preview
            ? "This was a preview. No response was recorded."
            : "Your response has been sent. You’ve made a difference."}
        </p>
        {!preview && (
          <Link className="respondent-button" href="/">
            Create your own typeform <ArrowRight size={18} />
          </Link>
        )}
        <PoweredBy />
      </div>
    );
  if (!question)
    return (
      <div className="respondent-screen thank-you">
        <h1>Your next great question starts here.</h1>
        <p>Add a question to preview your form.</p>
      </div>
    );

  return (
    <div
      className={cn("respondent-screen", preview && "is-preview")}
      onKeyDown={keyboard}
      tabIndex={-1}
    >
      <div
        className="form-progress-track"
        role="progressbar"
        aria-label="Form progress"
        aria-valuenow={index + 1}
        aria-valuemin={0}
        aria-valuemax={definition.questions.length}
      >
        <span
          style={{
            width: `${((index + 1) / definition.questions.length) * 100}%`,
          }}
        />
      </div>
      <main className="respondent-main" ref={stage}>
        <AnimatePresence initial={false} mode="wait" custom={direction}>
          <motion.section
            key={question.id}
            custom={direction}
            initial="enter"
            animate="center"
            exit="exit"
            variants={{
              enter: (move: number) => ({
                opacity: 0,
                y: reducedMotion ? 0 : move * 38,
              }),
              center: { opacity: 1, y: 0 },
              exit: (move: number) => ({
                opacity: 0,
                y: reducedMotion ? 0 : move * -38,
              }),
            }}
            transition={{ duration: reducedMotion ? 0 : 0.2 }}
            onAnimationComplete={(animation) => {
              if (animation === "center") {
                completeTransition();
                focusAnswer();
              }
            }}
            className="question-stage"
          >
            <div className="question-number">
              {index + 1}
              <ArrowRight size={15} />
            </div>
            <h1 id="question-title">
              {question.title || "Your question goes here"}
              {question.required && <span className="required-star">*</span>}
            </h1>
            {question.description && (
              <p className="question-description">{question.description}</p>
            )}
            <div className="question-answer">
              <QuestionInput
                key={question.id}
                question={question}
                value={answers[question.id]}
                disabled={locked}
                invalid={Boolean(errors[question.id])}
                onChange={answerChanged}
                onCommit={!last ? commitSelection : undefined}
              />
            </div>
            {errors[question.id] && (
              <p className="answer-error" role="alert">
                {errors[question.id]}
              </p>
            )}
            {submitError && (
              <p className="answer-error" role="alert">
                {submitError}
              </p>
            )}
            <div className="question-next">
              <button
                className="respondent-button"
                disabled={phase === "submitting" || transitioning}
                onClick={() =>
                  last || phase === "uncertain"
                    ? void submit()
                    : navigate(index + 1)
                }
              >
                {phase === "submitting" ? (
                  <>
                    <LoaderCircle className="animate-spin" size={18} /> Sending…
                  </>
                ) : phase === "uncertain" ? (
                  "Retry submission"
                ) : last ? (
                  <>
                    Submit <Check size={19} />
                  </>
                ) : (
                  <>
                    OK <Check size={19} />
                  </>
                )}
              </button>
              {phase === "answering" && (
                <span className="enter-hint">
                  press{" "}
                  <strong>
                    {question.type === "long_text" ? "Ctrl + Enter" : "Enter ↵"}
                  </strong>
                </span>
              )}
            </div>
          </motion.section>
        </AnimatePresence>
      </main>
      <footer className="respondent-footer">
        <span className="question-counter">
          {index + 1} of {definition.questions.length}
        </span>
        <PoweredBy />
        <div className="respondent-navigation">
          <button
            aria-label="Previous question"
            disabled={index === 0 || locked}
            onClick={() => navigate(index - 1)}
          >
            <ArrowUp size={19} />
          </button>
          <button
            aria-label="Next question"
            disabled={last || locked}
            onClick={() => navigate(index + 1)}
          >
            <ArrowDown size={19} />
          </button>
        </div>
      </footer>
    </div>
  );
}
