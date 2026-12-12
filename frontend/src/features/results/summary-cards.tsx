import { TypeIcon } from "@/components/questions/type-icon";
import type { ResultsSummary } from "@/lib/forms";
export function SummaryCards({ summary }: { summary: ResultsSummary }) {
  return (
    <div className="summary-list">
      <p className="summary-version-note">
        Showing {summary.response_count} responses for version{" "}
        {summary.version_number}. Historical versions are kept separate.
      </p>
      {summary.questions.map((question, index) => (
        <section className="summary-card" key={question.question_id}>
          <div className="summary-card-title">
            <TypeIcon type={question.type} />
            <h2>
              {index + 1}. {question.title}
            </h2>
            <span>
              {question.answered_count} answered · {question.skipped_count}{" "}
              skipped
            </span>
          </div>
          {question.average !== undefined && (
            <div className="numeric-summary">
              <div>
                <span>Average</span>
                <strong>
                  {question.average === null
                    ? "—"
                    : Number(question.average.toFixed(2))}
                </strong>
              </div>
              {question.type === "number" && (
                <>
                  <div>
                    <span>Minimum</span>
                    <strong>{question.minimum ?? "—"}</strong>
                  </div>
                  <div>
                    <span>Maximum</span>
                    <strong>{question.maximum ?? "—"}</strong>
                  </div>
                </>
              )}
            </div>
          )}
          {question.distribution.length ? (
            <div className="distribution">
              {question.distribution.map((item) => (
                <div key={String(item.value)}>
                  <span className="distribution-label" title={item.label}>
                    {item.label}
                  </span>
                  <div className="distribution-track">
                    <span style={{ width: `${item.percentage}%` }} />
                  </div>
                  <strong>{item.percentage}%</strong>
                  <small>{item.count}</small>
                </div>
              ))}
            </div>
          ) : (
            question.average === undefined && (
              <p className="text-summary-note">
                {question.answered_count
                  ? "Open Responses to read what people shared."
                  : "No answers yet. A little curiosity goes a long way."}
              </p>
            )
          )}
        </section>
      ))}
    </div>
  );
}
