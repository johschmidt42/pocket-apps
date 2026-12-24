import type { AntGroup } from "./enemies.ts";
import { mostGuestGrains, type GuestWave } from "./guests.ts";
import { FIRST_ANTS, type Wave } from "./waves.ts";

// The numbers of "Chestnut Rain" ("Kastanienregen"): a hazard level of chapter 9, under a horse chestnut (2026-12-23).
// The wind shakes the tree. After each gust, shades grow on the ground, and husks, chestnuts, acorns and twigs fall. A
// stone knocks a thing aside in the air: it falls on the pests that eat on the ground. What lies there rolls, and the
// player can push it with his stones too. See `sim/chestnuts.ts`. All lengths are in field units, all times in seconds.

/** What falls from the tree. */
export type NutKind = "husk" | "chestnut" | "acorn" | "twig";

/** Where a thing falls: at the place of Seven, near him, at a feast of the pests, somewhere, or at a fixed place. */
export type NutAim = "seven" | "near" | "pests" | "any" | { x: number; y: number };

/** A thing that falls `after` seconds after the start of its gust. */
export type NutFall = { after: number; kind: NutKind; aim: NutAim };

/** A gust of wind at the second `at`. It blows to the right (1) or to the left (-1). `force`: from 1 (light) to 3. */
export type NutGust = { at: number; side: -1 | 1; force: 1 | 2 | 3; falls: readonly NutFall[] };

/** The kinds that eat on the ground. */
export const FEAST_KINDS = ["ant", "fireant", "woodant", "carpenter"] as const;
export type FeastKind = (typeof FEAST_KINDS)[number];

/** A feast at the second `at`: a crowd of pests runs in from the side and eats around the place `x`, `y`. */
export type NutFeast = {
  at: number;
  kind: FeastKind;
  count: number;
  x: number;
  y: number;
  grains: number;
};

export type ChestnutGroup = {
  gusts: readonly NutGust[];
  feasts: readonly NutFeast[];
  guests: readonly GuestWave[];
  goal: number;
};

const fall = (after: number, kind: NutKind, aim: NutAim): NutFall => ({ after, kind, aim });

/** A shower of acorns: they fall one after the other in a band that runs over the field, from `x` on. */
const shower = (after: number, count: number, x: number, y: number, step: number): NutFall[] =>
  Array.from({ length: count }, (_, index) =>
    fall(after + index * 0.13, "acorn", {
      x: x + index * step,
      y: y + (index % 3) * 62 - 62,
    }),
  );

export const CHESTNUT_GUSTS: NutGust[] = [
  // The first gust is calm: single chestnuts over the first feast. The player learns to knock them.
  {
    at: 3,
    side: 1,
    force: 1,
    falls: [
      fall(1.7, "chestnut", { x: -300, y: -60 }),
      fall(2.6, "chestnut", { x: 0, y: -40 }),
      fall(3.6, "chestnut", { x: -390, y: 60 }),
      fall(4.6, "chestnut", "seven"),
    ],
  },
  {
    at: 11,
    side: -1,
    force: 1,
    falls: [
      fall(1.7, "husk", { x: 330, y: -30 }),
      fall(2.7, "chestnut", "seven"),
      fall(3.5, "husk", { x: -120, y: 20 }),
      fall(4.4, "chestnut", "pests"),
      fall(5.2, "chestnut", "seven"),
      fall(5.7, "chestnut", "seven"),
    ],
  },
  {
    at: 20,
    side: 1,
    force: 2,
    falls: [
      ...shower(1.6, 11, -620, -180, 118),
      fall(2.4, "husk", "seven"),
      fall(2.8, "chestnut", "near"),
      fall(3.1, "chestnut", "near"),
      fall(3.6, "chestnut", "any"),
      fall(4.2, "husk", "pests"),
      fall(4.8, "chestnut", "seven"),
      fall(5.1, "chestnut", "near"),
      fall(5.3, "chestnut", "near"),
      fall(5.7, "chestnut", "seven"),
    ],
  },
  {
    at: 29,
    side: -1,
    force: 2,
    falls: [
      fall(1.7, "twig", { x: 160, y: -20 }),
      fall(2.4, "chestnut", "seven"),
      fall(2.6, "chestnut", "near"),
      fall(2.9, "husk", "near"),
      ...shower(3, 11, 620, -250, -118),
      fall(3.6, "husk", "any"),
      fall(4.8, "husk", "seven"),
      fall(5, "chestnut", "near"),
      fall(5.2, "chestnut", "near"),
      fall(5.6, "chestnut", "seven"),
      fall(5.9, "chestnut", "any"),
    ],
  },
  {
    at: 38.5,
    side: 1,
    force: 2,
    falls: [
      fall(1.6, "husk", "seven"),
      fall(1.9, "chestnut", "near"),
      fall(2.2, "chestnut", "near"),
      fall(2.1, "chestnut", "any"),
      fall(2.6, "twig", { x: -250, y: 30 }),
      ...shower(3, 9, -560, -320, 135),
      fall(3.9, "chestnut", "seven"),
      fall(4.7, "husk", "pests"),
      fall(5.2, "husk", "seven"),
      fall(5.4, "chestnut", "near"),
      fall(5.7, "chestnut", "near"),
      fall(6.1, "husk", "seven"),
    ],
  },
  // The last but one: all at once.
  {
    at: 48,
    side: -1,
    force: 3,
    falls: [
      ...shower(1.6, 12, 660, -300, -118),
      fall(2, "husk", "seven"),
      fall(2.3, "chestnut", "near"),
      fall(2.6, "chestnut", "near"),
      fall(2.8, "husk", "near"),
      fall(3, "husk", { x: -340, y: 0 }),
      ...shower(3.4, 12, -660, -120, 118),
      fall(3.8, "chestnut", "seven"),
      fall(4.4, "twig", { x: 60, y: 40 }),
      fall(4.7, "husk", "seven"),
      fall(4.9, "chestnut", "near"),
      fall(5.2, "husk", "near"),
      fall(5.5, "chestnut", "seven"),
      fall(5.9, "chestnut", "any"),
      fall(6.2, "husk", "pests"),
      fall(6.6, "husk", "seven"),
    ],
  },
];

