import { env } from "@/lib/env";
import { ApiError, GENERIC_ERROR } from "./errors";
import { getAccessToken } from "./token";

export const MAX_UPLOAD_MB = 20;

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`${env.apiUrl}${path}`, init);
  } catch {
    throw new ApiError("Cannot reach the server. Check your connection and try again.", 0);
  }
}

/** The backend explains errors as { detail: "..." }. */
async function throwProblem(response: Response): Promise<never> {
  const problem = (await response.json().catch(() => null)) as { detail?: string } | null;
  throw new ApiError(problem?.detail ?? GENERIC_ERROR, response.status);
}

/**
 * A POST without a login token. Used for the login call itself:
 * an old token in the header would make the server answer 401.
 */
export async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await send(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) await throwProblem(response);
  return (await response.json()) as T;
}

/** Uploads one PDF for a scheme. GraphQL cannot upload files, so this is the one REST call after login. */
export async function uploadSchemeDocument(schemeId: string, file: File): Promise<void> {
  const form = new FormData();
  form.append("file", file);

  const token = getAccessToken();
  const response = await send(`/api/schemes/${schemeId}/documents`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {}, // no Content-Type: the browser adds the boundary
    body: form,
  });
  if (response.ok) return;
  if (response.status === 413) throw new ApiError(`This file is too large. The limit is ${MAX_UPLOAD_MB} MB.`, 413);
  if (response.status === 403) throw new ApiError("Only admins can upload documents.", 403);
  await throwProblem(response);
}
