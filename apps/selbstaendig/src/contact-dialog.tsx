import { Button } from "@pocket-apps/ui/components/button";
import { Checkbox } from "@pocket-apps/ui/components/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { Field } from "@pocket-apps/ui/field";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import type { ContactInput } from "./contacts.ts";
import type { Contact } from "./schema.ts";
import { isEmail } from "./values.ts";

/** What the dialog does. */
export type ContactDialogState =
  { kind: "closed" } | { kind: "new" } | { kind: "edit"; contact: Contact };

export type ContactDialogProps = {
  state: ContactDialogState;
  /** Whose contact it is, for example "Eine Person bei „Muster GmbH“." */
  description: string;
  /** True for a client or a platform: the user can mark the person as a reference. */
  withReference: boolean;
  onSave: (input: ContactInput) => void;
  /** Removes the contact of the dialog. */
  onRemove: () => void;
  onClose: () => void;
};

/** Adds a contact to a client, a platform or an application, or changes or removes a contact. */
export function ContactDialog({ state, onClose, ...props }: ContactDialogProps) {
  return (
    // The dialog has no trigger. Thus it calls onOpenChange only to close.
    <Dialog open={state.kind !== "closed"} onOpenChange={onClose}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {state.kind !== "closed" && (
          <ContactForm
            key={state.kind === "edit" ? state.contact.id : "new"}
            contact={state.kind === "edit" ? state.contact : null}
            {...props}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

type ContactFormProps = Omit<ContactDialogProps, "state" | "onClose"> & {
  /** The contact to change, or `null` for a new contact. */
  contact: Contact | null;
};

function ContactForm({ contact, description, withReference, onSave, onRemove }: ContactFormProps) {
  const [name, setName] = useState(contact?.name ?? "");
  const [role, setRole] = useState(contact?.role ?? "");
  const [email, setEmail] = useState(contact?.email ?? "");
  const [phone, setPhone] = useState(contact?.phone ?? "");
  const [note, setNote] = useState(contact?.note ?? "");
  const [reference, setReference] = useState(contact?.reference ?? false);
  // The errors show only after the first try to save.
  const [triedSave, setTriedSave] = useState(false);

  const errors = {
    name: name.trim() === "" ? "Gib einen Namen ein." : null,
    email:
      email.trim() === "" || isEmail(email.trim())
        ? null
        : "Gib eine E-Mail-Adresse ein, zum Beispiel name@example.com, oder lass das Feld leer.",
  };
  const visibleError = (error: string | null) => (triedSave ? error : null);

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTriedSave(true);
        if (errors.name !== null || errors.email !== null) return;
        onSave({
          name: name.trim(),
          role: role.trim(),
          email: email.trim(),
          phone: phone.trim(),
          note: note.trim(),
          reference,
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>{contact ? "Kontakt bearbeiten" : "Neuer Kontakt"}</DialogTitle>
        <DialogDescription>
          {description} Alle Felder außer dem Namen können leer bleiben.
        </DialogDescription>
      </DialogHeader>
      <Field id="contact-name" label="Name" error={visibleError(errors.name)}>
        <Input
          id="contact-name"
          autoComplete="off"
          value={name}
          aria-invalid={visibleError(errors.name) !== null}
          onChange={(event) => {
            setName(event.target.value);
          }}
        />
      </Field>
      <Field id="contact-role" label="Rolle (optional)">
        <Input
          id="contact-role"
          value={role}
          placeholder="z. B. Projektleiter"
          onChange={(event) => {
            setRole(event.target.value);
          }}
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="contact-email" label="E-Mail (optional)" error={visibleError(errors.email)}>
          <Input
            id="contact-email"
            type="email"
            autoComplete="off"
            value={email}
            aria-invalid={visibleError(errors.email) !== null}
            onChange={(event) => {
              setEmail(event.target.value);
            }}
          />
        </Field>
        <Field id="contact-phone" label="Telefon (optional)">
          <Input
            id="contact-phone"
            type="tel"
            autoComplete="off"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
            }}
          />
        </Field>
      </div>
      <Field id="contact-note" label="Notiz (optional)">
        <Input
          id="contact-note"
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
          }}
        />
      </Field>
      {withReference && (
        <div className="flex items-start gap-2 rounded-lg bg-muted/60 p-3">
          <Checkbox
            id="contact-reference"
            className="mt-0.5 pointer-coarse:size-5"
            checked={reference}
            onCheckedChange={(checked) => {
              setReference(checked === true);
            }}
          />
          <div className="flex flex-col gap-1">
            <Label htmlFor="contact-reference" className="cursor-pointer">
              Referenz
            </Label>
            <p className="text-xs text-muted-foreground">
              Die Person ist einverstanden, dass du sie als Referenz für deine Arbeit nennst.
            </p>
          </div>
        </div>
      )}
      <DialogFooter className="sm:justify-between">
        {contact ? (
          <Button type="button" variant="destructive" onClick={onRemove}>
            <Trash2 data-icon="inline-start" />
            Kontakt löschen
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit">Speichern</Button>
      </DialogFooter>
    </form>
  );
}
