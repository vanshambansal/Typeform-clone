"use client";

import { useState } from "react";
import { Paperclip, X } from "lucide-react";
import type { AnswerValue, FileAnswer } from "@/lib/forms";

export function FileInput({
  value,
  disabled,
  onChange,
}: {
  value: AnswerValue | undefined;
  disabled?: boolean;
  onChange: (value: AnswerValue) => void;
}) {
  const [error, setError] = useState("");
  const file =
    typeof value === "object" && value !== null ? (value as FileAnswer) : null;
  async function choose(selected?: File) {
    if (!selected) return;
    if (
      !["application/pdf", "image/png", "image/jpeg"].includes(selected.type) ||
      selected.size > 2 * 1024 * 1024 ||
      selected.size === 0
    ) {
      setError("Choose a PDF, PNG or JPEG file up to 2 MB.");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () =>
      onChange({
        name: selected.name,
        content_type: selected.type,
        data: String(reader.result).split(",")[1],
        size: selected.size,
      });
    reader.onerror = () =>
      setError("The file could not be read. Please select it again.");
    reader.readAsDataURL(selected);
  }
  return (
    <div className="file-answer">
      <label className="upload-dropzone">
        <Paperclip size={28} />
        <span>{file ? file.name : "Choose a file"}</span>
        <small>PDF, PNG or JPEG · up to 2 MB</small>
        <input
          data-answer-input
          aria-label="Upload file"
          type="file"
          accept=".pdf,.png,.jpg,.jpeg"
          disabled={disabled}
          onChange={(event) => {
            void choose(event.target.files?.[0]);
            // Reset the native control so removing and choosing the same file works.
            event.currentTarget.value = "";
          }}
        />
      </label>
      {file && (
        <button
          type="button"
          className="text-link"
          disabled={disabled}
          onClick={() => onChange(null)}
        >
          <X size={14} /> Remove file
        </button>
      )}
      {error && (
        <p className="answer-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
