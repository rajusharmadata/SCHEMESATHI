import { Button } from "@shared/components/ui/Button";
import { ErrorNotice } from "@shared/components/ui/ErrorNotice";
import { Field } from "@shared/components/ui/Field";
import { useApolloClient } from "@apollo/client";
import { errorMessage } from "@shared/api/errors";
import { INDIAN_STATES } from "@shared/schemes/constants";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { CHAT_SESSIONS, fetchMessages } from "../chat/api";
import type { ChatLocationState } from "../chat/types";
import { useCheckEligibility } from "./api";
import "./EligibilityPage.css";

const OCCUPATIONS = ["Farmer", "Student", "Daily wage worker", "Self-employed", "Weaver or artisan", "Homemaker", "Senior citizen", "Unemployed"];

export function EligibilityPage() {
  const navigate = useNavigate();
  const [age, setAge] = useState("");
  const [income, setIncome] = useState("");
  const [state, setState] = useState("");
  const [occupation, setOccupation] = useState("");

  const apollo = useApolloClient();
  const { check, isPending } = useCheckEligibility();
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const answer = await check({ age: Number(age), annualIncome: Number(income), state, occupation: occupation.trim() });
      // Load the saved conversation first, so the chat opens already filled.
      await fetchMessages(apollo, answer.sessionId);
      void apollo.refetchQueries({ include: [CHAT_SESSIONS] });
      const chatState: ChatLocationState = { revealLast: true };
      navigate(`/chat/${answer.sessionId}`, { state: chatState });
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  return (
    <div className="page">
      <div className="page__inner eligibility">
        <h1 className="page__title">Check what you can get</h1>
        <p className="page__intro">
          Tell us a little about yourself. We search the official documents and list the schemes that may fit, with the page each one comes from.
        </p>

        <form className="eligibility__form" onSubmit={handleSubmit}>
          <div className="eligibility__row">
            <Field label="Age">
              <input className="input" type="number" inputMode="numeric" min={0} max={120} required value={age} onChange={(e) => setAge(e.target.value)} />
            </Field>
            <Field label="Yearly family income (₹)">
              <input className="input" type="number" inputMode="numeric" min={0} required value={income} onChange={(e) => setIncome(e.target.value)} />
            </Field>
          </div>

          <Field label="State">
            <select className="select" required value={state} onChange={(e) => setState(e.target.value)}>
              <option value="" disabled>
                Choose your state
              </option>
              {INDIAN_STATES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </Field>

          <Field label="What do you do?" hint="Pick one or type your own.">
            <input
              className="input"
              list="occupations"
              maxLength={100}
              required
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
            />
          </Field>
          <datalist id="occupations">
            {OCCUPATIONS.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>

          {error && <ErrorNotice message={error} />}

          <Button type="submit" variant="primary" loading={isPending}>
            {isPending ? "Reading scheme documents" : "Find my schemes"}
          </Button>
        </form>
      </div>
    </div>
  );
}
