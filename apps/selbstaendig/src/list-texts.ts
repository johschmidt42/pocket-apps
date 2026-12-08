import type { ListName } from "./facts.ts";

/** The German texts of one list: the master data speak of groups, the other lists of their items. */
export type ListTexts = {
  /** The name of the tab and of its heading. */
  heading: string;
  /** The button that adds an item. */
  add: string;
  /** The text of a list without items. */
  empty: string;
  /** The titles and the field of the name dialog. */
  newTitle: string;
  renameTitle: string;
  nameLabel: string;
  namePlaceholder: string;
  /** The names of the buttons of an item, for a screen reader. */
  edit: (title: string) => string;
  rename: (title: string) => string;
  remove: (title: string) => string;
  /** The question before the removal of an item with this number of facts and of contacts. */
  confirmRemove: (title: string, facts: number, contacts: number) => string;
};

/** "ihrer Angabe", "ihren 2 Angaben", and with contacts "ihren 2 Angaben und 1 Kontakt". */
function contentText(facts: number, contacts: number, one: string, many: string): string {
  const factsPart = facts === 1 ? `${one} Angabe` : `${many} ${String(facts)} Angaben`;
  if (contacts === 0) return factsPart;
  return `${factsPart} und ${String(contacts)} ${contacts === 1 ? "Kontakt" : "Kontakten"}`;
}

/** The name of the tab of the projects and of its heading. The projects are no list of facts. */
export const PROJECTS_HEADING = "Projekte";

/** The name of the tab of the applications and of its heading. */
export const APPLICATIONS_HEADING = "Bewerbungen";

export const LIST_TEXTS: Record<ListName, ListTexts> = {
  groups: {
    heading: "Stammdaten",
    add: "Gruppe hinzufügen",
    empty: "Noch keine Gruppen. Füge die erste hinzu, zum Beispiel „Steuer“.",
    newTitle: "Neue Gruppe",
    renameTitle: "Gruppe umbenennen",
    nameLabel: "Name der Gruppe",
    namePlaceholder: "z. B. Versicherungen",
    edit: (title) => `Gruppe ${title} bearbeiten`,
    rename: (title) => `Gruppe ${title} umbenennen`,
    remove: (title) => `Gruppe ${title} löschen`,
    confirmRemove: (title, facts, contacts) =>
      `Gruppe „${title}“ mit ${contentText(facts, contacts, "ihrer", "ihren")} löschen?`,
  },
  clients: {
    heading: "Kunden",
    add: "Kunden hinzufügen",
    empty: "Noch keine Kunden. Füge den ersten hinzu.",
    newTitle: "Neuer Kunde",
    renameTitle: "Kunden umbenennen",
    nameLabel: "Name des Kunden",
    namePlaceholder: "z. B. Muster GmbH",
    edit: (title) => `Kunden ${title} bearbeiten`,
    rename: (title) => `Kunden ${title} umbenennen`,
    remove: (title) => `Kunden ${title} löschen`,
    confirmRemove: (title, facts, contacts) =>
      `Kunden „${title}“ mit ${contentText(facts, contacts, "seiner", "seinen")} löschen?`,
  },
  platforms: {
    heading: "Plattformen",
    add: "Plattform hinzufügen",
    empty:
      "Noch keine Plattformen. Füge die erste hinzu, zum Beispiel einen Vermittler oder ein Portal.",
    newTitle: "Neue Plattform",
    renameTitle: "Plattform umbenennen",
    nameLabel: "Name der Plattform",
    namePlaceholder: "z. B. freelancermap",
    edit: (title) => `Plattform ${title} bearbeiten`,
    rename: (title) => `Plattform ${title} umbenennen`,
    remove: (title) => `Plattform ${title} löschen`,
    confirmRemove: (title, facts, contacts) =>
      `Plattform „${title}“ mit ${contentText(facts, contacts, "ihrer", "ihren")} löschen?`,
  },
};
