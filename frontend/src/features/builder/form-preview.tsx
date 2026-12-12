"use client";

import { Monitor, Smartphone } from "lucide-react";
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
  const [mobile, setMobile] = useState(initiallyMobile);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="preview-dialog">
        <DialogTitle className="sr-only">Form preview</DialogTitle>
        <DialogDescription className="sr-only">
          Try your form. Preview responses are never recorded.
        </DialogDescription>
        <header className="preview-header">
          <strong>Preview</strong>
          <span>No responses will be collected</span>
          <div className="preview-toggle">
            <button
              aria-label="Desktop preview"
              aria-pressed={!mobile}
              onClick={() => setMobile(false)}
            >
              <Monitor size={17} />
            </button>
            <button
              aria-label="Mobile preview"
              aria-pressed={mobile}
              onClick={() => setMobile(true)}
            >
              <Smartphone size={17} />
            </button>
          </div>
        </header>
        <div className={cn("preview-viewport", mobile && "is-mobile")}>
          <FormRunner
            definition={definition}
            preview
            onSubmit={async () => {}}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
