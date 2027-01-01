"use client";

import { CircleCheck } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorNotice } from "@/components/common/error-notice";
import { Pagination } from "@/components/common/pagination";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { errorMessage } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";
import { useUnansweredQuestions } from "./api";

const PAGE_SIZE = 20;

/** Questions the chat could not answer. Each one points to a document that is missing. */
export function UnansweredPage() {
  const [page, setPage] = useState(0);
  const { questions, loading, error } = useUnansweredQuestions(page, PAGE_SIZE);

  let content;
  if (!questions && loading) {
    content = (
      <div className="grid gap-3" aria-hidden>
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    );
  } else if (!questions) {
    content = <ErrorNotice message={errorMessage(error)} />;
  } else if (questions.length === 0 && page === 0) {
    content = (
      <EmptyState icon={<CircleCheck />} title="Nothing here">
        Every question so far was answered from a document.
      </EmptyState>
    );
  } else {
    content = (
      <>
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Question</TableHead>
                <TableHead className="w-36 text-right">Asked on</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {questions.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="whitespace-normal">{item.question}</TableCell>
                  <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                    <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Pagination page={page} hasNext={questions.length === PAGE_SIZE} onChange={setPage} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Unanswered questions" description="Questions people asked that no uploaded document could answer. Upload the missing guideline to fix them." />
      {content}
    </>
  );
}
