import { gql, useApolloClient, useMutation, useQuery } from "@apollo/client";
import { useEffect, useState } from "react";
import { errorMessage } from "@/lib/api/errors";
import { uploadSchemeDocument } from "@/lib/api/rest";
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

  /** Resolves to an error sentence, or null when the upload worked. */
  async function upload(file: File): Promise<string | null> {
    setPending(true);
    try {
      await uploadSchemeDocument(schemeId, file);
      await apollo.refetchQueries({ include: [DOCUMENTS_QUERY] });
      return null;
    } catch (caught) {
      return errorMessage(caught);
    } finally {
      setPending(false);
    }
  }
  return { upload, isPending };
}

export function useDeleteDocument() {
  const [run, state] = useMutation(DELETE_DOCUMENT, { refetchQueries: [DOCUMENTS_QUERY], awaitRefetchQueries: true });
  return { remove: (id: string) => run({ variables: { id } }), isPending: state.loading };
}
