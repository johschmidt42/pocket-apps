import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import {
  NEW_PROGRESS,
  STOCK_OF_CHAPTER_3,
  STOCK_OF_CHAPTER_4,
  STOCKS_OF_CHAPTER_5,
  STOCKS_OF_CHAPTER_7,
  withAllOwned,
  type WorkshopGreeting,
} from "../content/campaign.ts";
import { NO_FORKS, STONE_FORK, WAY_PRICE } from "../content/forks.ts";
import { NO_SPECIALS } from "../content/gear.ts";
import { NO_TALISMANS, TALISMANS } from "../content/talismans.ts";
import { NO_UPGRADES } from "../content/upgrades.ts";
import {
  ONLY_SPOTS,
  shopOf,
  WORKBENCH_ITEMS,
  type Shop,
  type Sold,
  type Stock,
} from "../content/workshop.ts";
import { useState } from "react";
import type { ShopPage } from "../render/bench-places.ts";
import type { CampaignProgress } from "../schema.ts";
import { TEXTS } from "./texts.ts";
import { WorkshopScreen } from "./workshop-screen.tsx";

/** Finds a text whose percentages are in their own spans (`PercentText`): the element that holds the whole text. */
const whole = (text: string) => (_: string, element: Element | null) =>
  element?.textContent === text;

const STOCK: Stock = {
  upgrades: { strength: 2, magazine: 1, charges: 0 },
  waySteps: { stones: 1, barrel: 0, drum: 0, coating: 0, top: 0, trigger: 0 },
  specials: ["rocket", "silk"],
  powerSteps: 1,
  talismans: ["pouch", "acorn"],
  talismanPlaces: 1,
};

/** The workshop of the tutorial sells only spots, after its gift. */
const SPOTS = shopOf({ stock: ONLY_SPOTS, drawings: true }, NEW_PROGRESS);

/** Seven took the rocket in the tutorial. */
const ROCKET: CampaignProgress["specials"] = { owned: ["rocket"], worn: ["rocket"], places: 1 };

/** The workshops before sold all steps of each thing: nothing is news. */
const ALL_SOLD: Sold = Object.fromEntries(WORKBENCH_ITEMS.map((item) => [item, 9]));

/** What a test can change in the view of the workshop. */
type View = {
  progress: Partial<CampaignProgress>;
  shop: Shop;
  before: Sold;
  greeting: WorkshopGreeting;
  gamepad: boolean;
  wayTaken: boolean;
};

it("keeps the text of the last step of each special weapon short: it has to fit the bubble", () => {
  for (const { powerFeatures } of Object.values(TEXTS)) {
    for (const text of Object.values(powerFeatures)) expect(text.length).toBeLessThanOrEqual(36);
  }
});

it("keeps the line over the steps of each thing short: it has to fit the bubble", () => {
  for (const { itemBriefs } of Object.values(TEXTS)) {
    for (const text of Object.values(itemBriefs)) expect(text.length).toBeLessThanOrEqual(44);
  }
});

/** The workshop with its open page: the game keeps it. */
function PagedWorkshop({
  firstPage,
  ...props
}: Omit<Parameters<typeof WorkshopScreen>[0], "page" | "onPage"> & { firstPage: ShopPage }) {
  const [page, setPage] = useState(firstPage);
  return <WorkshopScreen {...props} page={page} onPage={setPage} />;
}

/** Opens a page of the workshop. */
const openPage = (user: ReturnType<typeof userEvent.setup>, name: RegExp) =>
  user.click(screen.getByRole("tab", { name }));

