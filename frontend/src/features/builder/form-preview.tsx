"use client";

import { Monitor, Smartphone, Tablet, RotateCcw, X } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormRunner } from "@/features/respondent/form-runner";
import type { FormDefinition } from "@/lib/forms";
import { cn } from "@/lib/utils";

export function FormPreview({
  definition,
  onClose,
  initiallyMobile = false,
}: {
  definition: FormDefinition;
  onClose: () => void;
  initiallyMobile?: boolean;
}) {
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">(
    initiallyMobile ? "mobile" : "desktop",
  );
  const [restart, setRestart] = useState(0);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="preview-dialog"
        placement="right"
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">Form preview</DialogTitle>
        <DialogDescription className="sr-only">
          Try your form. Preview responses are never recorded.
        </DialogDescription>
        <header className="preview-header">
          <div className="preview-controls">
            <button
              className="icon-button"
              aria-label="Close"
              title="Close preview"
              onClick={onClose}
            >
              <X size={18} />
            </button>
            <span className="header-divider" />
            <div className="preview-toggle">
              <button
                aria-label="Desktop preview"
                aria-pressed={device === "desktop"}
                onClick={() => setDevice("desktop")}
              >
                <Monitor size={17} />
              </button>
              <button
                aria-label="Tablet preview"
                aria-pressed={device === "tablet"}
                onClick={() => setDevice("tablet")}
              >
                <Tablet size={17} />
              </button>
              <button
                aria-label="Mobile preview"
                aria-pressed={device === "mobile"}
                onClick={() => setDevice("mobile")}
              >
                <Smartphone size={17} />
              </button>
            </div>
            <span className="header-divider" />
            <button
              className="icon-button"
              aria-label="Restart preview"
              title="Restart preview"
              onClick={() => setRestart((value) => value + 1)}
            >
              <RotateCcw size={18} />
            </button>
          </div>
        </header>
        <div
          className={cn(
            "preview-viewport",
            device === "mobile" && "is-mobile",
            device === "tablet" && "is-tablet",
          )}
        >
          <FormRunner
            key={restart}
            definition={definition}
            preview
            onSubmit={async () => {}}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
