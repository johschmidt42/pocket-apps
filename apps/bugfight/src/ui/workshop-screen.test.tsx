import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { NO_UPGRADES, UPGRADES, type Upgrades } from "../content/upgrades.ts";
import { WorkshopScreen } from "./workshop-screen.tsx";

it("shows the upgrades with their prices, buys one, and goes on", async () => {
  const onBuy = vi.fn();
  const onDone = vi.fn();
  render(
    <WorkshopScreen
      greeting="promise"
      offers={["strength", "magazine"]}
      upTo={1}
      progress={{ cleared: [], pollen: 25, upgrades: NO_UPGRADES, spots: 7 }}
      onBuySpot={vi.fn()}
      onBuy={onBuy}
      onDone={onDone}
    />,
  );
  expect(screen.getByRole("heading", { name: "Workshop" })).toBeVisible();
  expect(
    screen.getByText("For a few pollen, I make your weapons better. I promise!"),
  ).toBeVisible();
  // The jar of pollen with the number.
  expect(screen.getByRole("img", { name: "Your pollen: 25" })).toBeVisible();
  expect(screen.getByText("25")).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("Buy an upgrade");
  await userEvent.click(screen.getAllByRole("button", { name: "Buy · 20 pollen" })[1]!);
  expect(onBuy).toHaveBeenCalledWith("magazine");
  await userEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(onDone).toHaveBeenCalledOnce();
});

it("marks a bought upgrade, and hides the hint after a purchase", () => {
  const screenWith = (pollen: number, upgrades: Upgrades) => (
    <WorkshopScreen
      greeting="promise"
      offers={["strength", "magazine"]}
      upTo={1}
      progress={{ cleared: [], pollen, upgrades, spots: 7 }}
      onBuySpot={vi.fn()}
      onBuy={vi.fn()}
      onDone={vi.fn()}
    />
  );
  const { rerender } = render(screenWith(25, NO_UPGRADES));
  expect(screen.getByRole("status")).toHaveTextContent("Buy an upgrade");
  rerender(screenWith(5, { strength: 1, magazine: 0 }));
  expect(screen.getByText("Bought")).toBeVisible();
  expect(screen.getByRole("button", { name: "Buy · 20 pollen" })).toBeDisabled();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

it("sells the next steps in a later workshop: the steps of a workshop before do not count as bought here", () => {
  render(
    <WorkshopScreen
      greeting="promise"
      offers={["strength", "magazine"]}
      upTo={2}
      progress={{ cleared: [], pollen: 70, upgrades: { strength: 1, magazine: 2 }, spots: 7 }}
      onBuySpot={vi.fn()}
      onBuy={vi.fn()}
      onDone={vi.fn()}
    />,
  );
  expect(
    screen.getByRole("button", { name: `Buy · ${String(UPGRADES.strength.prices[1])} pollen` }),
  ).toBeVisible();
  expect(screen.getByText("Bought")).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("Buy an upgrade");
});

it("says so when the pollen are too few for each upgrade", () => {
  render(
    <WorkshopScreen
      greeting="promise"
      offers={["strength", "magazine"]}
      upTo={1}
      progress={{ cleared: [], pollen: 3, upgrades: NO_UPGRADES, spots: 7 }}
      onBuySpot={vi.fn()}
      onBuy={vi.fn()}
      onDone={vi.fn()}
    />,
  );
  expect(screen.getByRole("status")).toHaveTextContent("too few pollen");
  for (const button of screen.getAllByRole("button", { name: "Buy · 20 pollen" })) {
    expect(button).toBeDisabled();
  }
});

it("shows a full jar and no button to buy when Seven owns all upgrades", () => {
  render(
    <WorkshopScreen
      greeting="promise"
      offers={["strength", "magazine"]}
      upTo={1}
      progress={{ cleared: [], pollen: 0, upgrades: { strength: 1, magazine: 1 }, spots: 7 }}
      onBuySpot={vi.fn()}
      onBuy={vi.fn()}
      onDone={vi.fn()}
    />,
  );
  expect(screen.getAllByText("Bought")).toHaveLength(2);
  expect(screen.queryByRole("button", { name: /Buy/ })).not.toBeInTheDocument();
  expect(screen.getByRole("img", { name: "Your pollen: 0" })).toBeVisible();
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
      onDone={vi.fn()}
    />,
  );
  expect(screen.getByText(words)).toBeVisible();
});

it("sells a spot of Seven: his dots show his spots, a click buys one; with all spots, none is for sale", async () => {
  const onBuySpot = vi.fn();
  const { rerender } = render(
    <WorkshopScreen
      greeting="promise"
      offers={["strength", "magazine"]}
      upTo={1}
      progress={{ cleared: [], pollen: 20, upgrades: NO_UPGRADES, spots: 4 }}
      onBuy={vi.fn()}
      onBuySpot={onBuySpot}
      onDone={vi.fn()}
    />,
  );
  expect(screen.getByLabelText("Your spots: 4 of 7")).toBeVisible();
  // The spot from 4 to 5 costs 20 pollen.
  const buttons = screen.getAllByRole("button", { name: "Buy · 20 pollen" });
  await userEvent.click(buttons.at(-1)!);
  expect(onBuySpot).toHaveBeenCalledOnce();
  rerender(
    <WorkshopScreen
      greeting="promise"
      offers={["strength", "magazine"]}
      upTo={1}
      progress={{ cleared: [], pollen: 20, upgrades: NO_UPGRADES, spots: 7 }}
      onBuy={vi.fn()}
      onBuySpot={onBuySpot}
      onDone={vi.fn()}
    />,
  );
  expect(screen.getByText("All spots")).toBeVisible();
});
