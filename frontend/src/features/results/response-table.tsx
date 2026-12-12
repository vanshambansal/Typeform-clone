"use client";
import { ChevronRight } from "lucide-react";
import { TypeIcon } from "@/components/questions/type-icon";
import { Button } from "@/components/ui/button";
import {
  displayAnswer,
  formatDate,
  type FormDefinition,
  type Page,
  type Submission,
} from "@/lib/forms";

export function ResponseTable({
  data,
  page,
  onPage,
  onSelect,
}: {
  data: Page<Submission> & { definition: FormDefinition | null };
  page: number;
  onPage: (page: number) => void;
  onSelect: (id: string) => void;
}) {
  const definition = data.definition;
  return (
    <>
      <div className="responses-table-wrap">
        <table className="responses-table">
          <thead>
            <tr>
              <th>Submitted</th>
              {definition ? (
                definition.questions.map((question, index) => (
                  <th key={question.id}>
                    <span>
                      <TypeIcon type={question.type} size={12} />
                      {index + 1}. {question.title}
                    </span>
                  </th>
                ))
              ) : (
                <>
                  <th>Version</th>
                  <th>Answered questions</th>
                </>
              )}
              <th />
            </tr>
          </thead>
          <tbody>
            {data.items.map((response) => {
              const answers = Object.fromEntries(
                response.answers.map((answer) => [
                  answer.question_id,
                  answer.value,
                ]),
              );
              return (
                <tr key={response.id}>
                  <td>
                    <button
                      onClick={() => onSelect(response.id)}
                      aria-label={`View response ${response.id}`}
                    >
                      {formatDate(response.submitted_at)}
                    </button>
                  </td>
                  {definition ? (
                    definition.questions.map((question) => (
                      <td key={question.id}>
                        <span>
                          {displayAnswer(question, answers[question.id])}
                        </span>
                      </td>
                    ))
                  ) : (
                    <>
                      <td>Version {response.version_number}</td>
                      <td>{response.answers.length}</td>
                    </>
                  )}
                  <td>
                    <button
                      className="icon-button"
                      aria-label="View full response"
                      onClick={() => onSelect(response.id)}
                    >
                      <ChevronRight size={17} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="results-table-footer">
        <span>
          {data.total} {data.total === 1 ? "response" : "responses"}
        </span>
        {data.total > 20 && (
          <div className="pagination">
            <Button
              size="sm"
              variant="outline"
              disabled={page === 1}
              onClick={() => onPage(page - 1)}
            >
              Previous
            </Button>
            <span>Page {page}</span>
            <Button
              size="sm"
              variant="outline"
              disabled={page * 20 >= data.total}
              onClick={() => onPage(page + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </>
  );
}
