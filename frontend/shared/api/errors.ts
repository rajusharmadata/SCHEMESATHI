import { ApolloError } from "@apollo/client";

/** An error from a REST call (login, upload). The message is safe to show. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const GENERIC_ERROR = "Something went wrong. Please try again.";

/** Turns any error into one sentence a person can read. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;

  if (error instanceof ApolloError) {
    const first = error.graphQLErrors[0];
    if (first) return first.message.startsWith("INTERNAL_ERROR") ? GENERIC_ERROR : first.message;

    const status = (error.networkError as { statusCode?: number } | null)?.statusCode;
    if (status === 401) return "Your session has expired. Please log in again.";
    if (status === 403) return "You do not have permission to do this.";
    if (error.networkError) return "Cannot reach the server. Check your connection and try again.";
  }
  return GENERIC_ERROR;
}
