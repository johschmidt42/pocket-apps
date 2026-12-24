import { COUNTBAT_WING, countPicture } from "./count-wings.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, wave, type Pose } from "./pose.ts";

// A small bat of the colony of the Count (`models/count.ts`), seen from above. Its front is at -y. Its wings have a pink edge:
// it hurts. It has few parts: many of them fly at the same time.

const FUR = "#4a3038";
const EAR = "#b0607a";
const EYE = "#ff5a8c";

const { width, height, x, y } = countPicture(COUNTBAT_WING);

function wing(side: "right" | "left"): Part {
  const mirror = side === "right" ? 1 : -1;
  return {
    name: `wing-${side}`,
    at: [mirror * 3.5, -1, 2],
    shape: { kind: "picture", picture: `countbat-wing-${side}`, width, height },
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
      name: "torso",
      at: [0, 2, 3],
      shape: { kind: "sphere", size: [5.4, 8.4, 4.6] },
      color: FUR,
      outline: false,
    },
    {
      name: "head",
      at: [0, -7, 4.4],
      shape: { kind: "sphere", size: [5, 4.6, 4.4] },
      color: FUR,
      outline: false,
      parts: [
        ...pair({
          name: "ear-right",
          at: [3.4, 3.4, 0],
          turn: [0, 0, -0.45],
          shape: { kind: "sphere", size: [2.1, 4.4, 1.2] },
          shapeAt: [0, 2.4, 0],
          color: EAR,
          outline: false,
        }),
        ...pair({
          name: "eye-right",
          at: [2.1, -1.8, 3.8],
          shape: { kind: "sphere", size: [1.25, 0.9, 0.8] },
          color: EYE,
          surface: "flat",
          outline: false,
          shines: true,
        }),
      ],
    },
  ],
};

function flutter(time: number, perSecond: number): Pose {
  const beat = wave(time, perSecond);
  return addPoses(bothSides("wing-right", { turn: [0, -0.35 - 0.6 * beat, -0.16 * beat] }), {
    head: { turn: [0, 0, 0.08 * wave(time, 1.7)] },
  });
}

function pose({ motion, time, motionTime: t }: FigureInput): FigurePose {
  switch (motion) {
    case "hit": {
      const back = 1 - ease(t / 0.18);
      return {
        parts: addPoses(flutter(time, 9), { figure: { grow: 1 + 0.15 * back } }),
        flash: back,
      };
    }
    case "death": {
      const part = ease(t / 0.5);
      return {
        parts: addPoses(flutter(time, 12), {
          figure: { turn: [0, 0, 8 * t], grow: Math.max(1 + 0.2 * part - 1.2 * part * part, 0) },
        }),
        flash: Math.max(0.7 - 2 * t, 0),
      };
    }
    default:
      return { parts: flutter(time, 7), flash: 0 };
  }
}

export const countBat: Figure = {
  name: "countbat",
  label: "Kleine Fledermaus",
  spec: { root, shine: 0 },
  motions: [
    { name: "fly", label: "Fliegen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.18 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
