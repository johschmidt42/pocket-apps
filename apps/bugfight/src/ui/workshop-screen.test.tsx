import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import {
  BARREL_FORK,
  NO_FORKS,
  STONE_FORK,
  SWAP_PRICE,
  type Fork,
  type ForkWay,
} from "../content/forks.ts";
import { NEW_PROGRESS } from "../content/campaign.ts";
import { NO_UPGRADES, type Upgrades } from "../content/upgrades.ts";
import type { CampaignProgress } from "../schema.ts";
import { WorkshopScreen } from "./workshop-screen.tsx";

/** The ways of a workshop: at a fork (`fork`), or the swaps of another workshop; and if the choice is free. */
type Ways = { ways: ForkWay[]; fork: Fork | null; wayFree: boolean; canGo: boolean };
const NO_WAYS: Ways = { ways: [], fork: null, wayFree: false, canGo: true };

/** The workshop of the garden with this progress. Its callbacks are mocks. */
function workshop(
  progress: Partial<CampaignProgress> & { upgrades?: Upgrades } = {},
  upTo: Upgrades = { strength: 1, magazine: 1 },
  ways: Ways = NO_WAYS,
) {
  const calls = {
    onBuy: vi.fn(),
    onBuySpot: vi.fn(),
    onTakeWay: vi.fn(),
    onHover: vi.fn(),
    onDone: vi.fn(),
  };
  const full: CampaignProgress = {
    cleared: [],
    pollen: 155,
    upgrades: NO_UPGRADES,
    spots: 7,
    forks: NO_FORKS,
    earned: {},
    ...progress,
  };
  const view = (next: CampaignProgress, nextWays: Ways) => (
    <WorkshopScreen
      greeting="promise"
      offers={ways.fork !== null ? [] : ["strength", "magazine"]}
      upTo={upTo}
      highest={3}
      {...nextWays}
      progress={next}
      {...calls}
    />
  );
  const { rerender } = render(view(full, ways));
  return {
    calls,
    rerender: (next: Partial<CampaignProgress>, nextWays: Partial<Ways> = {}) => {
      rerender(view({ ...full, ...next }, { ...ways, ...nextWays }));
    },
  };
}

