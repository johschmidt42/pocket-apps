// The numbers of the thunderstorm ("Das Gewitter"): the second hazard level of chapter 4, on the pond (2026-12-14). Cattails
// stand high over the water, and the lightning jumps from one to the next. First the cattails begin to glow and to hum,
// one after the other, and thin sparks show the way. Then the lightning comes. The real thing: a lightning feels its way
// in short jumps and takes the things that stand highest. A cattail is a lightning rod: its head is one of the highest
// points of a pond, and it stands in the water. The rule of the level: the lightning jumps at most `reach` units. A player
// who shoots a cattail changes its way: it takes another one, or it ends there. The clegs (Haematopota pluvialis, in
// German "Regenbremse") bite most just before a thunderstorm. A lightning burns all clegs on its way. See `sim/storm.ts`.
// All lengths are in field units, all times in seconds.

export type Place = { x: number; y: number };

/**
 * Some cattails that come up at `at` and go down at `until`. `ring`: their places are around Seven, and the ring closes to
 * the part `to` of its size in `seconds`.
 */
export type PlantGroup = {
  at: number;
  until: number;
  places: readonly Place[];
  ring?: { to: number; seconds: number };
};

/**
 * The way of a lightning.
 * - "chain": from one cattail to the nearest one, `links` times. It starts at the left, or so that it comes near to Seven.
 *   `away`: it keeps far from Seven.
 * - "seats": along these cattails of the newest group.
 * - "tree": from the cattail in the middle out over all others.
 */
export type BoltWay =
  | { kind: "chain"; from: "left" | "seven" | "away"; links: number }
  | { kind: "seats"; seats: readonly number[] }
  | { kind: "tree" };

/**
 * One lightning: at `at`, its first cattail begins to glow. The next ones follow, each `step` later. `charge` after the
 * last one, the lightning comes, and it stays for `hold`.
 */
export type StormStrike = {
  at: number;
  way: BoltWay;
  step: number;
  charge: number;
  hold: number;
};

/**
 * Some clegs from one side at the height `y`. "line": they fly straight across the field. "hunt": they follow Seven.
 */
export type ClegGroup = {
  at: number;
  side: 1 | -1;
  y: number;
  count: number;
  way: "line" | "hunt";
};

/** A gust to the right (1) or to the left (-1), with so many big drops in it. */
export type GustStart = { at: number; side: 1 | -1; drops: number };

export type StormGroup = {
  plants: readonly PlantGroup[];
  strikes: readonly StormStrike[];
  clegs: readonly ClegGroup[];
  gusts: readonly GustStart[];
};

const HOLD = 0.26;

/** A ring of `count` places around (0, 0). */
function ring(count: number, radius: number): Place[] {
  return Array.from({ length: count }, (_, index) => {
    const turn = (index / count) * 2 * Math.PI + Math.PI / 2;
    return { x: Math.cos(turn) * radius, y: Math.sin(turn) * radius };
  });
}

/** The columns of the wave: four and three cattails in turn. */
const COLUMNS = Array.from({ length: 6 }, (_, column) => {
  const x = -575 + column * 230;
  const heights = column % 2 === 0 ? [-345, -115, 115, 345] : [-230, 0, 230];
  return heights.map((y) => ({ x, y }));
});

/** The numbers of the cattails of two columns side by side, from the bottom to the top: a zigzag. */
function zigzag(column: number): number[] {
  return COLUMNS.flat()
    .map(({ x, y }, seat) => ({ x, y, seat }))
    .filter(({ x }) => Math.abs(x - (-575 + (column + 0.5) * 230)) < 130)
    .toSorted((one, other) => one.y - other.y)
    .map(({ seat }) => seat);
}

/** A wave of lightnings: one zigzag after the other, in this order. Those in one list come at the same time. */
function wave(at: number, gap: number, order: readonly (readonly number[])[]): StormStrike[] {
  return order.flatMap((columns, index) =>
    columns.map((column) => ({
      at: at + index * gap,
      way: { kind: "seats" as const, seats: zigzag(column) },
      step: 0.06,
      charge: 0.75,
      hold: HOLD,
    })),
  );
}

const chain = (
  at: number,
  links: number,
  from: "left" | "seven" | "away",
  charge = 0.95,
  hold = HOLD,
): StormStrike => ({ at, way: { kind: "chain", from, links }, step: 0.13, charge, hold });

