"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { QuestionInput } from "@/components/questions/question-input";
import type { Question, FormDefinition } from "@/lib/forms";
import { formTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function QuestionCanvas({
  question,
  definition,
  index,
  onChange,
  disabled,
  mobile,
  invalid,
}: {
  question: Question;
  definition: FormDefinition;
  index: number;
  onChange: (changes: Partial<Question>) => void;
  disabled: boolean;
  mobile: boolean;
  invalid: boolean;
}) {
  function moveOption(index: number, delta: number) {
    const options = [...question.options];
    options.splice(index + delta, 0, options.splice(index, 1)[0]);
    onChange({ options });
  }
  return (
    <div
      style={formTheme(definition)}
      className={cn(
        "builder-canvas",
        mobile && "mobile-canvas",
        invalid && "canvas-invalid",
      )}
    >
      <div className="canvas-content">
        <span className="canvas-question-number">{index + 1}</span>
        <textarea
          aria-label="Question text"
          className="canvas-title"
          placeholder="Your question here."
          value={question.title}
          onChange={(event) => onChange({ title: event.target.value })}
          disabled={disabled}
          maxLength={1000}
          rows={1}
        />
        <textarea
          aria-label="Description"
          className="canvas-description"
          placeholder="Description (optional)"
          value={question.description}
          onChange={(event) => onChange({ description: event.target.value })}
          disabled={disabled}
          maxLength={5000}
          rows={1}
        />
        <div className="canvas-answer">
          {question.type === "multiple_choice" ||
          question.type === "dropdown" ? (
            <div className="canvas-options">
              {question.options.map((option, optionIndex) => (
                <div className="canvas-option" key={option.id}>
                  <span className="choice-letter">
                    {String.fromCharCode(65 + optionIndex)}
                  </span>
                  <input
                    aria-label={`Choice ${optionIndex + 1}`}
                    placeholder={`Choice ${optionIndex + 1}`}
                    value={option.label}
                    maxLength={500}
                    disabled={disabled}
                    onChange={(event) =>
                      onChange({
                        options: question.options.map((item) =>
                          item.id === option.id
                            ? { ...item, label: event.target.value }
                            : item,
                        ),
                      })
                    }
                  />
                  <div className="canvas-option-actions">
                    <button
                      aria-label={`Move choice ${optionIndex + 1} up`}
                      disabled={disabled || optionIndex === 0}
                      onClick={() => moveOption(optionIndex, -1)}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      aria-label={`Move choice ${optionIndex + 1} down`}
                      disabled={
                        disabled || optionIndex === question.options.length - 1
                      }
                      onClick={() => moveOption(optionIndex, 1)}
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      aria-label={`Delete choice ${optionIndex + 1}`}
                      disabled={disabled}
                      onClick={() =>
                        onChange({
                          options: question.options.filter(
                            (item) => item.id !== option.id,
                          ),
                        })
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
              <button
                className="add-choice"
                disabled={disabled || question.options.length >= 50}
                onClick={() =>
                  onChange({
                    options: [
                      ...question.options,
                      { id: crypto.randomUUID(), label: "" },
                    ],
                  })
                }
              >
                <Plus size={15} /> Add choice
              </button>
            </div>
          ) : (
            <QuestionInput
              key={`${question.id}-${question.type}`}
              question={question}
              value={undefined}
              onChange={() => {}}
              disabled
            />
          )}
        </div>
        <div className="canvas-footer-note">
          {question.required ? "Required question" : "Optional question"}
          <span>Preview your form to try it out</span>
        </div>
      </div>
    </div>
  );
}
