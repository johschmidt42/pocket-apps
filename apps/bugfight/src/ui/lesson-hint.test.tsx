import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { LessonHint } from "./lesson-hint.tsx";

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
  render(<LessonHint hint={hint} />);
  const status = screen.getByRole("status");
  expect(status).toHaveTextContent(text);
  expect(status).toHaveTextContent(key);
});
