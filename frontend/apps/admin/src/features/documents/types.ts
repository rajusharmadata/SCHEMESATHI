export type DocumentStatus = "PROCESSING" | "READY" | "FAILED";

export interface SchemeDocument {
  id: string;
  fileName: string;
  status: DocumentStatus;
  pageCount: number;
  chunkCount: number;
  errorMessage: string | null;
  createdAt: string;
}
