import { flight, flyRoot, onItsBack, type FlyLook } from "./fly.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, ease } from "./pose.ts";

// The fruit fly, alone and large: the gallery and the setup show it. In the game, a fruit fly is tiny, and there are many:
// `render/fruitflies-view.ts` draws a whole cloud as small painted pictures in the same colors. Its marks: a honey
// brown body, large bright red eyes, and dark bands on its back part.

export const FRUIT_FLY_COLORS = {
  body: "#d88f3c",
  back: "#f0bd62",
  band: "#6b3518",
  head: "#d98a3a",
  eye: "#e5231b",
  leg: "#8a5526",
  wing: "#f3efe2",
  vein: "#b39a72",
};

function bands(): Part[] {
  return [0, 1, 2].map((row) => ({
    name: `band-${String(row)}`,
    at: [0, -5.5 - row * 4.6, 0],
    shape: {
      kind: "sphere",
      size: [8.3 - row * 0.9 - row * row * 0.35, 1.25, 7.1 - row * 0.8 - row * row * 0.3],
    },
    color: FRUIT_FLY_COLORS.band,
    outline: false,
  }));
}

const LOOK: FlyLook = {
  thorax: FRUIT_FLY_COLORS.body,
  stripe: "#b8702a",
  abdomen: FRUIT_FLY_COLORS.back,
  head: FRUIT_FLY_COLORS.head,
  eye: FRUIT_FLY_COLORS.eye,
  leg: FRUIT_FLY_COLORS.leg,
  wing: FRUIT_FLY_COLORS.wing,
  vein: FRUIT_FLY_COLORS.vein,
  belly: "#f7d79a",
  thoraxSize: [9, 9, 7],
  abdomenSize: [8, 11.5, 6.8],
  legWidth: 0.9,
  marks: bands(),
};

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(flight(time), {
          torso: { turn: [0, 0, 0.6 * squash], grow: [1 + 0.25 * squash, 1 - 0.2 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death":
      return {
        parts: addPoses(onItsBack(t, 0.5), { torso: { turn: [0, 0, t * 14] } }),
        flash: 1 - ease(t / 0.15),
      };
    default:
      return { parts: flight(time), flash: 0 };
  }
}

export const fruitfly: Figure = {
  name: "fruitfly",
  label: "Fruchtfliege",
  spec: { root: flyRoot(LOOK) },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