/** A workshop of chapter 1. Seven has 155 pollen, all his spots and the rocket. The callbacks are mocks. */
function workshop(first: Partial<View> = {}, firstPage: ShopPage = "spitter") {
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
      <PagedWorkshop
        firstPage={firstPage}
        greeting="promise"
        gamepad={false}
        wayTaken={false}
        shop={{ stock: STOCK }}
        before={ALL_SOLD}
        highest={3}
        sevenColor="red"
        {...rest}
        progress={{
          ...NEW_PROGRESS,
          pollen: 155,
          // He saw each talisman before: a test of the marks gives the talismans that he did not see.
          seenTalismans: [...TALISMANS],
          specials: ROCKET,
          ...first.progress,
          ...progress,
        }}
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
  const { calls } = workshop({}, "basics");
  expect(screen.getByRole("heading", { name: "Workshop" })).toBeVisible();
  expect(screen.getByRole("img", { name: "Your pollen: 155" })).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("Buy an upgrade");
  const user = userEvent.setup();
  await user.click(
    screen.getByRole("button", {
      name: "Bigger magazine: Step 0 of 5. More shots in your magazine. Now: 24 shots. Next step: 28 shots. Buy for 150 pollen",
    }),
  );
  expect(calls.onBuy).toHaveBeenCalledWith("magazine");
  await openPage(user, /^Special weapons/);
  await user.click(screen.getByRole("button", { name: /^Silk Bomb: .* Buy for 90 pollen$/ }));
  expect(calls.onBuy).toHaveBeenLastCalledWith("silk");
  // After a purchase, the hint is gone: the player knows what to do.
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  await leave(user, calls.onDone);
});

it("tells the picture which thing is under the pointer or has the focus, and the bubble says what it does", async () => {
  const { calls } = workshop({}, "basics");
  const user = userEvent.setup();
  const strength = screen.getByRole("button", { name: /^More strength:/ });
  const text = "+20 % damage";
  expect(screen.queryByText(whole(text))).not.toBeInTheDocument();
  await user.hover(strength);
  expect(calls.onHover).toHaveBeenLastCalledWith("strength");
  expect(screen.getByText(whole(text))).toBeInTheDocument();
  await user.unhover(strength);
  expect(calls.onHover).toHaveBeenLastCalledWith(null);
  strength.focus();
  expect(calls.onHover).toHaveBeenLastCalledWith("strength");
});

it("names the pollen that Seven lacks for a thing, and a click on it buys nothing", async () => {
  const { calls } = workshop({}, "talismans");
  const cap = screen.getByRole("button", {
    name: /^Acorn cap: .* 200 pollen\. 45 too few$/,
  });
  expect(cap).toHaveAttribute("aria-disabled", "true");
  await userEvent.setup().click(cap);
  expect(calls.onBuy).not.toHaveBeenCalled();
});

