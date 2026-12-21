import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, ease, keys, type Pose } from "./pose.ts";
import { LEAF_DEAD, leafBlade } from "./walkingleaf.ts";

// A fallen leaf of the orchids, among which the Walking Leaf hides: the same blade as her abdomen (`leafBlade()`), with
// its veins and its dry spots, and at its base a thick part, a short stalk and two narrow scales, where she has her
// thorax, her head and her front legs. Its base
// points along +y, as her head does: the view turns it with its sway (`seenFromAbove`). Its look (`earth`) moves its dry
// spots, so that two leaves are not the same. Each stone tears a hole into it (`wear`).

/** The leaf is this much larger than its parts in this file: as large as her abdomen. */
const SIZE = 2.6;
const STALK = "#6f7f3a";
/** As her thorax and her legs (`models/walkingleaf.ts`). */
const BASE = "#7a9c46";
const SCALE = "#6c8a3c";
const HOLE = "#3e2c16";
const HOLE_RIM = "#a37f48";

/** A hole that a stone tore: a dark spot with a pale torn rim. */
function hole(index: number, at: [number, number]): Part {
  return {
    name: `hole-${String(index)}`,
    at: [at[0], at[1], 1.8],
    shape: { kind: "sphere", size: [3.4, 3, 0.3] },
    color: HOLE_RIM,
    surface: "flat",
    outline: false,
    parts: [
      {
        name: `hole-${String(index)}-dark`,
        at: [0, 0, 0.2],
        shape: { kind: "sphere", size: [2.4, 2.1, 0.3] },
        color: HOLE,
        surface: "flat",
        outline: false,
      },
    ],
  };
}

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        {
          name: "blade-joint",
          at: [0, 26, 0],
          turn: [0, 0, -Math.PI / 2],
          parts: [leafBlade("leaf", 1)],
        },
        // The base of the leaf, a short stalk and two narrow scales: from above they look as her thorax, her tucked
        // head and her folded front legs.
        {
          name: "base",
          at: [0, 28, 0.8],
          shape: { kind: "sphere", size: [5.6, 6.2, 2.2] },
          color: BASE,
          shine: 0.2,
          parts: [
            {
              name: "base-top",
              at: [0, 6.5, 0.2],
              shape: { kind: "sphere", size: [4, 3.8, 2] },
              color: BASE,
              shine: 0.2,
            },
          ],
        },
        {
          name: "stalk",
          at: [0, 40, 0.6],
          shape: { kind: "capsule", radius: 1.4, length: 8 },
          color: STALK,
          shine: 0,
          parts: [
            {
              name: "stalk-end",
              at: [0, 4.6, 0.2],
              shape: { kind: "sphere", size: [1.8, 1.8, 1.4] },
              color: LEAF_DEAD,
              outline: false,
            },
          ],
        },
        ...[1, -1].map((side): Part => ({
          name: `scale-${side > 0 ? "right" : "left"}`,
          at: [side * 3.2, 31, 0.2],
          turn: [0, 0, Math.PI / 2 + side * -0.12],
          shape: { kind: "leaf", length: 15, width: 3.4, fold: 0.1, curl: 0, bites: [] },
          color: SCALE,
          shine: 0,
        })),
        hole(0, [8, 6]),
        hole(1, [-6, -10]),
        hole(2, [4, -22]),
      ],
    },
  ],
};

/** The holes of its wear: one more at each third of its hit points that it lost. */
function holes(wear: number): Pose {
  return Object.fromEntries(
    [0, 1, 2].map((index) => [`hole-${String(index)}`, { grow: wear > index / 3 ? 1 : 0 }]),
  );
}

/** Its look: its dry spots at other places, and a little turned. */
function looks(earth: number): Pose {
  const shift = (earth % 5) - 2;
  return {
    "leaf-dry-0": { move: [shift * 3, 0, 0], grow: 0.8 + (earth % 3) * 0.2 },
    "leaf-dry-1": { move: [-shift * 2, (earth % 2) * -3, 0], grow: 1.2 - (earth % 4) * 0.15 },
    "leaf-dry-tip": { grow: 0.8 + (earth % 2) * 0.4 },
  };
}

function pose(input: FigureInput): FigurePose {
  const base = addPoses(holes(input.wear ?? 0), looks(input.earth ?? 0), {
    figure: { grow: SIZE },
  });
  const t = input.motionTime;
  switch (input.motion) {
    case "hit": {
      const shake = 1 - ease(t / 0.25);
      return {
        parts: addPoses(base, { body: { turn: [0.15 * shake, 0, 0.05 * shake] } }),
        flash: 0.4 * shake,
      };
    }
    case "death": {
      // It tears: it spreads for a moment and is gone.
      const wide = keys(
        [
          [0, 1],
          [0.08, 1.25],
          [0.25, 0],
        ],
        t,
      );
      return { parts: addPoses(base, { body: { grow: [wide, 1, 1] } }), flash: 0 };
    }
    default:
      return { parts: base, flash: 0 };
  }
}

export const fallenLeaf: Figure = {
  name: "fallenleaf",
  label: "Welkes Blatt",
  spec: { root, shine: 0 },
  motions: [
    { name: "rest", label: "Ruhe", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
