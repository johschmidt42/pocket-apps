import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { EndScreen } from "./end-screen.tsx";

it("says that the game is won, and offers a new game and the title", async () => {
  const onAgain = vi.fn();
  const onQuit = vi.fn();
  render(<EndScreen won score={12} onAgain={onAgain} onQuit={onQuit} />);
  expect(screen.getByRole("heading", { level: 2, name: "Victory" })).toBeVisible();
  expect(screen.getByText("Pollen collected: 12")).toBeVisible();

  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Play again" }));
  expect(onAgain).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Main menu" }));
  expect(onQuit).toHaveBeenCalledOnce();
});

it("says that the game is lost", () => {
  render(<EndScreen won={false} score={0} onAgain={vi.fn()} onQuit={vi.fn()} />);
  expect(screen.getByRole("heading", { level: 2, name: "Game Over" })).toBeVisible();
  expect(screen.getByText("Seven spots. All gone.")).toBeVisible();
});