it("tells a thing at the end of this chapter from a thing that Seven has in full", () => {
  workshop(
    {
      progress: {
        upgrades: { strength: 2, magazine: 5, charges: 0 },
        talismans: { owned: ["pouch"], worn: ["pouch"], places: 1 },
      },
    },
    "basics",
  );
  for (const name of [
    "More strength: Comes later",
    "Bigger magazine: Highest step",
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
  // In the tutorial, she only shows drawings of what comes later.
  rerender({ shop: SPOTS, progress: { spots: 7 } });
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  rerender({ shop: shopOf({ stock: ONLY_SPOTS }, NEW_PROGRESS), progress: { spots: 7 } });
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

it("says how many talismans Seven can wear at a time, and what a new one replaces", async () => {
  const { rerender } = workshop(
    {
      progress: { talismans: { owned: ["pouch", "acorn"], worn: ["acorn"], places: 1 } },
    },
    "talismans",
  );
  expect(screen.getByRole("heading", { name: /^Talismans.*only 1 at a time$/ })).toBeVisible();
  const user = userEvent.setup();
  const pouch = () => screen.getByRole("button", { name: /^Pollen pouch: / });
  await user.hover(pouch());
  expect(
    screen.getByText(/You can wear only 1 talisman at a time: it replaces Acorn cap\./),
  ).toBeVisible();
  await user.unhover(pouch());
  rerender({ progress: { talismans: { owned: ["pouch", "acorn"], worn: [], places: 1 } } });
  await user.hover(pouch());
  expect(screen.getByText(/You can wear only 1 talisman at a time\./)).toBeVisible();
  await user.unhover(pouch());
  rerender({ progress: { talismans: { owned: ["pouch", "acorn"], worn: ["acorn"], places: 2 } } });
  expect(screen.getByRole("heading", { name: /^Talismans.*2 at a time$/ })).toBeVisible();
  await user.hover(pouch());
  expect(screen.getByText(/You can wear 2 talismans at a time\./)).toBeVisible();
});

it("puts another one on with a click, and opens his gear", async () => {
  const { calls } = workshop(
    {
      progress: { talismans: { owned: ["pouch", "acorn"], worn: ["acorn"], places: 1 } },
    },
    "talismans",
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /^Pollen pouch: .* Use it$/ }));
  expect(calls.onWear).toHaveBeenCalledExactlyOnceWith("pouch");
  // A click on the talisman that he wears takes it off.
  await user.click(screen.getByRole("button", { name: "Acorn cap: In use. Take it off" }));
  expect(calls.onWear).toHaveBeenLastCalledWith("acorn");
  expect(calls.onBuy).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Gear" }));
  expect(calls.onGear).toHaveBeenCalledOnce();
});

it("shows no button for the gear before he owns a special weapon", () => {
  const { rerender } = workshop();
  expect(screen.getByRole("button", { name: "Gear" })).toBeVisible();
  rerender({ progress: { specials: NO_SPECIALS } });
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
  const { calls, rerender } = workshop({}, "colors");
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Red: In use" }));
  expect(calls.onPaint).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Color Yellow: 10 pollen" }));
  expect(calls.onPaint).toHaveBeenCalledExactlyOnceWith("yellow");
  rerender({ progress: { pollen: 9 } });
  await user.click(screen.getByRole("button", { name: "Color Yellow: 10 pollen" }));
  expect(calls.onPaint).toHaveBeenCalledOnce();
});

it("shows on the board what the next step of the strength and of the magazine gives", async () => {
  workshop({}, "basics");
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
    wayTaken: true,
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
    shop: {
      stock: {
        ...STOCK,
        waySteps: { stones: 4, barrel: 1, drum: 0, coating: 0, top: 0, trigger: 0 },
      },
    },
  });
  expect(
    screen.getByRole("button", {
      name: `Splitting stones: Step 0 of 4. Each stone bursts at its hit into two splinters with 30 % of its damage each. Strong against blocks and swarms. Only one at a time: it replaces Piercing stones. Buy for ${String(WAY_PRICE)} pollen`,
    }),
  ).toHaveAttribute("aria-disabled", "false");
  expect(
    screen.getByRole("button", {
      name: "Piercing stones (In use): Step 1 of 4. Your stones fly on through enemies. Now: 1 enemy, keeps 70 % damage. Next step: 1 enemy, keeps 85 %. Buy for 150 pollen",
    }),
  ).toBeVisible();
  rerender({ progress: { ways: { pierce: 2 } } });
  expect(
    screen.getByRole("button", {
      name: /^Piercing stones \(In use\): Step 2 of 4\. Your stones fly on through enemies\. Now: 1 enemy, keeps 85 %\. Next step: 1 enemy, full damage\./,
    }),
  ).toBeVisible();
});

it("shows all steps of a way in the bubble, also the ones of a later chapter", async () => {
  workshop({
    progress: { ways: { split: 2 }, forks: { ...NO_FORKS, core: "split" } },
    shop: {
      stock: {
        ...STOCK,
        waySteps: { stones: 2, barrel: 0, drum: 0, coating: 0, top: 0, trigger: 0 },
      },
    },
  });
  await userEvent
    .setup()
    .hover(screen.getByRole("button", { name: "Splitting stones (In use): Comes later" }));
  for (const step of [
    "2 splinters, 30 % damage each",
    "2 splinters, 40 % each",
    "2 splinters, 50 % each",
    "3 splinters, 50 % each",
  ])
    expect(screen.getByText(whole(step))).toBeVisible();
  expect(screen.getByText("Step 3:")).toBeInTheDocument();
});

it("shows the strength and the size of the magazine on the board, with what the upgrade added", () => {
  const { rerender } = workshop({}, "basics");
  expect(screen.getByText("Level 1 of 3")).toBeVisible();
  expect(screen.getByText("24 shots")).toBeVisible();
  rerender({ progress: { upgrades: { ...NO_UPGRADES, strength: 2, magazine: 1 } } });
  expect(screen.getByText("Level 3 of 3")).toBeVisible();
  expect(screen.getByText("+4")).toBeVisible();
});

