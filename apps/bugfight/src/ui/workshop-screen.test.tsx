import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { NO_UPGRADES, type Upgrades } from "../content/upgrades.ts";
import type { CampaignProgress } from "../schema.ts";
import { WorkshopScreen } from "./workshop-screen.tsx";

/** The workshop of the garden with this progress. Its callbacks are mocks. */
function workshop(progress: Partial<CampaignProgress> & { upgrades?: Upgrades } = {}, upTo = 1) {
  const calls = { onBuy: vi.fn(), onBuySpot: vi.fn(), onHover: vi.fn(), onDone: vi.fn() };
  const full: CampaignProgress = {
    cleared: [],
    pollen: 25,
    upgrades: NO_UPGRADES,
    spots: 7,
    ...progress,
  };
  const view = (next: CampaignProgress) => (
    <WorkshopScreen
      greeting="promise"
      offers={["strength", "magazine"]}
      upTo={upTo}
      progress={next}
      {...calls}
    />
  );
  const { rerender } = render(view(full));
  return {
    calls,
    rerender: (next: Partial<CampaignProgress>) => {
      rerender(view({ ...full, ...next }));
    },
  };
}

it("shows the things on the workbench with their prices; a click on one buys it, and Continue goes on", async () => {
  const { calls } = workshop();
  expect(screen.getByRole("heading", { name: "Workshop" })).toBeVisible();
  expect(screen.getByRole("img", { name: "Your pollen: 25" })).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("Buy an upgrade");
  const magazine = screen.getByRole("button", {
    name: "Bigger magazine: Your primary weapon holds 25 % more shots. Buy for 20 pollen",
  });
  const user = userEvent.setup();
  await user.click(magazine);
  expect(calls.onBuy).toHaveBeenCalledWith("magazine");
  await user.click(screen.getByRole("button", { name: "Continue" }));
  expect(calls.onDone).toHaveBeenCalledOnce();
});

it("tells the picture which thing is under the pointer or has the focus, and shows its text on its tag", async () => {
  const { calls } = workshop();
  const user = userEvent.setup();
  const strength = screen.getByRole("button", { name: /^Strength:/ });
  expect(screen.queryByText("Your fire power starts one level higher.")).not.toBeInTheDocument();
  await user.hover(strength);
  expect(calls.onHover).toHaveBeenLastCalledWith("strength");
  expect(screen.getByText("Your fire power starts one level higher.")).toBeInTheDocument();
  await user.unhover(strength);
  expect(calls.onHover).toHaveBeenLastCalledWith(null);
  await user.tab();
  expect(calls.onHover).toHaveBeenLastCalledWith("strength");
});

it("marks a bought upgrade, and hides the hint after a purchase", () => {
  const { rerender } = workshop();
  expect(screen.getByRole("status")).toHaveTextContent("Buy an upgrade");
  rerender({ pollen: 5, upgrades: { strength: 1, magazine: 0 } });
  expect(screen.getByRole("button", { name: "Strength: Bought" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

it("says so when the pollen are too few for each thing, and a click buys nothing", async () => {
  const { calls } = workshop({ pollen: 3, spots: 5 });
  expect(screen.getByRole("status")).toHaveTextContent("too few pollen");
  const strength = screen.getByRole("button", { name: /^Strength:/ });
  expect(strength).toHaveAttribute("aria-disabled", "true");
  await userEvent.setup().click(strength);
  expect(calls.onBuy).not.toHaveBeenCalled();
});

it("sells the next steps in a later workshop: the steps of a workshop before do not count as bought here", () => {
  workshop({ pollen: 70, upgrades: { strength: 1, magazine: 2 } }, 2);
  expect(screen.getByRole("button", { name: /^Strength: .* Buy for 60 pollen$/ })).toBeVisible();
  expect(screen.getByRole("button", { name: "Bigger magazine: Bought" })).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("Buy an upgrade");
});

it.each([
  [
    "disguise",
    "Psst! With my false antennas, the ants think I am one of them. Pollen for better weapons?",
  ],
  ["ahead", "I ran ahead. The queen is very near: get strong!"],
] as const)("greets with the words of its place: %s", (greeting, words) => {
  render(
    <WorkshopScreen
      offers={["strength", "magazine"]}
      upTo={2}
      greeting={greeting}
      progress={{ cleared: [], pollen: 0, upgrades: NO_UPGRADES, spots: 7 }}
      onBuySpot={vi.fn()}
      onBuy={vi.fn()}
      onHover={vi.fn()}
      onDone={vi.fn()}
    />,
  );
  expect(screen.getByText(words)).toBeVisible();
});

it("sells a spot of Seven at its rising price; with all spots, none is for sale", async () => {
  const { calls, rerender } = workshop({ pollen: 30, spots: 4 });
  // The spot from 4 to 5 costs 20 pollen.
  const spot = screen.getByRole("button", {
    name: /^A spot: .*Your spots: 4 of 7\. Buy for 20 pollen$/,
  });
  await userEvent.setup().click(spot);
  expect(calls.onBuySpot).toHaveBeenCalledOnce();
  rerender({ spots: 7 });
  expect(screen.getByRole("button", { name: "A spot: All spots" })).toBeVisible();
});
