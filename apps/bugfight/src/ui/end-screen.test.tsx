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

it("after a won level of the campaign, shows its pollen, its bonus and the pollen of Seven, and leads to the map or the main menu", async () => {
  const onMap = vi.fn();
  const onAgain = vi.fn();
  const onQuit = vi.fn();
  render(
    <EndScreen
      won
      score={40}
      campaign={{
        result: { pollen: 40, all: 40, noDamage: 8, allPollen: 4, gained: 52, part: null },
        owned: 75,
        spots: 5,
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
  expect(lines).toHaveTextContent("Your pollen: 75 · Your spots: 5 of 7");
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
        result: { pollen: 40, all: 40, noDamage: 0, allPollen: 0, gained: 5, part: null },
        owned: 40,
        spots: 7,
        onMap: vi.fn(),
      }}
      onAgain={vi.fn()}
      onQuit={vi.fn()}
    />,
  );
  expect(screen.getByText("Your pollen: 40 · Your spots: 7 of 7")).toBeInTheDocument();
  expect(screen.queryByText(/bonus/)).not.toBeInTheDocument();
});

it("names the part after the last level of a journey", () => {
  render(
    <EndScreen
      won
      score={90}
      campaign={{
        result: { pollen: 90, all: 120, noDamage: 0, allPollen: 0, gained: 90, part: "tutorial" },
        owned: 90,
        spots: 7,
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
      campaign={{ result: null, owned: 10, spots: 3, onMap }}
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
