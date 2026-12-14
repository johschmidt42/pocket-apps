// The numbers of the bottle run ("Der Flaschenslalom"): a hazard level of chapter 3, over the set table of the picnic in
// the blue evening (2026-12-13). Until now, each level stands nearly still over a slow ground. Here, Seven races: the
// ground flies by, and bottles, jars, glasses and wind lights rush toward him. See `sim/bottles.ts` (the run),
// `sim/bottle-course.ts` (the order of the things) and `render/bottles-view.ts` (the picture). All lengths are in field
// units, all times in seconds. A "way" is a length along the flight, from the start of the run.

/**
 * The things on the table:
 * - "wine", "jar", "light": thick. No stone breaks them: they clink and swing.
 * - "glass": thin. One stone breaks it and opens a way.
 * - "sparkling": a bottle of sparkling wine with a golden foil. Stones shake it, then its cork pops: the bottle shoots
 *   off up the field as a rocket and breaks all things in its lane.
 * - "rolling": a thick bottle that lies on its side and rolls across the way.
 */
export const BOTTLE_THINGS = ["wine", "jar", "light", "glass", "sparkling", "rolling"] as const;
export type BottleThing = (typeof BOTTLE_THINGS)[number];

/** The parts of the run. Each one has its own pattern of things (`sim/bottle-course.ts`). */
export type BottleSection = "start" | "lanes" | "slalom" | "gates" | "forest" | "chase" | "finish";

/**
 * The run in a wave: its sections, one after the other. The sections in one list come in a random order, and the dice
 * also mirror each section: no two runs are the same.
 */
export type BottlesGroup = { sections: readonly (BottleSection | readonly BottleSection[])[] };

export const BOTTLES = {
  /** An easy start with two lanes, then a slalom and gates in a random order, the forest of bottles, the wasps, the finish. */
  sections: ["start", "lanes", ["slalom", "gates"], "forest", "chase", "finish"] satisfies (
    BottleSection | BottleSection[]
  )[],
  /** The one speed of the ground and of all things on it. It comes softly in the first seconds and goes softly at the end. */
  speed: 520,
  startSeconds: 2.6,
  brakeSeconds: 1.7,
  /** The things come into the run at this height over the middle of the field, and leave it at this height. */
  top: 660,
  bottom: -640,
  /**
   * What is solid: the circle of a thing at the height of Seven, as the player sees it (the shoulder of a bottle, the lid of
   * a jar). A touch counts at 80 % of it, as with each enemy.
   */
  radius: {
    wine: 56,
    jar: 76,
    light: 52,
    glass: 46,
    sparkling: 62,
    rolling: 52,
  } satisfies Record<BottleThing, number>,
  /** A bottle that lies on its side reaches this far from its middle to both ends: it is a row of circles. */
  lying: 120,
  /** A rolling bottle goes this far to the side on each unit of the way: it crosses the field in about 2 seconds. */
  slant: 0.72,
  /** The foam of a bottle of sparkling wine: at this damage, its cork pops. */
  fizz: 22,
  /** A bottle that flew off: its speed up the field, how fast it gets it, and how wide its lane is (its own radius and this). */
  rocket: { speed: 1500, push: 2600, lane: 14 },
  /** A thing that Seven touched falls over and slides away: it does no more harm. */
  knock: { speed: 260, seconds: 0.9 },
  chaser: {
    /** A troop of wasps comes from behind, under the bottom edge. The warning: their buzz and their marks at the edge. */
    warnSeconds: 1.1,
    /** Then they fly up to their places behind Seven with this speed, and follow him. */
    riseSpeed: 420,
    /** They are this far under him, and one more row each `row` units. */
    behind: 175,
    row: 62,
    /** Beside each other in a row. */
    beside: 74,
    /** They follow his way to the side: so fast at most, with this pull. They fly a little behind his curves. */
    sideSpeed: 400,
    pull: 3.4,
    /** One after the other, they buzz (the warning), then shoot up past him. The first one after `firstSeconds`. */
    firstSeconds: 1.7,
    everySeconds: 1.15,
    buzzSeconds: 0.55,
    dashSpeed: 820,
    /** A wasp that flies into a thing gives more pollen than one that Seven shoots. */
    pollen: { crashed: 2, shot: 1 },
  },
  /** The grains on the way of each section, in all. The last ones of the finish are the prize. */
  pollen: {
    start: 6,
    lanes: 10,
    slalom: 10,
    gates: 10,
    forest: 10,
    chase: 6,
    finish: 12,
  } satisfies Record<BottleSection, number>,
  /** One sure drop comes this far before the forest of bottles. */
  helpBefore: 700,
  /** The wasps of the two troops of the chase. */
  troops: [4, 4],
  /** The hint at the start shows for this time. */
  hintSeconds: 5,
};

/** The body of a thing on the table. Each one has its own radius. One stone breaks a thin glass. */
export const BOTTLE = { radius: BOTTLES.radius.wine, hitPoints: 8 };

/** A wasp of the chase: a small target, two plain stones. */
export const CHASER = { radius: 24, hitPoints: 14 };

/** All pollen of a run: the grains on the way, and the wasps when all of them crash. */
export function bottlePollen({ sections }: BottlesGroup): number {
  const all = sections.flatMap((section) => section);
  const wasps = all.includes("chase") ? BOTTLES.troops.reduce((sum, count) => sum + count, 0) : 0;
  return (
    all.reduce((sum, section) => sum + BOTTLES.pollen[section], 0) +
    wasps * BOTTLES.chaser.pollen.crashed
  );
}
