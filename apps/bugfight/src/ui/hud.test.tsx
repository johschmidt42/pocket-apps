import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import type { Hud as HudValues } from "../game/game.ts";
import { Hud } from "./hud.tsx";

const FULL: HudValues = {
  pressure: 100,
  tankLocked: false,
  spots: 7,
  level: 1,
  weapon: "spray",
  seeds: 24,
  drumLocked: false,
  score: 0,
};

it("shows the spots that Seven has left as a small ladybug", () => {
  const { rerender } = render(<Hud hud={{ ...FULL, spots: 4 }} />);
  const badge = screen.getByRole("img", { name: "Leben: 4 von 7 Punkten" });
  expect(badge).toBeVisible();
  expect(badge).not.toHaveClass("animate-pulse");
  // With few spots left, the badge warns the player.
  rerender(<Hud hud={{ ...FULL, spots: 2 }} />);
  expect(screen.getByRole("img", { name: "Leben: 2 von 7 Punkten" })).toHaveClass("animate-pulse");
});

it("shows the pressure of the tank as a gauge, and says when the tank is empty", () => {
  const { rerender } = render(<Hud hud={{ ...FULL, pressure: 40 }} />);
  const gauge = screen.getByRole("progressbar", { name: "Druck im Tank" });
  expect(gauge).toHaveAttribute("aria-valuenow", "40");
  expect(gauge).toHaveTextContent("GAS");
  // The gas is the weapon on the key 2. Seven carries it.
  expect(screen.getByText("2 Gas")).toHaveAttribute("aria-current", "true");
  expect(screen.getByText("1 Kerne")).toHaveAttribute("aria-current", "false");

  rerender(<Hud hud={{ ...FULL, pressure: 10, tankLocked: true }} />);
  expect(screen.getByText("Tank leer")).toBeVisible();
  expect(screen.getByRole("progressbar", { name: "Druck im Tank" })).toHaveTextContent("LEER");
});

it("shows the stones as the drum of a revolver, and says when the drum fills again", () => {
  const { rerender } = render(<Hud hud={{ ...FULL, weapon: "seeds", seeds: 9 }} />);
  const drum = screen.getByRole("img", { name: "Kerne: 9 von 24" });
  expect(drum).toBeVisible();
  expect(drum).not.toHaveClass("animate-spin");
  expect(screen.getByText("1 Kerne")).toHaveAttribute("aria-current", "true");
  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();

  rerender(<Hud hud={{ ...FULL, weapon: "seeds", seeds: 3, drumLocked: true }} />);
  expect(screen.getByText("Lädt nach")).toBeVisible();
  // The drum spins while it fills.
  expect(screen.getByRole("img", { name: "Kerne: 3 von 24" })).toHaveClass("animate-spin");
});

it("shows the level of the fire power", () => {
  render(<Hud hud={{ ...FULL, weapon: "seeds", level: 4 }} />);
  const level = screen.getByRole("img", { name: "Feuerkraft: Stufe 4 von 10" });
  expect(level).toHaveTextContent("Stufe4");
});
