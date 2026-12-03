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
