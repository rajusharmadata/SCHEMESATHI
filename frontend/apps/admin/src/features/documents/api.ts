import { gql, useApolloClient, useMutation, useQuery } from "@apollo/client";
import { uploadSchemeDocument } from "@shared/api/rest";
import { errorMessage } from "@shared/api/errors";
import { useEffect, useState } from "react";
import type { SchemeDocument } from "./types";

export const DOCUMENTS_QUERY = gql`
  query Documents($schemeId: ID!) {
    documents(schemeId: $schemeId) {
      id
      fileName
      status
      pageCount
      chunkCount
      errorMessage
      createdAt
    }
  }
`;

const DELETE_DOCUMENT = gql`
  mutation DeleteDocument($id: ID!) {
    deleteDocument(id: $id)
  }
`;

const POLL_MS = 3000;

/** The documents of one scheme. Re-checks every 3 seconds while a PDF is still being read. */
export function useDocuments(schemeId: string) {
  const { data, loading, error, startPolling, stopPolling } = useQuery<{ documents: SchemeDocument[] }>(DOCUMENTS_QUERY, {
    variables: { schemeId },
  });
  const isProcessing = data?.documents.some((document) => document.status === "PROCESSING") ?? false;

  useEffect(() => {
    if (isProcessing) startPolling(POLL_MS);
    else stopPolling();
    return stopPolling;
  }, [isProcessing, startPolling, stopPolling]);

  return { documents: data?.documents, loading, error };
}

export function useUploadDocument(schemeId: string) {
  const apollo = useApolloClient();
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setPending(true);
    setError(null);
    try {
      await uploadSchemeDocument(schemeId, file);
      await apollo.refetchQueries({ include: [DOCUMENTS_QUERY] });
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setPending(false);
    }
  }
  return { upload, isPending, error };
}

export function useDeleteDocument() {
  const [run, state] = useMutation(DELETE_DOCUMENT, { refetchQueries: [DOCUMENTS_QUERY], awaitRefetchQueries: true });
  return { remove: (id: string) => run({ variables: { id } }), isPending: state.loading, error: state.error };
}
