import { BrandMark } from "@shared/components/ui/BrandMark";
import { useTypewriter } from "../hooks/useTypewriter";
import type { ChatMessage } from "../types";
import { AnswerText } from "./AnswerText";
import { SourceList } from "./SourceList";
import "./MessageBubble.css";

export function UserMessage({ text }: { text: string }) {
  return (
    <div className="message message--user">
      <div className="message__bubble">{text}</div>
    </div>
  );
}

export function AssistantMessage({ message, reveal }: { message: ChatMessage; reveal: boolean }) {
  const { shown, done } = useTypewriter(message.content, reveal);
  return (
    <div className="message message--assistant">
      <BrandMark size={30} />
      <div className="message__body">
        <AnswerText text={shown} />
        {done && <SourceList sources={message.sources} />}
      </div>
    </div>
  );
}

/** Shown while the server searches the documents. */
export function ThinkingMessage() {
  return (
    <div className="message message--assistant" role="status">
      <BrandMark size={30} />
      <div className="message__body">
        <p className="thinking">
          Searching the scheme documents
          <span className="thinking__dots" aria-hidden>
            <i />
            <i />
            <i />
          </span>
        </p>
      </div>
    </div>
  );
}
