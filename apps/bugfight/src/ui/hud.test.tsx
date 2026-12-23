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
  score: 0,
  pollen: 0,
  special: "rocket",
  onlyPrimary: false,
  charges: 3,
  fullCharges: 3,
  spareSpecials: [],
  emptyPresses: 0,
  wave: { number: 1, count: 1, banner: false },
  boss: null,
  progress: null,
  lesson: null,
  checkpoint: null,
  toRight: false,
  boosts: { shield: 0, rush: 0 },
  talismans: [],
};

it("gives a screen reader the spots that Seven has left", () => {
  render(<Hud hud={{ ...FULL, spots: 4 }} />);
  expect(screen.getByText("Lives: 4 of 7 spots")).toBeInTheDocument();
});

it("gives a screen reader the pressure of the tank and the heat of the lens", () => {
  const { rerender } = render(<Hud hud={{ ...FULL, gauge: { ...TANK, percent: 40 } }} />);
  expect(screen.getByRole("progressbar", { name: "Tank pressure" })).toHaveAttribute(
    "aria-valuenow",
    "40",
  );
  rerender(
    <Hud hud={{ ...FULL, weapon: "lens", gauge: { kind: "heat", percent: 30, locked: false } }} />,
  );
  expect(screen.getByRole("progressbar", { name: "Lens heat" })).toHaveAttribute(
    "aria-valuenow",
    "30",
  );
});

it("gives a screen reader the stones of the drum and the seeds of the dandelion", () => {
  const { rerender } = render(
    <Hud
      hud={{
        ...FULL,
        weapon: "seeds",
        gauge: {
          kind: "magazine",
          weapon: "seeds",
          rounds: 9,
          full: SEED_SHOOTER.magazine.rounds,
          locked: false,
        },
      }}
    />,
  );
  expect(screen.getByText("Seeds: 9 of 24")).toBeInTheDocument();
  rerender(
    <Hud
      hud={{
        ...FULL,
        weapon: "dandelion",
        gauge: {
          kind: "magazine",
          weapon: "dandelion",
          rounds: 12,
          full: DANDELION.magazine.rounds,
          locked: false,
        },
      }}
    />,
  );
  expect(screen.getByText("Dandelion seeds: 12 of 30")).toBeInTheDocument();
});

it("shows no board when Seven has no special weapon", () => {
  render(<Hud hud={{ ...FULL, weapon: "seeds", onlyPrimary: true }} />);
  expect(screen.queryByRole("img", { name: /Chestnut Rocket/ })).not.toBeInTheDocument();
});

it("shows the charges of the special weapon, and jolts them at a press with no charge", () => {
  const { rerender } = render(<Hud hud={{ ...FULL, charges: 2 }} />);
  const charges = screen.getByRole("img", { name: "Chestnut Rocket: 2 of 3" });
  expect(charges).toBeVisible();
  expect(charges).not.toHaveClass("animate-in");
  // The cockpit shows no keys and no level: the tutorial teaches the keys.
  expect(screen.queryByText(/mouse button/)).not.toBeInTheDocument();
  expect(screen.queryByRole("img", { name: /Firepower/ })).not.toBeInTheDocument();

  rerender(<Hud hud={{ ...FULL, special: "silk", charges: 0, emptyPresses: 1 }} />);
  expect(screen.getByRole("img", { name: "Silk Bomb: 0 of 3" })).toHaveClass("animate-in");
  rerender(<Hud hud={{ ...FULL, special: "silk", charges: 3, emptyPresses: 1 }} />);
  expect(screen.getByRole("img", { name: "Silk Bomb: 3 of 3" })).toBeVisible();
});

it("shows the other special weapon that Seven carries, with its own charges", () => {
  const { rerender } = render(
    <Hud
      hud={{
        ...FULL,
        charges: 4,
        fullCharges: 4,
        spareSpecials: [{ kind: "silk", charges: 2 }],
      }}
    />,
  );
  expect(screen.getByRole("img", { name: "Chestnut Rocket: 4 of 4" })).toBeVisible();
  expect(screen.getByRole("img", { name: "Silk Bomb: 2 of 4" })).toBeVisible();
  rerender(<Hud hud={{ ...FULL, spareSpecials: [{ kind: "silk", charges: 0 }] }} />);
  expect(screen.getByRole("img", { name: "Silk Bomb: 0 of 3" })).toBeVisible();
});
