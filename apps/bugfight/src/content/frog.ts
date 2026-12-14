// The numbers of the frog ("Nicht bewegen!"): the first hazard level of chapter 4, between the water lilies of the pond
// (2026-12-14). A giant pond frog looks for prey, and Seven is prey. The real animal: the eye of a frog sees only what
// moves. A fly that sits still in front of its mouth is invisible for it. Its tongue is as long as a third of its body and
// as soft as a brain, and it is back in its mouth in less than a tenth of a second. Thus the game "red light, green light":
// while the eyes are open, Seven stands still and shoots. While they are closed, he flies. The clever player moves a
// little on purpose: the tongue shoots to that place, through a swarm of midges. See `sim/frog.ts`. All lengths are in
// field units, all times in seconds, all angles in radians.

/** A place where a frog comes out of the water: its middle, and the direction in which it looks (0 is up). */
export type FrogSeat = { x: number; y: number; turn: number };

/**
 * One look: the eyes are fully open from `at` on, for `seconds`. `fake`: so long after `at`, it shuts its lids half, and
 * opens them again. It still sees: a trick.
 */
export type FrogLook = { at: number; seconds: number; fake?: number };

/** A frog comes up at `come` at its seat and dives after its last look. `gentle`: its own meals keep away from Seven. */
export type FrogVisit = {
  seat: keyof typeof SEATS;
  come: number;
  looks: readonly FrogLook[];
  gentle?: true;
};

/**
 * A swarm of `count` midges. It comes from `from`. With a place `dance`, it dances there for `stay` seconds. Then it
 * flies through the place of Seven.
 */
export type MidgeSwarm = {
  at: number;
  count: number;
  from: { x: number; y: number };
  dance?: { x: number; y: number; stay: number };
};

/** A water caltrop drifts down the pond from the top edge at this x. */
export type NutStart = { at: number; x: number };

/** Grains of pollen that fall on the water at `at`, on the other side of the field than Seven. */
export type BaitStart = { at: number; places: readonly { x: number; y: number }[] };

export type FrogGroup = {
  visits: readonly FrogVisit[];
  swarms: readonly MidgeSwarm[];
  nuts: readonly NutStart[];
  baits: readonly BaitStart[];
};

const SEATS = {
  top: { x: 0, y: 322, turn: Math.PI },
  left: { x: -652, y: 40, turn: -Math.PI / 2 },
  right: { x: 652, y: 40, turn: Math.PI / 2 },
} as const satisfies Record<string, FrogSeat>;

/** A row of places for grains, from one point to another. */
function grains(from: [number, number], to: [number, number], count: number) {
  return Array.from({ length: count }, (_, index) => {
    const part = count === 1 ? 0 : index / (count - 1);
    return { x: from[0] + (to[0] - from[0]) * part, y: from[1] + (to[1] - from[1]) * part };
  });
}

/** The time at which the last eyes close. */
const LAST = 65.4;

