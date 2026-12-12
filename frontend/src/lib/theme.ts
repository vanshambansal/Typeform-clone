import type { CSSProperties } from "react";
import { defaultConfig, type FormDefinition } from "./forms";

export function formTheme(definition: FormDefinition): CSSProperties {
  const theme = definition.config?.theme ?? defaultConfig.theme;
  return {
    "--form-ink": theme.question,
    "--form-answer": theme.answer,
    "--form-accent": theme.button,
    "--form-button-text": theme.button_text,
    "--form-background": theme.background,
    fontFamily:
      theme.font === "serif"
        ? "Georgia, serif"
        : theme.font === "system"
          ? "system-ui, sans-serif"
          : "var(--font-form), Inter, sans-serif",
  } as CSSProperties;
}
