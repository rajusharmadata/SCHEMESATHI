import { ErrorNotice } from "@shared/components/ui/ErrorNotice";
import { Spinner } from "@shared/components/ui/Spinner";
import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { Composer } from "./components/Composer";
import { MessageList } from "./components/MessageList";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { useChat } from "./hooks/useChat";
import { useStickToBottom } from "./hooks/useStickToBottom";
import "./ChatPage.css";

/** The main screen. /chat is a new conversation, /chat/:sessionId is an existing one. */
export function ChatPage() {
  const { sessionId } = useParams();
  const chat = useChat(sessionId);
  const { scrollRef, contentRef, stickToBottom } = useStickToBottom();

  useEffect(() => {
    stickToBottom();
  }, [sessionId, stickToBottom]);

  function handleSend(text: string) {
    stickToBottom();
    void chat.send(text);
  }

  const isEmpty = chat.messages.length === 0 && !chat.pendingQuestion && !chat.error;

  let content;
  if (chat.isLoadingMessages) {
    content = (
      <div className="chat__center">
        <Spinner size={28} />
      </div>
    );
  } else if (chat.loadError) {
    content = (
      <div className="chat__center">
        <ErrorNotice message={chat.loadError} />
        <Link to="/chat">Start a new chat</Link>
      </div>
    );
  } else if (isEmpty) {
    content = <WelcomeScreen onPick={handleSend} />;
  } else {
    content = (
      <MessageList
        messages={chat.messages}
        revealId={chat.revealId}
        pendingQuestion={chat.pendingQuestion}
        isAsking={chat.isAsking}
        error={chat.error}
        onRetry={chat.retry}
      />
    );
  }

  return (
    <div className="chat">
      <div className="chat__scroll" ref={scrollRef}>
        <div className="chat__content" ref={contentRef}>
          {content}
        </div>
      </div>
      <div className="chat__footer">
        <Composer busy={chat.isAsking} onSend={handleSend} initialValue={chat.draft} />
        <p className="chat__note">Answers come only from official documents we have. Confirm details on the scheme's website.</p>
      </div>
    </div>
  );
}