export const STORM = {
  /**
   * Six parts: a lesson at the top of the field; the net, in which the lightning looks for Seven; a ring that closes; a
   * wave that runs along the field; two lightnings at the same time; and the finale: a huge lightning hits the middle and
   * runs out over all cattails.
   */
  plants: [
    {
      at: 0.5,
      until: 12.6,
      places: [
        { x: -500, y: 170 },
        { x: -255, y: 235 },
        { x: 10, y: 190 },
        { x: 260, y: 245 },
        { x: 510, y: 165 },
        { x: -140, y: -70 },
        { x: 150, y: -60 },
        { x: -390, y: -90 },
        { x: 400, y: -80 },
      ],
    },
    {
      at: 13,
      until: 26.2,
      places: [
        { x: -600, y: 230 },
        { x: -345, y: 280 },
        { x: -90, y: 225 },
        { x: 180, y: 280 },
        { x: 440, y: 230 },
        { x: -490, y: 20 },
        { x: -215, y: 40 },
        { x: 60, y: 0 },
        { x: 330, y: 40 },
        { x: 600, y: 0 },
        { x: -350, y: -205 },
        { x: -75, y: -240 },
        { x: 200, y: -215 },
        { x: 465, y: -200 },
      ],
    },
    { at: 26.7, until: 37.4, places: ring(9, 305), ring: { to: 0.46, seconds: 7.4 } },
    { at: 37.9, until: 50.4, places: COLUMNS.flat() },
    {
      at: 50.9,
      until: 58.3,
      places: [
        { x: -560, y: 130 },
        { x: -330, y: 270 },
        { x: -60, y: 200 },
        { x: 210, y: 270 },
        { x: 480, y: 190 },
        { x: -400, y: -60 },
        { x: -150, y: -50 },
        { x: 110, y: -10 },
        { x: 370, y: -50 },
        { x: 600, y: -60 },
        { x: -520, y: -290 },
        { x: -250, y: -300 },
        { x: 10, y: -270 },
        { x: 270, y: -300 },
        { x: 500, y: -280 },
      ],
    },
    {
      at: 58.8,
      until: 99,
      places: [
        { x: 0, y: 0 },
        { x: 215, y: 25 },
        { x: -220, y: -20 },
        { x: 125, y: 205 },
        { x: -105, y: 200 },
        { x: 100, y: -190 },
        { x: -125, y: -205 },
        { x: 440, y: -15 },
        { x: -445, y: 15 },
        { x: 345, y: 190 },
        { x: -330, y: 210 },
        { x: 330, y: -205 },
        { x: -345, y: -185 },
        { x: 565, y: 205 },
        { x: -560, y: 190 },
        { x: 555, y: -190 },
        { x: -570, y: -200 },
        { x: 0, y: -365 },
        { x: 215, y: 365 },
        { x: -215, y: 370 },
        { x: 660, y: 10 },
        { x: -665, y: -5 },
      ],
    },
  ] satisfies PlantGroup[],
  strikes: [
    chain(3, 4, "left", 1.3),
    chain(6.6, 4, "away", 1.2),
    chain(9.4, 6, "seven", 1.1),
    // The net.
    chain(14.6, 7, "seven", 1.1),
    chain(17.4, 8, "seven", 0.95),
    chain(20.2, 8, "seven", 0.85),
    chain(22.6, 10, "seven", 0.8),
    // The ring. At the end, its lightning crosses it.
    {
      at: 28.6,
      way: { kind: "seats", seats: [0, 1, 2, 3, 4, 5, 6, 7, 8, 0] },
      step: 0.1,
      charge: 0.9,
      hold: HOLD,
    },
    {
      at: 31.2,
      way: { kind: "seats", seats: [0, 8, 7, 6, 5, 4, 3, 2, 1, 0] },
      step: 0.09,
      charge: 0.8,
      hold: 0.7,
    },
    {
      at: 34.1,
      way: { kind: "seats", seats: [0, 4, 8, 3, 7, 2, 6, 1, 5, 0] },
      step: 0.08,
      charge: 0.95,
      hold: HOLD,
    },
    // The wave.
    ...wave(39, 0.6, [[0], [1], [2], [3], [4]]),
    ...wave(43.2, 0.52, [[4], [3], [2], [1], [0]]),
    ...wave(46.9, 0.6, [[0, 4], [1, 3], [2]]),
    // Two at the same time.
    chain(51.9, 6, "seven", 0.95),
    chain(52.3, 6, "away", 0.95),
    chain(54.6, 7, "seven", 0.75),
    chain(55, 7, "away", 0.75, 0.9),
    // The finale.
    { at: 60.4, way: { kind: "tree" }, step: 0.09, charge: 1.7, hold: 1 },
  ] satisfies StormStrike[],
  clegs: [
    { at: 1.1, side: -1, y: 205, count: 5, way: "line" },
    { at: 5, side: 1, y: 60, count: 4, way: "hunt" },
    { at: 8.8, side: -1, y: 260, count: 4, way: "line" },
    { at: 13.6, side: 1, y: 150, count: 5, way: "hunt" },
    { at: 14.6, side: -1, y: -120, count: 3, way: "hunt" },
    { at: 17.2, side: -1, y: 230, count: 5, way: "hunt" },
    { at: 21.2, side: 1, y: -60, count: 6, way: "hunt" },
    { at: 27.6, side: -1, y: 300, count: 5, way: "hunt" },
    { at: 31.2, side: 1, y: 300, count: 6, way: "hunt" },
    { at: 34.4, side: -1, y: -160, count: 5, way: "hunt" },
    { at: 39, side: 1, y: 200, count: 5, way: "hunt" },
    { at: 41, side: -1, y: -220, count: 4, way: "hunt" },
    { at: 43, side: -1, y: 200, count: 6, way: "hunt" },
    { at: 46.6, side: 1, y: 60, count: 5, way: "hunt" },
    { at: 50.8, side: 1, y: 260, count: 6, way: "hunt" },
    { at: 52.2, side: -1, y: -120, count: 4, way: "hunt" },
    { at: 54, side: -1, y: 260, count: 6, way: "hunt" },
    { at: 59, side: 1, y: 320, count: 5, way: "hunt" },
    { at: 60.2, side: -1, y: 320, count: 5, way: "hunt" },
  ] satisfies ClegGroup[],
  gusts: [
    { at: 7.8, side: 1, drops: 6 },
    { at: 16.2, side: -1, drops: 8 },
    { at: 21.8, side: 1, drops: 8 },
    { at: 30, side: -1, drops: 8 },
    { at: 41.6, side: 1, drops: 8 },
    { at: 45.6, side: -1, drops: 8 },
    { at: 53.4, side: 1, drops: 10 },
    { at: 57.6, side: -1, drops: 10 },
  ] satisfies GustStart[],
  /** The lightning jumps at most so far from one cattail to the next. */
  reach: 300,
  /** A new link that comes because a cattail broke shows for at least this time before the lightning. */
  again: 0.75,
  /** A lightning hurts this near to its line, and this near to a cattail on its way. */
  half: 24,
  rod: 46,
  /** A cleg on its way: the lightning reaches a little more of it than of Seven. */
  sticky: 18,
  /** The finale reaches one more cattail after each of these times. */
  runSeconds: 0.035,
  /** The light of a lightning fades in this time. */
  fadeSeconds: 0.4,
  /** A cattail comes up in this time, and it goes down in this time. Rings show its place `rings` seconds before. */
  riseSeconds: 0.8,
  sinkSeconds: 0.7,
  rings: 0.5,
  /** The middle of a ring stays this far from the middle of the field. */
  ringMost: { x: 420, y: 115 },
  gust: {
    seconds: 1.7,
    /** The wind blows the clegs to its side with this speed. */
    push: 110,
    /** The big drops: their speed to the side and down, and their size. */
    drop: { side: 250, fall: 430, radius: 10 },
  },
  cleg: {
    speed: 265,
    line: 165,
    /** It turns to Seven by at most this many radians in a second: a fast move shakes it off, and leads it. */
    turn: 2.6,
    weave: { angle: 0.5, perSecond: 0.8 },
    gap: 74,
  },
  /** The grains of a cleg: a shot one has `shot`. A lightning gives `first` for its first cleg, and 1 more for each next one, up to `most`. */
  pollen: { shot: 1, first: 2, most: 5 },
  /** The weather: the clouds and the rain at the start, at their strongest, and after the finale. */
  clouds: { start: 0.35, most: 0.85, comeSeconds: 12, goSeconds: 3.5 },
  /** After the last lightning: the fluff of the cattails falls, the rain stops, and the level ends. */
  endSeconds: 3.6,
  /** The hint at the start shows for this time. */
  hintSeconds: 6,
};

/** A cattail: a few stones break it, and it does no harm. */
export const CATTAIL = { radius: 27, hitPoints: 66 };

/** A cleg: its bite costs a spot. */
export const CLEG = { radius: 22, hitPoints: 30 };

/** All pollen of the level: a player who leads about a half of the clegs into the lightnings gets all of it. */
export const STORM_POLLEN = 100;

/** The number of all clegs of a group. */
export function clegCount({ clegs }: Pick<StormGroup, "clegs">): number {
  return clegs.reduce((sum, { count }) => sum + count, 0);
}
