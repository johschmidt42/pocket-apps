import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import type { SpecialWeapon } from "../content/weapons.ts";
import { SpecialsScreen } from "./specials-screen.tsx";
import { TEXTS, TextsContext } from "./texts.ts";

/** Finds a text whose percentages are in their own spans (`PercentText`): the element that holds the whole text. */
const whole = (text: string) => (_: string, element: Element | null) =>
  element?.textContent === text;

it("chooses one special weapon, and shows what it does", async () => {
  const onBack = vi.fn();
  function Specials() {
    const [special, setSpecial] = useState<SpecialWeapon>("rocket");
    const [step, setStep] = useState(0);
    return (
      <SpecialsScreen
        special={special}
        step={step}
        onSpecial={setSpecial}
        onStep={setStep}
        onBack={onBack}
      />
    );
  }
  render(
    <TextsContext value={TEXTS.en}>
      <Specials />
    </TextsContext>,
  );
  const user = userEvent.setup();
  const group = screen.getByRole("radiogroup", { name: "Special" });
  expect(within(group).getAllByRole("radio")).toHaveLength(8);
  expect(within(group).getByRole("radio", { name: "Chestnut Rocket" })).toBeChecked();
  // The board tells what the chosen one does.
  const board = (text: string) =>
    screen.queryByText(whole(text), { ignore: "[hidden], script, style, .invisible *" });
  expect(board(TEXTS.en.itemTexts.rocket)).toBeInTheDocument();
  await user.click(within(group).getByRole("radio", { name: "Bark Doll" }));
  expect(within(group).getByRole("radio", { name: "Bark Doll" })).toBeChecked();
  await user.unhover(within(group).getByRole("radio", { name: "Bark Doll" }));
  expect(board(TEXTS.en.itemTexts.doll)).toBeInTheDocument();
  // Its step: the last one is the feature of the weapon.
  const steps = screen.getByRole("radiogroup", { name: "Step" });
  expect(within(steps).getByRole("radio", { name: "–" })).toBeChecked();
  expect(screen.getByText(TEXTS.en.powerStarts.doll)).toBeInTheDocument();
  await user.click(within(steps).getByRole("radio", { name: "3" }));
  expect(screen.getByText(TEXTS.en.powerFeatures.doll)).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /Back/ }));
  expect(onBack).toHaveBeenCalledOnce();
});
