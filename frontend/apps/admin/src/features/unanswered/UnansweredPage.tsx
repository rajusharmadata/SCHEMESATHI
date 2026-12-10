import { errorMessage } from "@shared/api/errors";
import { EmptyState } from "@shared/components/ui/EmptyState";
import { ErrorNotice } from "@shared/components/ui/ErrorNotice";
import { Pagination } from "@shared/components/ui/Pagination";
import { Spinner } from "@shared/components/ui/Spinner";
import { formatDate } from "@shared/lib/format";
import { useState } from "react";
import { useUnansweredQuestions } from "./api";
import "./UnansweredPage.css";

const PAGE_SIZE = 20;

/** Questions the chat could not answer. Each one points to a document that is missing. */
export function UnansweredPage() {
  const [page, setPage] = useState(0);
  const { questions, loading, error } = useUnansweredQuestions(page, PAGE_SIZE);

  let content;
  if (!questions && loading) content = <Spinner size={28} />;
  else if (!questions) content = <ErrorNotice message={errorMessage(error)} />;
  else if (questions.length === 0 && page === 0) {
    content = (
      <EmptyState title="Nothing here">
        <p>Every question so far was answered from a document.</p>
      </EmptyState>
    );
  } else {
    content = (
      <>
        <ul className="unanswered">
          {questions.map((item) => (
            <li key={item.id} className="unanswered__item">
              <span>{item.question}</span>
              <time className="unanswered__date" dateTime={item.createdAt}>
                {formatDate(item.createdAt)}
              </time>
            </li>
          ))}
        </ul>
        <Pagination page={page} hasNext={questions.length === PAGE_SIZE} onChange={setPage} />
      </>
    );
  }

  return (
    <div className="page">
      <div className="page__inner">
        <h1 className="page__title">Unanswered questions</h1>
        <p className="page__intro">Questions people asked that no uploaded document could answer. Upload the missing guideline to fix them.</p>
        <div style={{ marginTop: 24 }}>{content}</div>
      </div>
    </div>
  );
}
