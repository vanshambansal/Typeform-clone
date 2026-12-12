"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, RefreshCw, Search } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { ErrorState, LoadingState } from "@/components/brand";
import { FormHeader } from "@/components/form-header";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { ResponseTable } from "./response-table";
import { ResponseDetail } from "./response-detail";
import { SummaryCards } from "./summary-cards";
import { PartialResponses } from "./partial-responses";
import "./results.css";

type ResultsTab = "performance" | "responses" | "summary";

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
  const [tab, setTab] = useState<ResultsTab>("performance");
  const [partial, setPartial] = useState(false);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [page, setPage] = useState(1);
  const [selectedResponse, setSelectedResponse] = useState<string | null>(null);
  const [selectedPartial, setSelectedPartial] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const versionId = selectedVersion ?? versions.data?.items[0]?.id ?? "";
  const available = Boolean(versions.data?.items.length);
  const activity = useQuery({
    queryKey: ["activity", id, versionId, page],
    queryFn: () => api.activity(id, versionId, page),
    enabled: available,
    staleTime: 0,
  });
  const responses = useQuery({
    queryKey: ["responses", id, versionId, page, deferredSearch],
    queryFn: () => api.responses(id, versionId, page, deferredSearch),
    enabled: available && tab === "responses" && !partial,
    staleTime: 0,
  });
  const summary = useQuery({
    queryKey: ["summary", id, versionId],
    queryFn: () => api.summary(id, versionId),
    enabled: available && tab === "summary" && Boolean(versionId),
    staleTime: 0,
  });
  async function refresh() {
    setRefreshing(true);
    try {
      await Promise.all(
        ["draft", "versions", "responses", "summary", "activity"].map((key) =>
          client.invalidateQueries({ queryKey: [key, id] }),
        ),
      );
    } finally {
      setRefreshing(false);
    }
  }
  function changeTab(next: ResultsTab) {
    setTab(next);
    setPage(1);
    if (next === "summary" && !versionId)
      setSelectedVersion(versions.data?.items[0]?.id ?? "");
  }
  if (draft.isPending || versions.isPending) return <LoadingState />;
  if (draft.error || versions.error)
    return (
      <ErrorState
        message={(draft.error ?? versions.error)!.message}
        retry={refresh}
      />
    );
  const currentVersion = versions.data.items.find(
    (version) => version.id === versionId,
  );
  const submissionCount = versionId
    ? (currentVersion?.response_count ?? 0)
    : draft.data.form.response_count;
  const responseIds =
    responses.data?.items.map((response) => response.id) ?? [];
  const selectedIndex = selectedResponse
    ? responseIds.indexOf(selectedResponse)
    : -1;
  let content: React.ReactNode;
  if (tab === "performance") {
    content = (
      <div className="performance-content">
        <h1>Form performance</h1>
        <p>Key metrics that show how your form is doing.</p>
        <div className="performance-rule" />
        <h2>At a glance</h2>
        <div className="performance-metrics">
          <Metric
            label="Views"
            value="—"
            note="Page views are not tracked in this demo"
          />
          <Metric
            label="Starts"
            value={String(activity.data?.started_count ?? 0)}
            note="A start is an answer save or a final submission; previews are excluded"
          />
          <Metric label="Submissions" value={String(submissionCount)} />
          <Metric
            label="Completion rate"
            value={
              activity.data?.completion_rate == null
                ? "—"
                : `${activity.data.completion_rate}%`
            }
            note="Completed tracked sessions / tracked starts; historical untracked responses are excluded"
          />
          <Metric
            label="Time to complete"
            value="—"
            note="Completion duration is not tracked in this demo"
          />
        </div>
        {activity.error && (
          <ErrorState
            message={activity.error.message}
            retry={() => activity.refetch()}
          />
        )}
        <div className="performance-next">
          <h2>Explore your responses</h2>
          <p>
            Read individual answers, review unfinished responses, or see the
            response summary.
          </p>
          <Button variant="outline" onClick={() => changeTab("responses")}>
            View responses
          </Button>
        </div>
      </div>
    );
  } else if (!available)
    content = (
      <ResultsEmpty
        title="No responses"
        message="Publish your form and share its link to start collecting responses."
        id={id}
      />
    );
  else if (tab === "summary")
    content = summary.isPending ? (
      <LoadingState />
    ) : summary.error ? (
      <ErrorState
        message={summary.error.message}
        retry={() => summary.refetch()}
      />
    ) : summary.data ? (
      <SummaryCards summary={summary.data} />
    ) : null;
  else if (partial)
    content = activity.isPending ? (
      <LoadingState />
    ) : activity.error ? (
      <ErrorState
        message={activity.error.message}
        retry={() => activity.refetch()}
      />
    ) : activity.data ? (
      <PartialResponses
        data={activity.data}
        page={page}
        onPage={setPage}
        onSelect={setSelectedPartial}
      />
    ) : null;
  else if (responses.isPending) content = <LoadingState />;
  else if (responses.error)
    content = (
      <ErrorState
        message={responses.error.message}
        retry={() => responses.refetch()}
      />
    );
  else if (!responses.data.items.length)
    content = (
      <ResultsEmpty
        title={search ? "No matching responses" : "No responses"}
        message={
          search
            ? "Try a different search. Answers are searched across all matching responses."
            : "Share your form to start collecting data."
        }
        id={id}
      />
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
  return (
    <div className="results-app">
      <FormHeader id={id} title={draft.data.form.title} active="results" />
      <nav className="results-subnav" aria-label="Results views">
        <button onClick={() => toast.info("Smart Insights are coming soon")}>
          Smart Insights <span className="feature-badge">◇</span>
        </button>
        <button
          className={cn(tab === "performance" && "is-active")}
          onClick={() => changeTab("performance")}
        >
          Form performance
        </button>
        <button
          className={cn(tab === "summary" && "is-active")}
          onClick={() => changeTab("summary")}
        >
          Response summary
        </button>
        <button
          className={cn(tab === "responses" && "is-active")}
          onClick={() => changeTab("responses")}
        >
          Responses
          {draft.data.form.response_count
            ? ` [${draft.data.form.response_count}]`
            : ""}
        </button>
      </nav>
      <main
        className={cn(
          "results-main creator-scroll",
          tab === "performance" && "is-performance",
        )}
      >
        <div className="results-toolbar">
          {tab === "responses" && (
            <>
              <div className="response-type-toggle">
                <button
                  className={cn(!partial && "is-active")}
                  onClick={() => {
                    setPartial(false);
                    setPage(1);
                  }}
                >
                  Responses
                </button>
                <button
                  className={cn(partial && "is-active")}
                  onClick={() => {
                    setPartial(true);
                    setPage(1);
                  }}
                >
                  Partial responses
                </button>
              </div>
              {!partial && (
                <label className="results-search">
                  <Search size={16} />
                  <input
                    aria-label="Search responses"
                    placeholder="Search responses"
                    maxLength={200}
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                  />
                </label>
              )}
            </>
          )}
          <div className="results-filters">
            <div className="results-version-filter">
              <span>Version</span>
              <Select
                disabled={!available}
                value={versionId || "all"}
                onValueChange={(value) => {
                  setSelectedVersion(value === "all" ? "" : value);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label="Results version"
                  className="results-version-select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {tab !== "summary" && (
                    <SelectItem value="all">All versions</SelectItem>
                  )}
                  {versions.data.items.map((version) => (
                    <SelectItem key={version.id} value={version.id}>
                      Version {version.version_number}
                      {version.is_active ? " - Live" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <button
              className="icon-button"
              aria-label="Refresh results"
              title="Refresh results"
              onClick={refresh}
              disabled={refreshing}
              aria-busy={refreshing}
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : undefined}
              />
            </button>
            {tab !== "performance" && (
              <button
                className="export-placeholder"
                disabled={!versionId}
                title={
                  versionId
                    ? "Download all responses for this version (search does not restrict CSV)"
                    : "Select a version to export"
                }
                onClick={() =>
                  window.location.assign(api.csvUrl(id, versionId))
                }
              >
                <Download size={17} /> Export
              </button>
            )}
          </div>
        </div>
        {content}
      </main>
      <ResponseDetail
        id={id}
        submissionId={selectedResponse}
        onClose={() => setSelectedResponse(null)}
        previousId={
          selectedIndex > 0 ? responseIds[selectedIndex - 1] : undefined
        }
        nextId={selectedIndex >= 0 ? responseIds[selectedIndex + 1] : undefined}
        onSelect={setSelectedResponse}
      />
      <ResponseDetail
        id={id}
        submissionId={selectedPartial}
        partial
        onClose={() => setSelectedPartial(null)}
      />
    </div>
  );
}

function Metric({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="performance-metric" title={note}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
function ResultsEmpty({
  title,
  message,
  id,
}: {
  title: string;
  message: string;
  id: string;
}) {
  return (
    <div className="results-empty">
      <h1>{title}</h1>
      <p>{message}</p>
      <Button asChild>
        <Link href={`/forms/${id}/share`}>Share your form</Link>
      </Button>
    </div>
  );
}
