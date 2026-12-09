import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Pencil, Star } from "lucide-react";
import { initials, phoneAddress } from "./contacts.ts";
import { CopyButton } from "./copy-button.tsx";
import { LINK_CLASS } from "./link-class.ts";
import { ABOVE_ROW_CLASS, LINKS_ABOVE_ROW_CLASS, ROW_BUTTON_CLASS } from "./row-button.ts";
import type { Contact } from "./schema.ts";

type ContactRowProps = {
  contact: Contact;
  /** True while the user changes the client. Then the row has the button that opens the dialog. */
  editing: boolean;
  onEdit: () => void;
};

/** One person at a client in a `<ul>`: the name, the role, the e-mail address and the phone. */
export function ContactRow({ contact, editing, onEdit }: ContactRowProps) {
  return (
    <li className="relative -mx-2 flex items-start gap-3 rounded-xl px-2 py-2 hover:bg-muted/50">
      <span
        aria-hidden
        className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-chart-1/15 text-xs font-semibold text-chart-1"
      >
        {initials(contact.name)}
      </span>
      <div
        className={cn("flex min-w-0 flex-1 flex-col text-sm wrap-anywhere", LINKS_ABOVE_ROW_CLASS)}
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium">{contact.name}</span>
          {contact.reference && (
            <Badge variant="secondary">
              <Star />
              Referenz
            </Badge>
          )}
        </div>
        {contact.role !== "" && <span className="text-muted-foreground">{contact.role}</span>}
        {contact.email !== "" && (
          <div className="flex items-center gap-1">
            <a href={`mailto:${contact.email}`} className={LINK_CLASS}>
              {contact.email}
            </a>
            <span className={cn("flex shrink-0 text-muted-foreground", ABOVE_ROW_CLASS)}>
              <CopyButton text={contact.email} name={`E-Mail von ${contact.name}`} />
            </span>
          </div>
        )}
        {contact.phone !== "" && (
          <div className="flex items-center gap-1">
            <a href={`tel:${phoneAddress(contact.phone)}`} className={LINK_CLASS}>
              {contact.phone}
            </a>
            <span className={cn("flex shrink-0 text-muted-foreground", ABOVE_ROW_CLASS)}>
              <CopyButton text={contact.phone} name={`Telefon von ${contact.name}`} />
            </span>
          </div>
        )}
        {contact.note !== "" && (
          <span className="text-xs text-muted-foreground">{contact.note}</span>
        )}
      </div>
      {editing && (
        <Button
          size="icon-sm"
          variant="outline"
          className={ROW_BUTTON_CLASS}
          aria-label={`Kontakt ${contact.name} bearbeiten`}
          title={`Kontakt ${contact.name} bearbeiten`}
          onClick={onEdit}
        >
          <Pencil />
        </Button>
      )}
    </li>
  );
}
