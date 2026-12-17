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

test("lists the map music of the tutorial and of each chapter under its own heading", async () => {
  const onPlay = vi.fn();
  render(<MusicScreen piece="musicMenu" onPlay={onPlay} onBack={vi.fn()} />);
  expect(screen.getByRole("heading", { name: "Maps" })).toBeVisible();
  for (const name of ["Tutorial", "Ant Nest", "Forest Floor", "Picnic", "Pond", "Vaulted Cellar"]) {
    expect(screen.getByRole("button", { name })).toBeVisible();
  }
  await userEvent.setup().click(screen.getByRole("button", { name: "Vaulted Cellar" }));
  expect(onPlay).toHaveBeenCalledExactlyOnceWith("musicMapCellar");
});