it("has room for the three forks in chapter 7: the drums, the snowberries, and the third loop for a talisman", async () => {
  const { calls, rerender } = workshop({
    greeting: "cake",
    progress: {
      pollen: 400,
      ways: { refill: 1 },
      forks: {
        core: "pierce",
        coat: "none",
        barrel: "long",
        drum: "refill",
        top: "none",
        trigger: "plain",
      },
    },
    shop: { stock: { ...STOCKS_OF_CHAPTER_7.first, talismans: ["maple", "nettle"] } },
  });
  // Only one of the two drums works at a time.
  expect(
    screen.getByRole("button", { name: /^Refill drum \(In use\): Step 1 of 3\./ }),
  ).toBeVisible();
  const user = userEvent.setup();
  await user.hover(screen.getByRole("button", { name: /^Finale drum: Step 0 of 3\./ }));
  expect(screen.getByText("1 stone, 4 times the damage")).toBeVisible();
  expect(screen.getByText("the last 3 stones")).toBeVisible();
  await openPage(user, /^Special weapons/);
  await user.click(screen.getByRole("button", { name: /^Snowberries: .* Buy for 120 pollen$/ }));
  await openPage(user, /^Talismans/);
  await user.click(screen.getByRole("button", { name: /^Extra loop: .* Buy for 250 pollen$/ }));
  expect(calls.onBuy.mock.calls).toEqual([["berries"], ["talisman-place"]]);
  rerender({ progress: { talismans: { owned: ["maple"], worn: ["maple"], places: 3 } } });
  expect(screen.getByRole("button", { name: "Extra loop: Yours" })).toBeVisible();
  // A check mark at the name is enough.
  expect(screen.queryByText("Yours")).not.toBeInTheDocument();
});

