import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { NEW_PROGRESS, STOCK_OF_CHAPTER_3, type WorkshopGreeting } from "../content/campaign.ts";
import { NO_FORKS, STONE_FORK, WAY_PRICE } from "../content/forks.ts";
import { NO_UPGRADES } from "../content/upgrades.ts";
import { ONLY_SPOTS, shopOf, type Shop, type Stock } from "../content/workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import { WorkshopScreen } from "./workshop-screen.tsx";

const STOCK: Stock = {
  upgrades: { strength: 2, magazine: 1, blast: 1, charges: 0 },
  waySteps: { core: 1, barrel: 0, drum: 0 },
  specials: ["silk"],
  specialPlaces: 1,
  talismans: ["pouch", "acorn"],
  talismanPlaces: 2,
};

/** The workshop of the tutorial sells only spots. */
const SPOTS = shopOf({ stock: ONLY_SPOTS }, NEW_PROGRESS);

/** What a test can change in the view of the workshop. */
type View = {
  progress: Partial<CampaignProgress>;
  shop: Shop;
  greeting: WorkshopGreeting;
};

/** A workshop of chapter 1. Seven has 155 pollen and all his spots. The callbacks are mocks. */
function workshop(first: Partial<View> = {}) {
  const calls = {
    onBuy: vi.fn(),
    onWear: vi.fn(),
    onPaint: vi.fn(),
    onGear: vi.fn(),
    onHover: vi.fn(),
    onDone: vi.fn(),
  };
  const view = (next: Partial<View>) => {
    const { progress, ...rest } = { ...first, ...next };
    return (
      <WorkshopScreen
        greeting="promise"
        shop={{ stock: STOCK }}
        highest={3}
        sevenColor="red"
        {...rest}
        progress={{ ...NEW_PROGRESS, pollen: 155, ...first.progress, ...progress }}
        {...calls}
      />
    );
  };
  const { rerender } = render(view({}));
  return {
    calls,
    rerender: (next: Partial<View>) => {
      rerender(view(next));
    },
  };
}

/** Clicks "Continue" until the workshop closes: it does not work in the first moment. */
async function leave(user: ReturnType<typeof userEvent.setup>, onDone: () => void) {
  await vi.waitFor(
    async () => {
      await user.click(screen.getByRole("button", { name: "Continue" }));
      expect(onDone).toHaveBeenCalled();
    },
    { timeout: 3000 },
  );
}

it("shows the things on the workbench with their prices; a click on one buys it, and Continue goes on", async () => {
  const { calls } = workshop();
  expect(screen.getByRole("heading", { name: "Workshop" })).toBeVisible();
  for (const zone of ["Seed Spitter", "Special weapon", "Talismans"]) {
    expect(screen.getByRole("heading", { name: zone })).toBeVisible();
  }
  expect(screen.getByRole("img", { name: "Your pollen: 155" })).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("Buy an upgrade");
  const user = userEvent.setup();
  await user.click(
    screen.getByRole("button", {
      name: "Bigger magazine: Step 0 of 3. Your primary weapon holds 15 % more shots. Buy for 150 pollen",
    }),
  );
  expect(calls.onBuy).toHaveBeenCalledWith("magazine");
  await user.click(screen.getByRole("button", { name: /^Silk Bomb: .* Buy for 90 pollen$/ }));
  expect(calls.onBuy).toHaveBeenLastCalledWith("silk");
  // After a purchase, the hint is gone: the player knows what to do.
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  await leave(user, calls.onDone);
});

it("tells the picture which thing is under the pointer or has the focus, and the bubble says what it does", async () => {
  const { calls } = workshop();
  const user = userEvent.setup();
  const strength = screen.getByRole("button", { name: /^More strength:/ });
  const text = "Your stones hit harder: one more level of strength, with 25 % more damage.";
  expect(screen.queryByText(text)).not.toBeInTheDocument();
  await user.hover(strength);
  expect(calls.onHover).toHaveBeenLastCalledWith("strength");
  expect(screen.getByText(text)).toBeInTheDocument();
  await user.unhover(strength);
  expect(calls.onHover).toHaveBeenLastCalledWith(null);
  await user.tab();
  expect(calls.onHover).toHaveBeenLastCalledWith("strength");
});

it("names the pollen that Seven lacks for a thing, and a click on it buys nothing", async () => {
  const { calls } = workshop();
  const cap = screen.getByRole("button", {
    name: /^Acorn cap: .* 200 pollen\. 45 too few$/,
  });
  expect(cap).toHaveAttribute("aria-disabled", "true");
  await userEvent.setup().click(cap);
  expect(calls.onBuy).not.toHaveBeenCalled();
});

