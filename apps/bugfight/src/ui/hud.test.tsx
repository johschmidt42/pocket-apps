import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import type { Hud as HudValues, HudGauge } from "../game/game.ts";
import { DANDELION, SEED_SHOOTER } from "../content/weapons.ts";
import { Hud } from "./hud.tsx";

/** The full tank of the gas. */
const TANK: HudGauge = { kind: "tank", percent: 100, locked: false };

const FULL: HudValues = {
  gauge: TANK,
  spots: 7,
  level: 1,
  weapon: "spray",
  primary: "seeds",
  color: "red",
  score: 0,
  special: "rocket",
  onlyPrimary: false,
  charges: 3,
  emptyPresses: 0,
  wave: { number: 1, count: 1, banner: false },
  boss: null,
  progress: null,
  lesson: null,
  checkpoint: null,
  boosts: { shield: 0, rush: 0 },
};

/** The drum of the "Kernspucker" with this number of stones. */
function drumGauge(rounds: number, locked: boolean): HudGauge {
  return { kind: "magazine", weapon: "seeds", rounds, full: SEED_SHOOTER.magazine.rounds, locked };
}

/** The clock of the "Pusteblume" with this number of seeds. */
function clockGauge(rounds: number, locked: boolean): HudGauge {
  return { kind: "magazine", weapon: "dandelion", rounds, full: DANDELION.magazine.rounds, locked };
}

/** The heat of the lens in percent. */
function heatGauge(percent: number, locked: boolean): HudGauge {
  return { kind: "heat", percent, locked };
}

it("shows the spots that Seven has left as a small ladybug", () => {
  const { rerender } = render(<Hud hud={{ ...FULL, spots: 4 }} />);
  const badge = screen.getByRole("img", { name: "Lives: 4 of 7 spots" });
  expect(badge).toBeVisible();
  expect(badge).not.toHaveClass("animate-pulse");
  // With few spots left, the badge warns the player.
  rerender(<Hud hud={{ ...FULL, spots: 2 }} />);
  expect(screen.getByRole("img", { name: "Lives: 2 of 7 spots" })).toHaveClass("animate-pulse");
});

it("shows the pressure of the tank as a gauge, and pulses it when the tank is empty", () => {
  const { rerender } = render(<Hud hud={{ ...FULL, gauge: { ...TANK, percent: 40 } }} />);
  const gauge = screen.getByRole("progressbar", { name: "Tank pressure" });
  expect(gauge).toHaveAttribute("aria-valuenow", "40");
  expect(gauge).toHaveTextContent("GAS");
  // Seven carries two weapons: his primary weapon on the key 1, the gas on the key 2. He carries the gas now.
  expect(screen.getByText("2 Gas")).toHaveAttribute("aria-current", "true");
  expect(screen.getByText("1 Seeds")).toHaveAttribute("aria-current", "false");
  expect(screen.queryByText(/Lens/)).not.toBeInTheDocument();

  rerender(<Hud hud={{ ...FULL, gauge: { kind: "tank", percent: 10, locked: true } }} />);
  // The gauge says it. No words under the gauge.
  expect(screen.queryByText("Tank empty")).not.toBeInTheDocument();
  const empty = screen.getByRole("progressbar", { name: "Tank pressure" });
  expect(empty).toHaveClass("animate-pulse");
  expect(empty).not.toHaveTextContent("EMPTY");
});

it("shows the stones as the drum of a revolver, and spins it while it fills again", () => {
  const { rerender } = render(
    <Hud hud={{ ...FULL, weapon: "seeds", gauge: drumGauge(9, false) }} />,
  );
  const drum = screen.getByRole("img", { name: "Seeds: 9 of 24" });
  expect(drum).toBeVisible();
  expect(drum).not.toHaveClass("animate-spin");
  expect(screen.getByText("1 Seeds")).toHaveAttribute("aria-current", "true");
  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();

  rerender(<Hud hud={{ ...FULL, weapon: "seeds", gauge: drumGauge(3, true) }} />);
  // The drum spins while it fills.
  expect(screen.getByRole("img", { name: "Seeds: 3 of 24" })).toHaveClass("animate-spin");
});