it("sells the power of each special weapon as its next steps, and changes to one that he owns", async () => {
  const late = { ...STOCK, powerSteps: 3 };
  const { calls, rerender } = workshop(
    {
      shop: { stock: late },
      progress: { pollen: 900, powers: { rocket: 1 } },
    },
    "specials",
  );
  const user = userEvent.setup();
  await user.click(
    screen.getByRole("button", {
      name: "Chestnut Rocket (In use): Step 2 of 4. Bursts at the first enemy in a big circle. Now: +25 % damage, circle +12 %. Next step: +50 % damage, circle +24 %. Buy for 200 pollen",
    }),
  );
  expect(calls.onBuy).toHaveBeenLastCalledWith("rocket");
  // All steps stand in the bubble.
  expect(screen.getByText(whole("Three chestnuts fly on (50 % damage)"))).toBeVisible();
  // He uses the rocket: a click on it buys, and the ribbon over it takes it off.
  await user.click(screen.getByRole("button", { name: "Take off Chestnut Rocket" }));
  expect(calls.onWear).toHaveBeenCalledExactlyOnceWith("rocket");
  calls.onWear.mockClear();
  // The silk bomb is not his own yet: the bubble says what it does.
  await user.hover(screen.getByRole("button", { name: /^Silk Bomb: Step 0 of 4\./ }));
  expect(screen.queryByText("plain strength")).not.toBeInTheDocument();
  // He owns both and uses the silk bomb: a click on the rocket buys its next step, and the button over it uses it.
  const specials: CampaignProgress["specials"] = {
    owned: ["rocket", "silk"],
    worn: ["silk"],
    places: 1,
  };
  rerender({ progress: { pollen: 900, specials, powers: { rocket: 1 } } });
  await user.click(screen.getByRole("button", { name: "Use Chestnut Rocket" }));
  expect(calls.onWear).toHaveBeenCalledExactlyOnceWith("rocket");
  // With all steps, a click on the weapon itself uses it.
  rerender({ progress: { pollen: 900, specials, powers: { rocket: 3 } } });
  expect(screen.queryByRole("button", { name: "Use Chestnut Rocket" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /^Chestnut Rocket: .* Use it$/ }));
  expect(calls.onWear).toHaveBeenCalledTimes(2);
  // With all steps and in use, a click on the weapon itself takes it off.
  rerender({ progress: { pollen: 900, specials: ROCKET, powers: { rocket: 3 } } });
  expect(screen.queryByRole("button", { name: "Take off Chestnut Rocket" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Chestnut Rocket: In use. Take it off" }));
  expect(calls.onWear).toHaveBeenCalledTimes(3);
  expect(calls.onBuy).toHaveBeenCalledOnce();
});

it("shows the charges of the special weapons on the board, and what one more gives", async () => {
  workshop(
    {
      shop: { stock: { ...STOCK, upgrades: { ...STOCK.upgrades, charges: 2 } } },
      progress: { pollen: 300 },
    },
    "basics",
  );
  await userEvent.setup().hover(screen.getByRole("button", { name: /^Extra charge/ }));
  expect(screen.getByText("4 charges in each level")).toBeVisible();
  expect(screen.getByText("→ 4")).toBeVisible();
});

it("sells the attachment in chapter 4: beside the stones, which keep their steps", async () => {
  const { calls } = workshop({
    progress: {
      pollen: 600,
      ways: { pierce: 1, fan: 1, double: 2 },
      forks: {
        core: "pierce",
        coat: "none",
        barrel: "double",
        drum: "refill",
        top: "fan",
        trigger: "plain",
      },
      upgrades: { strength: 4, magazine: 3, charges: 0 },
    },
    shop: { stock: { ...STOCK_OF_CHAPTER_4, talismans: ["airbell", "pearl"] } },
  });
  // Each part has its own tray with its name.
  for (const part of ["Stones", "Barrel", "Attachment"])
    expect(screen.getByText(part)).toBeVisible();
  const user = userEvent.setup();
  await user.hover(
    screen.getByRole("button", {
      name: /^Sight attachment: Step 0 of 4\. .* it replaces Fan attachment\./,
    }),
  );
  expect(screen.getByText(whole("up to 25 % more damage"))).toBeVisible();
  await user.click(
    screen.getByRole("button", {
      name: /^Piercing stones \(In use\): Step 1 of 4\. .* 150 pollen$/,
    }),
  );
  await openPage(user, /^Basics/);
  await user.click(
    screen.getByRole("button", { name: /^More strength: Step 4 of 8\. .* Buy for 500 pollen$/ }),
  );
  await openPage(user, /^Special weapons/);
  await user.click(screen.getByRole("button", { name: /^Touch-me-not: .* Buy for 120 pollen$/ }));
  await openPage(user, /^Talismans/);
  await user.click(screen.getByRole("button", { name: /^River pearl: .* Buy for 250 pollen$/ }));
  expect(calls.onBuy.mock.calls).toEqual([["pierce"], ["strength"], ["balsam"], ["pearl"]]);
});

it("sells the coating in chapter 5: four trays with two ways, and the strength and the magazine as single goods", async () => {
  const { calls } = workshop({
    greeting: "head",
    progress: {
      pollen: 900,
      ways: { pierce: 3, chili: 1, long: 3, sight: 1 },
      forks: {
        core: "pierce",
        coat: "chili",
        barrel: "long",
        drum: "plain",
        top: "sight",
        trigger: "plain",
      },
    },
    shop: { stock: { ...STOCKS_OF_CHAPTER_5.second, talismans: ["rubber", "pearl"] } },
  });
  for (const part of ["Stones", "Coating", "Barrel", "Attachment"]) {
    expect(screen.getByText(part)).toBeVisible();
  }
  // The two ways of a fork have an "or" between them. Of the strength and the magazine, he can buy both.
  expect(screen.getAllByText("or")).toHaveLength(4);
  const user = userEvent.setup();
  await user.click(
    screen.getByRole("button", {
      name: /^Chili coating \(In use\): Step 1 of 3\. .* Buy for 280 pollen$/,
    }),
  );
  await openPage(user, /^Special weapons/);
  await user.click(screen.getByRole("button", { name: /^Champagne Cork: .* Buy for 130 pollen$/ }));
  await openPage(user, /^Talismans/);
  await user.click(screen.getByRole("button", { name: /^Rubber ring: .* Buy for 160 pollen$/ }));
  expect(calls.onBuy.mock.calls).toEqual([["chili"], ["cork"], ["rubber"]]);
});

it("has its own page for the colors of Seven in a large workshop", async () => {
  const { calls } = workshop({
    progress: { pollen: 30, ways: { refill: 1 }, forks: { ...NO_FORKS, drum: "refill" } },
    shop: { stock: { ...STOCK_OF_CHAPTER_3, talismans: ["maple", "nettle"] } },
  });
  expect(screen.queryByRole("button", { name: "Color Yellow: 10 pollen" })).not.toBeInTheDocument();
  const user = userEvent.setup();
  await openPage(user, /^Color$/);
  expect(screen.getByRole("button", { name: "Red: In use" })).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Color Yellow: 10 pollen" }));
  expect(calls.onPaint).toHaveBeenCalledExactlyOnceWith("yellow");
  // The mechanic talks about her paint, not about one color. On another page, she says her usual words again.
  expect(screen.getByText(TEXTS.en.paintWords)).toBeVisible();
  await openPage(user, /^Talismans/);
  expect(screen.queryByText(TEXTS.en.paintWords)).not.toBeInTheDocument();
});

it("closes the pages with nothing to buy: with a check mark, or with a lock when a later workshop sells more", async () => {
  const full = withAllOwned({ ...NEW_PROGRESS, pollen: 900 });
  const shop = { stock: { ...STOCK_OF_CHAPTER_3, talismans: ["maple", "nettle"] as const } };
  const { rerender } = workshop({ shop, progress: full });
  // The open page stays open, also with nothing left on it.
  expect(screen.getByRole("tab", { name: /^Seed Spitter/, selected: true })).toBeEnabled();
  expect(screen.getByRole("tab", { name: "Talismans(you have all of it here)" })).toBeDisabled();
  const user = userEvent.setup();
  await openPage(user, /^Color$/);
  expect(screen.getByRole("tab", { name: /^Seed Spitter/ })).toBeDisabled();
  // He has all steps of the basics that chapter 3 sells, but not the ones of the later chapters.
  rerender({
    progress: { ...full, upgrades: { ...STOCK_OF_CHAPTER_3.upgrades }, talismans: NO_TALISMANS },
  });
  expect(screen.getByRole("tab", { name: "Basics(more in a later workshop)" })).toBeDisabled();
  // A thing that is only too dear keeps its page open.
  rerender({ progress: { ...full, pollen: 0, talismans: NO_TALISMANS } });
  expect(screen.getByRole("tab", { name: /^Talismans/ })).toBeEnabled();
});

it("says what a thing with steps does in one line over them, also when Seven has it", async () => {
  workshop({}, "specials");
  const user = userEvent.setup();
  await user.hover(screen.getByRole("button", { name: /^Chestnut Rocket/ }));
  expect(screen.getByText(TEXTS.en.itemBriefs.rocket)).toBeVisible();
  expect(screen.getByText(TEXTS.en.powerStarts.rocket)).toBeVisible();
  // Before he has a weapon, the bubble has its whole text.
  await user.hover(screen.getByRole("button", { name: /^Silk Bomb/ }));
  expect(screen.queryByText(TEXTS.en.itemBriefs.silk)).not.toBeInTheDocument();
  expect(screen.getByText(whole(TEXTS.en.itemTexts.silk))).toBeVisible();
  await openPage(user, /^Basics/);
  await user.hover(screen.getByRole("button", { name: /^More strength/ }));
  expect(screen.getByText(TEXTS.en.itemBriefs.strength)).toBeVisible();
});

it("shows one page of a large workshop at a time, and each tab says what waits there", async () => {
  workshop({
    greeting: "cake",
    gamepad: true,
    before: { ...ALL_SOLD, rocket: 1, berries: 0 },
    progress: {
      pollen: 130,
      ways: { pierce: 4, refill: 1 },
      seenTalismans: [],
      forks: { ...NO_FORKS, core: "pierce", drum: "refill" },
      upgrades: { strength: 3, magazine: 2, charges: 0 },
    },
    shop: {
      stock: {
        ...STOCK_OF_CHAPTER_3,
        talismans: ["pouch", "nettle"],
      },
    },
  });
  expect(screen.getAllByRole("tab")).toHaveLength(5);
  // The snowberries and the talismans are new, and the rocket has a new step.
  expect(screen.getByRole("tab", { name: /^Special weapons.*to buy\).*\(New\)$/ })).toBeVisible();
  const talismans = screen.getByRole("tab", { name: /^Talismans.*\(1 thing to buy\).*\(New\)$/ });
  expect(screen.getByRole("tab", { name: /^Seed Spitter/, selected: true })).toBeVisible();
  // A finished way needs no words.
  expect(
    screen.getByRole("button", { name: /^Piercing stones \(In use\): Highest step/ }),
  ).toBeVisible();
  expect(screen.queryByText("Highest step")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Snowberries/ })).not.toBeInTheDocument();
  await userEvent.setup().click(talismans);
  expect(screen.getByRole("button", { name: /^New: Pollen pouch/i })).toBeVisible();
  expect(screen.queryByRole("button", { name: /^Piercing stones/ })).not.toBeInTheDocument();
});

