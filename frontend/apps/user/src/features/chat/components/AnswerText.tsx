import Markdown from "react-markdown";
import { cleanAnswerText } from "../utils";
import "./AnswerText.css";

/** Shows the assistant's text with its lists and bold parts. Links open in a new tab. */
export function AnswerText({ text }: { text: string }) {
  return (
    <div className="answer-text">
      <Markdown
        components={{
          a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
        }}
      >
        {cleanAnswerText(text)}
      </Markdown>
    </div>
  );
}
