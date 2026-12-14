import type { LampPlan } from "./lamps.ts";

// The numbers of the coal chute ("The Coal Chute"): the second hazard level of chapter 5, in the coal cellar (2026-12-14,
// after the old game "Asteroids"). The coal merchant tips five loads of coal through a hatch. The lumps roll over the
// floor. A shot lump breaks: a big one into three, a middle one into two, a small one into dust. The real thing: coal is a
// forest of 300 million years ago. In its lumps there are prints of ferns, of a millipede as long as a car (Arthropleura)
// and of a dragonfly as large as a gull (Meganeura). See `sim/coal.ts`. All lengths are in field units, all times in
// seconds.

/**
 * What a lump is made of:
 * - "coal": it breaks into smaller lumps.
 * - "briquette": pressed coal that glows. A stone makes it burst, and its burst breaks the coal around it. After its
 *   `fuse`, it bursts by itself: then its embers fly at Seven too.
 * - "anthracite": the hardest coal. A stone glances off and pushes it, and it smashes the coal that it hits.
 * - "pyrite": coal with veins of fool's gold. It breaks into a star of sparks: they fly as stones of Seven.
 * - "rock": a block of stone that came with the coal. Nothing breaks it: it is a shelter.
 * - "boot": the boot that the coal merchant lost. There is help in it.
 */
export const COAL_STUFFS = ["coal", "briquette", "anthracite", "pyrite", "rock", "boot"] as const;
export type CoalStuff = (typeof COAL_STUFFS)[number];

/** The sizes of a lump of coal. The block is the giant one of the last load. */
export const LUMP_SIZES = ["small", "middle", "big", "block"] as const;
export type LumpSize = (typeof LUMP_SIZES)[number];

/** The prints in the coal. Seven wakes the creature when he catches its slab. */
export const FOSSILS = ["fern", "millipede", "dragonfly"] as const;
export type FossilName = (typeof FOSSILS)[number];

/** The place of a chute: the edge of the field, and its place on this edge (x at the top, y at a side). */
export type Chute = { side: "top" | "left" | "right"; at: number; wide: number };

/**
 * A lump comes down a chute `at` seconds after its load began. `aside`: how far beside the middle of the chute, from -1 to
 * 1. `turn`: its way in degrees, off the straight way out of the chute (positive: to the left as it looks into the field).
 * `aims`: it rolls at the place of Seven.
 */
export type LumpStart = {
  at: number;
  chute: number;
  stuff: CoalStuff;
  size: LumpSize;
  aside?: number;
  turn?: number;
  aims?: true;
  fossil?: FossilName;
};

/** A load: its chutes, its lumps in the order of their times, and the longest time until the next load comes. */
export type CoalLoad = {
  chutes: readonly Chute[];
  lumps: readonly LumpStart[];
  most: number;
  /** So many lumps can roll past Seven before the bonus of the load gets smaller. */
  spare?: number;
};

export type CoalGroup = { loads: readonly CoalLoad[] };

/** What a lump is like. `speed`: it rolls about this fast. */
export type LumpBody = { radius: number; hitPoints: number; speed: number };

/** A row of lumps, one each `gap` seconds. Their ways and their places in the chute come from the two lists, in turn. */
function row(
  at: number,
  gap: number,
  count: number,
  lump: Omit<LumpStart, "at" | "turn" | "aside">,
  turns: readonly number[],
  asides: readonly number[] = [0],
): LumpStart[] {
  return Array.from({ length: count }, (_, index) => ({
    ...lump,
    at: at + index * gap,
    turn: turns[index % turns.length] ?? 0,
    aside: asides[index % asides.length] ?? 0,
  }));
}

const coal = (size: LumpSize, chute = 0) => ({ chute, stuff: "coal", size }) as const;
const TOP = { side: "top", wide: 120 } as const;
/** The first lump comes this long after the first rattle of its chute. */
const WARN = 1.5;

