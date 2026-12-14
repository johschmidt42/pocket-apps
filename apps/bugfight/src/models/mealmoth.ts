import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, wave, type Pose, type Vec3 } from "./pose.ts";

// The meal moth from above: +y is forward (its head). Its marks: a plump body in pale fur, wings that are silver at their
// root and copper at their tip, feathered antennas, and big round eyes. In the game, `render/mealmoths-view.ts` draws it as a
// painted picture in these colors: 30 of them are too many for a figure each. This figure is for the gallery and the setup.

export const MEAL_MOTH_COLORS = {
  fur: "#e6ddce",
  furShade: "#b3a291",
  belly: "#c9b7a1",
  silver: "#d3d6df",
  silverShade: "#9aa0b2",
  copper: "#a8623d",
  copperLight: "#d69868",
  band: "#4c2724",
  hind: "#b9bac8",
  fringe: "#efe9e4",
  antenna: "#7a4a35",
  leg: "#6d4a3c",
  eye: "#fff8e8",
  pupil: "#1d1220",
  dust: "#d9c3b0",
  outline: "#231824",
};
const C = MEAL_MOTH_COLORS;

export const MEAL_MOTH_DEATH_SECONDS = 0.8;

/** A wing: copper, with its silver root, two dark bands and the pale fringe at its edge. */
const foreWing: Part = {
  name: "wing-fore-right",
  at: [4, 6, 2],
  turn: [0, 0, -1.25],
  shape: { kind: "sphere", size: [9, 15, 0.9] },
  shapeAt: [0, 14, 0],
  color: C.copper,
  shine: 0,
  parts: [
    {
      name: "wing-root-right",
      at: [0, 8, 0.5],
      shape: { kind: "sphere", size: [7, 8, 0.8] },
      color: C.silver,
      outline: false,
      shine: 0.2,
    },
    {
      name: "wing-band-right",
      at: [0, 15.5, 0.9],
      shape: { kind: "sphere", size: [8, 1.5, 0.6] },
      color: C.band,
      outline: false,
    },
    {
      name: "wing-spot-right",
      at: [0.8, 21, 0.8],
      shape: { kind: "sphere", size: [4.6, 2.6, 0.6] },
      color: C.copperLight,
      outline: false,
    },
    {
      name: "wing-edge-right",
      at: [0, 26.4, 0.7],
      shape: { kind: "sphere", size: [5.4, 1.2, 0.5] },
      color: C.fringe,
      outline: false,
    },
  ],
};

const hindWing: Part = {
  name: "wing-hind-right",
  at: [4, -1, 0.6],
  turn: [0, 0, -2.1],
  shape: { kind: "sphere", size: [8, 10.5, 0.7] },
  shapeAt: [0, 9.5, 0],
  color: C.hind,
  shine: 0,
};

function leg(name: string, at: Vec3, turn: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 0.9, length: 9 },
    shapeAt: [0, 5, 0],
    color: C.leg,
  };
}

/** A feathered antenna: a stem with short hairs at both sides. */
const antenna: Part = {
  name: "antenna-right",
  at: [3, 5, 2],
  turn: [0, 0, -0.55],
  shape: { kind: "capsule", radius: 0.7, length: 12 },
  shapeAt: [0, 7, 0],
  color: C.antenna,
  parts: [0, 1, 2, 3].map((index): Part => ({
    name: `feather-${String(index)}-right`,
    at: [0, 4 + index * 2.8, 0],
    shape: { kind: "capsule", radius: 0.5, length: 5.6 - index * 0.9 },
    shapeTurn: [0, 0, Math.PI / 2],
    color: C.antenna,
    outline: false,
  })),
};

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(hindWing),
        ...pair(foreWing),
        ...pair(leg("front", [4, 7, -2], -0.9)),
        ...pair(leg("mid", [5, 2, -2], -1.6)),
        ...pair(leg("rear", [4, -3, -2], -2.5)),
        {
          name: "abdomen",
          at: [0, -3, 1],
          shape: { kind: "sphere", size: [6.6, 11, 6] },
          shapeAt: [0, -8, 0],
          color: C.belly,
          shine: 0,
          parts: [-4, -8.5, -13].map((y, index): Part => ({
            name: `ring-${String(index)}`,
            at: [0, y, 4.6 - index * 0.5],
            shape: { kind: "sphere", size: [4.8 - index * 0.7, 0.9, 1.2] },
            color: C.furShade,
            outline: false,
          })),
        },
        {
          name: "chest",
          at: [0, 4.5, 2],
          shape: { kind: "sphere", size: [8.6, 8, 7] },
          color: C.fur,
          shine: 0,
        },
        {
          name: "head",
          at: [0, 13.5, 2],
          shape: { kind: "sphere", size: [6.4, 5.4, 5.4] },
          color: C.fur,
          shine: 0,
          parts: [
            ...pair(antenna),
            ...pair({
              name: "eye-right",
              at: [4.8, 1.6, 3],
              shape: { kind: "sphere", size: [4, 4.2, 3] },
              color: C.eye,
              surface: "flat",
              shines: true,
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.4, 1, 2.2],
                  shape: { kind: "sphere", size: [1.9, 2.1, 1] },
                  color: C.pupil,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
          ],
        },
      ],
    },
  ],
};

