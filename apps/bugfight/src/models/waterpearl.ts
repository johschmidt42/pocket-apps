import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { ease, keys, wave } from "./pose.ts";

// The water pearl, for the gallery. In the game, `render/pearl-view.ts` draws it itself, with its light and its trail. A
// drop on a leaf of the lotus is nearly a ball: the sky shines at its top left, and it collects the light at the other side.

const WATER = "#3f93d6";
const DEEP = "#1f5ba6";
const LIGHT = "#a9ecff";
const GLINT = "#ffffff";

const root: Part = {
  name: "body",
  parts: [
    {
      name: "drop",
      shape: { kind: "sphere", size: [26, 25, 22] },
      color: WATER,
      shine: 1,
      parts: [
        {
          name: "deep",
          at: [-5, 5, 4],
          shape: { kind: "sphere", size: [19, 18, 18.6] },
          color: DEEP,
          outline: false,
        },
        {
          name: "light",
          at: [8, -9, 12],
          turn: [0, 0, 0.7],
          shape: { kind: "sphere", size: [10, 6, 7] },
          color: LIGHT,
          surface: "flat",
          outline: false,
        },
        {
          name: "glint",
          at: [-9, 10, 19],
          turn: [0, 0, 0.7],
          shape: { kind: "sphere", size: [6.4, 4, 2.4] },
          color: GLINT,
          surface: "flat",
          outline: false,
        },
      ],
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const wobble = wave(input.time, 1.1) * 0.04;
  switch (input.motion) {
    case "hit": {
      const dent = (1 - ease(t / 0.4)) * Math.cos(t * 28) * 0.28;
      return { parts: { drop: { grow: [1 + dent, 1 - dent, 1] } }, flash: 0 };
    }
    case "death": {
      const size = keys(
        [
          [0, 1],
          [0.07, 1.3],
          [0.13, 0],
        ],
        t,
      );
      return { parts: { body: { grow: size } }, flash: 1 - ease(t / 0.12) };
    }
    default:
      return { parts: { drop: { grow: [1 + wobble, 1 - wobble, 1] } }, flash: 0 };
  }
}

export const waterPearl: Figure = {
  name: "pearl",
  label: "Wasserperle",
  spec: { root },
  motions: [
    { name: "roll", label: "Wackeln", seconds: null },
    { name: "hit", label: "Abprallen", seconds: 0.4 },
    { name: "death", label: "Zerplatzen", seconds: 0.5 },
  ],
  pose,
};
