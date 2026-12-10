import { gql, useMutation } from "@apollo/client";
import { SCHEMES_QUERY } from "@shared/schemes/api";
import type { SchemeFormValues } from "./types";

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
