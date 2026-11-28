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
  expect(await screen.findByRole("status")).toHaveTextContent("Stufe 2Stärkere Kerne");

  // The words of a new level replace the words of the level before.
  rerender(<LevelToast level={3} weapon="seeds" />);
  expect(await screen.findByText("Stufe 3")).toBeVisible();
  expect(screen.queryByText("Stufe 2")).not.toBeInTheDocument();

  await waitForElementToBeRemoved(() => screen.queryByRole("status"), { timeout: 3000 });
});

it("names the shot with more stones", async () => {
  const { rerender } = render(<LevelToast level={3} weapon="seeds" />);
  rerender(<LevelToast level={4} weapon="seeds" />);
  expect(await screen.findByRole("status")).toHaveTextContent("Stufe 4Doppelschuss");
  rerender(<LevelToast level={7} weapon="seeds" />);
  expect(await screen.findByText("Dreifachschuss")).toBeVisible();
  rerender(<LevelToast level={10} weapon="seeds" />);
  expect(await screen.findByText("Vierfachschuss")).toBeVisible();
});

it("counts the streams of the gas", async () => {
  const { rerender } = render(<LevelToast level={4} weapon="spray" />);
  rerender(<LevelToast level={5} weapon="spray" />);
  expect(await screen.findByRole("status")).toHaveTextContent("Stufe 55 Gasstrahlen");
});

it("shows no words when Seven loses a level", () => {
  const { rerender } = render(<LevelToast level={5} weapon="seeds" />);
  rerender(<LevelToast level={4} weapon="seeds" />);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