export const FROG = {
  seats: SEATS,
  /**
   * Five parts. The first frog shows the rule on the midges, far from Seven. The second one sits at the left, and its
   * looks are long and short. The third one blinks with half its lids. Then two frogs look in turn, and at the end both
   * at the same time.
   */
  visits: [
    {
      seat: "top",
      come: 0.7,
      gentle: true,
      looks: [
        { at: 3.9, seconds: 2.3 },
        { at: 8.1, seconds: 2.2 },
        { at: 12, seconds: 2.5 },
      ],
    },
    {
      seat: "left",
      come: 15.4,
      looks: [
        { at: 18, seconds: 2.3 },
        { at: 21.9, seconds: 1.2 },
        { at: 24.5, seconds: 2.7 },
        { at: 28.6, seconds: 1.3 },
      ],
    },
    {
      seat: "right",
      come: 30.6,
      looks: [
        { at: 33.2, seconds: 2.7, fake: 1.3 },
        { at: 37.2, seconds: 1 },
        { at: 39.2, seconds: 1 },
        { at: 41.4, seconds: 3.1, fake: 1 },
      ],
    },
    {
      seat: "left",
      come: 45.6,
      looks: [
        { at: 48.2, seconds: 2 },
        { at: 53.1, seconds: 1.7 },
        { at: 57.6, seconds: 1.4 },
        { at: 62.4, seconds: LAST - 62.4, fake: 1.2 },
      ],
    },
    {
      seat: "right",
      come: 46.8,
      looks: [
        { at: 50.9, seconds: 1.5 },
        { at: 55.5, seconds: 1.4 },
        { at: 59.7, seconds: 1.4 },
        { at: 62.8, seconds: LAST - 62.8 },
      ],
    },
  ] satisfies FrogVisit[],
  swarms: [
    // The first swarm dances in front of the frog: it shows the rule.
    { at: 0.8, count: 9, from: { x: -900, y: 120 }, dance: { x: -330, y: 60, stay: 5.6 } },
    { at: 4.6, count: 8, from: { x: 900, y: 240 }, dance: { x: 330, y: 90, stay: 3.4 } },
    { at: 9.2, count: 10, from: { x: -900, y: 260 }, dance: { x: -60, y: 60, stay: 3.2 } },
    { at: 13.4, count: 8, from: { x: 900, y: -120 } },
    // To the frog at the left: the swarms come from the right.
    { at: 16.6, count: 10, from: { x: 900, y: 120 }, dance: { x: 210, y: 130, stay: 2.2 } },
    { at: 17.4, count: 8, from: { x: 900, y: -240 } },
    { at: 20, count: 8, from: { x: 240, y: 560 } },
    { at: 22.4, count: 11, from: { x: 300, y: 560 }, dance: { x: 60, y: 160, stay: 2.6 } },
    { at: 24.2, count: 9, from: { x: 900, y: -60 } },
    { at: 27.8, count: 9, from: { x: -160, y: 560 } },
    // To the frog at the right.
    { at: 31.4, count: 11, from: { x: -900, y: 160 }, dance: { x: -220, y: 110, stay: 2 } },
    { at: 33, count: 9, from: { x: -900, y: -220 } },
    { at: 35, count: 9, from: { x: -340, y: 560 } },
    { at: 36.6, count: 9, from: { x: 120, y: 560 } },
    { at: 39.4, count: 12, from: { x: -900, y: 220 }, dance: { x: -40, y: 130, stay: 2.2 } },
    { at: 41, count: 9, from: { x: -900, y: -40 } },
    { at: 43.4, count: 9, from: { x: 80, y: 560 } },
    // Two frogs.
    { at: 46.4, count: 12, from: { x: 0, y: 560 }, dance: { x: 0, y: 190, stay: 2.4 } },
    { at: 48.2, count: 9, from: { x: 900, y: -260 } },
    { at: 50, count: 9, from: { x: 360, y: 560 } },
    { at: 51.8, count: 9, from: { x: -360, y: 560 } },
    { at: 54.2, count: 12, from: { x: 0, y: 560 }, dance: { x: 0, y: 120, stay: 2 } },
    { at: 56.6, count: 9, from: { x: -240, y: 560 } },
    { at: 58, count: 9, from: { x: -900, y: -300 } },
    { at: 59.4, count: 10, from: { x: 240, y: 560 } },
    { at: 61.6, count: 16, from: { x: 0, y: 560 }, dance: { x: 0, y: 60, stay: 1.6 } },
  ] satisfies MidgeSwarm[],
  nuts: [
    { at: 20.4, x: 0 },
    { at: 23, x: -330 },
    { at: 26.6, x: 260 },
    { at: 32.4, x: 60 },
    { at: 35.4, x: -240 },
    { at: 38, x: 340 },
    { at: 41, x: -60 },
    { at: 47.6, x: -300 },
    { at: 50.4, x: 280 },
    { at: 53.4, x: 0 },
    { at: 56.2, x: -200 },
  ] satisfies NutStart[],
  baits: [
    { at: 6.4, places: grains([250, -250], [470, -60], 5) },
    { at: 14.8, places: grains([180, -330], [560, -330], 6) },
    { at: 20.5, places: grains([120, 60], [420, -220], 5) },
    { at: 27.4, places: grains([300, 160], [520, -180], 6) },
    { at: 36.1, places: grains([160, -340], [460, -120], 5) },
    { at: 44.8, places: grains([80, 120], [560, 120], 7) },
    { at: 52.4, places: grains([200, 0], [380, -260], 4) },
    { at: 59.1, places: grains([260, 40], [440, -260], 4) },
  ] satisfies BaitStart[],
  /** It comes up out of the water, and it dives. Before it comes up, rings show its place for `rings` seconds. */
  rise: { rings: 1.1, seconds: 0.7 },
  dive: { wait: 0.7, seconds: 0.7 },
  /** The mouth is this far in front of the middle of the frog. */
  mouth: 112,
  /** The lids open in this time before a look, and they close in this time after it. */
  lids: { open: 0.5, close: 0.22, fake: 0.42 },
  /**
   * What the eyes see of Seven: his way while they are open. After `way` units, the frog knows his place. The way fades by
   * `fade` units in each second: a slow drift, a hand that trembles or a short slide after a key do no harm. In the first
   * `grace` seconds of a look, the frog gets only to `most` of it.
   */
  alarm: { way: 95, fade: 80, grace: 0.28, most: 0.75 },
  /** The eyes keep their hunger for this time, then the frog snaps at a midge by itself. */
  hungry: 0.95,
  tongue: {
    /** The mark shows for this time before the tongue comes: for Seven, for the next time in the same look, for a midge. */
    aim: 0.6,
    again: 0.44,
    midge: 0.62,
    /** From the second time in a look on, the frog aims this many seconds ahead of him. */
    lead: 0.2,
    outSeconds: 0.1,
    holdSeconds: 0.07,
    backSeconds: 0.3,
    /** Half the width of the tongue, and the radius of its tip. */
    half: 21,
    tip: 48,
    /** It shoots this far past its goal. */
    past: 36,
    /** It reaches a little more of a midge and a caltrop than of Seven. */
    sticky: 20,
  },
  /** So many midges at one time make the frog happy: it closes its eyes at once. */
  feast: 5,
  /** A frog with a water caltrop in its mouth sees only stars for this time. */
  dazedSeconds: 2.4,
  swarm: {
    speed: 430,
    /** The swarm draws together for this time, then it flies at the place of Seven. */
    gather: 0.45,
    attack: 440,
    /** The size of the dance of the midges, and of the swarm in its attack. */
    wide: 84,
    high: 96,
    narrow: 66,
  },
  nut: {
    speed: 92,
    sway: { width: 34, perSecond: 0.22 },
    /** A stone pushes a caltrop back with this speed for each point of damage, up to `most`. */
    push: 7,
    most: 190,
    /** It goes back to its drift with this part of the difference in each second. */
    calm: 1.1,
  },
  /** The pollen on the water drifts down the pond. */
  drift: 24,
  /**
   * A shot midge gives a grain with this chance. Each midge of a tongue that Seven lured gives one, and one more from the
   * number `rich` on. A caltrop in the mouth of the frog gives `nut`.
   */
  pollen: { shot: 0.3, lured: 1, rich: 4, nut: 5 },
  /** After the last look, the frogs dive, and the level ends after this time. */
  endSeconds: 3.2,
  /** The hint at the start shows for this time. */
  hintSeconds: 6,
};

/** A midge of the pond: a small, soft target. */
export const MIDGE = { radius: 15, hitPoints: 8 };

/** A water caltrop: no stone breaks it. */
export const WATER_NUT = { radius: 34, hitPoints: 100 };

/** All pollen of the level: 42 grains lie on the water, the others are in the midges. */
export const FROG_POLLEN = 100;

/** The grains of all baits of a group. */
export function baitGrains({ baits }: Pick<FrogGroup, "baits">): number {
  return baits.reduce((sum, { places }) => sum + places.length, 0);
}
