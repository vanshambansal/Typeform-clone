"use client";

import { CircleHelp, ImagePlus, List, Plus, Type, Video } from "lucide-react";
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
  return (
    <aside className="question-settings">
      <section className="settings-panel">
        <h2>
          Question <CircleHelp size={13} />
        </h2>
        <div className="question-format">
          <button className="is-active">
            <Type size={17} /> Text
          </button>
          <button onClick={() => toast.info("Video questions are coming soon")}>
            <Video size={17} /> Video
          </button>
        </div>
      </section>
      <section className="settings-panel settings-answer">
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
        <div className="setting-note">
          <List size={15} />
          <p>
            {typeDetails[question.type].description}.{" "}
            {question.type === "multiple_choice" || question.type === "dropdown"
              ? "Edit choices directly in the canvas."
              : "Add helpful context with a description."}
          </p>
        </div>
        <div className="settings-divider" />
        <button
          className="setting-row setting-placeholder"
          onClick={() => toast.info("Media is coming soon")}
        >
          Image or video <ImagePlus size={18} />
        </button>
      </section>
      <section className="settings-panel">
        <button className="setting-row" onClick={onLogic}>
          Logic {question.rules?.length ? `(${question.rules.length})` : ""}{" "}
          <Plus size={19} />
        </button>
      </section>
      <section className="settings-panel settings-footnote">
        Draft changes stay private until you publish them.
      </section>
    </aside>
  );
}