it("tells a thing at the end of this chapter from a thing that Seven has in full", () => {
  workshop({
    progress: {
      upgrades: { strength: 2, magazine: 3, blast: 0, charges: 0 },
      talismans: { owned: ["pouch"], worn: ["pouch"], places: 1 },
    },
  });
  for (const name of [
    "More strength: In the next chapter",
    "Bigger magazine: Highest step",
    "Pollen pouch: In use",
    "A spot: All spots",
  ]) {
    expect(screen.getByRole("button", { name })).toHaveAttribute("aria-disabled", "true");
  }
});

it("says so when the pollen are too few for each thing, or when there is nothing more to buy", () => {
  const { rerender } = workshop({ progress: { pollen: 3, spots: 5 } });
  expect(screen.getByRole("status")).toHaveTextContent("too few pollen");
  rerender({ shop: SPOTS, progress: { pollen: 60 } });
  expect(screen.getByRole("status")).toHaveTextContent("Buy a spot");
  expect(screen.queryByRole("button", { name: /^More strength/ })).not.toBeInTheDocument();
  rerender({ shop: SPOTS, progress: { spots: 7 } });
  expect(screen.getByRole("status")).toHaveTextContent("You have everything");
});

it.each([
  [
    "disguise",
    "Psst! With my false antennas, the ants think I am one of them. Pollen for better weapons?",
  ],
  ["ahead", "I ran ahead. The queen is very near: get strong!"],
] as const)("greets with the words of its place: %s", (greeting, words) => {
  workshop({ greeting });
  expect(screen.getByText(words)).toBeVisible();
});

it("sells a spot of Seven at its rising price", async () => {
  const { calls } = workshop({ progress: { pollen: 30, spots: 4 } });
  // The spot from 4 to 5 costs 20 pollen.
  const spot = screen.getByRole("button", {
    name: /^A spot: .*Your spots: 4 of 7\. Buy for 20 pollen$/,
  });
  await userEvent.setup().click(spot);
  expect(calls.onBuy).toHaveBeenCalledWith("spot");
});

