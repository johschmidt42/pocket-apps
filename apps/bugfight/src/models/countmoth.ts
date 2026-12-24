import { COUNTMOTH_WING, countPicture } from "./count-wings.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, wave, type Pose } from "./pose.ts";

// A herald moth ("Zackeneule") in the fight with the Count (`models/count.ts`), seen from above. Its front is at -y. It is a
// friend: it has round frightened eyes, a thick warm fur and no pink.

const FUR = "#c98a5a";
const FUR_LIT = "#eec597";
const EYE = "#241712";
const GLINT = "#fff6e4";
const ANTENNA = "#8a5a38";

const { width, height, x, y } = countPicture(COUNTMOTH_WING);

function wing(side: "right" | "left"): Part {
  const mirror = side === "right" ? 1 : -1;
  return {
    name: `wing-${side}`,
    at: [mirror * 3.6, -2, 2],
    shape: { kind: "picture", picture: `countmoth-wing-${side}`, width, height },
    shapeAt: [mirror * x, y, 0],
    outline: false,
  };
}

const root: Part = {
  name: "figure",
  parts: [
    wing("right"),
    wing("left"),
    {
      name: "abdomen",
      at: [0, 6, 2.4],
      shape: { kind: "sphere", size: [4.4, 9, 4] },
      shapeAt: [0, 4, 0],
      color: FUR,
      outline: false,
    },
    {
      name: "thorax",
      at: [0, -1, 4],
      shape: { kind: "sphere", size: [6.6, 7, 5] },
      color: FUR_LIT,
      surface: "soft",
      outline: false,
    },
    {
      name: "head",
      at: [0, -8.6, 4.4],
      shape: { kind: "sphere", size: [4.8, 4, 4] },
      color: FUR,
      outline: false,
      parts: [
        ...pair({
          name: "eye-right",
          at: [3, -1.4, 2.6],
          shape: { kind: "sphere", size: [2.2, 2.2, 1.6] },
          color: EYE,
          surface: "flat",
          outline: false,
          parts: [
            {
              name: "glint-right",
              at: [-0.6, 0.8, 1.5],
              shape: { kind: "sphere", size: [0.7, 0.7, 0.4] },
              color: GLINT,
              surface: "flat",
              outline: false,
            },
          ],
        }),
        ...pair({
          name: "antenna-right",
          at: [1.6, -2.6, 1],
          turn: [0, 0, -2.4],
          shape: { kind: "capsule", radius: 0.5, length: 10 },
          shapeAt: [0, 5, 0],
          color: ANTENNA,
          outline: false,
        }),
      ],
    },
  ],
};

function flutter(time: number, perSecond: number): Pose {
  const beat = wave(time, perSecond);
  return addPoses(
    bothSides("wing-right", { turn: [0, -0.45 - 0.55 * beat, 0.1 - 0.12 * beat] }),
    bothSides("antenna-right", { turn: [0, 0, 0.12 * wave(time, 2.3)] }),
    { figure: { move: [0, 1.4 * beat, 0], turn: [0, 0, 0.1 * wave(time, 0.9)] } },
  );
}

function pose({ motion, time, motionTime: t }: FigureInput): FigurePose {
  switch (motion) {
    case "hit": {
      const back = 1 - ease(t / 0.2);
      return {
        parts: addPoses(flutter(time, 9), { figure: { grow: 1 + 0.18 * back } }),
        flash: back * 0.8,
      };
    }
    case "death": {
      const part = ease(t / 0.5);
      return {
        parts: addPoses(flutter(time, 10), {
          figure: { grow: Math.max(1 + 0.35 * part - 1.35 * part * part, 0) },
        }),
        flash: Math.max(0.5 - 2 * t, 0),
      };
    }
    default:
      return { parts: flutter(time, 5), flash: 0 };
  }
}

export const countMoth: Figure = {
  name: "countmoth",
  label: "Zackeneule",
  spec: { root, shine: 0 },
  motions: [
    { name: "fly", label: "Flattern", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
