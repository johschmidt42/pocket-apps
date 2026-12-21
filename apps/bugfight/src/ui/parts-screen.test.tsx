import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { gearWithStep, gearWithWay, NO_FREE_GEAR } from "../content/forks.ts";
import { PartsScreen } from "./parts-screen.tsx";
import { TEXTS, TextsContext } from "./texts.ts";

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
  await user.click(within(stones).getByRole("radio", { name: "Piercing stones" }));
  expect(within(stones).getByRole("radio", { name: "Piercing stones" })).toBeChecked();
  const step = screen.getByRole("radiogroup", { name: "Stones · Step" });
  await user.click(within(step).getByRole("radio", { name: "3" }));
  expect(within(step).getByRole("radio", { name: "3" })).toBeChecked();
  const top = screen.getByRole("radiogroup", { name: "Attachment" });
  expect(within(top).getByRole("radio", { name: "None" })).toBeChecked();
  await user.click(within(top).getByRole("radio", { name: "Fan attachment" }));
  expect(within(top).getByRole("radio", { name: "Fan attachment" })).toBeChecked();
  for (const name of ["Coating", "Barrel", "Drum"]) {
    expect(screen.getByRole("radiogroup", { name })).toBeVisible();
  }
  await user.click(screen.getByRole("button", { name: /Back/ }));
  expect(onBack).toHaveBeenCalledOnce();
});
