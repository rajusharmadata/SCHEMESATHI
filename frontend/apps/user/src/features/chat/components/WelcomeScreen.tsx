import { BrandMark } from "@shared/components/ui/BrandMark";
import { SUGGESTED_QUESTIONS } from "../constants";
import "./WelcomeScreen.css";

/** The empty chat: says what to do and offers questions to start with. */
export function WelcomeScreen({ onPick }: { onPick: (question: string) => void }) {
  return (
    <div className="welcome">
      <BrandMark size={52} />
      <h1 className="welcome__title">Which scheme are you looking for?</h1>
      <p className="welcome__text">
        Ask in English or हिन्दी. Every answer comes from official scheme documents, with the page where it was found.
      </p>
      <ul className="welcome__prompts">
        {SUGGESTED_QUESTIONS.map((question) => (
          <li key={question}>
            <button type="button" className="welcome__prompt" onClick={() => onPick(question)}>
              {question}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
