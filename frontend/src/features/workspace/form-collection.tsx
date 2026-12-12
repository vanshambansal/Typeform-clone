"use client";
import {
  ArrowUpRight,
  BarChart3,
  Copy,
  FileText,
  Grid2X2,
  Link as LinkIcon,
  MoreHorizontal,
  Settings2,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDate, type FormSummary } from "@/lib/forms";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { WorkspaceAction } from "./workspace-dialog";

export function FormCollection({
  forms,
  view,
  duplicating,
  onAction,
  onDuplicate,
  onCopy,
}: {
  forms: FormSummary[];
  view: "list" | "grid";
  duplicating: boolean;
  onAction: (action: WorkspaceAction) => void;
  onDuplicate: (form: FormSummary) => void;
  onCopy: (form: FormSummary) => Promise<void>;
}) {
  const router = useRouter();
  function menu(form: FormSummary) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="icon-button"
            aria-label={`Actions for ${form.title}`}
          >
            <MoreHorizontal size={20} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem
            onClick={() => router.push(`/forms/${form.id}/edit`)}
          >
            <FileText /> Edit form
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onAction({ kind: "rename", form })}>
            <Settings2 /> Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={duplicating}
            onClick={() => onDuplicate(form)}
          >
            <Copy /> Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => router.push(`/forms/${form.id}/results`)}
          >
            <BarChart3 /> Results
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => void onCopy(form)}>
            <LinkIcon /> Copy form link
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => onAction({ kind: "delete", form })}
          >
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return view === "list" ? (
    <div className="form-list">
      <div className="form-list-head">
        <span>
          <span className="sr-only">Form</span>
        </span>
        <span>Contacts</span>
        <span>Responses</span>
        <span>Completed</span>
        <span>Updated</span>
        <span>Integrations</span>
        <span />
      </div>
      {forms.map((form) => (
        <div className="form-list-row" key={form.id}>
          <Link className="form-list-name" href={`/forms/${form.id}/edit`}>
            <span className="form-avatar" aria-hidden="true" />
            <span>
              <strong>{form.title || "Untitled form"}</strong>
              <small
                className={cn(
                  "form-inline-status",
                  form.is_published && "is-published",
                )}
              >
                <i />
                {form.is_published ? "Published" : "Draft"}
              </small>
            </span>
          </Link>
          <span
            className="contact-placeholder"
            title="Contacts integration is coming soon"
          >
            —
          </span>
          <Link className="response-count" href={`/forms/${form.id}/results`}>
            {form.response_count}
          </Link>
          <span
            className="completion-value"
            title="Completed responses / tracked starts; historical responses without sessions are excluded"
          >
            {form.completion_rate == null ? "—" : `${form.completion_rate}%`}
          </span>
          <span className="updated-date" title={formatDate(form.updated_at)}>
            {new Intl.DateTimeFormat("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            }).format(new Date(form.updated_at))}
          </span>
          <button
            className="integration-button"
            aria-label={`Integrations for ${form.title}`}
            title="Connect integrations"
            onClick={() => toast.info("Integrations are coming soon")}
          >
            <Grid2X2 size={18} />
          </button>
          {menu(form)}
        </div>
      ))}
    </div>
  ) : (
    <div className="form-grid">
      {forms.map((form, index) => (
        <article className="form-card" key={form.id}>
          <Link
            href={`/forms/${form.id}/edit`}
            className={`form-card-cover tone-${index % 4}`}
          >
            <span className="cover-orbit" />
            <span className="cover-orbit second" />
            <FileText size={44} strokeWidth={1} />
            <span>{form.title || "Untitled form"}</span>
          </Link>
          <div className="form-card-info">
            <span
              className={cn(
                "status-badge",
                form.is_published && "is-published",
              )}
            >
              <i />
              {form.is_published ? "Published" : "Draft"}
            </span>
            {menu(form)}
            <Link href={`/forms/${form.id}/results`}>
              {form.response_count} responses <ArrowUpRight size={12} />
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
