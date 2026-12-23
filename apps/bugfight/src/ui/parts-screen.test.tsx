import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { gearWithStep, gearWithWay, NO_FREE_GEAR } from "../content/forks.ts";
import { PartsScreen } from "./parts-screen.tsx";
import { TEXTS, TextsContext } from "./texts.ts";

/** Finds a text whose percentages are in their own spans (`PercentText`): the element that holds the whole text. */
const whole = (text: string) => (_: string, element: Element | null) =>
  element?.textContent === text;

function renderParts() {
  const onBack = vi.fn();
  function Parts() {
    const [gear, setGear] = useState(NO_FREE_GEAR);
    return (
      <PartsScreen
        gear={gear}
        onWay={(part, way) => {
          setGear((old) => gearWithWay(old, part, way));
        }}
        onStep={(part, step) => {
          setGear((old) => gearWithStep(old, part, step));
        }}
        onBack={onBack}
      />
    );
  }
  render(
    <TextsContext value={TEXTS.en}>
      <Parts />
    </TextsContext>,
  );
  return { onBack, user: userEvent.setup() };
}

it("chooses the way and the step of each part of the Kernspucker, from the plain parts", async () => {
  const { onBack, user } = renderParts();
  const stones = screen.getByRole("radiogroup", { name: "Stones" });
  expect(within(stones).getByRole("radio", { name: "Plain" })).toBeChecked();
  await user.click(within(stones).getByRole("radio", { name: "Piercing" }));
  expect(within(stones).getByRole("radio", { name: "Piercing" })).toBeChecked();
  const step = screen.getByRole("radiogroup", { name: "Stones · Step" });
  await user.click(within(step).getByRole("radio", { name: "3" }));
  expect(within(step).getByRole("radio", { name: "3" })).toBeChecked();
  const top = screen.getByRole("radiogroup", { name: "Attachment" });
  expect(within(top).getByRole("radio", { name: "None" })).toBeChecked();
  await user.click(within(top).getByRole("radio", { name: "Fan" }));
  expect(within(top).getByRole("radio", { name: "Fan" })).toBeChecked();
  // Each item tells what it does, and each step its values.
  expect(within(top).getByRole("radio", { name: "Fan" })).toHaveAccessibleDescription(
    TEXTS.en.itemTexts.fan,
  );
  expect(within(step).getByRole("radio", { name: "3" })).toHaveAccessibleDescription(
    `${TEXTS.en.itemBriefs.pierce} ${TEXTS.en.wayValues.pierce[2]!}`,
  );
  // The board of a step says "Step 3", and it ends at the right edge of the panel: the panel cut it (the user, 2026-12-22).
  await user.hover(within(step).getByRole("radio", { name: "3" }));
  // eslint-disable-next-line testing-library/no-node-access -- the board is only for the eyes: it has no role
  expect(screen.getByText("Step 3").closest("div")).toHaveClass("right-0");
  await user.hover(within(top).getByRole("radio", { name: "Sight" }));
  // The board of the tip, not the hidden description of the item.
  expect(
    screen.getByText(whole(TEXTS.en.itemTexts.sight), { ignore: "[hidden], script, style" }),
  ).toBeVisible();
  for (const name of ["Coating", "Barrel", "Drum"]) {
    expect(screen.getByRole("radiogroup", { name })).toBeVisible();
  }
  await user.click(screen.getByRole("button", { name: /Back/ }));
  expect(onBack).toHaveBeenCalledOnce();
});
