import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { EndScreen } from "./end-screen.tsx";

it("says that the game is won, and offers a new game, the setup and the title", async () => {
  const onAgain = vi.fn();
  const onSetup = vi.fn();
  const onQuit = vi.fn();
  render(
    <EndScreen
      won
      score={12}
      campaign={null}
      onAgain={onAgain}
      onSetup={onSetup}
      onQuit={onQuit}
    />,
  );
  expect(screen.getByRole("heading", { level: 2, name: "Victory" })).toBeVisible();
  expect(screen.getByText("Pollen collected: 12")).toBeVisible();

  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Play again" }));
  expect(onAgain).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Choose fight" }));
  expect(onSetup).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Main menu" }));
  expect(onQuit).toHaveBeenCalledOnce();
});

it("says that the game is lost", () => {
  render(
    <EndScreen
      won={false}
      score={0}
      campaign={null}
      onAgain={vi.fn()}
      onSetup={vi.fn()}
      onQuit={vi.fn()}
    />,
  );
  expect(screen.getByRole("heading", { level: 2, name: "Game Over" })).toBeVisible();
  expect(screen.getByText("Not one spot left.")).toBeVisible();
});

it("after a lost level of the campaign, starts it again or goes to the map or the main menu", async () => {
  const onMap = vi.fn();
  const onQuit = vi.fn();
  render(
    <EndScreen
      won={false}
      score={3}
      campaign={{
        result: null,
        spots: 3,
        color: "red",
        closed: false,
        replayAsked: false,
        onCancelReplay: vi.fn(),
        onMap,
      }}
      onAgain={vi.fn()}
      onSetup={vi.fn()}
      onQuit={onQuit}
    />,
  );
  expect(screen.getByRole("heading", { level: 2, name: "Game Over" })).toBeVisible();
  // The spots stay from level to level: the screen says how many the next try has.
  expect(screen.getByText("Your next try starts with 3 spots.")).toBeVisible();
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Map" }));
  expect(onMap).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Main menu" }));
  expect(onQuit).toHaveBeenCalledOnce();
});

it("has its own screen after a won level of the campaign", () => {
  render(
    <EndScreen
      won
      score={40}
      campaign={{
        result: {
          pollen: 40,
          all: 60,
          noDamage: 8,
          allPollen: 0,
          pouch: 0,
          thistle: 0,
          gained: 48,
          part: null,
        },
        spots: 5,
        color: "red",
        closed: false,
        replayAsked: false,
        onCancelReplay: vi.fn(),
        onMap: vi.fn(),
      }}
      onAgain={vi.fn()}
      onSetup={vi.fn()}
      onQuit={vi.fn()}
    />,
  );
  expect(screen.getByRole("heading", { level: 2, name: "Level cleared!" })).toBeVisible();
  expect(screen.getByRole("listitem")).toHaveTextContent("No damage bonus: +8");
});
