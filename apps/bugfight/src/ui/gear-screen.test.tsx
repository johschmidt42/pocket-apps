import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { NEW_PROGRESS } from "../content/campaign.ts";
import { NO_FORKS } from "../content/forks.ts";
import { TALISMANS, TALISMAN_CHAPTERS } from "../content/talismans.ts";
import { SPECIAL_WEAPONS } from "../content/weapons.ts";
import type { CampaignProgress } from "../schema.ts";
import { GearScreen } from "./gear-screen.tsx";
import { TEXTS } from "./texts.ts";

/** Finds a text whose percentages are in their own spans (`PercentText`): the element that holds the whole text. */
const whole = (text: string) => (_: string, element: Element | null) =>
  element?.textContent === text;

/** Seven with both ways of the stones and two talismans. */
const PROGRESS: CampaignProgress = {
  ...NEW_PROGRESS,
  ways: { pierce: 1, split: 2 },
  forks: { ...NO_FORKS, core: "split" },
  specials: { owned: ["rocket"], worn: ["rocket"], places: 1 },
  talismans: { owned: ["amber", "wing"], worn: ["wing"], places: 1 },
};

function gear(progress = PROGRESS) {
  const calls = { onWear: vi.fn(), onHover: vi.fn(), onBack: vi.fn() };
  render(<GearScreen progress={progress} highest={3} {...calls} />);
  return calls;
}

it("shows what Seven owns, marks what he uses, and a click on another thing uses it", async () => {
  const { onWear, onBack } = gear();
  expect(screen.getByRole("heading", { name: "Gear" })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Talismans only 1 at a time" })).toBeVisible();
  const user = userEvent.setup();
  const used = screen.getByRole("button", { name: "Splitting stones: In use" });
  expect(used).toHaveAttribute("aria-disabled", "true");
  await user.click(used);
  expect(onWear).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: /^Piercing stones: .* Use it$/ }));
  expect(onWear).toHaveBeenCalledWith("pierce");
  await user.click(screen.getByRole("button", { name: /^Amber: .* Use it$/ }));
  expect(onWear).toHaveBeenLastCalledWith("amber");
  await user.click(screen.getByRole("button", { name: /Back/ }));
  expect(onBack).toHaveBeenCalledOnce();
});

it("says what the thing under the pointer does, and nothing without one", async () => {
  const { onHover } = gear();
  expect(screen.queryByText(whole(TEXTS.en.itemTexts.wing))).not.toBeInTheDocument();
  const user = userEvent.setup();
  const wing = screen.getByRole("button", { name: "Dragonfly wing: In use. Take it off" });
  await user.hover(wing);
  expect(onHover).toHaveBeenLastCalledWith("wing");
  expect(screen.getByText(whole(TEXTS.en.itemTexts.wing))).toBeVisible();
  await user.hover(screen.getByRole("button", { name: "Splitting stones: In use" }));
  // All steps of the way: he has the first two.
  expect(screen.getByText(whole("2 splinters, 40 % each"))).toBeVisible();
  expect(screen.getByText(whole("3 splinters, 50 % each"))).toBeVisible();
  await user.hover(wing);
  await user.unhover(wing);
  expect(screen.queryByText(whole(TEXTS.en.itemTexts.wing))).not.toBeInTheDocument();
  expect(onHover).toHaveBeenLastCalledWith(null);
});

it("changes between the two ways of a fork with the coin between them", async () => {
  const { onWear } = gear();
  await userEvent.setup().click(screen.getByRole("button", { name: "Change to: Piercing stones" }));
  expect(onWear).toHaveBeenCalledExactlyOnceWith("pierce");
});

