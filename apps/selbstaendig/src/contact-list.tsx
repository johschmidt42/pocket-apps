import { Button } from "@pocket-apps/ui/components/button";
import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { ContactDialog, type ContactDialogState } from "./contact-dialog.tsx";
import { ContactRow } from "./contact-row.tsx";
import { addContact, changeContact, findContactOwner, removeContact } from "./contacts.ts";
import { newId } from "./facts.ts";
import { useDataFile } from "./schema.ts";

/** What the contact dialog works on. The dialog gets the contact from the data of the moment. */
type ContactTarget = { kind: "closed" } | { kind: "new" } | { kind: "edit"; contactId: string };

type ContactListProps = {
  /** The ID of a client, of a platform or of an application. */
  ownerId: string;
  /** True while the user changes the owner. Then the list shows the buttons to change it. */
  editing: boolean;
  /** True for the persons of an application: they have no mark "Referenz". */
  ofApplication?: boolean;
};

/**
 * The persons at one client or platform, or of one application, and the dialog that changes them.
 * It shows nothing for an ID that no such item has. Use it only inside `DataFileProvider`.
 */
export function ContactList({ ownerId, editing, ofApplication = false }: ContactListProps) {
  const { data, update } = useDataFile();
  const [target, setTarget] = useState<ContactTarget>({ kind: "closed" });
  const headingId = useId();

  const partner = findContactOwner(data, ownerId);
  if (!partner) return null;

  const edited =
    target.kind === "edit"
      ? partner.contacts.find((contact) => contact.id === target.contactId)
      : undefined;
  // A contact that is gone (for example after a load of another version) closes the dialog.
  const dialog: ContactDialogState =
    target.kind === "edit"
      ? edited
        ? { kind: "edit", contact: edited }
        : { kind: "closed" }
      : target;

  function closeDialog() {
    setTarget({ kind: "closed" });
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1 border-t pt-3">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h4 id={headingId} className="text-sm font-semibold">
          Kontakte
        </h4>
        {editing && (
          <Button
            size="sm"
            variant="outline"
            aria-label={`Kontakt zu ${partner.title} hinzufügen`}
            onClick={() => {
              setTarget({ kind: "new" });
            }}
          >
            <Plus data-icon="inline-start" />
            Kontakt
          </Button>
        )}
      </div>
      {partner.contacts.length === 0 ? (
        <p className="text-muted-foreground">
          {ofApplication
            ? "Noch keine Kontakte, zum Beispiel die Person beim Vermittler."
            : "Noch keine Kontakte, zum Beispiel ein Ansprechpartner oder eine Referenz."}
        </p>
      ) : (
        <ul aria-labelledby={headingId} className="flex flex-col">
          {partner.contacts.map((contact) => (
            <ContactRow
              key={contact.id}
              contact={contact}
              editing={editing}
              onEdit={() => {
                setTarget({ kind: "edit", contactId: contact.id });
              }}
            />
          ))}
        </ul>
      )}
      <ContactDialog
        state={dialog}
        description={
          ofApplication
            ? `Eine Person der Bewerbung „${partner.title}“.`
            : `Eine Person bei „${partner.title}“.`
        }
        withReference={!ofApplication}
        onSave={(input) => {
          if (target.kind === "edit") {
            const { contactId } = target;
            update((business) => changeContact(business, contactId, input));
          } else {
            update((business) => addContact(business, ownerId, newId(), input));
          }
          closeDialog();
        }}
        onRemove={() => {
          if (!edited) return;
          if (!window.confirm(`Kontakt „${edited.name}“ löschen?`)) return;
          const { id } = edited;
          update((business) => removeContact(business, id));
          closeDialog();
        }}
        onClose={closeDialog}
      />
    </section>
  );
}
