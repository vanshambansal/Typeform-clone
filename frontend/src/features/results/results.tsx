"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  BarChart3,
  Download,
  List,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, ErrorState, LoadingState } from "@/components/brand";
import { FormHeader } from "@/components/form-header";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { ResponseTable } from "./response-table";
import { ResponseDetail } from "./response-detail";
import { SummaryCards } from "./summary-cards";
import "./results.css";

export function Results({ id }: { id: string }) {
  const client = useQueryClient();
  const draft = useQuery({
    queryKey: ["draft", id],
    queryFn: () => api.draft(id),
    staleTime: 0,
  });
  const versions = useQuery({
    queryKey: ["versions", id],
    queryFn: () => api.versions(id),
    staleTime: 0,
  });
  const [selectedVersion, setSelectedVersion] = useState<string | null>(null);
  const [tab, setTab] = useState<"responses" | "summary">("responses");
  const [page, setPage] = useState(1);
  const [selectedResponse, setSelectedResponse] = useState<string | null>(null);
  const versionId = selectedVersion ?? versions.data?.items[0]?.id ?? "";
  const available = Boolean(versions.data?.items.length);
  const responses = useQuery({
    queryKey: ["responses", id, versionId, page],
    queryFn: () => api.responses(id, versionId, page),
    enabled: available && tab === "responses",
    staleTime: 0,
  });
  const summary = useQuery({
    queryKey: ["summary", id, versionId],
    queryFn: () => api.summary(id, versionId),
    enabled: available && tab === "summary" && Boolean(versionId),
    staleTime: 0,
  });
  function refresh() {
    for (const key of ["draft", "versions", "responses", "summary"])
      client.invalidateQueries({ queryKey: [key, id] });
  }
  if (draft.isPending || versions.isPending) return <LoadingState />;
  if (draft.error || versions.error)
    return (
      <ErrorState
        message={(draft.error ?? versions.error)!.message}
        retry={refresh}
      />
    );
  let content: React.ReactNode;
  if (!available)
    content = (
      <EmptyState
        title="Your story is just getting started."
        description="Publish your form and share its link. Responses will appear here."
      >
        <Button asChild>
          <Link href={`/forms/${id}/edit`}>Back to your form</Link>
        </Button>
      </EmptyState>
    );
  else if (tab === "responses") {
    if (responses.isPending) content = <LoadingState />;
    else if (responses.error)
      content = (
        <ErrorState
          message={responses.error.message}
          retry={() => responses.refetch()}
        />
      );
    else if (!responses.data.items.length)
      content = (
        <EmptyState
          title="The first answer is on its way."
          description="Share your form and start collecting responses."
        >
          <Button asChild>
            <Link href={`/forms/${id}/share`}>Share your form</Link>
          </Button>
        </EmptyState>
      );
    else
      content = (
        <ResponseTable
          data={responses.data}
          page={page}
          onPage={setPage}
          onSelect={setSelectedResponse}
        />
      );
  } else {
    if (summary.isPending) content = <LoadingState />;
    else if (summary.error)
      content = (
        <ErrorState
          message={summary.error.message}
          retry={() => summary.refetch()}
        />
      );
    else
      content = summary.data ? <SummaryCards summary={summary.data} /> : null;
  }
  return (
    <div className="results-app">
      <FormHeader id={id} title={draft.data.form.title} active="results">
        <Button size="sm" variant="outline" asChild>
          <Link href={`/forms/${id}/share`}>
            Share form <ArrowUpRight size={14} />
          </Link>
        </Button>
      </FormHeader>
      <main className="results-main">
        <div className="results-title">
          <div>
            <span className="eyebrow">EVERY ANSWER TELLS A STORY</span>
            <h1>Your results, at a glance.</h1>
          </div>
          <button
            className="icon-button"
            aria-label="Refresh results"
            onClick={refresh}
          >
            <RefreshCw size={18} />
          </button>
        </div>
        <div className="results-stat-row">
          <div>
            <span>Total responses</span>
            <strong>
              {draft.data.form.response_count}
              <small>across all versions</small>
            </strong>
          </div>
          <div>
            <span>Published versions</span>
            <strong>
              {versions.data.items.length}
              <small>Past responses stay available</small>
            </strong>
          </div>
          <div>
            <span>Form status</span>
            <strong className="stat-status">
              <i className={draft.data.form.is_published ? "is-live" : ""} />
              {draft.data.form.is_published
                ? "Live"
                : available
                  ? "Closed"
                  : "Draft"}
              <small>
                {draft.data.form.has_unpublished_changes
                  ? "Unpublished changes"
                  : "Your responses are up to date"}
              </small>
            </strong>
          </div>
        </div>
        <div className="results-toolbar">
          <div className="results-tabs">
            <button
              className={cn(tab === "responses" && "is-active")}
              onClick={() => setTab("responses")}
            >
              <List size={16} /> Responses
            </button>
            <button
              className={cn(tab === "summary" && "is-active")}
              onClick={() => {
                setTab("summary");
                if (!versionId)
                  setSelectedVersion(versions.data.items[0]?.id ?? "");
              }}
            >
              <BarChart3 size={16} /> Summary
            </button>
          </div>
          <div className="results-filters">
            <label>
              Version
              <select
                aria-label="Results version"
                value={versionId}
                disabled={!available}
                onChange={(event) => {
                  setSelectedVersion(event.target.value);
                  setPage(1);
                }}
              >
                {tab === "responses" && <option value="">All versions</option>}
                {versions.data.items.map((version) => (
                  <option key={version.id} value={version.id}>
                    Version {version.version_number}
                    {version.is_active ? " - Live" : ""}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="export-placeholder"
              onClick={() =>
                toast.info("CSV export is planned for a later release")
              }
            >
              <Download size={15} /> Export
            </button>
          </div>
        </div>
        {content}
      </main>
      <ResponseDetail
        id={id}
        submissionId={selectedResponse}
        onClose={() => setSelectedResponse(null)}
      />
    </div>
  );
}
