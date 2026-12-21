import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it } from "vitest";
import type { SoundVolume } from "../schema.ts";
import { SoundSwitches } from "./sound-switches.tsx";

const ON: SoundVolume = { music: 0.7, effects: 0.8, musicOn: true, effectsOn: true };

/** The two switches with their own volume, as the game keeps it. */
function Switches({ changes }: { changes: SoundVolume[] }) {
  const [volume, setVolume] = useState(ON);
  return (
    <SoundSwitches
      volume={volume}
      onVolume={(next) => {
        changes.push(next);
        setVolume(next);
      }}
    />
  );
}

it("turns the music and the sounds off and on, and keeps their volume", async () => {
  const user = userEvent.setup();
  const changes: SoundVolume[] = [];
  render(<Switches changes={changes} />);
  const music = screen.getByRole("button", { name: "Music" });
  const sounds = screen.getByRole("button", { name: "Sounds" });
  expect(music).toHaveAttribute("aria-pressed", "true");
  expect(music).toHaveAttribute("title", "Music on (key M)");
  await user.click(music);
  expect(music).toHaveAttribute("aria-pressed", "false");
  expect(music).toHaveAttribute("title", "Music off (key M)");
  await user.click(sounds);
  expect(sounds).toHaveAttribute("aria-pressed", "false");
  expect(sounds).toHaveAttribute("title", "Sounds off (key N)");
  await user.click(sounds);
  await user.click(music);
  expect(changes).toEqual([
    { ...ON, musicOn: false },
    { ...ON, musicOn: false, effectsOn: false },
    { ...ON, musicOn: false },
    ON,
  ]);
});
