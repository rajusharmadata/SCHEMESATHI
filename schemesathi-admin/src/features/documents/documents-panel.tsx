"use client";

import { AlertCircle, CheckCircle2, FileText, Loader2, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { ErrorNotice } from "@/components/common/error-notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api/errors";
import { MAX_UPLOAD_MB } from "@/lib/api/rest";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useDeleteDocument, useDocuments, useUploadDocument } from "./api";
import type { DocumentStatus, SchemeDocument } from "./types";

const STATUS: Record<DocumentStatus, { label: string; variant: "warning" | "success" | "destructive"; icon: typeof Loader2; spin?: boolean }> = {
  PROCESSING: { label: "Reading", variant: "warning", icon: Loader2, spin: true },
  READY: { label: "Ready", variant: "success", icon: CheckCircle2 },
  FAILED: { label: "Failed", variant: "destructive", icon: AlertCircle },
};

/** Checked in the browser first, so a wrong file fails at once instead of after the upload. */
function fileProblem(file: File): string | null {
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return "Only PDF files can be uploaded.";
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return `This file is too large. The limit is ${MAX_UPLOAD_MB} MB.`;
  return null;
}

function describe(doc: SchemeDocument): string {
  if (doc.status === "READY") return `${doc.pageCount} pages, ${doc.chunkCount} searchable parts, added ${formatDate(doc.createdAt)}`;
  if (doc.status === "FAILED") return doc.errorMessage ?? "This file could not be read.";
  return "Reading the file. This takes up to a minute.";
}

/** The PDFs of one scheme. The chat can only answer from documents that are Ready. */
export function DocumentsPanel({ schemeId }: { schemeId: string }) {
  const { documents, loading, error } = useDocuments(schemeId);
  const { upload, isPending: uploading } = useUploadDocument(schemeId);
  const { remove, isPending: removing } = useDeleteDocument();
  const [toDelete, setToDelete] = useState<SchemeDocument | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const problem = fileProblem(file);
    if (problem) return void toast.error(problem);
    const failure = await upload(file);
    if (failure) toast.error(failure);
    else toast.success(`${file.name} uploaded. It is being read now.`);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files[0]);
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await remove(toDelete.id);
      toast.success(`${toDelete.fileName} deleted`);
      setToDelete(null);
    } catch (caught) {
      toast.error(errorMessage(caught));
    }
  }

  return (
    <div className="grid gap-4">
      <input
        ref={fileInput}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          void handleFile(event.target.files?.[0]);
          event.target.value = ""; // allow choosing the same file again
        }}
      />

      <button
        type="button"
        disabled={uploading}
        onClick={() => fileInput.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex flex-col items-center gap-1 rounded-lg border border-dashed px-4 py-6 text-center transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60",
          dragging ? "border-primary bg-primary/10" : "hover:bg-accent/50",
        )}
      >
        {uploading ? <Loader2 className="size-6 animate-spin text-muted-foreground" /> : <UploadCloud className="size-6 text-muted-foreground" />}
        <span className="font-medium">{uploading ? "Uploading..." : "Upload a PDF"}</span>
        <span className="text-xs text-muted-foreground">Drop a file here or click to choose. PDF with selectable text, up to {MAX_UPLOAD_MB} MB.</span>
      </button>

      {error && <ErrorNotice message={errorMessage(error)} />}

      {!documents && loading && <Skeleton className="h-14 w-full" />}

      {documents?.length === 0 && <p className="text-muted-foreground">No documents yet. Upload the official guideline PDF so the chat can answer from it.</p>}

      {documents && documents.length > 0 && (
        <ul className="grid gap-2">
          {documents.map((doc) => {
            const { label, variant, icon: StatusIcon, spin } = STATUS[doc.status];
            return (
              <li key={doc.id} className="flex items-center gap-3 rounded-lg border bg-background/50 p-3">
                <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{doc.fileName}</p>
                  <p className={cn("text-xs", doc.status === "FAILED" ? "text-destructive" : "text-muted-foreground")}>{describe(doc)}</p>
                </div>
                <Badge variant={variant}>
                  <StatusIcon className={spin ? "animate-spin" : undefined} />
                  {label}
                </Badge>
                <Button variant="ghost" size="icon-sm" aria-label={`Delete ${doc.fileName}`} className="text-muted-foreground hover:text-destructive" onClick={() => setToDelete(doc)}>
                  <Trash2 />
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && !removing && setToDelete(null)}
        title="Delete this document?"
        description={
          <>
            <strong className="text-foreground">{toDelete?.fileName}</strong> will be deleted and the chat will stop using it.
          </>
        }
        confirmLabel="Delete document"
        pending={removing}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
