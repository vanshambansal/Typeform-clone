"use client";
import { useQuery } from "@tanstack/react-query";
import { ErrorState, LoadingState } from "@/components/brand";
import { TypeIcon } from "@/components/questions/type-icon";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { displayAnswer, formatDate } from "@/lib/forms";
import { ArrowUp, ArrowDown } from "lucide-react";
export function ResponseDetail({
  id,
  submissionId,
  onClose,
  partial = false,
  previousId,
  nextId,
  onSelect,
}: {
  id: string;
  submissionId: string | null;
  onClose: () => void;
  partial?: boolean;
  previousId?: string;
  nextId?: string;
  onSelect?: (id: string) => void;
}) {
  const detail = useQuery({
    queryKey: [partial ? "partial-response" : "response", id, submissionId],
    queryFn: () =>
      partial
        ? api.partialResponse(id, submissionId!)
        : api.response(id, submissionId!),
    enabled: Boolean(submissionId),
  });
  return (
    <Dialog
      open={Boolean(submissionId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="response-detail" placement="right">
        <DialogHeader>
          {!partial && (
            <div className="response-navigation">
              <button
                className="icon-button"
                aria-label="Previous response"
                disabled={!previousId}
                onClick={() => previousId && onSelect?.(previousId)}
              >
                <ArrowUp size={17} />
              </button>
              <button
                className="icon-button"
                aria-label="Next response"
                disabled={!nextId}
                onClick={() => nextId && onSelect?.(nextId)}
              >
                <ArrowDown size={17} />
              </button>
            </div>
          )}
          <DialogTitle>
            {partial ? "Partial response · not submitted" : "Response"}
          </DialogTitle>
          <DialogDescription>
            {detail.data
              ? `${formatDate(detail.data.submitted_at)} · Version ${detail.data.version_number}`
              : "Full submission details"}
          </DialogDescription>
        </DialogHeader>
        {detail.isPending ? (
          <LoadingState />
        ) : detail.error ? (
          <ErrorState
            message={detail.error.message}
            retry={() => detail.refetch()}
          />
        ) : (
          detail.data && (
            <div className="response-detail-content">
              {detail.data.definition.questions.map((question, index) => {
                const value = detail.data.answers.find(
                  (answer) => answer.question_id === question.id,
                )?.value;
                return (
                  <section key={question.id}>
                    <h3>
                      <TypeIcon type={question.type} size={12} />
                      <span>
                        {index + 1}. {question.title}
                      </span>
                    </h3>
                    <p>{displayAnswer(question, value)}</p>
                    {question.type === "file_upload" && value && !partial && (
                      <a
                        className="text-link"
                        href={api.fileUrl(id, submissionId!, question.id)}
                      >
                        Download attachment
                      </a>
                    )}
                  </section>
                );
              })}
            </div>
          )
        )}
      </DialogContent>
    </Dialog>
  );
}
