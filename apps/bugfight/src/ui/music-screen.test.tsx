import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { MUSIC } from "../content/music.ts";
import { MusicScreen } from "./music-screen.tsx";

test("shows each piece of music once, plays a click, and marks the piece that plays", async () => {
  const onPlay = vi.fn();
  const onBack = vi.fn();
  render(<MusicScreen piece="musicAntnestDeep" onPlay={onPlay} onBack={onBack} />);
  const user = userEvent.setup();
  // Each piece has one button.
  expect(screen.getAllByRole("button", { pressed: false })).toHaveLength(new Set(MUSIC).size - 1);
  expect(screen.getByRole("button", { pressed: true })).toHaveAccessibleName("Ant Nest, piece 2");
  // A place without variations has one piece, the ant nest has three.
  expect(screen.getByRole("button", { name: "Garden, piece 1" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Garden, piece 2" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Ant Nest, piece 3" }));
  expect(onPlay).toHaveBeenCalledExactlyOnceWith("musicAntnestHollow");
  await user.click(screen.getByRole("button", { name: "The Iron Woodlouse" }));
  expect(onPlay).toHaveBeenLastCalledWith("musicBossWoodlouse");
  expect(screen.getByText("Chapter 5 · The Vaulted Cellar")).toBeVisible();
});
