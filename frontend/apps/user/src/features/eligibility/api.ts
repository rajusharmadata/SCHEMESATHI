import { gql, useMutation } from "@apollo/client";
import type { Answer } from "../chat/types";

export interface EligibilityInput {
  age: number;
  annualIncome: number;
  state: string;
  occupation: string;
}

const CHECK_MUTATION = gql`
  mutation CheckEligibility($input: EligibilityInput!) {
    checkEligibility(input: $input) {
      sessionId
      answered
      text
    }
  }
`;

/** The answer is saved as a new conversation, so the caller opens it in the chat. */
export function useCheckEligibility() {
  const [run, state] = useMutation<{ checkEligibility: Answer }, { input: EligibilityInput }>(CHECK_MUTATION);
  return {
    check: async (input: EligibilityInput) => (await run({ variables: { input } })).data!.checkEligibility,
    isPending: state.loading,
  };
}
