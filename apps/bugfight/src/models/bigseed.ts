import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, ease, keys, type Pose } from "./pose.ts";

// A big seed that the seed cracker tosses: a golden grain with a dark crease along it and a shine. The player sees it
// from above: the view turns it with its spin (`seenFromAbove` in `render/enemy-looks.ts`).

const GRAIN = "#d9a955";
const GRAIN_DARK = "#b07c34";
const CREASE = "#7a4c1c";
const SHINE = "#fff1c8";

const root: Part = {
  name: "body",
  parts: [
    {
      name: "seed",
      shape: { kind: "sphere", size: [19, 29, 16] },
      color: GRAIN,
      shine: 0.6,
      parts: [
        {
          // The germ at its end: a darker spot.
          name: "germ",
          at: [0, -22, 9],
          shape: { kind: "sphere", size: [7, 6, 3] },
          color: GRAIN_DARK,
          outline: false,
        },
        {
          name: "crease",
          at: [0, 2, 15],
          shape: { kind: "capsule", radius: 1.6, length: 40 },
          color: CREASE,
          outline: false,
        },
        {
          name: "shine",
          at: [-8, 9, 13],
          turn: [0, 0, 0.3],
          shape: { kind: "sphere", size: [3, 8, 1.5] },
          color: SHINE,
          surface: "flat",
          outline: false,
        },
      ],
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: { body: { grow: [1 + 0.15 * squash, 1 - 0.12 * squash, 1] } },
        flash: squash,
      };
    }
    case "death": {
      // It cracks: it splits wide for a moment and is gone.
      const wide = keys(
        [
          [0, 1],
          [0.08, 1.4],
          [0.2, 0],
        ],
        t,
      );
      const parts: Pose = addPoses({ body: { grow: [wide, 1 - 0.3 * (1 - wide), 1] } });
      return { parts, flash: 1 - ease(t / 0.15) };
    }
    default:
      return { parts: {}, flash: 0 };
  }
}

export const bigSeed: Figure = {
  name: "bigseed",
  label: "Großer Samen",
  spec: { root },
  motions: [
    { name: "fly", label: "Flug", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