/** The five loads. Each one has its own idea. */
const LOADS: readonly CoalLoad[] = [
  // The lesson: three big lumps, one after the other. The last one has the print of a fern.
  {
    chutes: [{ ...TOP, at: -180 }],
    most: 16,
    lumps: [
      { at: WARN, ...coal("big"), aims: true },
      { at: 4, ...coal("big"), turn: -16 },
      { at: 5.4, ...coal("middle"), turn: 32 },
      { at: 6.2, ...coal("middle"), aims: true },
      { at: 7.2, ...coal("big"), turn: 24, fossil: "fern" },
      { at: 8.6, ...coal("middle"), aims: true },
    ],
  },
  // The stream from the left: middle lumps in a row, with two briquettes in it. Whoever waits for the briquette clears the row.
  {
    chutes: [{ side: "left", at: 140, wide: 130 }],
    most: 16,
    lumps: [
      ...row(WARN, 0.62, 5, coal("middle"), [-6, -24, 4, -14, -32], [0, 0.6, -0.5]),
      { at: 3.2, chute: 0, stuff: "briquette", size: "middle", turn: -12 },
      { at: 4.2, ...coal("middle"), aims: true },
      { at: 5, ...coal("big"), turn: -18 },
      { at: 5.6, ...coal("big"), aims: true },
      { at: 6.6, chute: 0, stuff: "anthracite", size: "middle", turn: -8 },
      ...row(7.3, 0.5, 6, coal("middle"), [-4, -28, -14, 2, -36], [0.4, -0.6, 0]),
      { at: 8.4, chute: 0, stuff: "briquette", size: "middle", turn: -20 },
      ...row(8.9, 0.7, 3, { ...coal("middle"), aims: true }, [0], [0.5, -0.5, 0]),
    ],
  },
  // The rain of small pieces. A big calm rock goes first: under it, Seven is safe.
  {
    chutes: [
      { ...TOP, at: 0, wide: 190 },
      { ...TOP, at: -520, wide: 250 },
      { ...TOP, at: 520, wide: 250 },
    ],
    most: 17.5,
    spare: 24,
    lumps: [
      { at: WARN, chute: 0, stuff: "rock", size: "block" },
      ...row(3, 0.3, 23, coal("small", 1), [4, 26, -10, 34, 14], [-0.9, 0.7, -0.2, 0.95, 0.3]),
      ...row(
        3.1,
        0.3,
        23,
        coal("small", 2),
        [-4, -26, 10, -34, -14],
        [0.9, -0.7, 0.2, -0.95, -0.3],
      ),
      ...row(4.4, 1.2, 5, { ...coal("middle", 1), aims: true }, [0], [0.2, -0.5]),
      ...row(5, 1.2, 5, { ...coal("middle", 2), aims: true }, [0], [-0.2, 0.5]),
      { at: 7, chute: 1, stuff: "pyrite", size: "middle", turn: 22 },
      { at: 7.9, chute: 2, stuff: "pyrite", size: "middle", turn: -22 },
    ],
  },
  // From both sides at the same time: the lumps meet in the middle.
  {
    chutes: [
      { side: "left", at: 220, wide: 130 },
      { side: "right", at: 0, wide: 130 },
    ],
    most: 18,
    lumps: [
      { at: WARN, ...coal("big", 0), turn: -4 },
      { at: WARN, ...coal("big", 1), turn: 4 },
      { at: 2.6, ...coal("middle", 0), aims: true },
      { at: 3, chute: 0, stuff: "anthracite", size: "middle", turn: -12 },
      { at: 3.6, ...coal("big", 1), turn: 10, fossil: "millipede" },
      { at: 4.4, ...coal("middle", 0), aims: true },
      { at: 5, chute: 1, stuff: "pyrite", size: "middle", turn: 14 },
      { at: 5.6, chute: 0, stuff: "briquette", size: "middle", turn: -10 },
      { at: 6.2, ...coal("middle", 1), aims: true },
      { at: 7, ...coal("big", 0), aims: true },
      { at: 7.4, chute: 1, stuff: "boot", size: "middle", turn: 8 },
      { at: 8.6, ...coal("big", 1), aims: true },
      { at: 9.4, chute: 0, stuff: "briquette", size: "middle", turn: -24 },
      ...row(9.8, 0.6, 3, { ...coal("middle", 0), aims: true }, [0], [0.5, -0.5, 0]),
      ...row(10.1, 0.6, 4, { ...coal("middle", 1), aims: true }, [0], [-0.5, 0.5, 0]),
    ],
  },
  // The finale: one giant block, with a great dragonfly in its middle.
  {
    chutes: [{ ...TOP, at: 0, wide: 340 }],
    most: 60,
    lumps: [{ at: 2.2, ...coal("block"), fossil: "dragonfly" }],
  },
];

