import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { ease, keys, wave } from "./pose.ts";

// An egg cluster of a greenbottle: a bundle of long pale eggs around a glowing pink middle. It tumbles slowly while it
// falls. Near the ground, it blinks: it bursts soon.

const EGG = "#f6efd8";
const EGG_SHADE = "#e3d5ae";
const GLOW_PINK = "#ff2e88";

/** The eggs: their places, their turn and their length. The same ones each time: no two are in a line. */
const EGGS: { at: [number, number]; turn: number; long: number }[] = [
  { at: [-8.5, 1.5], turn: 0.5, long: 8.5 },
  { at: [8.5, 2], turn: -0.45, long: 8.5 },
  { at: [-5, -8], turn: -0.75, long: 7.5 },
  { at: [5.5, -8], turn: 0.7, long: 7.5 },
  { at: [-4, 8.5], turn: -0.35, long: 7.5 },
  { at: [5, 9], turn: 0.4, long: 7 },
];

/** The parts of a cluster. `prefix` makes the names unique: the greenbottle carries a cluster too. */
export function eggParts(prefix: string, size = 1): Part[] {
  return [
    ...EGGS.map(({ at, turn, long }, index): Part => ({
      name: `${prefix}egg-${String(index)}`,
      at: [at[0] * size, at[1] * size, (index % 2) * 1.5 * size],
      turn: [0, 0, turn],
      shape: { kind: "capsule", radius: 4.2 * size, length: long * size },
      color: index % 2 === 0 ? EGG : EGG_SHADE,
      shine: 0.6,
    })),
    {
      name: `${prefix}core`,
      at: [0, 0, 5 * size],
      shape: { kind: "sphere", size: [4.4 * size, 4.8 * size, 4 * size] },
      color: GLOW_PINK,
      surface: "flat",
    },
  ];
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  const ripe = input.ripe ?? 0;
  // The core beats faster near the ground.
  const beat = Math.max(wave(time, 3 + 6 * ripe), 0);
  if (input.motion === "death") {
    const size = keys(
      [
        [0, 1],
        [0.08, 1.5],
        [0.2, 0],
      ],
      t,
    );
    return { parts: { torso: { grow: size } }, flash: 1 - ease(t / 0.2) };
  }
  const squash = input.motion === "hit" ? 1 - ease(t / 0.2) : 0;
  const stretch = 0.08 + 0.1 * ripe;
  return {
    parts: {
      torso: {
        turn: [0, 0, wave(time, 0.45) * 0.5],
        grow: [1 - stretch * 0.6 + 0.2 * squash, 1 + stretch - 0.2 * squash, 1],
      },
      core: { grow: 1 + 0.35 * beat },
    },
    flash: Math.max(squash, beat * 0.5 * ripe),
  };
}

export const eggcluster: Figure = {
  name: "eggcluster",
  label: "Eipaket",
  spec: { root: { name: "body", parts: [{ name: "torso", parts: eggParts("") }] } },
  motions: [
    { name: "fall", label: "Fallen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Platzen", seconds: 0.5 },
  ],
  pose,
};
