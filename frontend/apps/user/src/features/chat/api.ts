import { ApolloClient, gql, useMutation, useQuery } from "@apollo/client";
import type { Answer, ChatMessage, ChatSession } from "./types";

export const CHAT_SESSIONS = gql`
  query ChatSessions {
    chatSessions {
      id
      title
      createdAt
      updatedAt
    }
  }
`;

export const CHAT_MESSAGES = gql`
  query ChatMessages($sessionId: ID!) {
    chatMessages(sessionId: $sessionId) {
      id
      role
      content
      createdAt
      sources {
        schemeId
        schemeName
        fileName
        page
        excerpt
      }
    }
  }
`;

const ASK_MUTATION = gql`
  mutation AskQuestion($input: AskQuestionInput!) {
    askQuestion(input: $input) {
      sessionId
      answered
      text
    }
  }
`;

const DELETE_SESSION_MUTATION = gql`
  mutation DeleteChatSession($id: ID!) {
    deleteChatSession(id: $id)
  }
`;

export function useChatSessions() {
  return useQuery<{ chatSessions: ChatSession[] }>(CHAT_SESSIONS);
}

/** The messages of one conversation. Does nothing for a new chat (no session id yet). */
export function useChatMessages(sessionId: string | undefined) {
  return useQuery<{ chatMessages: ChatMessage[] }, { sessionId: string }>(CHAT_MESSAGES, {
    variables: { sessionId: sessionId ?? "" },
    skip: !sessionId,
  });
}

/** Loads a conversation from the server (never from the cache) and returns its messages. */
export async function fetchMessages(client: ApolloClient<object>, sessionId: string): Promise<ChatMessage[]> {
  const { data } = await client.query<{ chatMessages: ChatMessage[] }>({
    query: CHAT_MESSAGES,
    variables: { sessionId },
    fetchPolicy: "network-only",
  });
  return data.chatMessages;
}

/** Returns a function that sends one question. Leave sessionId empty to start a new conversation. */
export function useAskQuestion() {
  const [run] = useMutation<{ askQuestion: Answer }>(ASK_MUTATION);
  return async (question: string, sessionId?: string): Promise<Answer> => {
    const result = await run({ variables: { input: { sessionId: sessionId ?? null, question } } });
    return result.data!.askQuestion;
  };
}

export function useDeleteChatSession() {
  const [run, state] = useMutation(DELETE_SESSION_MUTATION, { refetchQueries: [CHAT_SESSIONS], awaitRefetchQueries: true });
  return { remove: (id: string) => run({ variables: { id } }), isPending: state.loading };
}
