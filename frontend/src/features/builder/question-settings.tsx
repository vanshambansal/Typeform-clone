"use client";

import { CircleHelp, Plus, Settings2, Video } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TypeIcon } from "@/components/questions/type-icon";
import {
  questionTypes,
  typeDetails,
  type Question,
  type QuestionType,
} from "@/lib/forms";

export function QuestionSettings({
  question,
  onChange,
  onTypeChange,
  disabled,
  onLogic,
}: {
  question: Question;
  onChange: (changes: Partial<Question>) => void;
  onTypeChange: (type: QuestionType) => void;
  disabled: boolean;
  onLogic: () => void;
}) {
  const textQuestion = ["short_text", "long_text"].includes(question.type);
  const placeholderQuestion = [
    "short_text",
    "long_text",
    "email",
    "number",
  ].includes(question.type);
  function setting(
    key: "max_length" | "placeholder",
    value: number | string | undefined,
  ) {
    const settings = { ...question.settings };
    if (value === undefined) delete settings[key];
    else Object.assign(settings, { [key]: value });
    onChange({ settings });
  }
  return (
    <aside className="question-settings">
      <section className="settings-panel">
        <h2>
          Question <CircleHelp size={13} />
        </h2>
        <div className="question-format">
          <button className="is-active">
            <TypeIcon type="short_text" badge={false} size={17} /> Text
          </button>
          <button onClick={() => toast.info("Video questions are coming soon")}>
            <Video size={17} /> Video
          </button>
        </div>
      </section>
      <section className="settings-panel settings-answer creator-scroll">
        <h2>Answer</h2>
        <Select
          value={question.type}
          onValueChange={(type) => onTypeChange(type as QuestionType)}
          disabled={disabled}
        >
          <SelectTrigger
            aria-label="Question type"
            className="settings-type-select"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {questionTypes.map((type) => (
              <SelectItem key={type} value={type}>
                <TypeIcon type={type} size={14} />
                {typeDetails[type].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="settings-divider" />
        <div className="contact-sync-settings">
          <div>
            <strong>
              Sync to contacts <CircleHelp size={12} />
            </strong>
            <button
              className="icon-button"
              aria-label="Contact sync settings"
              title="Contact syncing is coming soon"
              onClick={() => toast.info("Contact syncing is coming soon")}
            >
              <Settings2 size={16} />
            </button>
          </div>
          <label>
            Question mapped to:
            <select
              aria-label="Question mapped to"
              className="text-field"
              value=""
              onChange={() => {}}
              onClick={() => toast.info("Contact syncing is coming soon")}
            >
              <option value="">Select property</option>
            </select>
          </label>
        </div>
        <div className="settings-divider" />
        <label className="setting-row" htmlFor="required-question">
          Required
          <Switch
            id="required-question"
            aria-label="Required"
            checked={question.required}
            onCheckedChange={(required) => onChange({ required })}
            disabled={disabled}
          />
        </label>
        {textQuestion && (
          <>
            <label className="setting-row" htmlFor="max-characters">
              Max characters
              <Switch
                id="max-characters"
                aria-label="Max characters"
                checked={question.settings.max_length !== undefined}
                disabled={disabled}
                onCheckedChange={(checked) =>
                  setting(
                    "max_length",
                    checked
                      ? question.type === "long_text"
                        ? 10000
                        : 1000
                      : undefined,
                  )
                }
              />
            </label>
            {question.settings.max_length !== undefined && (
              <input
                className="text-field settings-number"
                aria-label="Maximum characters"
                type="number"
                min={1}
                max={question.type === "long_text" ? 10000 : 1000}
                value={question.settings.max_length}
                disabled={disabled}
                onChange={(event) =>
                  setting(
                    "max_length",
                    Math.min(
                      question.type === "long_text" ? 10000 : 1000,
                      Math.max(1, Number(event.target.value) || 1),
                    ),
                  )
                }
              />
            )}
            <ComingSoonSetting
              label="Answer validation"
              description="Regular expression validation is coming soon"
            />
          </>
        )}
        {placeholderQuestion && (
          <>
            <label className="setting-row" htmlFor="custom-placeholder">
              <span>
                Custom placeholder text <CircleHelp size={12} />
              </span>
              <Switch
                id="custom-placeholder"
                aria-label="Custom placeholder text"
                checked={question.settings.placeholder !== undefined}
                disabled={disabled}
                onCheckedChange={(checked) =>
                  setting(
                    "placeholder",
                    checked ? "Type your answer here..." : undefined,
                  )
                }
              />
            </label>
            {question.settings.placeholder !== undefined && (
              <input
                aria-label="Placeholder text"
                className="text-field"
                maxLength={200}
                value={question.settings.placeholder}
                disabled={disabled}
                onChange={(event) => setting("placeholder", event.target.value)}
              />
            )}
            <ComingSoonSetting
              label="Autofill answer"
              description="Autofill from other sources is coming soon"
            />
          </>
        )}
        {question.type === "rating" && (
          <label className="setting-row">
            Steps
            <select
              aria-label="Rating steps"
              className="compact-select"
              value={question.settings.steps ?? 5}
              disabled={disabled}
              onChange={(event) =>
                onChange({ settings: { steps: Number(event.target.value) } })
              }
            >
              {Array.from({ length: 8 }, (_, index) => index + 3).map(
                (value) => (
                  <option key={value}>{value}</option>
                ),
              )}
            </select>
          </label>
        )}
        <div className="settings-divider" />
        <button
          className="setting-row setting-placeholder"
          onClick={() => toast.info("Media is coming soon")}
        >
          Image or video{" "}
          <span className="settings-add">
            <Plus size={20} />
          </span>
        </button>
      </section>
      <section className="settings-panel settings-logic">
        <button className="setting-row" onClick={onLogic}>
          Logic {question.rules?.length ? `(${question.rules.length})` : ""}{" "}
          <Plus size={19} />
        </button>
      </section>
      <section className="settings-panel comments-placeholder">
        <button
          className="setting-row"
          onClick={() => toast.info("Team comments are coming soon")}
        >
          Comments{" "}
          <span className="feature-badge" aria-hidden="true">
            ◇
          </span>
        </button>
      </section>
    </aside>
  );
}

function ComingSoonSetting({
  label,
  description,
}: {
  label: string;
  description: string;
}) {
  const id = `setting-${label.toLowerCase().replaceAll(" ", "-")}`;
  return (
    <label className="setting-row" htmlFor={id} title={description}>
      <span>
        {label} <CircleHelp size={12} />
      </span>
      <Switch
        id={id}
        aria-label={label}
        checked={false}
        onCheckedChange={() => toast.info(description)}
      />
    </label>
  );
}
