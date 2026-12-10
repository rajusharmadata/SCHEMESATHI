import { Button } from "@shared/components/ui/Button";
import { ErrorNotice } from "@shared/components/ui/ErrorNotice";
import { RotateCw } from "lucide-react";
import type { ChatMessage } from "../types";
import { AssistantMessage, ThinkingMessage, UserMessage } from "./MessageBubble";

interface MessageListProps {
  messages: ChatMessage[];
  /** The assistant message that should play the typing effect */
  revealId: string | null;
  pendingQuestion: string | null;
  isAsking: boolean;
  error: string | null;
  onRetry: () => void;
}

export function MessageList({ messages, revealId, pendingQuestion, isAsking, error, onRetry }: MessageListProps) {
  return (
    <div role="log" aria-live="polite">
      {messages.map((message) =>
        message.role === "USER" ? (
          <UserMessage key={message.id} text={message.content} />
        ) : (
          <AssistantMessage key={message.id} message={message} reveal={message.id === revealId} />
        ),
      )}

      {pendingQuestion && <UserMessage text={pendingQuestion} />}
      {isAsking && <ThinkingMessage />}
      {error && !isAsking && (
        <ErrorNotice
          message={error}
          action={
            <Button size="sm" icon={<RotateCw size={14} />} onClick={onRetry}>
              Try again
            </Button>
          }
        />
      )}
    </div>
  );
}
