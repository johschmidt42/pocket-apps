import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SOUND_SETTINGS } from "../audio/game-sounds.ts";
import type { SoundPlayer } from "../audio/player.ts";
import { SOUNDS } from "../content/sounds.ts";
import { SoundsScreen } from "./sounds-screen.tsx";

// The lab lists each sound of the game: a search by role reads thousands of elements. The computers of the CI need more than
// the 5 seconds that a test has by default.
vi.setConfig({ testTimeout: 30_000 });

/** The sound lab with its settings in a state, as in the game. */
function Lab({ player, onBack }: { player: SoundPlayer; onBack: () => void }) {
  const [settings, setSettings] = useState(DEFAULT_SOUND_SETTINGS);
  return (
    <SoundsScreen player={player} settings={settings} onSettings={setSettings} onBack={onBack} />
  );
}

function setup() {
  const play = vi.fn<SoundPlayer["play"]>();
  const onBack = vi.fn();
  render(
    <Lab
      player={{
        play,
        sustain: vi.fn(),
        setPace: vi.fn(),
        setVolume: vi.fn(),
        duck: vi.fn(),
        muffle: vi.fn(),
      }}
      onBack={onBack}
    />,
  );
  return { play, onBack, user: userEvent.setup() };
}

describe("the sound lab", () => {
  it("plays a candidate at the click, and tells where it comes from and when it plays", async () => {
    const { play, user } = setup();
    expect(screen.getByRole("heading", { name: "Sound lab" })).toBeVisible();
    const spit = screen.getByRole("radiogroup", { name: "Kernspucker" });
    expect(within(spit).getByRole("radio", { name: "a" })).toBeChecked();
    expect(
      screen.getByText(
        "From code · Seven shoots a cherry stone. A higher fire power sounds deeper and louder.",
      ),
    ).toBeVisible();

    await user.click(within(spit).getByRole("radio", { name: "b" }));
    expect(play).toHaveBeenLastCalledWith(SOUNDS.spit.b, { times: 1, varied: true });
    expect(within(spit).getByRole("radio", { name: "b" })).toBeChecked();
    expect(
      screen.getByText(
        "Recording · Seven shoots a cherry stone. A higher fire power sounds deeper and louder.",
      ),
    ).toBeVisible();

    // A second click on the chosen candidate plays it again.
    await user.click(within(spit).getByRole("radio", { name: "b" }));
    expect(play).toHaveBeenCalledTimes(2);
    expect(within(spit).getByRole("radio", { name: "b" })).toBeChecked();
  });

  it("plays the chosen candidate once or five times, with the variation when it is on", async () => {
    const { play, user } = setup();
    const pollen = screen.getByRole("radiogroup", { name: "Pollen" });
    await user.click(within(pollen).getByRole("radio", { name: "c" }));
    play.mockClear();

    await user.click(screen.getByRole("button", { name: "Play Pollen 5 times" }));
    expect(play).toHaveBeenLastCalledWith(SOUNDS.pollen.c, { times: 5, varied: true });

    await user.click(screen.getByRole("radio", { name: "Off" }));
    await user.click(screen.getByRole("button", { name: "Play Pollen" }));
    expect(play).toHaveBeenLastCalledWith(SOUNDS.pollen.c, { times: 1, varied: false });
  });

  it("goes back with the button", async () => {
    const { onBack, user } = setup();
    await user.click(screen.getByRole("button", { name: "← Back" }));
    expect(onBack).toHaveBeenCalledOnce();
  });
});
