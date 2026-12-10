import { gql, useQuery } from "@apollo/client";
import type { SchemeFilter, SchemePage } from "./types";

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

/** One page of schemes. While the next page loads, the previous one stays on screen. */
export function useSchemes(filter: SchemeFilter, page: number, size = 12) {
  const { data, previousData, ...rest } = useQuery<{ schemes: SchemePage }>(SCHEMES_QUERY, {
    variables: { filter, page, size },
  });
  return { ...rest, schemes: (data ?? previousData)?.schemes };
}
