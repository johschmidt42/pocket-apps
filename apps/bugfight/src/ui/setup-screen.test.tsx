import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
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
  Location: ["Garden", "Pond", "Sunflowers", "Autumn", "Greenhouse", "Cellar", "Ant Nest", "Night"],
  Weapon: ["Burning Glass", "Seed Spitter", "Dandelion"],
  Special: ["Chestnut Rocket", "Silk Bomb"],
  Enemies: [
    "Ants",
    "Carpenter Ants",
    "Fire Ants",
    "Leafcutter Ants",
    "Mosquitoes",
    "Malaria Mosquitoes",
    "Fireflies",
    "Glowworms",
    "Caterpillars",
    "Peacock Larvae",
    "Processionaries",
    "Earwigs",
    "Rhino Beetles",
    "Rose Chafers",
    "Bombardiers",
    "Mortar Beetles",
    "Stink Bugs",
    "Wasps",
    "Hornets",
    "Orb Weavers",
    "Wasp Spiders",
    "Spider Mothers",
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
  expect(screen.getByRole("radio", { name: "Herbst" })).not.toBeChecked();
  expect(screen.getByRole("radio", { name: "Gewächshaus" })).not.toBeChecked();
  expect(screen.getByRole("radio", { name: "Keller" })).not.toBeChecked();
  expect(screen.getByRole("radio", { name: "Ameisenbau" })).not.toBeChecked();
  expect(screen.getByRole("radio", { name: "Brennglas" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Seidenbombe" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Bombardierkäfer" })).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "Alle" })).toBeChecked();
});

it("shows the enemies as icons, and the name of the chosen one or of the one under the mouse next to the label", async () => {
  const user = userEvent.setup();
  renderSetup(TEXTS.en);
  const group = screen.getByRole("radiogroup", { name: "Enemies" });
  // The name is only for the eyes: the label of the group stays "Enemies".
  const shown = () => screen.getByText(/.+/, { selector: "span[aria-hidden='true']" }).textContent;
  expect(shown()).toBe("All");
  await user.hover(within(group).getByRole("radio", { name: "Wasp Spiders" }));
  expect(shown()).toBe("Wasp Spiders");
  await user.unhover(within(group).getByRole("radio", { name: "Wasp Spiders" }));
  expect(shown()).toBe("All");
  // With the keyboard: the item that has the focus.
  within(group).getByRole("radio", { name: "All" }).focus();
  await user.keyboard("{ArrowLeft}");
  // The item before "All".
  expect(shown()).toBe(within(group).getAllByRole("radio").at(-2)!.textContent);
  // The mouse over another item, and away again: the item with the focus shows again.
  const focusedName = shown();
  await user.hover(within(group).getByRole("radio", { name: "Ants" }));
  expect(shown()).toBe("Ants");
  await user.unhover(within(group).getByRole("radio", { name: "Ants" }));
  expect(shown()).toBe(focusedName);
  await user.tab();
  expect(shown()).toBe("All");
});
