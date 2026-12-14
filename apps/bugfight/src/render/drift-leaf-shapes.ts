import type { DRIFT_LEAVES } from "../content/ambush.ts";
import type { Point } from "./paint-shapes.ts";

/**
 * The outlines of the dead leaves on the pond, as points. A leaf lies along y: its stalk is at +y (down on the canvas), its
 * tip at -y. The lengths are field units. `drift-leaf-painter.ts` paints them.
 */

export type DriftLeafName = (typeof DRIFT_LEAVES)[number];

/** A leaf: its length from the foot to the tip, its half width, the pairs of its side veins, and its holes. */
export type DriftLeafShape = {
  length: number;
  half: number;
  /** The half width at the place `part` (0 at the foot, 1 at the tip), from 0 to 1. */
  width: (part: number) => number;
  /** The line of the middle bends to the side this far. */
  bend: number;
  veins: number;
  /** The angle between a side vein and the middle one, in radians. */
  veinAngle: number;
  /** The holes of the rot: their place along the leaf and to its side (-1 to 1), and their radius. */
  holes: readonly { part: number; side: number; radius: number }[];
};

/** Alder: round, widest over its middle, with fine teeth and a notch in place of a tip. */
const alder = (part: number) => {
  const round = Math.sin(Math.PI * Math.min(part ** 0.8, 1)) ** 0.55;
  const notch = part > 0.93 ? 1 - (part - 0.93) * 3 : 1;
  return round * notch * (0.97 + 0.035 * Math.cos(part * Math.PI * 2 * 11));
};

/** Willow: a narrow blade with a long tip. */
const willow = (part: number) => Math.sin(Math.PI * part ** 0.85) ** 0.9;

/** Oak: round lobes with deep bays, widest near its tip. */
const oak = (part: number) => {
  const body = Math.sin(Math.PI * Math.min(part ** 1.25, 1)) ** 0.5 * (0.62 + 0.38 * part);
  return body * (0.8 + 0.24 * Math.cos(part * Math.PI * 2 * 3.5 + 0.5));
};

export const DRIFT_LEAF_SHAPES: Record<DriftLeafName, DriftLeafShape> = {
  alder: { length: 60, half: 25, width: alder, bend: 2, veins: 6, veinAngle: 0.85, holes: [] },
  willow: { length: 80, half: 11, width: willow, bend: 9, veins: 9, veinAngle: 0.6, holes: [] },
  oak: { length: 72, half: 27, width: oak, bend: -4, veins: 4, veinAngle: 0.8, holes: [] },
  "rotten-alder": {
    length: 58,
    half: 25,
    width: alder,
    bend: -3,
    veins: 6,
    veinAngle: 0.85,
    holes: [
      { part: 0.58, side: 0.5, radius: 6.5 },
      { part: 0.34, side: -0.48, radius: 4.6 },
      { part: 0.76, side: -0.36, radius: 3.4 },
      { part: 0.74, side: 0.98, radius: 6 },
    ],
  },
  "rotten-oak": {
    length: 70,
    half: 26,
    width: oak,
    bend: 5,
    veins: 4,
    veinAngle: 0.8,
    holes: [
      { part: 0.66, side: -0.46, radius: 5.8 },
      { part: 0.42, side: 0.42, radius: 4.2 },
      { part: 0.84, side: 0.4, radius: 3.6 },
    ],
  },
};

/** The length of the stalk, for all leaves: about as long as the breathing tube of a water scorpion. */
export const STALK = 22;

/** The place of `part` on the middle line of a leaf, moved `side` half widths to the side. (0, 0) is the middle of the leaf. */
export function onLeaf(shape: DriftLeafShape, part: number, side: number): Point {
  return {
    x: Math.sin(part * Math.PI) * shape.bend + side * shape.half * shape.width(part),
    y: shape.length * (0.5 - part),
  };
}

const STEPS = 64;

/** The outline of a leaf: up its right side, and down its left side. */
export function leafOutline(shape: DriftLeafShape): Point[] {
  const parts = Array.from({ length: STEPS + 1 }, (_, step) => step / STEPS);
  return [
    ...parts.map((part) => onLeaf(shape, part, 1)),
    ...parts.toReversed().map((part) => onLeaf(shape, part, -1)),
  ];
}

/** The side veins of a leaf: each one from the middle line to near the edge. */
export function leafRibs(shape: DriftLeafShape): { from: Point; to: Point }[] {
  return Array.from({ length: shape.veins }, (_, index) => {
    const part = 0.12 + (0.68 * index) / Math.max(shape.veins - 1, 1);
    const end = Math.min(part + (shape.half * Math.cos(shape.veinAngle)) / shape.length, 0.96);
    return [1, -1].map((side) => ({
      from: onLeaf(shape, part, 0),
      to: onLeaf(shape, end, side * 0.82),
    }));
  }).flat();
}
