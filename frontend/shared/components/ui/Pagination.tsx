import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";
import "./Pagination.css";

interface PaginationProps {
  /** First page is 0, the same as the backend. */
  page: number;
  hasNext: boolean;
  totalPages?: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, hasNext, totalPages, onChange }: PaginationProps) {
  if (page === 0 && !hasNext) return null;
  return (
    <nav className="pagination" aria-label="Pages">
      <Button size="sm" icon={<ChevronLeft size={16} />} disabled={page === 0} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span className="pagination__label">{totalPages ? `Page ${page + 1} of ${totalPages}` : `Page ${page + 1}`}</span>
      <Button size="sm" disabled={!hasNext} onClick={() => onChange(page + 1)}>
        Next
        <ChevronRight size={16} />
      </Button>
    </nav>
  );
}