export const CHESTNUT_FEASTS: NutFeast[] = [
  { at: 0.4, kind: "ant", count: 16, x: -360, y: 200, grains: 3 },
  { at: 5.5, kind: "ant", count: 16, x: 340, y: 215, grains: 3 },
  { at: 12, kind: "fireant", count: 18, x: -60, y: 235, grains: 4 },
  { at: 20, kind: "ant", count: 20, x: -430, y: 170, grains: 3 },
  { at: 22, kind: "carpenter", count: 9, x: 400, y: 240, grains: 3 },
  { at: 30, kind: "woodant", count: 10, x: -300, y: 245, grains: 4 },
  { at: 33, kind: "fireant", count: 18, x: 280, y: 190, grains: 4 },
  { at: 40, kind: "ant", count: 24, x: 0, y: 215, grains: 4 },
  { at: 47, kind: "carpenter", count: 10, x: -420, y: 230, grains: 3 },
  { at: 48, kind: "fireant", count: 20, x: 400, y: 200, grains: 4 },
];

const flight = (columns: number, rows: number, more: Partial<AntGroup>): AntGroup => ({
  ...FIRST_ANTS,
  columns,
  rows,
  ...more,
});

/** Two flights come over the feasts: the player has something to shoot at in the air too. */
export const CHESTNUT_GUESTS: GuestWave[] = [
  {
    at: 15,
    wave: { hoverflies: flight(6, 2, { entry: "swoop", motion: "orbit" }) } satisfies Wave,
    grains: 2,
  },
  {
    at: 35,
    wave: { hoverflies: flight(8, 2, { entry: "sides", motion: "sweep" }) } satisfies Wave,
    grains: 3,
  },
];

/** The last crowds: they smell the giant husk when it is half open, and come to it. Its three chestnuts bowl them over. */
export const GIANT_FEASTS: NutFeast[] = [
  { at: 0, kind: "ant", count: 20, x: -330, y: 170, grains: 4 },
  { at: 0, kind: "ant", count: 20, x: 330, y: 170, grains: 4 },
];

