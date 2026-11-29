import { render, screen, waitForElementToBeRemoved } from "@testing-library/react";
import { expect, it } from "vitest";
import { LevelToast } from "./level-toast.tsx";

it("shows no words at the start of a game", () => {
  render(<LevelToast level={3} weapon="seeds" />);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

it("shows the new level and what it gives, and goes away after a moment", async () => {
  const { rerender } = render(<LevelToast level={1} weapon="seeds" />);
  rerender(<LevelToast level={2} weapon="seeds" />);
  expect(await screen.findByRole("status")).toHaveTextContent("Level 2Stronger seeds");

  // The words of a new level replace the words of the level before.
  rerender(<LevelToast level={3} weapon="seeds" />);
  expect(await screen.findByText("Level 3")).toBeVisible();
  expect(screen.queryByText("Level 2")).not.toBeInTheDocument();

  await waitForElementToBeRemoved(() => screen.queryByRole("status"), { timeout: 3000 });
});

it("names the shot with more stones", async () => {
  const { rerender } = render(<LevelToast level={3} weapon="seeds" />);
  rerender(<LevelToast level={4} weapon="seeds" />);
  expect(await screen.findByRole("status")).toHaveTextContent("Level 4Double shot");
  rerender(<LevelToast level={7} weapon="seeds" />);
  expect(await screen.findByText("Triple shot")).toBeVisible();
  rerender(<LevelToast level={10} weapon="seeds" />);
  expect(await screen.findByText("Quad shot")).toBeVisible();
});

it("counts the streams of the gas", async () => {
  const { rerender } = render(<LevelToast level={4} weapon="spray" />);
  rerender(<LevelToast level={5} weapon="spray" />);
  expect(await screen.findByRole("status")).toHaveTextContent("Level 55 gas streams");
});

it("shows red words with an arrow down when Seven loses a level", async () => {
  const { rerender } = render(<LevelToast level={5} weapon="seeds" />);
  rerender(<LevelToast level={4} weapon="seeds" />);
  expect(await screen.findByRole("status")).toHaveTextContent("Level 4 ▼Firepower lost");
  // A new level after the loss shows its own words again.
  rerender(<LevelToast level={5} weapon="seeds" />);
  expect(await screen.findByRole("status")).toHaveTextContent("Level 5Stronger seeds");
});
