import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { LessonHint } from "./lesson-hint.tsx";
import { TEXTS } from "./texts.ts";

it.each([
  ["fly", "Fly to the glowing flowers", "Mouse or WASD"],
  ["shoot", "Shoot the aphids", "Left mouse button or Space"],
  ["collect", "Collect the pollen", "Fly over it"],
  ["empty", "Fire until your drum is empty", "Left mouse button or Space"],
  ["refill", "It refills by itself", "Wait a moment"],
  ["gas", "Take the gas", "Key 2 or the mouse wheel"],
  ["spray", "Fly close and spray the swarm", "Left mouse button or Space"],
  ["rocket", "Fire a chestnut rocket", "Right mouse button or F"],
] as const)("shows the hint %s and its key", (hint, text, key) => {
  render(<LessonHint hint={hint} device="mouse" />);
  const status = screen.getByRole("status");
  expect(status).toHaveTextContent(text);
  expect(status).toHaveTextContent(key);
});

it.each([
  ["fly", "Left stick or cross"],
  ["shoot", "RT or A"],
  ["gas", "RB, LB or Y"],
  ["rocket", "LT or X"],
  ["collect", "Fly over it"],
] as const)(
  "names the button of the gamepad in the hint %s when the player uses a gamepad",
  (hint, key) => {
    render(<LessonHint hint={hint} device="gamepad" />);
    expect(screen.getByRole("status")).toHaveTextContent(key);
  },
);

it("has the keys of the gamepad in German for the same hints as in English", () => {
  expect(Object.keys(TEXTS.de.lessonPadKeys).sort()).toEqual(
    Object.keys(TEXTS.en.lessonPadKeys).sort(),
  );
});
