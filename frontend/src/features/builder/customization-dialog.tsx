"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { defaultConfig, type FormConfig, type Question } from "@/lib/forms";

export function CustomizationDialog({
  panel,
  config,
  question,
  questions,
  onConfig,
  onRules,
  onClose,
}: {
  panel: "design" | "ending" | "logic" | null;
  config?: FormConfig;
  question?: Question;
  questions: Question[];
  onConfig: (config: FormConfig) => void;
  onRules: (rules: NonNullable<Question["rules"]>) => void;
  onClose: () => void;
}) {
  const current = config ?? defaultConfig;
  const choices =
    question?.type === "yes_no"
      ? [
          { value: true, label: "Yes" },
          { value: false, label: "No" },
        ]
      : (question?.options.map((option) => ({
          value: option.id,
          label: option.label,
        })) ?? []);
  const later = questions.slice(
    questions.findIndex((item) => item.id === question?.id) + 1,
  );
  return (
    <Dialog
      open={panel !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="customization-dialog">
        <DialogHeader>
          <DialogTitle>
            {panel === "design"
              ? "Design your form"
              : panel === "ending"
                ? "Thank-you screen"
                : "Question logic"}
          </DialogTitle>
          <DialogDescription>
            Changes autosave to your draft. Publish to update your live form.
          </DialogDescription>
        </DialogHeader>
        {panel === "design" && (
          <>
            <div className="theme-presets">
              <Button
                variant="outline"
                onClick={() =>
                  onConfig({ ...current, theme: defaultConfig.theme })
                }
              >
                Classic
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  onConfig({
                    ...current,
                    theme: {
                      ...current.theme,
                      background: "#f2f5ed",
                      question: "#263f2e",
                      answer: "#386549",
                      button: "#386549",
                      button_text: "#ffffff",
                    },
                  })
                }
              >
                Botanical
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  onConfig({
                    ...current,
                    theme: {
                      ...current.theme,
                      background: "#211e26",
                      question: "#f1edf5",
                      answer: "#c9b9dc",
                      button: "#e1d0ef",
                      button_text: "#211e26",
                    },
                  })
                }
              >
                Midnight
              </Button>
            </div>
            {(
              [
                ["question", "Question"],
                ["answer", "Answer"],
                ["button", "Button"],
                ["button_text", "Button text"],
                ["background", "Background"],
              ] as const
            ).map(([key, label]) => (
              <label className="setting-row" key={key}>
                {label}
                <input
                  aria-label={`${label} color`}
                  type="color"
                  value={current.theme[key]}
                  onChange={(event) =>
                    onConfig({
                      ...current,
                      theme: { ...current.theme, [key]: event.target.value },
                    })
                  }
                />
              </label>
            ))}
            <label className="setting-row">
              Font
              <select
                aria-label="Form font"
                className="compact-select"
                value={current.theme.font}
                onChange={(event) =>
                  onConfig({
                    ...current,
                    theme: {
                      ...current.theme,
                      font: event.target.value as FormConfig["theme"]["font"],
                    },
                  })
                }
              >
                <option value="inter">Inter</option>
                <option value="system">System</option>
                <option value="serif">Serif</option>
              </select>
            </label>
          </>
        )}
        {panel === "ending" && (
          <>
            <label className="field-label">
              Title
              <input
                aria-label="Thank-you title"
                className="text-field"
                maxLength={200}
                value={current.ending.title}
                onChange={(event) =>
                  onConfig({
                    ...current,
                    ending: { ...current.ending, title: event.target.value },
                  })
                }
              />
            </label>
            <label className="field-label">
              Message
              <textarea
                aria-label="Thank-you message"
                className="text-field"
                maxLength={1000}
                rows={4}
                value={current.ending.message}
                onChange={(event) =>
                  onConfig({
                    ...current,
                    ending: { ...current.ending, message: event.target.value },
                  })
                }
              />
            </label>
          </>
        )}
        {panel === "logic" && (
          <>
            <p className="muted-note">
              Match an answer, then jump forward. Without a match, continue to
              the next question.
            </p>
            {!["yes_no", "multiple_choice", "dropdown"].includes(
              question?.type ?? "",
            ) && (
              <p>
                Logic is available for Yes/No, Multiple Choice and Dropdown
                questions.
              </p>
            )}
            {choices.map((choice) => (
              <label className="logic-rule" key={String(choice.value)}>
                <span>If {choice.label}</span>
                <select
                  aria-label={`After ${choice.label}`}
                  className="text-field"
                  value={
                    question?.rules?.find((rule) => rule.value === choice.value)
                      ?.target ?? ""
                  }
                  onChange={(event) =>
                    onRules([
                      ...(question?.rules ?? []).filter(
                        (rule) => rule.value !== choice.value,
                      ),
                      ...(event.target.value
                        ? [{ value: choice.value, target: event.target.value }]
                        : []),
                    ])
                  }
                >
                  <option value="">Next question</option>
                  {later.map((item) => (
                    <option key={item.id} value={item.id}>
                      {questions.indexOf(item) + 1}.{" "}
                      {item.title || "Untitled question"}
                    </option>
                  ))}
                  <option value="end">Thank-you screen</option>
                </select>
              </label>
            ))}
          </>
        )}
        <Button onClick={onClose}>Done</Button>
      </DialogContent>
    </Dialog>
  );
}
