import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import {
  CAMPAIGN_LEVELS,
  LEVEL_IDS,
  mostPollenOf,
  NEW_PROGRESS,
  progressBefore,
  type CampaignLevel,
} from "../content/campaign.ts";
import type { CampaignProgress } from "../schema.ts";
import { CampaignScreen } from "./campaign-screen.tsx";
import { DeviceContext } from "./device.ts";
import { MAP_PLACES } from "./map-places.ts";

/** The level with this id. */
function levelOf(id: string): CampaignLevel {
  const found = CAMPAIGN_LEVELS.find(({ level }) => level.id === id);
  if (found === undefined) throw new Error(`No level ${id}.`);
  return found.level;
}

it("shows the won levels and the next level, the chosen level, and the pollen of Seven; a click chooses a level", async () => {
  const onLevel = vi.fn();
  const onStart = vi.fn();
  const onBack = vi.fn();
  render(
    <CampaignScreen
      spots={7}
      progress={{ ...NEW_PROGRESS, cleared: ["first-wings"], pollen: 42, spots: 7 }}
      level={levelOf("toolbox")}
      sevenColor="red"
      onLevel={onLevel}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={onStart}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={onBack}
    />,
  );
  expect(screen.getByRole("heading", { level: 2, name: "Campaign" })).toBeVisible();
  expect(screen.getByText("Tutorial · The Garden")).toBeVisible();
  const levels = screen.getByRole("radiogroup", { name: "Levels" });
  expect(levels).toBeVisible();
  expect(screen.getByRole("radio", { name: "Level 1: First Wings (cleared)" })).not.toBeChecked();
  expect(screen.getByRole("radio", { name: "Level 2: The Toolbox" })).toBeChecked();
  // The small Seven flies around the chosen level, not around the others.
  const around = screen.getAllByTestId("seven-around");
  expect(around).toHaveLength(1);
  expect(around[0]).toHaveClass(...MAP_PLACES.toolbox.place.split(" "));
  // The level after the next level is in the fog: the player does not see it.
  expect(screen.queryByRole("radio", { name: /Mini Boss/ })).not.toBeInTheDocument();
  expect(screen.getByText("The Toolbox")).toBeVisible();
  // The waves are inside the level: the map does not name them.
  expect(screen.queryByText("Waves")).not.toBeInTheDocument();
  expect(screen.queryByText("Boss fight")).not.toBeInTheDocument();
  // The pollen of Seven at the top left, as in a level. His spots do not show (the user, 2026-12-12).
  expect(screen.getByLabelText(/42/)).toBeVisible();
  expect(screen.queryByText(/Your spots/)).not.toBeInTheDocument();

  const user = userEvent.setup();
  await user.click(screen.getByRole("radio", { name: "Level 1: First Wings (cleared)" }));
  expect(onLevel).toHaveBeenCalledExactlyOnceWith("first-wings");
  // A click on the chosen level changes nothing.
  await user.click(screen.getByRole("radio", { name: "Level 2: The Toolbox" }));
  expect(onLevel).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Start" }));
  expect(onStart).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "← Back" }));
  expect(onBack).toHaveBeenCalledOnce();
});

