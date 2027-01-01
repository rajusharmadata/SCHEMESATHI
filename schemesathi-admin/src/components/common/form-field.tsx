import { cloneElement, useId, type ReactElement } from "react";
import { Label } from "@/components/ui/label";

interface FormFieldProps {
  label: string;
  hint?: string;
  /** One form control (input, textarea or select trigger). It gets the label's id automatically. */
  children: ReactElement<{ id?: string }>;
}

export function FormField({ label, hint, children }: FormFieldProps) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {cloneElement(children, { id })}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