it("marks the things that are new here and the new steps, and the mark stays after a look", async () => {
  // The workshops before sold the strength, the first step of the stones and the rocket, but not the second step of it.
  const { calls } = workshop(
    {
      before: { strength: 2, magazine: 1, pierce: 1, split: 1, rocket: 1, silk: 2 },
      progress: { ways: { pierce: 1 }, seenTalismans: ["pouch"] },
    },
    "specials",
  );
  const rocket = screen.getByRole("button", { name: /^Upgrade: Chestnut Rocket \(In use\): / });
  // On the thing and on its tab.
  expect(screen.getAllByText("Upgrade!")).toHaveLength(2);
  const user = userEvent.setup();
  await user.hover(rocket);
  await user.unhover(rocket);
  expect(calls.onHover).toHaveBeenLastCalledWith(null);
  // The mark stays: the player sees what is new until he buys it. A thing that he bought here is not news any more.
  expect(screen.getAllByText("Upgrade!")).toHaveLength(2);
  await user.click(rocket);
  expect(calls.onBuy).toHaveBeenCalledWith("rocket");
  expect(screen.queryByText("Upgrade!")).not.toBeInTheDocument();
  await openPage(user, /^Talismans/);
  expect(screen.getByRole("button", { name: /^New: Acorn cap: / })).toBeVisible();
  expect(screen.getByRole("button", { name: /^Pollen pouch: / })).toBeVisible();
});

