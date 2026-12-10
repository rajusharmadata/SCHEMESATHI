import { errorMessage } from "@shared/api/errors";
import { Button } from "@shared/components/ui/Button";
import { ErrorNotice } from "@shared/components/ui/ErrorNotice";
import { IconButton } from "@shared/components/ui/IconButton";
import { Spinner } from "@shared/components/ui/Spinner";
import { formatDate } from "@shared/lib/format";
import { Trash2, Upload } from "lucide-react";
import { useRef } from "react";
import { useDeleteDocument, useDocuments, useUploadDocument } from "./api";
import type { DocumentStatus } from "./types";
import "./DocumentsPanel.css";

const STATUS_LABEL: Record<DocumentStatus, string> = {
  PROCESSING: "Reading",
  READY: "Ready",
  FAILED: "Failed",
};

/** The PDFs of one scheme. The chat can only answer from documents that are Ready. */
export function DocumentsPanel({ schemeId }: { schemeId: string }) {
  const { documents, loading, error: loadError } = useDocuments(schemeId);
  const upload = useUploadDocument(schemeId);
  const remove = useDeleteDocument();
  const fileInput = useRef<HTMLInputElement>(null);

  const error = upload.error ?? (remove.error ? errorMessage(remove.error) : null) ?? (loadError ? errorMessage(loadError) : null);

  return (
    <div className="documents">
      <div className="documents__toolbar">
        <input
          ref={fileInput}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload.upload(file);
            event.target.value = ""; // allow choosing the same file again
          }}
        />
        <Button size="sm" icon={<Upload size={15} />} loading={upload.isPending} onClick={() => fileInput.current?.click()}>
          Upload PDF
        </Button>
        <span className="documents__hint">PDF with selectable text, up to 20 MB.</span>
      </div>

      {error && <ErrorNotice message={error} />}

      {!documents && loading ? (
        <Spinner />
      ) : documents?.length === 0 ? (
        <p className="documents__empty">No documents yet. Upload the official guideline PDF so the chat can answer from it.</p>
      ) : (
        <ul className="documents__list">
          {documents?.map((doc) => (
            <li key={doc.id} className="documents__item">
              <div className="documents__info">
                <span className="documents__name">{doc.fileName}</span>
                <span className="documents__meta">
                  {doc.status === "READY"
                    ? `${doc.pageCount} pages, ${doc.chunkCount} searchable parts, added ${formatDate(doc.createdAt)}`
                    : doc.status === "FAILED"
                      ? (doc.errorMessage ?? "This file could not be read.")
                      : "Reading the file. This takes up to a minute."}
                </span>
              </div>
              <span className={`documents__status documents__status--${doc.status.toLowerCase()}`}>{STATUS_LABEL[doc.status]}</span>
              <IconButton
                label="Delete document"
                disabled={remove.isPending}
                onClick={() => window.confirm(`Delete ${doc.fileName}? The chat will stop using it.`) && void remove.remove(doc.id).catch(() => undefined)}
              >
                <Trash2 size={16} />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
