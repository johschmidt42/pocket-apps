import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { toggleFreeTalisman, type Talisman } from "../content/talismans.ts";
import { TalismansScreen } from "./talismans-screen.tsx";
import { TEXTS, TextsContext } from "./texts.ts";

function renderTalismans() {
  const onBack = vi.fn();
  function Talismans() {
    const [worn, setWorn] = useState<Talisman[]>([]);
    return (
      <TalismansScreen
        worn={worn}
        onToggle={(talisman) => {
          setWorn((old) => toggleFreeTalisman(old, talisman));
        }}
        onBack={onBack}
      />
    );
  }
  render(
    <TextsContext value={TEXTS.en}>
      <Talismans />
    </TextsContext>,
  );
  return { onBack, user: userEvent.setup() };
}

/** The visible text of the board under the grid: not the hidden description of an item, not an invisible text. */
/** Finds a text whose percentages are in their own spans (`PercentText`): the element that holds the whole text. */
const whole = (text: string) => (_: string, element: Element | null) =>
  element?.textContent === text;

const board = (text: string) =>
  screen.queryByText(whole(text), { ignore: "[hidden], script, style, .invisible *" });

it("puts up to three talismans on Seven: a fourth one takes the place of the oldest one", async () => {
  const { user, onBack } = renderTalismans();
  const group = screen.getByRole("toolbar", { name: "Talismans 0/3" });
  const item = (name: string) => within(group).getByRole("button", { name });
  // The pollen pouch and the old key do nothing in the free play.
  expect(within(group).queryByRole("button", { name: "Pollen pouch" })).toBeNull();
  expect(within(group).queryByRole("button", { name: "Old key" })).toBeNull();
  // Before a choice, the board tells what to do.
  expect(board(TEXTS.en.talismanHint(3))).toBeInTheDocument();
  for (const name of ["Rubber ring", "Royal jelly", "Maple seed", "Diving bell"]) {
    await user.click(item(name));
  }
  expect(screen.getByRole("toolbar", { name: "Talismans 3/3" })).toBeInTheDocument();
  const pressed = within(group)
    .getAllByRole("button", { pressed: true })
    .map((button) => button.textContent);
  // The rubber ring was the oldest one. The items keep their order on the screen.
  expect(pressed).toEqual(["Royal jelly", "Maple seed", "Diving bell"]);
  await user.click(item("Maple seed"));
  expect(item("Maple seed")).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByRole("toolbar", { name: "Talismans 2/3" })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /Back/ }));
  expect(onBack).toHaveBeenCalledOnce();
});

it("shows what a talisman does on the board, for the mouse and for the keyboard", async () => {
  const { user } = renderTalismans();
  const group = screen.getByRole("toolbar", { name: "Talismans 0/3" });
  const cherries = within(group).getByRole("button", { name: "Twin cherries" });
  expect(cherries).toHaveAccessibleDescription(TEXTS.en.itemTexts.cherries);
  expect(board(TEXTS.en.itemTexts.cherries)).toBeNull();
  await user.hover(cherries);
  expect(board(TEXTS.en.itemTexts.cherries)).toBeInTheDocument();
  await user.unhover(cherries);
  expect(board(TEXTS.en.itemTexts.cherries)).toBeNull();
  await user.tab();
  expect(board(TEXTS.en.itemTexts.acorn)).toBeInTheDocument();
});
