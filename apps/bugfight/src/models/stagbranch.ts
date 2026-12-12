import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { ease, keys } from "./pose.ts";

// A piece of the bark of the old oak that the stag beetle throws (`stagbeetle.ts`): a thick, crooked piece with dark
// cracks, a stub of a twig, a little moss and pale broken ends. It lies along y: the view turns it with its spin. A rim
// in the pink of the enemy shots shows that it hurts. See `STAG_BRANCH`.

const BARK = "#7a5b45";
const CRACK = "#3c2a20";
const LIGHT = "#b08d69";
const WOOD = "#f0d7b0";
const WOOD_RING = "#c9a27a";
const MOSS = "#7d9a45";
const RIM = "#ff2e88";

/** A dark crack along the bark. */
function crack(index: number, x: number, y: number, turn: number, length: number): Part {
  return {
    name: `crack-${String(index)}`,
    at: [x, y, 15.5 - Math.abs(x) * 0.35],
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 1.7, length },
    color: CRACK,
    outline: false,
  };
}

/** One broken end of the piece: pale wood with a ring. */
function end(side: 1 | -1): Part {
  const name = side === 1 ? "top" : "bottom";
  return {
    name: `end-${name}`,
    at: [side * 2, side * 50, 0],
    shape: { kind: "sphere", size: [14.5, 9, 14] },
    color: WOOD,
    shine: 0,
    parts: [
      {
        name: `end-ring-${name}`,
        at: [0, side * 3.4, 4],
        shape: { kind: "sphere", size: [8.5, 4.6, 9] },
        color: WOOD_RING,
        outline: false,
      },
    ],
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      // The pink rim under it: it hurts.
      name: "rim",
      at: [0, 0, -14],
      shape: { kind: "capsule", radius: 25, length: 72 },
      color: RIM,
      surface: "flat",
      outline: false,
      flash: false,
    },
    end(1),
    end(-1),
    {
      name: "bark",
      shape: { kind: "capsule", radius: 17.5, length: 64 },
      color: BARK,
      shine: 0,
      parts: [
        crack(0, -7, 14, 0.08, 34),
        crack(1, 5, -10, -0.1, 42),
        crack(2, -10, -24, 0.12, 20),
        crack(3, 9, 26, -0.14, 18),
        ...pair({
          name: "light-right",
          at: [1, 3, 17.2],
          turn: [0, 0, 0.06],
          shape: { kind: "capsule", radius: 1.4, length: 24 },
          color: LIGHT,
          outline: false,
        }),
        {
          name: "moss",
          at: [-10, 2, 10],
          shape: { kind: "sphere", size: [7, 13, 5] },
          color: MOSS,
          shine: 0,
          outline: false,
        },
        {
          name: "stub",
          at: [13, 12, 4],
          turn: [0, 0, -0.9],
          shape: { kind: "capsule", radius: 6, length: 13 },
          shapeAt: [0, 7, 0],
          color: BARK,
          shine: 0,
          parts: [
            {
              name: "stub-end",
              at: [0, 18, 0],
              shape: { kind: "sphere", size: [5.6, 3.2, 5.6] },
              color: WOOD,
              shine: 0,
              outline: false,
            },
          ],
        },
      ],
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "hit": {
      const squash = 1 - ease(t / 0.2);
      return {
        parts: { body: { grow: [1 + 0.12 * squash, 1 - 0.08 * squash, 1] } },
        flash: squash,
      };
    }
    case "death": {
      // It breaks: it spreads for a moment and is gone. Its splinters fly (`effects.ts`).
      const wide = keys(
        [
          [0, 1],
          [0.07, 1.25],
          [0.16, 0],
        ],
        t,
      );
      return { parts: { body: { grow: [wide, wide, 1] } }, flash: 1 - ease(t / 0.12) };
    }
    default:
      return { parts: {}, flash: 0 };
  }
}

export const stagBranch: Figure = {
  name: "stagbranch",
  label: "Rindenstück",
  spec: { root },
  motions: [
    { name: "fly", label: "Flug", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
