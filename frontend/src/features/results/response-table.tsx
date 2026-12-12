"use client";
import { ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import type { Question } from "@/lib/forms";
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
      <div className="responses-table-wrap creator-scroll">
        <table className="responses-table">
          <thead>
            <tr>
              <th>Response time</th>
              <th>Response type</th>
              {definition ? (
                definition.questions.map((question, index) => (
                  <AnswerColumnHeading
                    key={question.id}
                    question={question}
                    index={index}
                  />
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
                  <td>
                    <span className="completed-pill">Completed</span>
                  </td>
                  {definition ? (
                    definition.questions.map((question) => (
                      <td key={question.id}>
                        <span
                          className={
                            ["multiple_choice", "dropdown", "yes_no"].includes(
                              question.type,
                            ) && answers[question.id] !== undefined
                              ? "answer-pill"
                              : undefined
                          }
                        >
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

function AnswerColumnHeading({
  question,
  index,
}: {
  question: Question;
  index: number;
}) {
  const [width, setWidth] = useState(220);
  const drag = useRef({ x: 0, width });
  const resize = (next: number) => setWidth(Math.min(520, Math.max(140, next)));
  return (
    <th style={{ width, minWidth: width, maxWidth: width }}>
      <span>
        <TypeIcon type={question.type} size={14} />
        {index + 1}. {question.title}
      </span>
      <button
        role="separator"
        aria-orientation="vertical"
        aria-label={`Resize column ${index + 1}`}
        aria-valuemin={140}
        aria-valuemax={520}
        aria-valuenow={Math.round(width)}
        className="column-resizer"
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, width };
          event.currentTarget.setPointerCapture(event.pointerId);
          event.preventDefault();
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId))
            resize(drag.current.width + event.clientX - drag.current.x);
        }}
        onPointerUp={(event) =>
          event.currentTarget.releasePointerCapture(event.pointerId)
        }
        onKeyDown={(event) => {
          if (["ArrowLeft", "ArrowRight"].includes(event.key)) {
            event.preventDefault();
            resize(width + (event.key === "ArrowRight" ? 20 : -20));
          }
        }}
      />
    </th>
  );
}