it("says which talisman Seven wears, puts another one on with a click, and opens his gear", async () => {
  const { calls } = workshop({
    progress: { talismans: { owned: ["pouch", "acorn"], worn: ["acorn"], places: 1 } },
  });
  const user = userEvent.setup();
  expect(
    screen.getByRole("img", { name: "Talismans: Acorn cap (1 of 1 in use)" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Acorn cap: In use" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await user.click(screen.getByRole("button", { name: /^Pollen pouch: .* Use it$/ }));
  expect(calls.onWear).toHaveBeenCalledExactlyOnceWith("pouch");
  expect(calls.onBuy).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Gear" }));
  expect(calls.onGear).toHaveBeenCalledOnce();
});

it("shows the empty places for talismans too, but no gear in the workshop of the tutorial", () => {
  const { rerender } = workshop();
  expect(screen.getByRole("button", { name: "Gear" })).toBeVisible();
  expect(screen.getByRole("img", { name: "Talismans: none (0 of 2 in use)" })).toBeInTheDocument();
  rerender({ shop: SPOTS });
  expect(screen.queryByRole("button", { name: "Gear" })).not.toBeInTheDocument();
});

it("changes between the two ways of a fork with the coin between them, once Seven owns both", async () => {
  const core = { ...NO_FORKS, core: "pierce" } as const;
  const { calls, rerender } = workshop({ progress: { ways: { pierce: 1 }, forks: core } });
  expect(screen.queryByRole("button", { name: /^Change to/ })).not.toBeInTheDocument();
  rerender({ progress: { ways: { pierce: 1, split: 1 }, forks: core } });
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Change to: Splitting stones" }));
  expect(calls.onWear).toHaveBeenCalledExactlyOnceWith("split");
  // With no step for sale, a click on the way itself uses it too.
  await user.click(screen.getByRole("button", { name: /^Splitting stones: .* Use it$/ }));
  expect(calls.onWear).toHaveBeenCalledTimes(2);
  expect(calls.onBuy).not.toHaveBeenCalled();
});

it("paints Seven in another color for 10 pollen, if he has them", async () => {
  const { calls, rerender } = workshop();
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Red: In use" }));
  expect(calls.onPaint).not.toHaveBeenCalled();
  const yellow = screen.getByRole("button", { name: "Color Yellow: 10 pollen" });
  await user.hover(yellow);
  expect(screen.getByText("I paint you in this color for 10 pollen.")).toBeVisible();
  await user.click(yellow);
  expect(calls.onPaint).toHaveBeenCalledExactlyOnceWith("yellow");
  rerender({ progress: { pollen: 9 } });
  await user.click(yellow);
  expect(calls.onPaint).toHaveBeenCalledOnce();
});

it("shows at the weapon what the next step of the strength and of the magazine gives", async () => {
  workshop();
  const user = userEvent.setup();
  await user.hover(screen.getByRole("button", { name: /^Bigger magazine/ }));
  expect(screen.getByText("→ 28")).toBeVisible();
  await user.hover(screen.getByRole("button", { name: /^More strength/ }));
  expect(screen.queryByText("→ 28")).not.toBeInTheDocument();
});

it("has other words after the choice at its fork, and a click right after it opens does not leave the workshop", async () => {
  const { calls } = workshop({
    shop: { stock: STOCK, fork: STONE_FORK },
    progress: { ways: { split: 1 }, forks: { ...NO_FORKS, core: "split" } },
  });
  expect(screen.getByText(/^Good choice!/)).toBeVisible();
  const user = userEvent.setup();
  // The second click of a double click on "I take it!", or on "Back" in the gear.
  await user.click(screen.getByRole("button", { name: "Continue" }));
  expect(calls.onDone).not.toHaveBeenCalled();
  await leave(user, calls.onDone);
});

it("sells the other way of a fork and the next steps of a way later, and says what each step does", () => {
  const { rerender } = workshop({
    progress: {
      pollen: WAY_PRICE,
      ways: { pierce: 1 },
      forks: { ...NO_FORKS, core: "pierce" },
    },
    shop: { stock: { ...STOCK, waySteps: { core: 3, barrel: 1, drum: 0 } } },
  });
  expect(
    screen.getByRole("button", {
      name: `Splitting stones: Step 0 of 3. Each stone bursts at its hit into two splinters with 50 % of its damage each. Strong against blocks and swarms. Only one of the two at a time: it replaces Piercing stones. Buy for ${String(WAY_PRICE)} pollen`,
    }),
  ).toHaveAttribute("aria-disabled", "false");
  expect(
    screen.getByRole("button", {
      name: "Piercing stones (In use): Step 1 of 3. Next step: Each stone flies through two enemies and keeps 85 % of its damage each time. Buy for 200 pollen",
    }),
  ).toBeVisible();
  rerender({ progress: { ways: { pierce: 2 } } });
  expect(
    screen.getByRole("button", {
      name: /^Piercing stones \(In use\): Step 2 of 3\. Next step: Each stone flies through three enemies with its full damage\./,
    }),
  ).toBeVisible();
});

it("says what the own step of a way does when this chapter sells no more steps", async () => {
  workshop({
    progress: { ways: { split: 2 }, forks: { ...NO_FORKS, core: "split" } },
    shop: { stock: { ...STOCK, waySteps: { core: 2, barrel: 0, drum: 0 } } },
  });
  await userEvent
    .setup()
    .hover(screen.getByRole("button", { name: "Splitting stones (In use): In the next chapter" }));
  expect(screen.getByText("Each stone bursts into three splinters.")).toBeVisible();
});

it("shows the strength and the size of the magazine at the weapon, with what the upgrade added", () => {
  const { rerender } = workshop();
  expect(screen.getByText("Level 1 of 3")).toBeVisible();
  expect(screen.getByText("24 shots")).toBeVisible();
  rerender({ progress: { upgrades: { ...NO_UPGRADES, strength: 2, magazine: 1 } } });
  expect(screen.getByText("Level 3 of 3")).toBeVisible();
  expect(screen.getByText("+4")).toBeVisible();
});

it("has room for the three forks in chapter 3: the drums, the snowberries, and the third loop for a talisman", async () => {
  const { calls, rerender } = workshop({
    greeting: "drum",
    progress: {
      pollen: 400,
      ways: { refill: 1 },
      forks: { core: "pierce", barrel: "long", drum: "refill" },
    },
    shop: { stock: { ...STOCK_OF_CHAPTER_3, talismans: ["maple", "nettle"] } },
  });
  // Only one of the two drums works at a time.
  expect(
    screen.getByRole("button", { name: "Refill drum (In use): In the next chapter" }),
  ).toBeVisible();
  const user = userEvent.setup();
  await user.hover(screen.getByRole("button", { name: /^Finale drum: Step 0 of 3\./ }));
  expect(
    screen.getByText(/it bursts and hits all enemies near it.*it replaces Refill drum\./),
  ).toBeVisible();
  await user.click(screen.getByRole("button", { name: /^Snowberries: .* Buy for 120 pollen$/ }));
  await user.click(screen.getByRole("button", { name: /^Third loop: .* Buy for 250 pollen$/ }));
  expect(calls.onBuy.mock.calls).toEqual([["berries"], ["talisman-place"]]);
  rerender({ progress: { talismans: { owned: ["maple"], worn: ["maple"], places: 3 } } });
  expect(screen.getByRole("img", { name: "Talismans: Maple seed (1 of 3 in use)" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Third loop: Yours" })).toBeVisible();
});