export const COAL = {
  loads: LOADS,
  sizes: {
    small: { radius: 21, hitPoints: 9, speed: 190 },
    middle: { radius: 36, hitPoints: 42, speed: 150 },
    big: { radius: 66, hitPoints: 150, speed: 108 },
    block: { radius: 176, hitPoints: 2900, speed: 62 },
  } satisfies Record<LumpSize, LumpBody>,
  /** The lumps that are not coal have their own body. */
  others: {
    briquette: { radius: 33, hitPoints: 30, speed: 135 },
    anthracite: { radius: 44, hitPoints: 560, speed: 150 },
    pyrite: { radius: 40, hitPoints: 80, speed: 130 },
    rock: { radius: 118, hitPoints: 1, speed: 52 },
    boot: { radius: 42, hitPoints: 130, speed: 120 },
  } satisfies Record<Exclude<CoalStuff, "coal">, LumpBody>,
  /**
   * The floor slopes down to the bottom edge: each lump gets this much faster down there, per second. Thus no lump stays
   * in the field for ever. `calm`: how fast a lump goes back to its own speed.
   */
  slope: 46,
  calm: 0.9,
  /** What is left of the speed after a bounce: off a wall, and off another lump. */
  bounce: { wall: 0.86, lump: 0.7 },
  /**
   * How a lump breaks. The pieces fly off across the way of the stone, to its left and to its right, with `aside`. `ahead`:
   * all pieces also fly on with the stone, away from Seven. A stone that hits beside the middle pushes the pieces to the
   * other side (`push`): hit it at the left, and it flies to the right. `keep`: the part of the old speed that stays.
   */
  burst: { aside: 165, ahead: 95, push: 130, keep: 0.35 },
  /** A new piece is out of reach for this moment: one stone breaks only one lump, and then the next one on its way. */
  freshSeconds: 0.1,
  /** A chute reaches so far into the field. No stone hits a lump in it: else Seven waits at its mouth and breaks them all. */
  chuteLength: 130,
  /** With more lumps than this in the field, a middle lump breaks to dust. */
  mostLumps: 84,
  /**
   * The block loses two big lumps at each of these parts of its hit points. It gets smaller each time. It
   * slides in faster, until it is in the field.
   */
  block: { sheds: [0.75, 0.5, 0.25], shrink: 0.12, heart: 4, slideIn: { speed: 2.6, until: 210 } },
  briquette: {
    fuseSeconds: 6.5,
    /** It blinks faster and faster in this last time. */
    warnSeconds: 2.6,
    /** The burst breaks all coal in this radius. It takes this much from the block. */
    radius: 205,
    blockDamage: 420,
    /** The embers that fly out when it bursts by itself. */
    embers: { count: 9, speed: 205, radius: 9 },
  },
  /** A stone pushes the anthracite lump by this speed. Faster than `smash`, it breaks the coal that it hits. */
  anthracite: { push: 62, fastest: 470, smash: 70 },
  /** The sparks of a broken pyrite lump: their number, their speed, and their damage as a part of a stone. */
  pyrite: { sparks: 9, speed: 900, damage: 22, radius: 8 },
  /** The slab of a fossil that is free: it sinks slowly in a bubble. Seven catches it from this distance. */
  slab: { fall: 52, reach: 62, pull: 190, radius: 34 },
  /** The creatures that Seven wakes: how long they stay, and how far they reach. */
  wake: {
    fern: { seconds: 1.5, reach: 430 },
    millipede: { seconds: 4.6, height: 190, bow: 74, parts: 15, gap: 62, reach: 66 },
    dragonfly: { seconds: 4.4, reach: 175 },
  },
  /** The field is empty: the next load comes after this rest. */
  restSeconds: 1.1,
  /** The end: the last pollen flies to Seven. */
  endSeconds: 1.8,
  /** The hint at the start, and the words over the field, show for this time. */
  hintSeconds: 5.5,
  wordSeconds: 1.7,
  pollen: {
    /** For each big lump that breaks. */
    big: 1,
    /** For the last lump of a load: it glows. */
    last: 2,
    /** For a load: so many grains, and one less for each lump that rolled out at the bottom. */
    clean: 5,
    /** The coal that the bursts of the briquettes break: one grain each, up to this sum. */
    bombs: 10,
    boot: 3,
    /** For the hard lump of anthracite: it takes many stones. */
    anthracite: 2,
    fern: 8,
    millipede: 9,
    dragonfly: 14,
    /** When the block breaks. */
    block: 5,
  },
};

/** The body of a lump of the kind. Each lump has its own (`lumpBodyOf()` in `sim/coal.ts`). */
export const LUMP = {
  radius: COAL.sizes.middle.radius,
  hitPoints: COAL.sizes.middle.hitPoints,
};

/** The lumps of a stuff that come down the chutes. */
const countOf = (stuff: CoalStuff) =>
  LOADS.flatMap(({ lumps }) => lumps).filter((lump) => lump.stuff === stuff).length;

/** All big lumps of the level: those that come down the chutes, and those out of the block. */
const BIGS =
  LOADS.flatMap(({ lumps }) => lumps).filter(
    ({ stuff, size }) => stuff === "coal" && size === "big",
  ).length +
  2 * COAL.block.sheds.length +
  COAL.block.heart;

/** All pollen of the level, for a player who lets nothing roll past him and wakes all three creatures. */
export const COAL_POLLEN =
  BIGS * COAL.pollen.big +
  LOADS.length * (COAL.pollen.last + COAL.pollen.clean) +
  COAL.pollen.bombs +
  COAL.pollen.boot +
  countOf("anthracite") * COAL.pollen.anthracite +
  COAL.pollen.fern +
  COAL.pollen.millipede +
  COAL.pollen.dragonfly +
  COAL.pollen.block;

/** The lamps of the level: they stay at their places, as the floor does. The faces of the coal shine in their light. */
export const COAL_LAMPS: LampPlan = {
  kind: "miner",
  dark: 0.44,
  places: [
    { x: -560, y: 120 },
    { x: 560, y: 120 },
    { x: -240, y: -190 },
  ],
};
