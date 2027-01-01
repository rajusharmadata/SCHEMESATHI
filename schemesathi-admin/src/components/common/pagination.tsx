import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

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
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 pt-4">
      <Button variant="outline" size="sm" disabled={page === 0} onClick={() => onChange(page - 1)}>
        <ChevronLeft /> Previous
      </Button>
      <span className="text-sm text-muted-foreground">{totalPages ? `Page ${page + 1} of ${totalPages}` : `Page ${page + 1}`}</span>
      <Button variant="outline" size="sm" disabled={!hasNext} onClick={() => onChange(page + 1)}>
        Next <ChevronRight />
      </Button>
    </nav>
  );
}
