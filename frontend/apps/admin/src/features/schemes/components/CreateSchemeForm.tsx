import { errorMessage } from "@shared/api/errors";
import { Button } from "@shared/components/ui/Button";
import { ErrorNotice } from "@shared/components/ui/ErrorNotice";
import { Field } from "@shared/components/ui/Field";
import { INDIAN_STATES, SCHEME_CATEGORIES } from "@shared/schemes/constants";
import { useState, type FormEvent } from "react";
import { useCreateScheme } from "../api";
import type { SchemeFormValues } from "../types";
import "./CreateSchemeForm.css";

const EMPTY: SchemeFormValues = { name: "", category: "", state: "", description: "", sourceUrl: "" };

export function CreateSchemeForm({ onCreated }: { onCreated: () => void }) {
  const [values, setValues] = useState(EMPTY);
  const { create, isPending } = useCreateScheme();
  const [error, setError] = useState<string | null>(null);

  const set = (field: keyof SchemeFormValues) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [field]: event.target.value }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await create(values);
      setValues(EMPTY);
      onCreated();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  return (
    <form className="create-scheme" onSubmit={handleSubmit}>
      <Field label="Scheme name">
        <input className="input" required maxLength={200} value={values.name} onChange={set("name")} />
      </Field>
      <div className="create-scheme__row">
        <Field label="Category">
          <select className="select" value={values.category} onChange={set("category")}>
            <option value="">No category</option>
            {SCHEME_CATEGORIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <Field label="State" hint="Leave empty if it applies to all of India.">
          <select className="select" value={values.state} onChange={set("state")}>
            <option value="">All India</option>
            {INDIAN_STATES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Short description">
        <textarea className="textarea" rows={3} value={values.description} onChange={set("description")} />
      </Field>
      <Field label="Official website">
        <input className="input" type="url" placeholder="https://" value={values.sourceUrl} onChange={set("sourceUrl")} />
      </Field>
      {error && <ErrorNotice message={error} />}
      <Button type="submit" variant="primary" loading={isPending}>
        Add scheme
      </Button>
    </form>
  );
}
