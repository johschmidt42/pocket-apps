import type { Business, Contact } from "./schema.ts";

/** The fields of a contact that the user types. */
export type ContactInput = Omit<Contact, "id">;

/** An item that has contacts: a client, a platform or an application. */
export type ContactOwner = { id: string; title: string; contacts: Contact[] };

function changeContacts(
  data: Business,
  change: (contacts: readonly Contact[], ownerId: string) => Contact[],
): Business {
  const changeOwner = <T extends ContactOwner>(owner: T): T => ({
    ...owner,
    contacts: change(owner.contacts, owner.id),
  });
  return {
    ...data,
    clients: data.clients.map(changeOwner),
    platforms: data.platforms.map(changeOwner),
    applications: data.applications.map(changeOwner),
  };
}

/** Adds a contact at the end of the contacts of the client, platform or application `ownerId`. */
export function addContact(
  data: Business,
  ownerId: string,
  id: string,
  input: ContactInput,
): Business {
  return changeContacts(data, (contacts, owner) =>
    owner === ownerId ? [...contacts, { ...input, id }] : [...contacts],
  );
}

export function changeContact(data: Business, contactId: string, input: ContactInput): Business {
  return changeContacts(data, (contacts) =>
    contacts.map((contact) => (contact.id === contactId ? { ...input, id: contactId } : contact)),
  );
}

/** Removes the contact. A project with this contact then has no contact. */
export function removeContact(data: Business, contactId: string): Business {
  const withoutContact = changeContacts(data, (contacts) =>
    contacts.filter((contact) => contact.id !== contactId),
  );
  return {
    ...withoutContact,
    projects: withoutContact.projects.map((project) =>
      project.contactId === contactId ? { ...project, contactId: null } : project,
    ),
  };
}

/** The client, the platform or the application with the ID `ownerId`, or `null`. */
export function findContactOwner(data: Business, ownerId: string): ContactOwner | null {
  const owners: ContactOwner[] = [...data.clients, ...data.platforms, ...data.applications];
  return owners.find((item) => item.id === ownerId) ?? null;
}

/** The number of contacts of the client, platform or application `ownerId`. 0 for another ID. */
export function contactCount(data: Business, ownerId: string): number {
  return findContactOwner(data, ownerId)?.contacts.length ?? 0;
}

/** The first letters of the first and the last word of a name: "Anna Maria Beispiel" gives "AB". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const first = words[0]?.charAt(0) ?? "";
  const last = words.length > 1 ? (words.at(-1)?.charAt(0) ?? "") : "";
  return (first + last).toUpperCase();
}

/**
 * The address for a phone link: only the digits and a plus sign. "0221 456-0" gives "02214560".
 * A "(0)" after the country code is not part of the number: "+49 (0) 221 456" gives "+49221456".
 */
export function phoneAddress(phone: string): string {
  return phone.replace(/^(\s*\+\d+\s*)\(0\)/, "$1").replaceAll(/[^\d+]/g, "");
}
