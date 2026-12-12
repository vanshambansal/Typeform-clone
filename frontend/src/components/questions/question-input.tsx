"use client";

import { Check, Star } from "lucide-react";
import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AnswerValue, Question } from "@/lib/forms";
import { cn } from "@/lib/utils";
import { FileInput } from "./file-input";

interface Props {
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue) => void;
  disabled?: boolean;
  onCommit?: (value: AnswerValue) => void;
  invalid?: boolean;
}

function NumberInput({ question, value, onChange, disabled, invalid }: Props) {
  const [text, setText] = useState(
    value === null || value === undefined ? "" : String(value),
  );
  return (
    <input
      data-answer-input
      aria-label="Your answer"
      aria-invalid={invalid}
      aria-required={question.required}
      className="answer-text"
      type="number"
      step="any"
      inputMode="decimal"
      value={text}
      placeholder={question.settings.placeholder ?? "Type your answer here..."}
      disabled={disabled}
      onChange={(event) => {
        setText(event.target.value);
        onChange(event.target.value === "" ? null : event.target.valueAsNumber);
      }}
    />
  );
}

export function QuestionInput({
  question,
  value,
  onChange,
  disabled,
  onCommit,
  invalid,
}: Props) {
  if (question.type === "file_upload")
    return <FileInput value={value} disabled={disabled} onChange={onChange} />;
  const select = (next: AnswerValue) => {
    onChange(next);
    onCommit?.(next);
  };
  if (question.type === "number")
    return (
      <NumberInput
        question={question}
        value={value}
        onChange={onChange}
        disabled={disabled}
        invalid={invalid}
      />
    );
  if (question.type === "short_text" || question.type === "email")
    return (
      <input
        data-answer-input
        aria-label="Your answer"
        aria-invalid={invalid}
        aria-required={question.required}
        autoComplete={question.type === "email" ? "email" : "off"}
        type={question.type === "email" ? "email" : "text"}
        className="answer-text"
        value={typeof value === "string" ? value : ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder={
          question.settings.placeholder ?? "Type your answer here..."
        }
        disabled={disabled}
        maxLength={question.settings.max_length ?? 1000}
      />
    );
  if (question.type === "long_text")
    return (
      <>
        <textarea
          data-answer-input
          aria-label="Your answer"
          aria-invalid={invalid}
          aria-required={question.required}
          className="answer-text answer-long"
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
          placeholder={
            question.settings.placeholder ?? "Type your answer here..."
          }
          disabled={disabled}
          maxLength={question.settings.max_length ?? 10000}
          rows={3}
        />
        <span className="answer-hint">
          Enter for a new line. Ctrl/Cmd + Enter to continue.
        </span>
      </>
    );
  if (question.type === "dropdown")
    return (
      <Select
        value={typeof value === "string" ? value : ""}
        onValueChange={(next) => select(next)}
        disabled={disabled}
      >
        <SelectTrigger
          data-answer-input
          aria-label="Choose an answer"
          aria-invalid={invalid}
          aria-required={question.required}
          className="answer-dropdown"
        >
          <SelectValue placeholder="Type or select an option" />
        </SelectTrigger>
        <SelectContent position="popper">
          {question.options
            .filter((option) => option.label.trim())
            .map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.label}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
    );
  if (question.type === "rating")
    return (
      <div className="rating-options" role="group" aria-label="Rating">
        {Array.from(
          { length: question.settings.steps ?? 5 },
          (_, index) => index + 1,
        ).map((rating) => (
          <button
            data-answer-input={rating === 1 ? "true" : undefined}
            type="button"
            key={rating}
            aria-label={`${rating} ${rating === 1 ? "star" : "stars"}`}
            aria-pressed={value === rating}
            disabled={disabled}
            onClick={() => select(rating)}
            className={cn(
              "rating-option",
              typeof value === "number" && rating <= value && "is-selected",
            )}
          >
            <Star strokeWidth={1.4} />
            <span>{rating}</span>
          </button>
        ))}
      </div>
    );
  const choices =
    question.type === "yes_no"
      ? [
          { id: "yes", label: "Yes", value: true },
          { id: "no", label: "No", value: false },
        ]
      : question.options.map((option) => ({ ...option, value: option.id }));
  return (
    <div className="answer-choices" role="group" aria-label="Choose an answer">
      {choices.map((choice, index) => (
        <button
          data-answer-input={index === 0 ? "true" : undefined}
          type="button"
          key={choice.id}
          disabled={disabled}
          aria-pressed={value === choice.value}
          onClick={() => select(choice.value)}
          className={cn(
            "answer-choice",
            value === choice.value && "is-selected",
          )}
        >
          <span className="choice-letter">
            {question.type === "yes_no"
              ? index === 0
                ? "Y"
                : "N"
              : String.fromCharCode(65 + index)}
          </span>
          <span>{choice.label || `Choice ${index + 1}`}</span>
          {value === choice.value && (
            <Check size={18} className="choice-check" />
          )}
        </button>
      ))}
    </div>
  );
}
