import { useApolloClient } from "@apollo/client";
import { errorMessage } from "@shared/api/errors";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CHAT_SESSIONS, fetchMessages, useAskQuestion, useChatMessages } from "../api";
import type { ChatLocationState, ChatMessage } from "../types";

/** A question that was sent and is still waiting for its answer. */
interface PendingQuestion {
  text: string;
  /** How many messages the conversation had when we sent it. The answer adds two more. */
  messageCountBefore: number;
}

const NO_MESSAGES: ChatMessage[] = [];

function lastAssistantId(messages: ChatMessage[]): string | null {
  return [...messages].reverse().find((message) => message.role === "ASSISTANT")?.id ?? null;
}

/**
 * Everything one chat screen needs: the saved messages, sending a question,
 * the "waiting" state, errors and the typing effect on the newest answer.
 * Pass undefined as sessionId for a new chat.
 */
export function useChat(sessionId: string | undefined) {
  const apollo = useApolloClient();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state ?? null) as ChatLocationState | null;

  const { data, loading, error: loadError } = useChatMessages(sessionId);
  const loadedMessages = data?.chatMessages;
  const messages = loadedMessages ?? NO_MESSAGES;
  const ask = useAskQuestion();

  const [pending, setPending] = useState<PendingQuestion | null>(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealId, setRevealId] = useState<string | null>(null);
  const ownNavigation = useRef<string | null>(null);

  // Opening another conversation starts from a clean screen.
  // (Not when we ourselves moved a new chat to its new address.)
  useEffect(() => {
    if (ownNavigation.current === sessionId) {
      ownNavigation.current = null;
      return;
    }
    setPending(null);
    setAsking(false);
    setError(null);
    setRevealId(null);
  }, [sessionId]);

  // Arriving from the eligibility check: play the typing effect on its answer once.
  useEffect(() => {
    if (!locationState?.revealLast || !loadedMessages) return;
    setRevealId(lastAssistantId(loadedMessages));
    navigate(location.pathname, { replace: true, state: null });
  }, [locationState?.revealLast, loadedMessages, navigate, location.pathname]);

  // The saved messages now contain the answer, so the temporary question bubble is no longer needed.
  const answerIsSaved = pending !== null && messages.length >= pending.messageCountBefore + 2;
  useEffect(() => {
    if (answerIsSaved) setPending(null);
  }, [answerIsSaved]);

  const send = useCallback(
    async (text: string) => {
      setPending({ text, messageCountBefore: messages.length });
      setAsking(true);
      setError(null);
      setRevealId(null);
      try {
        const answer = await ask(text, sessionId);
        const saved = await fetchMessages(apollo, answer.sessionId);
        setRevealId(lastAssistantId(saved));
        if (answer.sessionId !== sessionId) {
          ownNavigation.current = answer.sessionId;
          navigate(`/chat/${answer.sessionId}`, { replace: true });
        }
      } catch (caught) {
        setError(errorMessage(caught));
      } finally {
        setAsking(false);
        void apollo.refetchQueries({ include: [CHAT_SESSIONS] });
      }
    },
    [ask, apollo, messages.length, navigate, sessionId],
  );

  const retry = useCallback(() => {
    if (pending) void send(pending.text);
  }, [pending, send]);

  return {
    messages,
    isLoadingMessages: Boolean(sessionId) && loading && !data,
    loadError: loadError ? errorMessage(loadError) : null,
    pendingQuestion: answerIsSaved ? null : (pending?.text ?? null),
    isAsking: asking,
    error,
    revealId,
    draft: locationState?.draft,
    send,
    retry,
  };
}
