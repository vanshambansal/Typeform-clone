"use client";

import { useState } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { defaultConfig, type FormConfig } from "@/lib/forms";

const presets = [
  { name: "Classic", theme: { ...defaultConfig.theme, background: "#fafafa" } },
  {
    name: "Botanical",
    theme: {
      ...defaultConfig.theme,
      background: "#f2f5ed",
      question: "#263f2e",
      answer: "#386549",
      button: "#386549",
    },
  },
  {
    name: "Midnight",
    theme: {
      ...defaultConfig.theme,
      background: "#211e26",
      question: "#f1edf5",
      answer: "#c9b9dc",
      button: "#e1d0ef",
      button_text: "#211e26",
    },
  },
];

export function ThemePanel({
  config,
  onChange,
  onClose,
}: {
  config: FormConfig;
  onChange: (config: FormConfig) => void;
  onClose: () => void;
}) {
  const [view, setView] = useState<"themes" | "gallery" | "editor">("themes");
  return (
    <div className="theme-panel">
      <div className="theme-tabs">
        <button
          className={view !== "gallery" ? "is-active" : ""}
          onClick={() => setView("themes")}
        >
          My themes
        </button>
        <button
          className={view === "gallery" ? "is-active" : ""}
          onClick={() => setView("gallery")}
        >
          Gallery
        </button>
      </div>
      {view === "themes" && (
        <div className="theme-library">
          <div>
            <strong>
              Brand kit themes <span className="feature-badge">◇</span>
            </strong>
            <button
              onClick={() => toast.info("Brand kit management is coming soon")}
            >
              Manage
            </button>
          </div>
          <div>
            <strong>My themes</strong>
            <button
              aria-label="Customize current theme"
              title="Customize current theme"
              onClick={() => setView("editor")}
            >
              <Plus size={17} />
            </button>
          </div>
        </div>
      )}
      {view === "gallery" && (
        <div className="theme-gallery">
          {presets.map((preset) => (
            <button
              key={preset.name}
              aria-label={preset.name}
              style={{
                background: preset.theme.background,
                color: preset.theme.question,
              }}
              onClick={() => {
                onChange({ ...config, theme: preset.theme });
                setView("editor");
              }}
            >
              <span>Aa</span>
              <strong>{preset.name}</strong>
            </button>
          ))}
        </div>
      )}
      {view === "editor" && (
        <div className="theme-editor creator-scroll">
          <button className="theme-back" onClick={() => setView("themes")}>
            <ArrowLeft size={15} /> Customize theme
          </button>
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
                value={config.theme[key]}
                onChange={(event) =>
                  onChange({
                    ...config,
                    theme: { ...config.theme, [key]: event.target.value },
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
              value={config.theme.font}
              onChange={(event) =>
                onChange({
                  ...config,
                  theme: {
                    ...config.theme,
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
          <Button className="theme-done" onClick={onClose}>
            Done
          </Button>
        </div>
      )}
    </div>
  );
}