export const CHESTNUTS = {
  /**
   * The things in the air. `fall`: the seconds from the first shade to the ground. `hitPoints`: with none left, it
   * bursts in the air. `mass`: how much a stone moves it. `splash`: on the ground, it hits all in this circle with
   * `damage`.
   */
  nuts: {
    husk: { radius: 56, fall: 2.2, hitPoints: 95, mass: 2.6, splash: 104, damage: 230 },
    chestnut: { radius: 31, fall: 1.8, hitPoints: 405, mass: 1, splash: 66, damage: 190 },
    acorn: { radius: 16, fall: 1.25, hitPoints: 3, mass: 0.6, splash: 36, damage: 60 },
    twig: { radius: 27, fall: 2.7, hitPoints: 145, mass: 2.2, splash: 40, damage: 200 },
  },
  /** A twig reaches this far to both sides of its middle. */
  twigHalf: 165,
  /**
   * A stone gives a thing this speed, for a stone with the damage of the plain barrel at the fire power 1 and a mass of 1. A
   * strong stone gives a little more (its damage to the power `pushPower`). It also throws the thing up again by `lift`.
   */
  push: 205,
  pushPower: 0.3,
  lift: 0.075,
  /** No thing flies faster, and it goes no higher than this again. */
  fastest: 880,
  highest: 0.82,
  /** The gust blows the things in the air to its side with this acceleration, times its force. */
  drift: 26,
  /** On the screen, a thing in the air is this far over its shade, and this much larger. */
  rise: { x: -30, y: 86, size: 0.75 },

  /** A husk that bursts in the air throws its spines: each one hurts the first enemy that it meets. */
  spines: { count: 14, speed: 760, seconds: 0.5, damage: 90, radius: 10 },

  /** A chestnut on the ground. It rolls, slower and slower. A stone pushes it, and it bowls the pests over. */
  ball: {
    radius: 28,
    friction: 95,
    push: 250,
    fastest: 1000,
    /** A stone beside its middle pushes it to the other side: this many radians at its edge. */
    spin: 0.75,
    /** From this speed on, it hits the pests, and from the second one on it hits Seven too. */
    bowls: 120,
    hurts: 190,
    damage: 210,
    /** It keeps this part of its speed at a hit on a pest, and at the edges. */
    keep: 0.95,
    bounce: 0.8,
    /** A chestnut that lies still rots away after this time. */
    rests: 9,
    most: 9,
  },
  /** The speed of the chestnut that springs out of a husk, and of one that falls to the ground by itself. */
  springs: 330,
  hops: 150,

  /** The pests at a feast: they run in circles around the food, and half of them see the shade of a thing in time. */
  feast: {
    ring: 46,
    ringGap: 40,
    inRing: 8,
    walk: 170,
    flee: 330,
    turn: 0.3,
    /** They run from a shade that is nearer than its circle and this. */
    fear: 60,
    scared: 0.7,
    /** After this time they are full: one after the other in `leaves` seconds, they run out of the field at the bottom. */
    eats: 11,
    leaves: 5,
    runs: 330,
  },

  /** A gust blows the leaves for this time before its first thing falls. */
  gustSeconds: 2.6,

  /**
   * The last gust: the giant husk falls. Its shade grows for `fall` seconds. Its spines stand up (`warn`), then it
   * shoots a ring of them each `each` seconds. Cracked, it throws three large chestnuts, which roll for `spree` seconds
   * without getting slower.
   */
  giant: {
    at: 59,
    fall: 3.6,
    x: 0,
    y: 120,
    radius: 122,
    splash: 215,
    hitPoints: 1650,
    each: 1.7,
    warn: 0.75,
    ring: 18,
    ringSpeed: 290,
    ringRadius: 9,
    /** With each ring, these things come off the tree: his fall shook it. */
    shakes: [
      { after: 0.1, kind: "acorn", aim: "near" },
      { after: 0.4, kind: "chestnut", aim: "seven" },
      { after: 0.7, kind: "acorn", aim: "near" },
      { after: 0.9, kind: "chestnut", aim: "near" },
      { after: 1.2, kind: "acorn", aim: "near" },
    ] satisfies NutFall[],
    /** The last crowds come when so much of it is broken. */
    smells: 0.5,
    feasts: GIANT_FEASTS,
    balls: 3,
    ballRadius: 44,
    ballSpeed: 760,
    spree: 5,
  },

  gusts: CHESTNUT_GUSTS,
  feasts: CHESTNUT_FEASTS,
  guests: CHESTNUT_GUESTS,
  /** The nuts must hit this many pests: then the tree gives a shower of pollen. */
  goal: 60,
  pollen: { goal: 14, giant: 12 },
  /** So many pests under one nut are a hit to celebrate. */
  strike: 5,
  /** The clock of the level runs this many times faster while no pest and no nut is there. */
  emptyClock: 3,
  endSeconds: 3,
  hintSeconds: 8,
  noteSeconds: 3.2,
} as const;

/** All pollen of the level: two times the share of each pest (a nut hits it), the goal, and the giant. */
export const CHESTNUTS_POLLEN =
  [...CHESTNUT_FEASTS, ...GIANT_FEASTS].reduce((sum, { grains }) => sum + grains * 2, 0) +
  mostGuestGrains(CHESTNUT_GUESTS) +
  CHESTNUTS.pollen.goal +
  CHESTNUTS.pollen.giant;
