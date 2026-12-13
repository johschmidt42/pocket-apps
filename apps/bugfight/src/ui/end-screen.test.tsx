import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { EndScreen } from "./end-screen.tsx";

it("says that the game is won, and offers a new game and the title", async () => {
  const onAgain = vi.fn();
  const onQuit = vi.fn();
  render(<EndScreen won score={12} campaign={null} onAgain={onAgain} onQuit={onQuit} />);
  expect(screen.getByRole("heading", { level: 2, name: "Victory" })).toBeVisible();
  expect(screen.getByText("Pollen collected: 12")).toBeVisible();

  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Play again" }));
  expect(onAgain).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Main menu" }));
  expect(onQuit).toHaveBeenCalledOnce();
});

it("says that the game is lost", () => {
  render(<EndScreen won={false} score={0} campaign={null} onAgain={vi.fn()} onQuit={vi.fn()} />);
  expect(screen.getByRole("heading", { level: 2, name: "Game Over" })).toBeVisible();
  expect(screen.getByText("Not one spot left.")).toBeVisible();
});

it("names the pollen that the pollen pouch added", () => {
  render(
    <EndScreen
      won
      score={40}
      campaign={{
        result: {
          pollen: 40,
          all: 60,
          noDamage: 0,
          allPollen: 0,
          pouch: 8,
          gained: 48,
          part: null,
        },
        spots: 5,
        closed: false,
        replayAsked: false,
        onCancelReplay: vi.fn(),
        onMap: vi.fn(),
      }}
      onAgain={vi.fn()}
      onQuit={vi.fn()}
    />,
  );
  expect(screen.getByText("Pollen pouch: +8")).toBeInTheDocument();
});

it("after a won level of the campaign, shows its pollen, and its bonus, but not all pollen and the spots of Seven, and leads to the map or the main menu", async () => {
  const onMap = vi.fn();
  const onAgain = vi.fn();
  const onQuit = vi.fn();
  render(
    <EndScreen
      won
      score={40}
      campaign={{
        result: {
          pollen: 40,
          all: 40,
          noDamage: 8,
          allPollen: 4,
          pouch: 0,
          gained: 52,
          part: null,
        },
        spots: 5,
        closed: false,
        replayAsked: false,
        onCancelReplay: vi.fn(),
        onMap,
      }}
      onAgain={onAgain}
      onQuit={onQuit}
    />,
  );
  expect(screen.getByRole("heading", { level: 2, name: "Level cleared!" })).toBeVisible();
  // The jar fills, then the bonus and the pollen of Seven show.
  expect(screen.getByRole("img", { name: "Pollen collected: 40 of 40" })).toBeVisible();
  // The lines have their room from the start, but they show only when the jar is full.
  expect(screen.getByText("No damage bonus: +8 · All pollen bonus: +4")).toBeInTheDocument();
  expect(screen.queryByRole("group", { name: "Your pollen" })).not.toBeInTheDocument();
  const lines = await screen.findByRole("group", { name: "Your pollen" }, { timeout: 3000 });
  expect(lines).toHaveTextContent("No damage bonus: +8");
  expect(lines).toHaveTextContent("All pollen bonus: +4");
  expect(lines).not.toHaveTextContent("New for you");
  // All pollen are at the top left (the user, 2026-12-12).
  expect(lines).not.toHaveTextContent(/Your pollen|spots/);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Continue" }));
  expect(onMap).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Play again" }));
  expect(onAgain).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Main menu" }));
  expect(onQuit).toHaveBeenCalledOnce();
});

it("shows no bonus after a level with damage", () => {
  render(
    <EndScreen
      won
      score={40}
      campaign={{
        result: {
          pollen: 40,
          all: 40,
          noDamage: 0,
          allPollen: 0,
          pouch: 0,
          gained: 5,
          part: null,
        },
        spots: 7,
        closed: false,
        replayAsked: false,
        onCancelReplay: vi.fn(),
        onMap: vi.fn(),
      }}
      onAgain={vi.fn()}
      onQuit={vi.fn()}
    />,
  );
  expect(screen.queryByText(/bonus/)).not.toBeInTheDocument();
});

it("names the part after the last level of a journey", () => {
  render(
    <EndScreen
      won
      score={90}
      campaign={{
        result: {
          pollen: 90,
          all: 120,
          noDamage: 0,
          allPollen: 0,
          pouch: 0,
          gained: 90,
          part: "tutorial",
        },
        spots: 7,
        closed: false,
        replayAsked: false,
        onCancelReplay: vi.fn(),
        onMap: vi.fn(),
      }}
      onAgain={vi.fn()}
      onQuit={vi.fn()}
    />,
  );
  expect(screen.getByRole("heading", { name: "Tutorial cleared!" })).toBeInTheDocument();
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
        closed: false,
        replayAsked: false,
        onCancelReplay: vi.fn(),
        onMap,
      }}
      onAgain={vi.fn()}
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

it("asks before the won level starts again: the player starts with the spots that he has", async () => {
  const onAgain = vi.fn();
  const onCancelReplay = vi.fn();
  render(
    <EndScreen
      won
      score={40}
      campaign={{
        result: {
          pollen: 40,
          all: 40,
          noDamage: 0,
          allPollen: 0,
          pouch: 0,
          gained: 40,
          part: null,
        },
        spots: 4,
        closed: false,
        replayAsked: true,
        onCancelReplay,
        onMap: vi.fn(),
      }}
      onAgain={onAgain}
      onQuit={vi.fn()}
    />,
  );
  expect(screen.getByRole("status")).toHaveTextContent("with your 4 of 7 spots?");
  expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onCancelReplay).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Play again" }));
  expect(onAgain).toHaveBeenCalledOnce();
});

it("has no button to play a beaten boss again", () => {
  render(
    <EndScreen
      won
      score={40}
      campaign={{
        result: {
          pollen: 40,
          all: 40,
          noDamage: 0,
          allPollen: 0,
          pouch: 0,
          gained: 40,
          part: null,
        },
        spots: 7,
        closed: true,
        replayAsked: false,
        onCancelReplay: vi.fn(),
        onMap: vi.fn(),
      }}
      onAgain={vi.fn()}
      onQuit={vi.fn()}
    />,
  );
  expect(screen.getByRole("button", { name: "Continue" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Play again" })).not.toBeInTheDocument();
});