it("shows how much pollen of the chosen level Seven has, of all that it gives with both bonuses", () => {
  render(
    <CampaignScreen
      spots={7}
      progress={{ ...progressBefore("toolbox"), pollen: 16, earned: { "first-wings": 16 } }}
      level={levelOf("first-wings")}
      sevenColor="red"
      onLevel={vi.fn()}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(screen.getByText(/Pollen from this level: 16 of 20/)).toBeVisible();
  // He has no companion yet.
  expect(screen.queryByTestId("friend-around")).not.toBeInTheDocument();
});

it("shows the companion of Seven behind him on the map", () => {
  render(
    <CampaignScreen
      spots={7}
      progress={{ ...progressBefore("toolbox"), gifts: ["butterfly"] }}
      level={levelOf("first-wings")}
      sevenColor="red"
      onLevel={vi.fn()}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(within(screen.getByTestId("seven-around")).getByTestId("friend-around")).toBeVisible();
});

it("shows an old save game with gaps: the levels keep their numbers, and the fog covers no open level", () => {
  // Levels came between the levels of chapter 1 after the player won these.
  const cleared: string[] = [
    ...progressBefore("fork-workshop").cleared,
    "nest-entrance",
    "tunnels",
    "nest-workshop",
  ];
  render(
    <CampaignScreen
      spots={7}
      progress={{ ...progressBefore("fork-workshop"), cleared }}
      level={levelOf("fork-workshop")}
      sevenColor="red"
      onLevel={vi.fn()}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(screen.getAllByRole("radio").map((button) => button.getAttribute("aria-label"))).toEqual([
    "Level 1: The Fork",
    "Level 2: The Entrance (cleared)",
    "Level 3: The Tunnels (cleared)",
    "Level 6: Workshop (cleared)",
  ]);
  expect(screen.getByRole("radio", { name: /^Level 6: .*cleared/ })).toBeVisible();
  // The fog is on the first level that is not open: the nuptial flight, not on an open one.
  expect(screen.getByText("?")).toHaveClass(...MAP_PLACES["nuptial-flight"].place.split(" "));
});

it("keeps the shadow of the end boss on the map until the player can play it, also when it is the next one in the fog", () => {
  render(
    <CampaignScreen
      spots={7}
      progress={progressBefore("workshop")}
      level={levelOf("workshop")}
      sevenColor="red"
      onLevel={vi.fn()}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(screen.queryByText("?")).not.toBeInTheDocument();
  expect(screen.queryByRole("radio", { name: /^Level 5/ })).not.toBeInTheDocument();
});

it("says that the part is complete after its last level, and has no button that starts a level", () => {
  render(
    <CampaignScreen
      spots={7}
      progress={{ ...NEW_PROGRESS, cleared: [...LEVEL_IDS], pollen: 0, spots: 7 }}
      level={null}
      sevenColor="yellow"
      onLevel={vi.fn()}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(screen.getByText("Chapter 9 complete! Chapter 10 comes soon.")).toBeVisible();
  // The map shows the last part: chapter 7, with its levels from 1.
  expect(screen.getByText("Chapter 9 · The Autumn Garden")).toBeVisible();
  expect(screen.getByRole("radio", { name: "Level 2: Windfall (cleared)" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Start" })).not.toBeInTheDocument();
});

it("shows one part at a time; the arrows at its sides go to the part before or after", async () => {
  const onLevel = vi.fn();
  const progress = {
    ...NEW_PROGRESS,
    cleared: ["first-wings", "toolbox", "rain", "workshop", "mini-boss"],
    pollen: 0,
    spots: 7,
  };
  const { rerender } = render(
    <CampaignScreen
      spots={7}
      progress={progress}
      level={levelOf("fork-workshop")}
      sevenColor="red"
      onLevel={onLevel}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  // Chapter 1: its first level, and the fog after it. No level of the tutorial.
  expect(screen.getByText("Chapter 1 · The Ant Nest")).toBeVisible();
  expect(screen.getAllByRole("radio")).toHaveLength(1);
  expect(screen.getByRole("radio", { name: "Level 1: The Fork" })).toBeChecked();
  expect(screen.getByText("Choose a way")).toBeVisible();
  expect(screen.queryByRole("button", { name: /Go to Chapter 1/ })).not.toBeInTheDocument();
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Go to Tutorial · The Garden" }));
  expect(onLevel).toHaveBeenCalledWith("rain");
  rerender(
    <CampaignScreen
      spots={7}
      progress={progress}
      level={levelOf("rain")}
      sevenColor="red"
      onLevel={onLevel}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(screen.getByText("Tutorial · The Garden")).toBeVisible();
  expect(screen.getAllByRole("radio")).toHaveLength(5);
  // The player beats a boss only one time.
  expect(screen.getByRole("radio", { name: /^Level 5: .*cleared/ })).toBeDisabled();
  expect(screen.queryByRole("button", { name: /Go to Tutorial/ })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Go to Chapter 1 · The Ant Nest" }));
  expect(onLevel).toHaveBeenLastCalledWith("fork-workshop");
});

it("skips the tutorial with a button, until the player won all its levels", async () => {
  const onSkipTutorial = vi.fn();
  const map = (id: "toolbox" | "fork-workshop", shown: string) => (
    <CampaignScreen
      spots={7}
      progress={progressBefore(id)}
      level={levelOf(shown)}
      sevenColor="red"
      onLevel={vi.fn()}
      onGear={vi.fn()}
      onSkipTutorial={onSkipTutorial}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />
  );
  const { rerender } = render(map("toolbox", "toolbox"));
  await userEvent.click(screen.getByRole("button", { name: "Skip tutorial" }));
  expect(onSkipTutorial).toHaveBeenCalledOnce();
  rerender(map("fork-workshop", "first-wings"));
  expect(screen.queryByRole("button", { name: "Skip tutorial" })).not.toBeInTheDocument();
});

it("says that a level is a boss fight", () => {
  render(
    <CampaignScreen
      spots={7}
      progress={{
        ...NEW_PROGRESS,
        cleared: ["first-wings", "toolbox", "rain", "workshop"],
        pollen: 0,
        spots: 7,
      }}
      level={levelOf("mini-boss")}
      sevenColor="red"
      onLevel={vi.fn()}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(screen.getByText("Boss fight")).toBeVisible();
});

it("does not open a visited workshop again, but other won levels", async () => {
  const onLevel = vi.fn();
  render(
    <CampaignScreen
      spots={7}
      progress={progressBefore("mini-boss")}
      level={levelOf("mini-boss")}
      sevenColor="red"
      onLevel={onLevel}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(screen.getByRole("radio", { name: "Level 4: Workshop (cleared)" })).toBeDisabled();
  await userEvent.click(screen.getByRole("radio", { name: /^Level 3: .*cleared/ }));
  expect(onLevel).toHaveBeenCalledExactlyOnceWith("rain");
});

it("asks before a won level starts again, with the spots that Seven has", async () => {
  const onStart = vi.fn();
  const onCancelReplay = vi.fn();
  render(
    <CampaignScreen
      spots={3}
      progress={progressBefore("rain")}
      level={levelOf("first-wings")}
      sevenColor="red"
      onLevel={vi.fn()}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={onStart}
      replayAsked
      onCancelReplay={onCancelReplay}
      onBack={vi.fn()}
    />,
  );
  expect(screen.getByRole("status")).toHaveTextContent("with your 3 of 7 spots?");
  expect(screen.queryByRole("button", { name: "Start" })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onCancelReplay).toHaveBeenCalledOnce();
  await userEvent.click(screen.getByRole("button", { name: "Play again" }));
  expect(onStart).toHaveBeenCalledOnce();
});

it("marks a won level with a check, one with all its pollen with a golden check, and a beaten boss with a cross", () => {
  const progress = {
    ...progressBefore("storerooms"),
    earned: {
      "nest-entrance": mostPollenOf(levelOf("nest-entrance")),
      tunnels: mostPollenOf(levelOf("tunnels")) - 1,
      "bullet-ant": mostPollenOf(levelOf("bullet-ant")),
    },
    bonuses: { noDamage: ["nuptial-flight"], allPollen: ["tunnels"] },
  };
  render(
    <CampaignScreen
      spots={7}
      progress={progress}
      level={levelOf("storerooms")}
      sevenColor="red"
      onLevel={vi.fn()}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(screen.getAllByRole("radio").map((button) => button.getAttribute("aria-label"))).toEqual([
    "Level 1: The Fork (cleared)",
    "Level 2: The Entrance (cleared, no damage, all pollen, complete)",
    "Level 3: The Tunnels (cleared, all pollen)",
    "Level 4: The Nuptial Flight (cleared, no damage)",
    "Level 5: The Bullet Ant (cleared, no damage, complete)",
    "Level 6: Workshop (cleared)",
    "Level 7: The Storerooms",
  ]);
  // A check for each won level, also for the boss with all its pollen, and one cross.
  expect(screen.getAllByTestId("check")).toHaveLength(4);
  expect(screen.getAllByTestId("golden-check")).toHaveLength(2);
  expect(screen.getAllByTestId("cross")).toHaveLength(1);
  // The bonuses under the won levels with fights (not the two workshops): the boss has no flower.
  expect(screen.getAllByTestId("no-damage")).toHaveLength(3);
  expect(screen.getAllByTestId("no-damage-missed")).toHaveLength(1);
  expect(screen.getAllByTestId("all-pollen")).toHaveLength(2);
  expect(screen.getAllByTestId("all-pollen-missed")).toHaveLength(1);
});

it("shows the talismans of Seven and the button of his gear on each map after the tutorial", async () => {
  const onGear = vi.fn();
  const view = (progress: CampaignProgress, level: CampaignLevel | null) => (
    <CampaignScreen
      spots={7}
      progress={progress}
      level={level}
      sevenColor="red"
      onLevel={vi.fn()}
      onSkipTutorial={vi.fn()}
      onGear={onGear}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />
  );
  const progress: CampaignProgress = {
    ...progressBefore("nest-entrance"),
    talismans: { owned: ["pouch", "amber"], worn: ["amber"], places: 2 },
  };
  const { rerender } = render(view(progressBefore("toolbox"), levelOf("toolbox")));
  expect(screen.queryByRole("button", { name: "Gear" })).not.toBeInTheDocument();
  // He comes back to the tutorial later: his gear works there too.
  rerender(view(progress, levelOf("first-wings")));
  expect(screen.getByRole("button", { name: "Gear" })).toBeVisible();
  // Also after the last level, when no level is chosen.
  rerender(view({ ...progress, cleared: [...LEVEL_IDS] }, null));
  expect(screen.getByRole("button", { name: "Gear" })).toBeVisible();
  rerender(view(progress, levelOf("nest-entrance")));
  // The button stands alone: what he wears shows in the gear.
  expect(screen.queryByRole("img", { name: /^Talismans:/ })).not.toBeInTheDocument();
  await userEvent.setup().click(screen.getByRole("button", { name: "Gear" }));
  expect(onGear).toHaveBeenCalledOnce();
});

it("shows the buttons of the gamepad at the arrows and at Back, but not at the gear", () => {
  render(
    <DeviceContext value="gamepad">
      <CampaignScreen
        spots={7}
        progress={progressBefore("dragonfly-workshop")}
        level={levelOf("reeds")}
        sevenColor="red"
        onLevel={vi.fn()}
        onGear={vi.fn()}
        onSkipTutorial={vi.fn()}
        onStart={vi.fn()}
        replayAsked={false}
        onCancelReplay={vi.fn()}
        onBack={vi.fn()}
      />
    </DeviceContext>,
  );
  expect(screen.getByRole("button", { name: /Go to Chapter 3/ })).toHaveTextContent("LB");
  for (const [name, key] of [
    [/Go to Chapter 3/, "lb"],
    [/Back/, "b"],
  ] as const) {
    expect(screen.getByRole("button", { name })).toHaveAttribute("data-pad-key", key);
  }
  expect(screen.getByRole("button", { name: /Back/ })).not.toHaveTextContent("←");
  expect(screen.getByRole("button", { name: "Gear" })).not.toHaveAttribute("data-pad-key");
});

it("tells that someone is waiting in a workshop with a gift, and not what the gift is", () => {
  render(
    <CampaignScreen
      spots={7}
      progress={progressBefore("drum-workshop")}
      level={levelOf("drum-workshop")}
      sevenColor="red"
      onLevel={vi.fn()}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(screen.getByRole("radio", { name: "Level 1: The Gift" })).toBeChecked();
  expect(screen.getByText("Someone is waiting for you")).toBeVisible();
});

it("offers no choice at the fork of the drum to a player who has a drum from an older version", () => {
  const before = progressBefore("field-workshop");
  render(
    <CampaignScreen
      spots={7}
      progress={{ ...before, ways: { ...before.ways, refill: 2 } }}
      level={levelOf("field-workshop")}
      sevenColor="red"
      onLevel={vi.fn()}
      onGear={vi.fn()}
      onSkipTutorial={vi.fn()}
      onStart={vi.fn()}
      replayAsked={false}
      onCancelReplay={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(screen.getByRole("radio", { name: "Level 1: The Fork" })).toBeChecked();
  expect(screen.queryByText("Choose a way")).not.toBeInTheDocument();
});