it("shows the heat of the lens as a thermometer, and pulses it when the lens is too hot", () => {
  const { rerender } = render(
    <Hud hud={{ ...FULL, weapon: "lens", primary: "lens", gauge: heatGauge(30, false) }} />,
  );
  const gauge = screen.getByRole("progressbar", { name: "Lens heat" });
  expect(gauge).toHaveAttribute("aria-valuenow", "30");
  expect(gauge).toHaveTextContent("HEAT");
  expect(gauge).not.toHaveClass("animate-pulse");
  expect(screen.getByText("1 Lens")).toHaveAttribute("aria-current", "true");

  // Near full, the bulb is white-hot. A full lens is locked: the gauge pulses. The keys of the weapons stay.
  rerender(<Hud hud={{ ...FULL, weapon: "lens", primary: "lens", gauge: heatGauge(90, true) }} />);
  expect(screen.getByRole("progressbar", { name: "Lens heat" })).toHaveClass("animate-pulse");
  expect(screen.getByText("1 Lens")).toBeVisible();
});

it("shows the seeds of the dandelion as a clock, and pulses it when the clock is bald", () => {
  const { rerender } = render(
    <Hud
      hud={{ ...FULL, weapon: "dandelion", primary: "dandelion", gauge: clockGauge(12, false) }}
    />,
  );
  const clock = screen.getByRole("img", { name: "Dandelion seeds: 12 of 30" });
  expect(clock).not.toHaveClass("animate-pulse");
  expect(screen.getByText("1 Fluff")).toHaveAttribute("aria-current", "true");
  rerender(
    <Hud
      hud={{ ...FULL, weapon: "dandelion", primary: "dandelion", gauge: clockGauge(0, true) }}
    />,
  );
  expect(screen.getByRole("img", { name: "Dandelion seeds: 0 of 30" })).toHaveClass(
    "animate-pulse",
  );
});

it("shows only the primary weapon when Seven has no gas and no special weapon", () => {
  render(
    <Hud hud={{ ...FULL, weapon: "seeds", gauge: drumGauge(24, false), onlyPrimary: true }} />,
  );
  expect(screen.getByText("1 Seeds")).toBeInTheDocument();
  expect(screen.queryByText(/2 Gas/)).not.toBeInTheDocument();
  expect(screen.queryByRole("img", { name: /Chestnut Rocket/ })).not.toBeInTheDocument();
});

it("shows the level of the fire power", () => {
  render(<Hud hud={{ ...FULL, weapon: "seeds", gauge: drumGauge(24, false), level: 4 }} />);
  const level = screen.getByRole("img", { name: "Firepower: level 4 of 10" });
  expect(level).toHaveTextContent("Level4");
});

it("shows the charges of the special weapon and the key, and jolts them at a press with no charge", () => {
  const { rerender } = render(<Hud hud={{ ...FULL, charges: 2 }} />);
  const charges = screen.getByRole("img", { name: "Chestnut Rocket: 2 of 3" });
  expect(charges).toBeVisible();
  expect(screen.getByText("Right mouse button or F")).toBeInTheDocument();
  // The left mouse button fires the weapon that Seven carries.
  expect(screen.getByText("Left mouse button or Space")).toBeInTheDocument();
  expect(charges).not.toHaveClass("animate-in");

  rerender(<Hud hud={{ ...FULL, special: "silk", charges: 0, emptyPresses: 1 }} />);
  expect(screen.getByRole("img", { name: "Silk Bomb: 0 of 3" })).toHaveClass("animate-in");
  rerender(<Hud hud={{ ...FULL, special: "silk", charges: 3, emptyPresses: 1 }} />);
  expect(screen.getByRole("img", { name: "Silk Bomb: 3 of 3" })).toBeVisible();
});
