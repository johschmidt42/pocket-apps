import { NO_FORKS } from "../content/forks.ts";
import { render, screen } from "@testing-library/react";
import { NO_UPGRADES } from "../content/upgrades.ts";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { CAMPAIGN_LEVELS, LEVEL_IDS, type CampaignLevel } from "../content/campaign.ts";
import { CampaignScreen } from "./campaign-screen.tsx";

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
      progress={{
        cleared: ["first-wings"],
        pollen: 42,
        upgrades: NO_UPGRADES,
        spots: 7,
        forks: NO_FORKS,
        earned: {},
      }}
      level={levelOf("toolbox")}
      sevenColor="red"
      onLevel={onLevel}
      onStart={onStart}
      onBack={onBack}
    />,
  );
  expect(screen.getByRole("heading", { level: 2, name: "Campaign" })).toBeVisible();
  expect(screen.getByText("Tutorial · The Garden")).toBeVisible();
  const levels = screen.getByRole("radiogroup", { name: "Levels" });
  expect(levels).toBeVisible();
  expect(screen.getByRole("radio", { name: "Level 1: First Wings (cleared)" })).not.toBeChecked();
  expect(screen.getByRole("radio", { name: "Level 2: The Toolbox" })).toBeChecked();
  // The level after the next level is in the fog: the player does not see it.
  expect(screen.queryByRole("radio", { name: /Mini Boss/ })).not.toBeInTheDocument();
  expect(screen.getByText("The Toolbox")).toBeVisible();
  // The waves are inside the level: the map does not name them.
  expect(screen.queryByText("Waves")).not.toBeInTheDocument();
  expect(screen.queryByText("Boss fight")).not.toBeInTheDocument();
  expect(screen.getByText("Your pollen: 42 · Your spots: 7 of 7")).toBeVisible();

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

it("says that the part is complete after its last level, and has no button that starts a level", () => {
  render(
    <CampaignScreen
      progress={{
        cleared: [...LEVEL_IDS],
        pollen: 0,
        upgrades: NO_UPGRADES,
        spots: 7,
        forks: NO_FORKS,
        earned: {},
      }}
      level={null}
      sevenColor="yellow"
      onLevel={vi.fn()}
      onStart={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(screen.getByText("Chapter 1 complete! Chapter 2 comes soon.")).toBeVisible();
  // The map shows the last part: chapter 1, with its levels from 1.
  expect(screen.getByText("Chapter 1 · The Ant Nest")).toBeVisible();
  expect(screen.getByRole("radio", { name: "Level 15: The Queen (cleared)" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Start" })).not.toBeInTheDocument();
});

it("shows one part at a time; the arrows at its sides go to the part before or after", async () => {
  const onLevel = vi.fn();
  const progress = {
    cleared: ["first-wings", "toolbox", "rain", "workshop", "mini-boss"],
    pollen: 0,
    upgrades: NO_UPGRADES,
    spots: 7,
    forks: NO_FORKS,
    earned: {},
  };
  const { rerender } = render(
    <CampaignScreen
      progress={progress}
      level={levelOf("fork-workshop")}
      sevenColor="red"
      onLevel={onLevel}
      onStart={vi.fn()}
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
  expect(onLevel).toHaveBeenCalledWith("mini-boss");
  rerender(
    <CampaignScreen
      progress={progress}
      level={levelOf("mini-boss")}
      sevenColor="red"
      onLevel={onLevel}
      onStart={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(screen.getByText("Tutorial · The Garden")).toBeVisible();
  expect(screen.getAllByRole("radio")).toHaveLength(5);
  expect(screen.queryByRole("button", { name: /Go to Tutorial/ })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Go to Chapter 1 · The Ant Nest" }));
  expect(onLevel).toHaveBeenLastCalledWith("fork-workshop");
});

it("says that a level is a boss fight", () => {
  render(
    <CampaignScreen
      progress={{
        cleared: ["first-wings", "toolbox", "rain", "workshop"],
        pollen: 0,
        upgrades: NO_UPGRADES,
        spots: 7,
        forks: NO_FORKS,
        earned: {},
      }}
      level={levelOf("mini-boss")}
      sevenColor="red"
      onLevel={vi.fn()}
      onStart={vi.fn()}
      onBack={vi.fn()}
    />,
  );
  expect(screen.getByText("Boss fight")).toBeVisible();
});
