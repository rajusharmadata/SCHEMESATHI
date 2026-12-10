import { gql, useMutation, useQuery } from "@apollo/client";
import type { Scheme } from "@shared/schemes/types";

export const SAVED_QUERY = gql`
  query SavedSchemes {
    savedSchemes {
      id
      name
      category
      state
      description
      sourceUrl
      createdAt
    }
  }
`;

const SAVE_MUTATION = gql`
  mutation SaveScheme($schemeId: ID!) {
    saveScheme(schemeId: $schemeId) {
      id
    }
  }
`;

const UNSAVE_MUTATION = gql`
  mutation UnsaveScheme($schemeId: ID!) {
    unsaveScheme(schemeId: $schemeId)
  }
`;

export function useSavedSchemes() {
  return useQuery<{ savedSchemes: Scheme[] }>(SAVED_QUERY);
}

/** Bookmark on or off. Used by the schemes list and the saved list. */
export function useToggleSaved() {
  const options = { refetchQueries: ["SavedSchemes"], awaitRefetchQueries: true };
  const [save, saving] = useMutation(SAVE_MUTATION, options);
  const [unsave, unsaving] = useMutation(UNSAVE_MUTATION, options);

  return {
    isPending: saving.loading || unsaving.loading,
    toggle: (schemeId: string, shouldSave: boolean) => (shouldSave ? save : unsave)({ variables: { schemeId } }).catch(() => undefined),
  };
}