it("shows the things on the workbench with their prices; a click on one buys it, and Continue goes on", async () => {
  const { calls } = workshop();
  expect(screen.getByRole("heading", { name: "Workshop" })).toBeVisible();
  expect(screen.getByRole("img", { name: "Your pollen: 155" })).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("Buy an upgrade");
  const magazine = screen.getByRole("button", {
    name: "Bigger magazine: Your primary weapon holds 15 % more shots. Buy for 150 pollen",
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
  workshop(
    { pollen: 200, upgrades: { strength: 1, magazine: 1 } },
    {
      strength: 2,
      magazine: 1,
    },
  );
  expect(screen.getByRole("button", { name: /^Strength: .* Buy for 200 pollen$/ })).toBeVisible();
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
      upTo={{ strength: 2, magazine: 1 }}
      highest={3}
      greeting={greeting}
      {...NO_WAYS}
      progress={{
        cleared: [],
        pollen: 0,
        upgrades: NO_UPGRADES,
        spots: 7,
        forks: NO_FORKS,
        earned: {},
      }}
      onTakeWay={vi.fn()}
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

it("offers the two ways of a fork for free, and shows Continue only after the choice", async () => {
  const fork = {
    ways: ["pierce", "split"] satisfies ForkWay[],
    fork: STONE_FORK,
    wayFree: true,
    canGo: false,
  };
  const { calls, rerender } = workshop({ pollen: 0 }, NO_UPGRADES, fork);
  expect(screen.getByRole("status")).toHaveTextContent("Choose a way for your stones");
  expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
  const split = screen.getByRole("button", { name: /^Splitting stones: .* Take it for free$/ });
  await userEvent.setup().click(split);
  expect(calls.onTakeWay).toHaveBeenCalledWith("split");
  // The player took the splitting stones: the other way stays free while the choice is free.
  rerender({ forks: { ...NO_FORKS, core: "split" } }, { canGo: true });
  expect(screen.getByRole("button", { name: "Splitting stones: Your way" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  expect(
    screen.getByRole("button", { name: /^Piercing stones: .* Take it for free$/ }),
  ).toBeVisible();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Continue" })).toBeVisible();
});

it("offers the swap of a way in a later workshop, for many pollen", async () => {
  const swap = { ways: ["split"] satisfies ForkWay[], fork: null, wayFree: false, canGo: true };
  const { calls, rerender } = workshop(
    { pollen: SWAP_PRICE - 1, forks: { ...NO_FORKS, core: "pierce" } },
    { strength: 2, magazine: 1 },
    swap,
  );
  const split = screen.getByRole("button", {
    name: `Splitting stones: Each stone bursts at its hit into two splinters with 50 % of its damage each. Strong against blocks and swarms. They replace your piercing stones. Buy for ${String(SWAP_PRICE)} pollen`,
  });
  expect(split).toHaveAttribute("aria-disabled", "true");
  rerender({ pollen: SWAP_PRICE });
  await userEvent.setup().click(split);
  expect(calls.onTakeWay).toHaveBeenCalledWith("split");
});

it("offers the two barrels at the fork of the barrel, with the swap of the stones for pollen", () => {
  const fork = {
    ways: ["double", "long", "split"] satisfies ForkWay[],
    fork: BARREL_FORK,
    wayFree: true,
    canGo: false,
  };
  const progress = { pollen: SWAP_PRICE, forks: { ...NO_FORKS, core: "pierce" } } as const;
  const { rerender } = workshop(progress, NO_UPGRADES, fork);
  expect(screen.getByRole("status")).toHaveTextContent("Choose a barrel");
  expect(
    screen.getByRole("button", { name: /^Double barrel: .* Take it for free$/ }),
  ).toBeVisible();
  expect(screen.getByRole("button", { name: /^Long barrel: .* Take it for free$/ })).toBeVisible();
  // The fork of the barrel is free, the swap of the stones is not.
  expect(
    screen.getByRole("button", {
      name: /^Splitting stones: .*piercing stones\. Buy for 250 pollen$/,
    }),
  ).toBeVisible();
  rerender(
    { ...progress, forks: { ...NO_FORKS, core: "pierce", barrel: "double" } },
    { ways: ["long"], fork: null, wayFree: false, canGo: true },
  );
  expect(
    screen.getByRole("button", { name: /It replaces your double barrel\. Buy for 250 pollen$/ }),
  ).toBeVisible();
});

it("names the way that a swap replaces, also in the workshop of the fork after the free choice", () => {
  const again = {
    ways: ["pierce", "split"] satisfies ForkWay[],
    fork: STONE_FORK,
    wayFree: false,
    canGo: true,
  };
  workshop({ pollen: SWAP_PRICE, forks: { ...NO_FORKS, core: "split" } }, NO_UPGRADES, again);
  expect(
    screen.getByRole("button", {
      name: new RegExp(`They replace your splitting stones. Buy for ${String(SWAP_PRICE)} pollen$`),
    }),
  ).toBeVisible();
});

it("shows the strength and the size of the magazine at the weapon, with what the upgrade added", () => {
  const { rerender } = workshop();
  expect(screen.getByText("Level 1 of 3")).toBeVisible();
  expect(screen.getByText("24 shots")).toBeVisible();
  rerender({ upgrades: { strength: 2, magazine: 1 } });
  expect(screen.getByText("Level 3 of 3")).toBeVisible();
  expect(screen.getByText("+4")).toBeVisible();
});

it("says in a workshop without upgrades that Seven can buy a spot, or that he has everything", () => {
  const view = (spots: number) => (
    <WorkshopScreen
      greeting="promise"
      offers={[]}
      upTo={NO_UPGRADES}
      highest={3}
      {...NO_WAYS}
      progress={{ ...NEW_PROGRESS, pollen: 60, spots }}
      onTakeWay={vi.fn()}
      onBuySpot={vi.fn()}
      onBuy={vi.fn()}
      onHover={vi.fn()}
      onDone={vi.fn()}
    />
  );
  const { unmount } = render(view(5));
  expect(screen.getByRole("status")).toHaveTextContent("Buy a spot");
  expect(screen.queryByRole("button", { name: /^Strength/ })).not.toBeInTheDocument();
  unmount();
  render(view(7));
  expect(screen.getByRole("status")).toHaveTextContent("You have everything");
});
