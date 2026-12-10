import { ArrowUp } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { MAX_QUESTION_LENGTH } from "../constants";
import "./Composer.css";

interface ComposerProps {
  /** true while an answer is being fetched */
  busy: boolean;
  onSend: (text: string) => void;
  /** Text to place in the box, for example from "Ask about this scheme" */
  initialValue?: string;
}

export function Composer({ busy, onSend, initialValue }: ComposerProps) {
  const [text, setText] = useState(initialValue ?? "");
  const boxRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (initialValue) setText(initialValue);
  }, [initialValue]);

  // Grow with the text, up to a limit.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight, 200)}px`;
  }, [text]);

  // Ready to type again as soon as the answer arrives.
  useEffect(() => {
    if (!busy) boxRef.current?.focus();
  }, [busy]);

  const canSend = !busy && text.trim().length > 0;

  function submit() {
    if (!canSend) return;
    onSend(text.trim());
    setText("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // isComposing: pressing Enter to pick a Hindi letter must not send the message.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  const nearLimit = text.length > MAX_QUESTION_LENGTH * 0.85;
  return (
    <div className="composer">
      <textarea
        ref={boxRef}
        className="composer__box"
        rows={1}
        value={text}
        maxLength={MAX_QUESTION_LENGTH}
        placeholder="Ask about a scheme"
        aria-label="Your question"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      {nearLimit && (
        <span className="composer__count">
          {text.length}/{MAX_QUESTION_LENGTH}
        </span>
      )}
      <button type="button" className="composer__send" disabled={!canSend} onClick={submit} aria-label="Send question">
        <ArrowUp size={20} />
      </button>
    </div>
  );
}
