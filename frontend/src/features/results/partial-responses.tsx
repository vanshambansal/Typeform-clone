import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/brand";
import type { Activity } from "@/lib/api";
import { formatDate } from "@/lib/forms";

export function PartialResponses({
  data,
  page,
  onPage,
  onSelect,
}: {
  data: Activity;
  page: number;
  onPage: (page: number) => void;
  onSelect: (id: string) => void;
}) {
  if (!data.items.length)
    return (
      <EmptyState
        title="No unfinished responses"
        description="Saved progress appears here after someone starts answering."
      />
    );
  return (
    <>
      <p className="muted-note">
        Unsubmitted progress is separate from completed results. A start is
        counted when an answer is first saved or submitted; previews are
        excluded.
      </p>
      <div className="responses-table-wrap">
        <table className="responses-table">
          <thead>
            <tr>
              <th>Last saved</th>
              <th>Answers saved</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.items.map((item) => (
              <tr key={item.id}>
                <td>{formatDate(item.updated_at)}</td>
                <td>{item.answered_count}</td>
                <td>Partial</td>
                <td>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onSelect(item.id)}
                  >
                    View partial response
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.total > 20 && (
        <div className="pagination">
          <Button disabled={page === 1} onClick={() => onPage(page - 1)}>
            Previous
          </Button>
          <span>Page {page}</span>
          <Button
            disabled={page * 20 >= data.total}
            onClick={() => onPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </>
  );
}
