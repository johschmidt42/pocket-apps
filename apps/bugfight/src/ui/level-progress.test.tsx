import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { LevelProgress } from "./level-progress.tsx";

it("shows the way to the goal as a bar, with its value for a screen reader", () => {
  const { rerender } = render(<LevelProgress progress={0.25} color="red" />);
  const bar = screen.getByRole("progressbar", { name: "Way to the goal" });
  expect(bar).toHaveAttribute("aria-valuenow", "25");
  rerender(<LevelProgress progress={1} color="yellow" />);
  expect(bar).toHaveAttribute("aria-valuenow", "100");
});

it("moves the end of the golden track and the small Seven together, with no delay", () => {
  render(<LevelProgress progress={0.5} color="red" />);
  const fill = screen.getByTestId("track-fill");
  const seven = screen.getByTestId("track-seven");
  // The end of the track is under the middle of Seven (he is 32 units wide).
  expect(Number(fill.getAttribute("x")) + Number(fill.getAttribute("width"))).toBe(
    Number(seven.getAttribute("x")) + 16,
  );
  // A transition that starts again in each picture never reaches its end: the track stayed behind Seven in the rain.
  expect(fill.getAttribute("class") ?? "").not.toContain("transition");
  expect(seven.getAttribute("class") ?? "").not.toContain("transition");
});