it("offers no next step for an upgrade or a spot that Seven cannot buy here", async () => {
  workshop(
    {
      shop: { stock: { ...STOCK, upgrades: { strength: 2, magazine: 5, charges: 0 } } },
      progress: { spots: 7, upgrades: { strength: 2, magazine: 5, charges: 0 } },
    },
    "basics",
  );
  const user = userEvent.setup();
  await user.hover(screen.getByRole("button", { name: "Bigger magazine: Highest step" }));
  expect(screen.getByText("Now")).toBeVisible();
  // On the board of the basics, and in the bubble.
  expect(screen.getAllByText("42 shots")).toHaveLength(2);
  expect(screen.queryByText("Next step")).not.toBeInTheDocument();
  expect(screen.queryByText(whole(TEXTS.en.itemTexts.magazine))).not.toBeInTheDocument();
  await user.hover(screen.getByRole("button", { name: /: Comes later$/ }));
  expect(screen.getByText("Now")).toBeVisible();
  expect(screen.queryByText("Next step")).not.toBeInTheDocument();
  await user.hover(screen.getByRole("button", { name: "A spot: All spots" }));
  expect(screen.getByText(`${TEXTS.en.spotsHeld} Your spots: 7 of 7.`)).toBeVisible();
});

it("does not offer one more loop for the belt when Seven has all of this workshop", async () => {
  const talismans = { ...NO_TALISMANS, places: 2 };
  workshop({
    shop: { stock: { ...STOCK_OF_CHAPTER_3, talismans: ["maple"] } },
    progress: { talismans },
  });
  const user = userEvent.setup();
  await openPage(user, /^Talismans/);
  await user.hover(screen.getByRole("button", { name: "Extra loop: Yours" }));
  expect(screen.getByText(TEXTS.en.loopsHeld(2))).toBeVisible();
});
