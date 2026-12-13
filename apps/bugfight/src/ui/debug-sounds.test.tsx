import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SOUND_SETTINGS } from "../audio/game-sounds.ts";
import type { SoundPlayer } from "../audio/player.ts";
import { SOUNDS } from "../content/sounds.ts";
import { DebugSounds } from "./debug-sounds.tsx";

/** The choice of the sounds with its settings in a state, as in the game. */
function Choice({ player }: { player: SoundPlayer }) {
  const [settings, setSettings] = useState(DEFAULT_SOUND_SETTINGS);
  return <DebugSounds player={player} settings={settings} onSettings={setSettings} />;
}

describe("the choice of the sounds in the debug panel", () => {
  it("chooses a candidate and plays it, and turns the variation off", async () => {
    const user = userEvent.setup();
    const play = vi.fn<SoundPlayer["play"]>();
    render(
      <Choice
        player={{
          play,
          sustain: vi.fn(),
          setPace: vi.fn(),
          setVolume: vi.fn(),
          duck: vi.fn(),
          muffle: vi.fn(),
        }}
      />,
    );
    expect(screen.getByRole("button", { name: "Hit A" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Hit C" }));
    expect(screen.getByRole("button", { name: "Hit C" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Hit A" })).toHaveAttribute("aria-pressed", "false");
    expect(play).toHaveBeenLastCalledWith(SOUNDS.hit.c, { times: 1, varied: true });

    await user.click(screen.getByRole("checkbox", { name: "Variation" }));
    expect(screen.getByRole("checkbox", { name: "Variation" })).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: "Pollen B" }));
    expect(play).toHaveBeenLastCalledWith(SOUNDS.pollen.b, { times: 1, varied: false });
  });
});
