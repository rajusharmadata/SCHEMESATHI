"use client";

import { Loader2, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ErrorNotice } from "@/components/common/error-notice";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api/errors";
import { useCreateScheme } from "../api";
import { INDIAN_STATES, NONE, SCHEME_CATEGORIES } from "../constants";
import type { SchemeFormValues } from "../types";

const EMPTY: SchemeFormValues = { name: "", category: "", state: "", description: "", sourceUrl: "" };

export function CreateSchemeDialog() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> New scheme
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New scheme</DialogTitle>
          <DialogDescription>Add the scheme first, then upload its official PDF.</DialogDescription>
        </DialogHeader>
        {/* The form lives inside the dialog, so it starts empty every time the dialog opens. */}
        <CreateSchemeForm onCreated={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function CreateSchemeForm({ onCreated }: { onCreated: () => void }) {
  const [values, setValues] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const { create, isPending } = useCreateScheme();

  const set = (field: keyof SchemeFormValues) => (value: string) => setValues((current) => ({ ...current, [field]: value }));
  const fromSelect = (field: keyof SchemeFormValues) => (value: string) => set(field)(value === NONE ? "" : value);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await create(values);
      toast.success(`"${values.name.trim()}" added`);
      onCreated();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <FormField label="Scheme name">
        <Input required maxLength={200} value={values.name} onChange={(e) => set("name")(e.target.value)} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Category">
          <Select value={values.category || NONE} onValueChange={fromSelect("category")}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>No category</SelectItem>
              {SCHEME_CATEGORIES.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>

        <FormField label="State" hint="Leave as All India if it applies everywhere.">
          <Select value={values.state || NONE} onValueChange={fromSelect("state")}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>All India</SelectItem>
              {INDIAN_STATES.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <FormField label="Short description">
        <Textarea rows={3} value={values.description} onChange={(e) => set("description")(e.target.value)} />
      </FormField>

      <FormField label="Official website">
        <Input type="url" placeholder="https://" value={values.sourceUrl} onChange={(e) => set("sourceUrl")(e.target.value)} />
      </FormField>

      {error && <ErrorNotice message={error} />}

      <Button type="submit" disabled={isPending} className="justify-self-end">
        {isPending && <Loader2 className="animate-spin" />}
        Add scheme
      </Button>
    </form>
  );
}