it("shows the things of chapter 3: both drums with a coin, three special weapons and three worn talismans", async () => {
  const { onWear } = gear({
    ...PROGRESS,
    ways: { refill: 2, finale: 1 },
    forks: { ...NO_FORKS, drum: "refill" },
    specials: { owned: ["rocket", "silk", "berries"], worn: ["silk", "rocket"], places: 2 },
    // All that the built chapters sell: the talismans of chapters 6 to 8 need a larger bench later.
    talismans: {
      owned: TALISMANS.filter((talisman) => TALISMAN_CHAPTERS[talisman] <= 5),
      worn: ["maple", "nettle", "wing"],
      places: 3,
    },
  });
  // The ribbons on the bench show what Seven wears: no second list of it stands on the screen.
  for (const name of ["Maple seed", "Nettle leaf", "Dragonfly wing"]) {
    expect(screen.getByRole("button", { name: `${name}: In use. Take it off` })).toBeVisible();
  }
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Change to: Finale drum" }));
  await user.click(screen.getByRole("button", { name: /^Snowberries: .* Use it$/ }));
  expect(onWear.mock.calls).toEqual([["finale"], ["berries"]]);
  // A way says what its step does.
  await user.hover(screen.getByRole("button", { name: "Refill drum: In use" }));
  expect(screen.getByText(whole("… and hit 30 % harder"))).toBeVisible();
});

it("takes off a talisman that Seven wears with a click", async () => {
  const { onWear } = gear();
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Dragonfly wing: In use. Take it off" }));
  expect(onWear).toHaveBeenCalledExactlyOnceWith("wing");
});

it("shows the coating beside the stones: he uses one of each, and changes each pair alone", async () => {
  const { onWear } = gear({
    ...PROGRESS,
    ways: { pierce: 3, split: 1, chili: 2, resin: 1, double: 1 },
    forks: { ...NO_FORKS, core: "pierce", coat: "chili", barrel: "double" },
    specials: { owned: [...SPECIAL_WEAPONS], worn: ["balsam"], places: 1 },
    powers: { silk: 2 },
  });
  for (const part of ["Stones", "Coating", "Barrel"]) expect(screen.getByText(part)).toBeVisible();
  expect(screen.queryByText("Drum")).not.toBeInTheDocument();
  for (const name of ["Piercing stones: In use", "Chili coating: In use"]) {
    expect(screen.getByRole("button", { name })).toBeInTheDocument();
  }
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /^Resin coating: .* Use it$/ }));
  expect(onWear).toHaveBeenLastCalledWith("resin");
  await user.click(screen.getByRole("button", { name: "Change to: Splitting stones" }));
  expect(onWear).toHaveBeenLastCalledWith("split");
  await user.hover(screen.getByRole("button", { name: "Chili coating: In use" }));
  expect(screen.getByText(whole("6 times 20 % damage in 3 s"))).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Touch-me-not: In use. Take it off" }));
  expect(onWear).toHaveBeenLastCalledWith("balsam");
  // The bubble shows all steps of a special weapon too.
  await user.hover(screen.getByRole("button", { name: /^Silk Bomb: .* Use it$/ }));
  expect(screen.getByText(whole("Cocoons share 50 % of each hit"))).toBeVisible();
});

it("only shows the gear in a game: no click changes anything", async () => {
  const onHover = vi.fn();
  render(
    <GearScreen progress={PROGRESS} highest={3} onWear={null} onHover={onHover} onBack={vi.fn()} />,
  );
  expect(screen.getByText(TEXTS.en.gearLook)).toBeVisible();
  // No button changes a way or takes a talisman off.
  expect(screen.queryByRole("button", { name: /Change to|Take it off|Use it/ })).toBeNull();
  expect(screen.queryByText("Use")).not.toBeInTheDocument();
  const amber = screen.getByRole("button", { name: /^Amber: / });
  expect(amber).toHaveAttribute("aria-disabled", "true");
  await userEvent.setup().hover(amber);
  expect(onHover).toHaveBeenLastCalledWith("amber");
  expect(screen.getByText(whole(TEXTS.en.itemTexts.amber))).toBeVisible();
});
