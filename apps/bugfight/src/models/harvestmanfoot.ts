import { LEG, LEG_CREAM, LEG_DARK } from "./harvestman.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { keys, wave, type Pose } from "./pose.ts";

// The lower leg of the harvestman (`harvestman.ts`) with its foot, for the gallery and the setup: a thin shin with pale
// rings, a dark ankle, and a long foot of many small joints that lies on the ground. Its pink tip hurts. In the game, the
// legs are drawn by `render/harvestman-legs-view.ts`.

const PINK = "#ff2e88";

/** The joints of the foot: each one bends a little more. */
const JOINTS = 5;

function joint(index: number): Part {
  const radius = 4 - index * 0.45;
  const length = 7.6 - index * 0.5;
  const tip = index >= JOINTS - 2;
  return {
    name: `toe-${String(index)}`,
    at: index === 0 ? [0, 8, 0] : [0, 8.1 - index * 0.5, 0],
    parts: [
      {
        name: `toe-shape-${String(index)}`,
        at: [0, length / 2, 0],
        shape: { kind: "sphere", size: [radius, length * 0.62, radius] },
        color: tip ? PINK : index % 2 === 0 ? LEG_CREAM : LEG,
        surface: tip ? "flat" : "toon",
      },
      ...(index + 1 < JOINTS ? [joint(index + 1)] : []),
      ...(index === JOINTS - 1
        ? [0.5, -0.5].map((turn, side): Part => ({
            name: `claw-${String(side)}`,
            at: [0, length, 0],
            turn: [0, 0, turn],
            shape: { kind: "cone", radius: 1.4, length: 7 },
            shapeAt: [0, 2.5, 0],
            color: LEG_DARK,
          }))
        : []),
    ],
  };
}

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "leg",
      at: [0, -14, 0],
      parts: [
        {
          name: "shin",
          at: [0, -24, 2],
          shape: { kind: "capsule", radius: 3.6, length: 54 },
          color: LEG,
        },
        ...[-46, -34, -22, -10].map((y, index): Part => ({
          name: `band-${String(index)}`,
          at: [0, y, 2],
          shape: { kind: "cylinder", radius: 3.9, length: 4.6 },
          color: LEG_CREAM,
          outline: false,
        })),
        {
          name: "ankle",
          at: [0, 5, 2],
          shape: { kind: "sphere", size: [5.4, 5.4, 5.4] },
          color: LEG_DARK,
        },
        joint(0),
      ],
    },
  ],
};

function bend(amount: number): Pose {
  return Object.fromEntries(
    Array.from({ length: JOINTS }, (_, index) => [
      `toe-${String(index)}`,
      { turn: [0, 0, amount * (0.5 + index * 0.25)] },
    ]),
  );
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime } = input;
  switch (input.motion) {
    case "hit":
      return {
        parts: { ...bend(0.12), leg: { turn: [0, 0, 0.08 * wave(motionTime, 12)] } },
        flash: Math.max(1 - motionTime / 0.14, 0) * 0.7,
      };
    // Broken off, it jerks and curls up, then it is gone.
    case "death": {
      const gone = keys(
        [
          [0.3, 1],
          [0.5, 0],
        ],
        motionTime,
      );
      return {
        parts: { ...bend(0.35 + 0.2 * wave(motionTime, 8)), figure: { grow: gone } },
        flash: Math.max(0.6 - motionTime * 3, 0),
      };
    }
    default:
      return {
        parts: { ...bend(0.08 * wave(time, 0.7)), leg: { turn: [0, 0, 0.03 * wave(time, 0.5)] } },
        flash: 0,
      };
  }
}

export const harvestmanFoot: Figure = {
  name: "harvestmanfoot",
  label: "Bein des Weberknechts",
  spec: { root },
  motions: [
    { name: "stand", label: "Stehen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
