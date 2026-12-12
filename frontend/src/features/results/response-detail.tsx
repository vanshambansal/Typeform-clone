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
export function ResponseDetail({
  id,
  submissionId,
  onClose,
  partial = false,
}: {
  id: string;
  submissionId: string | null;
  onClose: () => void;
  partial?: boolean;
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
      <DialogContent className="response-detail">
        <DialogHeader>
          <DialogTitle>
            {partial
              ? "Partial response · not submitted"
              : "One response. A new perspective."}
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
