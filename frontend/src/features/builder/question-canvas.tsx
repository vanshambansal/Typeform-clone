"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { QuestionInput } from "@/components/questions/question-input";
import type { Question, FormDefinition } from "@/lib/forms";
import { formTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { QuestionOptions } from "./question-options";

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
  const viewport = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const baseWidth = mobile ? 390 : 1024;
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={viewport}
      style={
        {
          ...formTheme(definition),
          "--canvas-scale": width ? width / baseWidth : 1,
          "--canvas-base-width": `${baseWidth}px`,
          "--canvas-base-height": mobile ? "750px" : "576px",
        } as CSSProperties
      }
      className={cn(
        "builder-canvas",
        mobile && "mobile-canvas",
        invalid && "canvas-invalid",
      )}
    >
      <div className="canvas-stage">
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
              <QuestionOptions
                question={question}
                disabled={disabled}
                onChange={onChange}
              />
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
        </div>
      </div>
    </div>
  );
}