/** The flutter: the wings beat, and the plump body bobs behind them. `hurry`: the speed of the beat. */
function flutter(time: number, hurry = 1): Pose {
  const beat = wave(time, 6 * hurry);
  return addPoses(
    {
      torso: {
        move: [0, wave(time, 6 * hurry, 0.2) * 1.4, 0],
        turn: [0, 0, wave(time, 0.9) * 0.1],
      },
    },
    bothSides("wing-fore-right", { turn: [0, -0.35 + beat * 0.75, beat * 0.12] }),
    bothSides("wing-hind-right", { turn: [0, -0.3 + beat * 0.65, beat * 0.1] }),
    bothSides(
      "antenna-right",
      { turn: [0, 0, wave(time, 1.4) * 0.14] },
      { turn: [0, 0, wave(time, 1.4, 0.4) * 0.14] },
    ),
  );
}

function motionOf({ time, motionTime: t, motion }: FigureInput): FigurePose {
  switch (motion) {
    case "dazzled": {
      // In the light of a flare: it spins around itself, its eyes are wide open.
      return {
        parts: addPoses(
          flutter(time, 2),
          { torso: { turn: [0, 0, -t * 5], grow: 1 + 0.05 * wave(t, 3) } },
          bothSides("pupil-right", { grow: 0.55 + 0.15 * wave(t, 4) }),
        ),
        flash: 0.12 + 0.1 * wave(t, 3),
      };
    }
    case "gather": {
      // It shakes the dust out of its wings.
      return {
        parts: addPoses(flutter(time, 2.4), {
          torso: { move: [wave(t, 17) * 1.4, 0, 0], grow: [1.06, 0.95, 1] },
        }),
        flash: Math.max(wave(t, 4), 0) * 0.45,
      };
    }
    case "dive":
      return {
        parts: addPoses(
          flutter(time, 2),
          { torso: { grow: [0.92, 1.12, 1] } },
          bothSides("wing-fore-right", { turn: [0, 0, -0.5] }),
        ),
        flash: 0,
      };
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(flutter(time, 2), {
          torso: { turn: [0, 0, 0.6 * squash], grow: [1 + 0.2 * squash, 1 - 0.2 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // It folds its wings and lets itself fall, as at the cry of a bat. It spins and gets small.
      const part = ease(t / MEAL_MOTH_DEATH_SECONDS);
      return {
        parts: addPoses(
          { torso: { turn: [0, 0, t * t * 14], grow: 1 + 0.2 * ease(t / 0.1) - 1.15 * part } },
          bothSides("wing-fore-right", { turn: [0, 0, -1.5 * ease(t / 0.2)] }),
          bothSides("wing-hind-right", { turn: [0, 0, -0.8 * ease(t / 0.2)] }),
        ),
        flash: 1 - ease(t / 0.15),
      };
    }
    default:
      return { parts: flutter(time), flash: 0 };
  }
}

export const mealmoth: Figure = {
  name: "mealmoth",
  label: "Mehlmotte",
  spec: { root, shine: 0 },
  motions: [
    { name: "hover", label: "Flattern", seconds: null },
    { name: "dazzled", label: "Geblendet", seconds: null },
    { name: "gather", label: "Staub sammeln", seconds: null },
    { name: "dive", label: "Angriff", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: MEAL_MOTH_DEATH_SECONDS },
  ],
  pose: motionOf,
};
