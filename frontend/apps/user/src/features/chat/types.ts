export interface SourceReference {
  schemeId: string;
  schemeName: string;
  fileName: string;
  page: number;
  excerpt: string;
}

export type ChatRole = "USER" | "ASSISTANT";

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  sources: SourceReference[];
  createdAt: string;
}

export interface Answer {
  sessionId: string;
  answered: boolean;
  text: string;
  sources: SourceReference[];
}

/** Other pages can open the chat with a prepared question or an answer to show. */
export interface ChatLocationState {
  /** Text placed in the message box, not sent yet */
  draft?: string;
  /** Play the "typing" effect on the last answer (used after the eligibility check) */
  revealLast?: boolean;
}
