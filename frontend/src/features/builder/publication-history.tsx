"use client";

import { useQuery } from "@tanstack/react-query";
import { ErrorState, LoadingState } from "@/components/brand";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/forms";

export function PublicationHistory({
  id,
  open,
  onOpenChange,
}: {
  id: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const versions = useQuery({
    queryKey: ["versions", id],
    queryFn: () => api.versions(id),
    enabled: open,
    staleTime: 0,
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="publication-history">
        <DialogHeader>
          <DialogTitle>Publication history</DialogTitle>
          <DialogDescription>
            Published snapshots preserve the questions and answers from that
            version. Your current draft remains separate.
          </DialogDescription>
        </DialogHeader>
        {versions.isPending ? (
          <LoadingState />
        ) : versions.error ? (
          <ErrorState
            message={versions.error.message}
            retry={() => versions.refetch()}
          />
        ) : versions.data.items.length ? (
          <ol className="publication-history-list creator-scroll">
            {versions.data.items.map((version) => (
              <li key={version.id}>
                <div>
                  <strong>Version {version.version_number}</strong>
                  {version.is_active && (
                    <span className="status-badge">Current</span>
                  )}
                  <p>{formatDate(version.published_at)}</p>
                </div>
                <span>{version.response_count} responses</span>
              </li>
            ))}
          </ol>
        ) : (
          <p>No published versions yet. Publish your form when it is ready.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
