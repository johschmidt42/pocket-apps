import { ant, DARK_RUST, LEG, RUST } from "./ant.ts";
import {
  recolorParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses } from "./pose.ts";

// A carrier of the queen of the ants: the flying ant of the waves in pale sand, a little bigger, in armor of steel
// gray: bands around its back part, a plate on its chest and a helmet. The user wanted special carriers with armor that
// are hard to kill. Four of them carry her seat, the cap of an acorn. Their color is not the dark red of her soldiers:
// the player sees that they belong to her seat.

/** The colors of the flying ant, and the color of the carrier for each of them. */
const COLORS: Record<string, string> = {
  [RUST]: "#c99a62",
  [DARK_RUST]: "#a0703f",
  [LEG]: "#5a3a20",
};

export const STEEL = "#7d8894";
export const STEEL_DARK = "#545d68";

/** A carrier is this much bigger than a flying ant of the waves. */
const SIZE = 1.1;

/** When the queen aims and rams, the wings beat this much faster. */
const RUSH = 1.8;

/** The back part of the flying ant: its size and the middle of its shape, under its joint. */
const GASTER = { wide: 9, high: 11.5, deep: 9, middle: -10.5, front: 1.5 };

/** A band of armor around the back part, at this height under its joint. Its width follows the round back part. */
function band(index: number, y: number): Part {
  const part = (y - GASTER.middle) / GASTER.high;
  const round = Math.sqrt(Math.max(1 - part * part, 0));
  return {
    name: `band-${String(index + 1)}`,
    at: [0, y, GASTER.front],
    shape: { kind: "sphere", size: [GASTER.wide * round + 0.7, 2.6, GASTER.deep * round + 0.7] },
    color: STEEL_DARK,
  };
}

/** The armor of each part: bands on the back part, a plate on the chest, a helmet on the head. */
const ARMOR: Record<string, Part[]> = {
  gaster: [band(0, -4), band(1, -10), band(2, -16)],
  thorax: [
    {
      name: "chest-plate",
      at: [0, 1.5, 0.6],
      shape: { kind: "sphere", size: [7.6, 5.4, 7] },
      color: STEEL,
    },
  ],
  head: [
    {
      name: "helmet",
      at: [0, 13.5, 3],
      // A half ball lies on the side of +x. The turn puts its dome up, over the top of the head.
      shape: { kind: "half", size: [7.2, 12.8, 10.8] },
      shapeTurn: [0, 0, Math.PI / 2],
      color: STEEL,
    },
  ],
};

/** A copy of a part with its armor. */
function armored(part: Part): Part {
  const parts = [...(part.parts ?? []).map(armored), ...(ARMOR[part.name] ?? [])];
  return parts.length === 0 ? part : { ...part, parts };
}

/** The flying ant in pale sand with its armor: the carrier of the queen and the guard ant of the waves (`guard.ts`). */
export const ARMORED_ANT: Part = armored(recolorParts(ant.spec.root, COLORS));

const root: Part = { name: "figure", parts: [ARMORED_ANT] };

/** The motions of the flying ant, a little bigger. "rush" is its hover with faster wings. */
function pose(input: FigureInput): FigurePose {
  const rush = input.motion === "rush";
  const base = ant.pose(rush ? { ...input, motion: "hover", time: input.time * RUSH } : input);
  return { ...base, parts: addPoses(base.parts, { figure: { grow: SIZE } }) };
}

export const bearer: Figure = {
  name: "bearer",
  label: "Trägerameise",
  spec: { root },
  motions: [...ant.motions, { name: "rush", label: "Eilen", seconds: null }],
  pose,
};
