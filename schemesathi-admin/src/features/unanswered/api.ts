import { gql, useQuery } from "@apollo/client";

export interface UnansweredQuestion {
  id: string;
  question: string;
  createdAt: string;
}

const UNANSWERED_QUERY = gql`
  query UnansweredQuestions($page: Int, $size: Int) {
    unansweredQuestions(page: $page, size: $size) {
      id
      question
      createdAt
    }
  }
`;

export function useUnansweredQuestions(page: number, size: number) {
  const { data, previousData, ...rest } = useQuery<{ unansweredQuestions: UnansweredQuestion[] }>(UNANSWERED_QUERY, {
    variables: { page, size },
  });
  return { ...rest, questions: (data ?? previousData)?.unansweredQuestions };
}
