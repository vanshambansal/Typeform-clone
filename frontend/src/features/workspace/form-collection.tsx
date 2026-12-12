"use client";
import {
  ArrowUpRight,
  BarChart3,
  ChevronRight,
  Copy,
  FileText,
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
        <span>Form</span>
        <span>Status</span>
        <span>Responses</span>
        <span>Updated</span>
        <span />
      </div>
      {forms.map((form, index) => (
        <div className="form-list-row" key={form.id}>
          <Link className="form-list-name" href={`/forms/${form.id}/edit`}>
            <span className={`form-avatar tone-${index % 4}`}>
              <FileText size={21} strokeWidth={1.3} />
            </span>
            <span>
              <strong>{form.title || "Untitled form"}</strong>
              <small>{form.question_count} questions</small>
            </span>
          </Link>
          <span>
            <span
              className={cn(
                "status-badge",
                form.is_published && "is-published",
              )}
            >
              <i />
              {form.is_published ? "Published" : "Draft"}
            </span>
          </span>
          <Link className="response-count" href={`/forms/${form.id}/results`}>
            {form.response_count}
            <ChevronRight size={13} />
          </Link>
          <span className="updated-date">{formatDate(form.updated_at)}</span>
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
