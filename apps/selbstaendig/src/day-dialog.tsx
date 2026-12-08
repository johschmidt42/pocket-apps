import { Button } from "@pocket-apps/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { Input } from "@pocket-apps/ui/components/input";
import { Field } from "@pocket-apps/ui/field";
import { useState } from "react";
import { z } from "zod";
import { dayError } from "./values.ts";

/** What the open dialog asks. */
export type DayQuestion = {
  /** What the question is about. A new ID starts the form again. */
  id: string;
  title: string;
  description: string;
  /** The name of the day field. */
  label: string;
  /** The name of the button that saves. */
  submit: string;
  /** The day at the start. `null`: the field is empty. */
  day: string | null;
  /** The first and the last day that the user can pick. `null`: no limit. */
  min: string | null;
  max: string | null;
};

type DayDialogProps = {
  /** `null`: the dialog is closed. */
  question: DayQuestion | null;
  /** `null`: the user left the field empty. */
  onSave: (day: string | null) => void;
  onClose: () => void;
};

/** Asks for the first day of a state of a group. The day can stay empty. */
export function DayDialog({ question, onSave, onClose }: DayDialogProps) {
  return (
    // The dialog has no trigger. Thus it calls onOpenChange only to close.
    <Dialog open={question !== null} onOpenChange={onClose}>
      <DialogContent>
        {question && <DayForm key={question.id} question={question} onSave={onSave} />}
      </DialogContent>
    </Dialog>
  );
}

type DayFormProps = { question: DayQuestion; onSave: (day: string | null) => void };

function DayForm({ question, onSave }: DayFormProps) {
  const [typed, setTyped] = useState(question.day ?? "");
  // The error shows only after the first try to save.
  const [triedSave, setTriedSave] = useState(false);

  const parsed = z.iso.date().safeParse(typed);
  const day = parsed.success ? parsed.data : null;
  const error = dayError(day, question.min, question.max, "Stand");
  const visibleError = triedSave ? error : null;

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTriedSave(true);
        if (error === null) onSave(day);
      }}
    >
      <DialogHeader>
        <DialogTitle>{question.title}</DialogTitle>
        <DialogDescription>{question.description}</DialogDescription>
      </DialogHeader>
      <Field id="state-day" label={question.label} error={visibleError}>
        <Input
          id="state-day"
          type="date"
          className="w-fit"
          value={typed}
          aria-invalid={visibleError !== null}
          onChange={(event) => {
            setTyped(event.target.value);
          }}
        />
      </Field>
      <DialogFooter>
        <Button type="submit">{question.submit}</Button>
      </DialogFooter>
    </form>
  );
}
