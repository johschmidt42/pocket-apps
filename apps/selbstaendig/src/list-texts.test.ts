import { describe, expect, it } from "vitest";
import { LIST_TEXTS } from "./list-texts.ts";

describe("LIST_TEXTS", () => {
  it("asks before the removal of a group with the number of its facts", () => {
    const { confirmRemove } = LIST_TEXTS.groups;

    expect(confirmRemove("Steuer", 1, 0)).toBe("Gruppe „Steuer“ mit ihrer Angabe löschen?");
    expect(confirmRemove("Steuer", 2, 0)).toBe("Gruppe „Steuer“ mit ihren 2 Angaben löschen?");
    expect(confirmRemove("Steuer", 0, 0)).toBe("Gruppe „Steuer“ mit ihren 0 Angaben löschen?");
  });

  it("speaks of a client in the list of clients", () => {
    const { confirmRemove, rename, remove } = LIST_TEXTS.clients;

    expect(confirmRemove("Muster GmbH", 1, 0)).toBe(
      "Kunden „Muster GmbH“ mit seiner Angabe löschen?",
    );
    expect(confirmRemove("Muster GmbH", 3, 0)).toBe(
      "Kunden „Muster GmbH“ mit seinen 3 Angaben löschen?",
    );
    expect(confirmRemove("Muster GmbH", 3, 1)).toBe(
      "Kunden „Muster GmbH“ mit seinen 3 Angaben und 1 Kontakt löschen?",
    );
    expect(confirmRemove("Muster GmbH", 1, 2)).toBe(
      "Kunden „Muster GmbH“ mit seiner Angabe und 2 Kontakten löschen?",
    );
    expect(rename("Muster GmbH")).toBe("Kunden Muster GmbH umbenennen");
    expect(remove("Muster GmbH")).toBe("Kunden Muster GmbH löschen");
  });

  it("speaks of a platform in the list of platforms", () => {
    const { confirmRemove, edit, rename, remove } = LIST_TEXTS.platforms;

    expect(confirmRemove("Muster Portal", 2, 1)).toBe(
      "Plattform „Muster Portal“ mit ihren 2 Angaben und 1 Kontakt löschen?",
    );
    expect(edit("Muster Portal")).toBe("Plattform Muster Portal bearbeiten");
    expect(rename("Muster Portal")).toBe("Plattform Muster Portal umbenennen");
    expect(remove("Muster Portal")).toBe("Plattform Muster Portal löschen");
  });

  it("names the buttons of a group", () => {
    expect(LIST_TEXTS.groups.edit("Steuer")).toBe("Gruppe Steuer bearbeiten");
    expect(LIST_TEXTS.clients.edit("Muster GmbH")).toBe("Kunden Muster GmbH bearbeiten");
    expect(LIST_TEXTS.groups.rename("Steuer")).toBe("Gruppe Steuer umbenennen");
    expect(LIST_TEXTS.groups.remove("Steuer")).toBe("Gruppe Steuer löschen");
  });
});
