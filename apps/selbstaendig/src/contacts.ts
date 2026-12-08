import type { Business, Contact, Partner } from "./schema.ts";

/** The fields of a contact that the user types. */
export type ContactInput = Omit<Contact, "id">;

function changeContacts(
  data: Business,
  change: (contacts: readonly Contact[], partner: Partner) => Contact[],
): Business {
  const changePartner = (partner: Partner) => ({
    ...partner,
    contacts: change(partner.contacts, partner),
  });
  return {
    ...data,
    clients: data.clients.map(changePartner),
    platforms: data.platforms.map(changePartner),
  };
}

/** Adds a contact at the end of the contacts of the client or the platform `partnerId`. */
export function addContact(
  data: Business,
  partnerId: string,
  id: string,
  input: ContactInput,
): Business {
  return changeContacts(data, (contacts, partner) =>
    partner.id === partnerId ? [...contacts, { ...input, id }] : [...contacts],
  );
}

export function changeContact(data: Business, contactId: string, input: ContactInput): Business {
  return changeContacts(data, (contacts) =>
    contacts.map((contact) => (contact.id === contactId ? { ...input, id: contactId } : contact)),
  );
}

export function removeContact(data: Business, contactId: string): Business {
  return changeContacts(data, (contacts) => contacts.filter((contact) => contact.id !== contactId));
}

/** The client or the platform with the ID `partnerId`, or `null`. */
export function findPartner(data: Business, partnerId: string): Partner | null {
  return [...data.clients, ...data.platforms].find((item) => item.id === partnerId) ?? null;
}

/** The number of contacts of the client or the platform `partnerId`. 0 for another ID. */
export function contactCount(data: Business, partnerId: string): number {
  return findPartner(data, partnerId)?.contacts.length ?? 0;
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
