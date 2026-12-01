import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { SetupScreen } from "./setup-screen.tsx";
import { TEXTS, TextsContext, type Texts } from "./texts.ts";

/** The setup screen in a language. The handlers do nothing: the app tests check the choices. */
function renderSetup(texts: Texts) {
  const ignore = () => undefined;
  render(
    <TextsContext value={texts}>
      <SetupScreen
        scene="night"
        weapon="lens"
        special="silk"
        enemies="all"
        onScene={ignore}
        onWeapon={ignore}
        onSpecial={ignore}
        onEnemies={ignore}
        onStart={ignore}
        onBack={ignore}
      />
    </TextsContext>,
  );
}

/** The names of the items of each choice on the setup screen, in English. */
const CHOICES = {
  Location: ["Garden", "Pond", "Sunflowers", "Night"],
  Weapon: ["Burning Glass", "Seed Spitter", "Dandelion"],
  Special: ["Chestnut Rocket", "Silk Bomb"],
  Enemies: [
    "Ants",
    "Carpenter Ants",
    "Mosquitoes",
    "Anopheles",
    "Fireflies",
    "Caterpillars",
    "Peacock Larvae",
    "Processionaries",
    "Earwigs",
    "Rhino Beetles",
    "Rose Chafers",
    "Bombardiers",
    "Stink Bugs",
    "Wasps",
    "Hornets",
    "Orb Weavers",
    "Wasp Spiders",
    "All",
  ],
};

it("shows an icon in each item of each choice, and the name stays the name of the item", () => {
  renderSetup(TEXTS.en);
  for (const [label, names] of Object.entries(CHOICES)) {
    const radios = within(screen.getByRole("radiogroup", { name: label })).getAllByRole("radio");
    expect(radios.map((radio) => radio.textContent)).toEqual(names);
    for (const [index, radio] of radios.entries()) {
      expect(radio).toHaveAccessibleName(names[index]);
      // One picture per item. It is hidden from a screen reader.
      expect(within(radio).queryByRole("presentation")).not.toBeInTheDocument();
      const icon = within(radio).getByRole("presentation", { hidden: true });
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon).not.toBeEmptyDOMElement();
    }
  }
});

it("keeps the German names as the names of the items", () => {
  renderSetup(TEXTS.de);
  expect(screen.getByRole("radio", { name: "Nacht" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Brennglas" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Seidenbombe" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Bombardiere" })).toBeVisible();
  expect(screen.getByRole("radio", { name: "Alle" })).toBeChecked();
});
