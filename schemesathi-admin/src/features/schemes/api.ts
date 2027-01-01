import { gql, useMutation, useQuery } from "@apollo/client";
import type { SchemeFilter, SchemeFormValues, SchemePage } from "./types";

export const SCHEMES_QUERY = gql`
  query Schemes($filter: SchemeFilter, $page: Int, $size: Int) {
    schemes(filter: $filter, page: $page, size: $size) {
      totalItems
      page
      size
      totalPages
      items {
        id
        name
        category
        state
        description
        sourceUrl
        createdAt
      }
    }
  }
`;

const CREATE_SCHEME = gql`
  mutation CreateScheme($input: SchemeInput!) {
    createScheme(input: $input) {
      id
    }
  }
`;

const DELETE_SCHEME = gql`
  mutation DeleteScheme($id: ID!) {
    deleteScheme(id: $id)
  }
`;

/** One page of schemes. While the next page loads, the previous one stays on screen. */
export function useSchemes(filter: SchemeFilter, page: number, size: number) {
  const { data, previousData, ...rest } = useQuery<{ schemes: SchemePage }>(SCHEMES_QUERY, {
    variables: { filter, page, size },
  });
  return { ...rest, schemes: (data ?? previousData)?.schemes };
}

/** Empty text boxes are sent as null, so the backend stores "nothing" instead of "". */
function toInput(values: SchemeFormValues) {
  const orNull = (text: string) => text.trim() || null;
  return {
    name: values.name.trim(),
    category: orNull(values.category),
    state: orNull(values.state),
    description: orNull(values.description),
    sourceUrl: orNull(values.sourceUrl),
  };
}

const REFRESH_LIST = { refetchQueries: [SCHEMES_QUERY], awaitRefetchQueries: true };

export function useCreateScheme() {
  const [run, state] = useMutation(CREATE_SCHEME, REFRESH_LIST);
  return { create: (values: SchemeFormValues) => run({ variables: { input: toInput(values) } }), isPending: state.loading };
}

export function useDeleteScheme() {
  const [run, state] = useMutation(DELETE_SCHEME, REFRESH_LIST);
  return { remove: (id: string) => run({ variables: { id } }), isPending: state.loading };
}
