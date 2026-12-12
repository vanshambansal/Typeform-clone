"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  Grid2X2,
  LayoutList,
  MoreHorizontal,
  Plus,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import { EmptyState, ErrorState, LoadingState } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { FormSummary } from "@/lib/forms";
import { cn } from "@/lib/utils";
import { FormCollection } from "./form-collection";
import { WorkspaceDialog, type WorkspaceAction } from "./workspace-dialog";
import { WorkspaceShell } from "./workspace-shell";
import { useWorkspaceView } from "./use-workspace-view";

export function Workspace() {
  const router = useRouter();
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("updated");
  const { view, changeView } = useWorkspaceView();
  const [action, setAction] = useState<WorkspaceAction | null>(null);
  const [title, setTitle] = useState("");
  const forms = useQuery({
    queryKey: ["forms", deferredSearch, page, sort],
    queryFn: () => api.forms(deferredSearch, page, sort),
    staleTime: 0,
  });
  const mutation = useMutation({
    mutationFn: async () => {
      if (!action) return;
      if (action.kind === "create")
        return api.create(title.trim() || "Untitled form");
      if (action.kind === "rename")
        return api.rename(action.form.id, action.form.revision, title.trim());
      await api.delete(action.form.id);
    },
    onSuccess: (result) => {
      client.invalidateQueries({ queryKey: ["forms"] });
      if (result) client.setQueryData(["draft", result.form.id], result);
      if (action?.kind === "create" && result)
        router.push(`/forms/${result.form.id}/edit`);
      else
        toast.success(
          action?.kind === "rename" ? "Form renamed" : "Form deleted",
        );
      setAction(null);
    },
    onError: (error) => {
      toast.error(error.message);
      client.invalidateQueries({ queryKey: ["forms"] });
    },
  });
  const duplicate = useMutation({
    mutationFn: (form: FormSummary) => api.duplicate(form.id, form.revision),
    onSuccess: () => {
      toast.success("A fresh copy, ready to make your own");
      client.invalidateQueries({ queryKey: ["forms"] });
    },
    onError: (error) => toast.error(error.message),
  });

  function openAction(next: WorkspaceAction) {
    setTitle(next.kind === "rename" ? next.form.title : "");
    setAction(next);
  }
  async function copyLink(form: FormSummary) {
    try {
      await navigator.clipboard.writeText(
        `${location.origin}${form.public_path}`,
      );
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link. Open Share to select it manually.");
    }
  }
  return (
    <>
      <WorkspaceShell
        search={search}
        total={forms.data?.workspace_total ?? "—"}
        responseCount={forms.data?.total_response_count ?? 0}
        onSearch={(value) => {
          setSearch(value);
          setPage(1);
        }}
        onCreate={() => openAction({ kind: "create" })}
      >
        <div className="workspace-title-row">
          <div>
            <h1>My workspace</h1>
            <button
              className="icon-button"
              aria-label="Workspace settings"
              onClick={() => toast.info("Workspace settings are coming soon")}
            >
              <MoreHorizontal size={18} />
            </button>
            <button
              className="invite-button"
              onClick={() => toast.info("Team collaboration is coming soon")}
            >
              <Users size={17} /> Invite
            </button>
          </div>
          <div className="workspace-view-controls">
            <label className="sort-label">
              <select
                aria-label="Sort forms"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setPage(1);
                }}
              >
                <option value="updated">Last updated</option>
                <option value="created">Date created</option>
                <option value="name">Alphabetical</option>
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </label>
            <div className="view-toggle" role="group" aria-label="Display">
              <button
                aria-label="List view"
                aria-pressed={view === "list"}
                className={cn(view === "list" && "is-active")}
                onClick={() => changeView("list")}
              >
                <LayoutList size={17} /> List
              </button>
              <button
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                className={cn(view === "grid" && "is-active")}
                onClick={() => changeView("grid")}
              >
                <Grid2X2 size={16} /> Grid
              </button>
            </div>
          </div>
        </div>
        {forms.isPending ? (
          <LoadingState />
        ) : forms.error ? (
          <ErrorState
            message={forms.error.message}
            retry={() => forms.refetch()}
          />
        ) : forms.data.items.length === 0 ? (
          <EmptyState
            title={search ? "No forms found" : "Let’s make your first typeform"}
            description={
              search
                ? "Try a different search, or create something new."
                : "Start with a question. Turn it into a conversation."
            }
          >
            <Button onClick={() => openAction({ kind: "create" })}>
              <Plus size={16} /> Create form
            </Button>
          </EmptyState>
        ) : (
          <FormCollection
            forms={forms.data.items}
            view={view}
            duplicating={duplicate.isPending}
            onAction={openAction}
            onDuplicate={(form) => duplicate.mutate(form)}
            onCopy={copyLink}
          />
        )}
        {forms.data && forms.data.total > 24 && (
          <div className="pagination">
            <Button
              variant="outline"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span>Page {page}</span>
            <Button
              variant="outline"
              disabled={page * 24 >= forms.data.total}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </WorkspaceShell>
      <WorkspaceDialog
        action={action}
        title={title}
        pending={mutation.isPending}
        onTitleChange={setTitle}
        onClose={() => setAction(null)}
        onSubmit={() => mutation.mutate()}
      />
    </>
  );
}
