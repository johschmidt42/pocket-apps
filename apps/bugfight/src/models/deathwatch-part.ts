import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";

// The clock of the Deathwatch for the gallery: the lid of its barrel with the nails and the two hands. In the game,
// `render/deathwatch-view.ts` draws the barrel, the clock and the pendulum as painted pictures.

const OAK = "#b98a56";
const OAK_DARK = "#8a5f38";
const IRON = "#5d6670";
const NAIL = "#a9b4bd";
const HAND = "#5a3722";

const NAILS = Array.from({ length: 12 }, (_, hour): Part => {
  const angle = (hour * Math.PI) / 6;
  return {
    name: `nail-${String(hour)}`,
    at: [Math.sin(angle) * 43, Math.cos(angle) * 43, 5],
    shape: { kind: "sphere", size: hour % 3 === 0 ? [4, 4, 3] : [2.8, 2.8, 2.4] },
    color: NAIL,
  };
});

/** A hand of the clock: a stick with a point. Its joint is in the middle of the clock. */
function hand(name: string, length: number, up: number): Part {
  return {
    name,
    at: [0, 0, up],
    shape: { kind: "capsule", radius: 2.8, length: length - 12 },
    shapeAt: [0, length / 2 - 8, 0],
    color: HAND,
    parts: [
      {
        name: `${name}-point`,
        at: [0, length - 12, 0],
        shape: { kind: "cone", radius: 5, length: 14 },
        color: HAND,
      },
    ],
  };
}

const root: Part = {
  name: "figure",
  parts: [
    { name: "hoop", shape: { kind: "sphere", size: [56, 56, 3] }, color: IRON, shine: 0.8 },
    { name: "lid", at: [0, 0, 1], shape: { kind: "sphere", size: [51, 51, 4] }, color: OAK },
    ...[-30, -10, 10, 30].map((x): Part => ({
      name: `gap-${String(x)}`,
      at: [x, 0, 4.4 - Math.abs(x) * 0.02],
      shape: { kind: "capsule", radius: 0.8, length: 84 - Math.abs(x) },
      color: OAK_DARK,
      outline: false,
    })),
    ...NAILS,
    hand("long", 44, 10),
    hand("short", 28, 13),
    { name: "axle", at: [0, 0, 15], shape: { kind: "sphere", size: [5, 5, 4] }, color: NAIL },
  ],
};

/** Its hands go in jerks, the long one one way, the short one the other way. A hit flashes it, its end shrinks it. */
function pose({ time, motion, motionTime }: FigureInput): FigurePose {
  const beat = Math.floor(time * 2) + Math.min((time * 2) % 1, 0.25) * 4;
  const grow = motion === "death" ? Math.max(1 - motionTime / 0.5, 0) : 1;
  const flash = motion === "hit" ? Math.max(1 - motionTime / 0.14, 0) * 0.7 : 0;
  return {
    parts: {
      figure: { grow },
      long: { turn: [0, 0, (-beat * Math.PI) / 6] },
      short: { turn: [0, 0, 2 + (beat * Math.PI) / 12] },
    },
    flash,
  };
}

export const deathwatchPart: Figure = {
  name: "deathwatchpart",
  label: "Uhr der Totenuhr",
  spec: { root },
  motions: [
    { name: "rest", label: "Ruhe", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
