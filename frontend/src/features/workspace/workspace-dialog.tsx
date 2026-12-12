"use client";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { FormSummary } from "@/lib/forms";

export type WorkspaceAction =
  { kind: "create" } | { kind: "rename" | "delete"; form: FormSummary };

export function WorkspaceDialog({
  action,
  title,
  pending,
  onTitleChange,
  onClose,
  onSubmit,
}: {
  action: WorkspaceAction | null;
  title: string;
  pending: boolean;
  onTitleChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <Dialog
      open={action !== null}
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {action?.kind === "delete"
              ? "Delete this typeform?"
              : action?.kind === "rename"
                ? "Give it a new name"
                : "What will you create?"}
          </DialogTitle>
          <DialogDescription>
            {action?.kind === "delete"
              ? `“${action.form.title}” and all its responses will be permanently deleted. This can’t be undone.`
              : "A great conversation starts with a name. You can change it anytime."}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          {action?.kind !== "delete" && (
            <label className="field-label">
              Form name
              <input
                autoFocus
                className="text-field"
                aria-label="Form name"
                placeholder="e.g. Customer feedback"
                value={title}
                maxLength={200}
                onChange={(event) => onTitleChange(event.target.value)}
              />
            </label>
          )}
          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => onClose()}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={action?.kind === "delete" ? "destructive" : "default"}
              disabled={pending || (action?.kind === "rename" && !title.trim())}
            >
              {pending ? (
                "Working…"
              ) : action?.kind === "delete" ? (
                "Delete form"
              ) : action?.kind === "rename" ? (
                <>
                  <Check size={15} /> Save name
                </>
              ) : (
                "Create form"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
