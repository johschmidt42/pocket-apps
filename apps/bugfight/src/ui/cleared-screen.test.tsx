import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SoundName } from "../content/sounds.ts";
import type { LevelResult } from "../game/game.ts";
import { ClearedScreen } from "./cleared-screen.tsx";
import { TEXTS, TextsContext } from "./texts.ts";
import { UiSoundContext } from "./ui-sound.ts";

const RESULT: LevelResult = {
  pollen: 40,
  all: 40,
  noDamage: 0,
  allPollen: 0,
  pouch: 0,
  thistle: 0,
  gained: 40,
  part: null,
};

/** Shows the screen for a result, and records the clicks and the sounds. */
function show(
  result: Partial<LevelResult>,
  props: Partial<ComponentProps<typeof ClearedScreen>> = {},
) {
  const calls = { onMap: vi.fn(), onAgain: vi.fn(), onQuit: vi.fn(), onCancelReplay: vi.fn() };
  const play = vi.fn<(name: SoundName) => void>();
  const view = render(
    <UiSoundContext value={play}>
      <ClearedScreen
        result={{ ...RESULT, ...result }}
        spots={5}
        boss={false}
        color="red"
        replayAsked={false}
        {...calls}
        {...props}
      />
    </UiSoundContext>,
  );
  return { ...calls, play, view, user: userEvent.setup() };
}

/** The system of the player asks for less motion, or not. jsdom has no `matchMedia`. */
function lessMotion(matches: boolean): void {
  vi.stubGlobal("matchMedia", () => ({ matches }));
}

describe("with less motion", () => {
  beforeEach(() => {
    lessMotion(true);
  });

  it("shows the end of the show at once, with only the sound of the lid", async () => {
    // All four bonuses: the pouch, the thistle head and the flower stand at the right of the jar.
    const { play } = show({ noDamage: 8, allPollen: 4, pouch: 8, thistle: 6, gained: 52 });
    expect(screen.getByText("66")).toBeInTheDocument();
    expect(screen.getByText("40 / 40")).toBeInTheDocument();
    expect(screen.getByText("Perfect!")).toBeInTheDocument();
    for (const name of ["No damage", "All pollen", "Pollen pouch", "Thistle head"])
      expect(screen.getByText(name)).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(play).toHaveBeenCalled();
    });
    expect(play.mock.calls).toEqual([["confettiPop"]]);
  });

  it("reads the pollen and each bonus to a screen reader as a list, and not the picture", () => {
    show({ noDamage: 8, allPollen: 4, pouch: 7, thistle: 9, gained: 52 });
    expect(screen.getByRole("heading", { level: 2, name: "Level cleared!" })).toBeVisible();
    const lines = screen.getByRole("group", { name: "Your pollen" });
    expect(lines).toHaveTextContent("Pollen collected: 40 of 40");
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "No damage bonus: +8",
      "All pollen bonus: +4",
      "Pollen pouch: +7",
      "Thistle head: +9",
    ]);
    expect(lines).not.toHaveTextContent("New for you");
    // All pollen are at the top left (the user, 2026-12-12).
    expect(lines).not.toHaveTextContent(/spots/);
  });

  it("names no bonus after a level with damage and with missed pollen", () => {
    show({ pollen: 23, gained: 23 });
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.queryByText("No damage")).not.toBeInTheDocument();
    expect(screen.queryByText("Perfect!")).not.toBeInTheDocument();
    expect(screen.getByText("23 / 40")).toBeInTheDocument();
  });

  it("names the new pollen after a new try of a won level", () => {
    show({ noDamage: 8, gained: 5 });
    expect(screen.getByRole("group", { name: "Your pollen" })).toHaveTextContent("New for you: +5");
  });

  it("shows the bonus of a boss fight, with the pouch or alone", () => {
    const { view } = show({ noDamage: 8, pouch: 7, gained: 48 }, { boss: true });
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Continue" })).toBeVisible();
    // The player beats a boss only one time.
    expect(screen.queryByRole("button", { name: "Play again" })).not.toBeInTheDocument();
    view.unmount();
    show({ noDamage: 8, gained: 48 }, { boss: true });
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("names the part after the last level of a journey", () => {
    show({ pollen: 312, all: 340, noDamage: 44, gained: 356, part: "tutorial" });
    expect(screen.getByRole("heading", { name: "Tutorial cleared!" })).toBeInTheDocument();
    expect(screen.getByText("312 / 340")).toBeInTheDocument();
  });

  it("speaks German", () => {
    render(
      <TextsContext value={TEXTS.de}>
        <ClearedScreen
          result={{ ...RESULT, noDamage: 8, allPollen: 4, gained: 52 }}
          spots={5}
          boss={false}
          color="black-red"
          replayAsked={false}
          onMap={vi.fn()}
          onAgain={vi.fn()}
          onQuit={vi.fn()}
          onCancelReplay={vi.fn()}
        />
      </TextsContext>,
    );
    expect(screen.getByText("Ohne Schaden")).toBeInTheDocument();
    expect(screen.getByText("Perfekt!")).toBeInTheDocument();
  });

  it("asks before the won level starts again: the player starts with the spots that he has", async () => {
    const { onAgain, onCancelReplay, user } = show({}, { replayAsked: true, spots: 4 });
    expect(screen.getByRole("status")).toHaveTextContent("with your 4 of 7 spots?");
    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancelReplay).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Play again" }));
    expect(onAgain).toHaveBeenCalledOnce();
  });
});

describe("with motion", () => {
  beforeEach(() => {
    lessMotion(false);
  });

  it("answers the buttons from the start: nobody waits for the show", async () => {
    const { onMap, onAgain, onQuit, user } = show({ noDamage: 8, allPollen: 4, gained: 52 });
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(onMap).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Play again" }));
    expect(onAgain).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Main menu" }));
    expect(onQuit).toHaveBeenCalledOnce();
    // The number did not come to its end in this time.
    expect(screen.queryByText("52")).not.toBeInTheDocument();
  });

  it("fills the jar, counts the bonuses one after the other, and plays each sound once", async () => {
    const { play } = show({ pollen: 10, all: 10, noDamage: 2, allPollen: 1, pouch: 2, gained: 13 });
    expect(await screen.findByText("Perfect!", undefined, { timeout: 15_000 })).toBeInTheDocument();
    expect(screen.getByText("15")).toBeInTheDocument();
    await vi.waitFor(
      () => {
        expect(play).toHaveBeenLastCalledWith("clearedPerfect");
      },
      { timeout: 5000 },
    );
    expect(play.mock.calls.map(([name]) => name)).toEqual([
      "clearedTitle",
      "jarFill",
      "bonusShield",
      "bonusFlower",
      "corkPop",
      "confettiPop",
      "clearedPerfect",
    ]);
  }, 25_000);
});
