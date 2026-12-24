import type { MiniBossPhase } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Master Builder ("Der Baumeister"), the second mini boss of chapter 4 (the pond): a giant caddisfly
// larva. A real larva builds a tube out of what the brook brings: stones, shells and sticks, each one chosen, turned and
// glued with silk. When the tube breaks, it repairs it at once. Some kinds spin nets in the current. See `sim/caddis.ts`
// (its moves), `sim/caddis-house.ts` (the pieces of its house), `sim/caddis-parts.ts` (the targets), `sim/caddis-things.ts`
// (all that lies in the water or flies), and `sim/caddis-nets.ts`. All lengths are in field units, all times in seconds,
// all angles in radians.

/** The boss fight with the Master Builder: the height of the line on which it crawls. */
export type CaddisGroup = {
  /** The height of its line, in field units from the middle of the field (y up). */
  top: number;
};

/** The columns of its house: one target each. */
export type CaddisPartGroup = { count: number };
/** Its things and its nets come only in the fight: their groups have none at the start. */
export type CaddisThingGroup = { count: number };
export type CaddisNetGroup = { count: number };

/** What its house is made of, and what it throws. The first seven come out of the brook, the others people lost there. */
export const CADDIS_LOOKS = [
  "pebble",
  "slate",
  "speckle",
  "ram",
  "pond",
  "twig",
  "sand",
  "button",
  "coin",
  "marble",
  "glass",
  "cap",
  "lead",
] as const;
export type CaddisLook = (typeof CADDIS_LOOKS)[number];

/**
 * The attacks of the Master Builder (`CADDIS`). In its house:
 * - "skip": it throws pebbles that jump over the water as skipping stones. Each landing has a ring on the water.
 * - "log": it pulls its head in and rolls its house across the field as a log. A dark lane shows the way. Then it is dizzy.
 * - "net": it spins a net of silk across the field and builds behind it.
 * - "button": it throws a big button that comes back, as a boomerang. It puts it on its house when it comes back.
 * - "marble": it flicks a marble that bounces off the edges of the field.
 * - "wreck": it swings the lead of an angler on a thread of silk through the field, as a wrecking ball. Then it lets go.
 *
 * Without its house:
 * - "dart": it darts through the field in waves, as a snake swims. The wave shows before.
 * - "gravel": it turns its back to Seven and kicks up gravel, in fans with gaps.
 * - "cap": it hides in a bottle cap and throws pebbles. Each shot at it comes back. Then it throws the cap too.
 * - "top": it puts on a snail shell and spins across the field as a top.
 */
export type CaddisAttack =
  "skip" | "log" | "net" | "button" | "marble" | "wreck" | "dart" | "gravel" | "cap" | "top";

/** One phase of the Master Builder. */
export type CaddisPhase = {
  /** The phase starts when its hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Its attacks, in this order, again and again. An attack never comes two times in a row. */
  attacks: readonly CaddisAttack[];
  /** Between two attacks it crawls (or swims) for this time, at this speed. */
  crawlSeconds: number;
  crawlSpeed: number;
  /** It pulls so many pieces out of the water at a time to mend its house. */
  threads: number;
  /** Its skipping stones, one after the other. */
  stones: number;
  /** Its roll as a log: this many ways from edge to edge. */
  ways: number;
  /** Its buttons: the second one flies the other way round. */
  buttons: number;
};

export const CADDIS = {
  /** The circle of its head. The other targets are the columns of its house (`CADDIS_PART`). */
  radius: 40,
  hitPoints: 6600,
  entrySeconds: ARRIVAL.seconds,
  /**
   * A heap of pretty stones lies on the gravel bed: its house. Then its head comes out, and it fits one more piece, steps
   * back and looks at its work (`unawareSeconds`). It sees Seven (`noticeSeconds`), pulls its head in with a jerk, crawls to
   * its line (`riseSeconds`) and cries out. In a new try after a death, the entrance is short (`again`).
   */
  entrance: {
    floorY: 205,
    unawareSeconds: 3,
    noticeSeconds: 1.1,
    riseSeconds: 0.8,
    sitting: 0,
    again: { unawareSeconds: 0.4, noticeSeconds: 0.5, riseSeconds: 0.4 },
  },
  /** In its work at the start, its head comes out after this time, and the last piece is in its place after that time. */
  work: { headSeconds: 0.5, pieceSeconds: 1.9 },
  roarSeconds: 1.8,
  rageSeconds: 2.4,
  mouthY: -22,
  /**
   * Its house: a tube of `columns` rings with `rows` pieces each. The columns are `apart` from each other. The tube is
   * `front` thick at its head and `back` thick at its end. Its head reaches `neck` out of the house. `rest` is the angle of
   * the row that looks to Seven, from the side of the camera. A new row comes to the front in `twistSeconds`.
   */
  house: {
    columns: 6,
    rows: 4,
    apart: 47,
    front: 68,
    back: 50,
    neck: 58,
    rest: 0.95,
    twistSeconds: 0.45,
  },
  /**
   * The soft body without a house: its columns are nearer. It follows the head as a chain. Each part turns by up to `wave`
   * radians to both sides, and straightens behind the part before it (`stiff` per second).
   */
  naked: { apart: 34, neck: 92, wave: 0.3, wavesPerSecond: 1.9, bend: 0.95, stiff: 7 },
  /**
   * A piece of the house: its hit points. Each look takes a part of them (`PIECE_LIFE`). A piece that it glued on again is
   * weaker (`mended`), and one that lies in the water has `loose` of them. When a piece breaks off, the glue of the pieces
   * beside it tears: they lose `tear` of their full life, but never the last of it.
   */
  piece: { hitPoints: 88, mended: 0.75, loose: 2, tear: 0.35 },
  /**
   * The damage on its soft body through a hole, in its weak moments (`open`), without its house (`naked`), on its hard head
   * while it has a house, and of a blast (it finds more than one hole at a time).
   */
  damage: { hole: 1, open: 1.5, naked: 0.6, head: 0.2, blast: 0.4 },
  /**
   * After so much damage through the holes of one row (a part of its full hit points), it turns a whole row to Seven. It
   * also does it when the hole is open for `seconds`.
   */
  twist: { damage: 0.055, seconds: 4 },
  /** It stays `edge` away from the sides with the middle of its house, and turns round in `turnSeconds`. */
  crawl: { edge: 420, turnSeconds: 0.75, sway: 0.07, back: 190 },
  /** It mends its house for so long, if at least so many pieces are missing and something lies in the water. */
  mend: { seconds: 1.6, missing: 2 },
  phases: {
    1: {
      from: 1,
      attacks: ["skip", "log"],
      crawlSeconds: 1.1,
      crawlSpeed: 95,
      threads: 2,
      stones: 4,
      ways: 2,
      buttons: 0,
    },
    2: {
      from: 0.7,
      attacks: ["net", "button", "wreck", "marble", "log", "button", "skip"],
      crawlSeconds: 0.8,
      crawlSpeed: 120,
      threads: 3,
      stones: 5,
      ways: 4,
      buttons: 2,
    },
    3: {
      from: 0.38,
      attacks: ["dart", "cap", "top", "dart", "gravel"],
      crawlSeconds: 0.7,
      crawlSpeed: 360,
      threads: 0,
      stones: 4,
      ways: 0,
      buttons: 1,
    },
  } satisfies Record<MiniBossPhase, CaddisPhase>,
  /** Before a throw, it lifts the thing over its head and shows the way of it. */
  wind: { skip: 0.8, button: 0.95, marble: 0.95, wreck: 0.7, afterSeconds: 0.35 },
  /**
   * Its skipping stones: one each `everySeconds`. A stone makes a hop of about `hop` units in `hopSeconds`, at most
   * `most` hops, and one landing is at the place of Seven. The next stones land up to `beside` beside him. In its flight it
   * is over Seven: it hurts only where it lands.
   */
  skip: { everySeconds: 0.5, hop: 165, hopSeconds: 0.44, most: 7, beside: 150, high: 0.75 },
  /**
   * Its roll: it pulls its head in for `tuckSeconds`, and the lane shows. Then it rolls at `speed`. At an edge of the field
   * it stops for `knockSeconds` and swings round into its next way. A way leans at most `lean` from straight down. At the end
   * it is dizzy for `dizzySeconds`: its weak moment. Pieces with less than `shake` of their life fall off then.
   */
  log: {
    tuckSeconds: 1.05,
    speed: 690,
    knockSeconds: 0.3,
    lean: 0.5,
    dizzySeconds: 2.2,
    shake: 0.5,
  },
  /**
   * Its net: it spins for `spinSeconds`, then it builds behind it for `buildSeconds`. The brook brings `things` new things
   * in that time. The net hangs `under` its house.
   */
  net: { spinSeconds: 0.95, buildSeconds: 4.2, things: 4, under: 165 },
  /**
   * Its button: it flies a loop in `loopSeconds`: past Seven by `beyond`, and up to `wide` to the side. The loop starts and
   * ends at its head.
   */
  button: { loopSeconds: 2.5, beyond: 70, wide: 260 },
  /** Its marble: its speed, and how often it bounces before it sinks. */
  marble: { speed: 640, bounces: 5 },
  /**
   * Its wrecking ball: the lead of an angler on a thread. It hangs at one side for `hangSeconds`, and the arc of the next
   * swing shows: it goes through the place of Seven, until the part `lock` of this time. Then it sweeps through the arc in
   * `sweepSeconds`, up to `beyond` radians past him and at least `least` radians far, and throws `drops` drops to the
   * outside. After `swings` swings it lets go: the lead flies at Seven at `flingSpeed`. The thread is from `shortest` to
   * `longest` units long. Enough fire on the lead tears the thread: then the larva falls back and is dizzy.
   */
  wreck: {
    swings: 4,
    hangSeconds: 0.62,
    lock: 0.55,
    sweepSeconds: 0.62,
    beyond: 0.7,
    least: 1,
    widest: 1.4,
    shortest: 185,
    longest: 640,
    drops: 5,
    dropSpeed: 150,
    dropRadius: 11,
    flingSpeed: 900,
  },
  /**
   * Its darts: `count` waves, one after the other. The wave shows for `coilSeconds`. With the current (down) it swims at
   * `down`, against it at `up`. The wave is `wide` to each side and `long`. Then it pants: its weak moment.
   */
  dart: {
    count: 2,
    coilSeconds: 0.85,
    down: 960,
    up: 760,
    wide: 85,
    long: 330,
    beyond: 150,
    lowest: -345,
    highest: 250,
    pantSeconds: 1.7,
  },
  /**
   * Its gravel: it turns its back to Seven (`turnSeconds`), then it kicks `fans` fans of `grains` grains, one each
   * `everySeconds`. Each fan is `arc` wide, and its gaps are at the places of the grains of the fan before.
   */
  gravel: {
    turnSeconds: 0.75,
    fans: 5,
    grains: 8,
    everySeconds: 0.42,
    arc: 2.1,
    speed: 330,
    radius: 12,
  },
  /**
   * Its bottle cap: it crawls under it in `putSeconds` and hides for `hideSeconds`. It throws pebbles out of it. Then it
   * throws the cap as it throws its buttons.
   */
  cap: { putSeconds: 0.7, hideSeconds: 3.4 },
  /**
   * In its cap and in its spinning shell, nothing hurts it, and each hit comes back as a pebble at `speed`, but at most one in each
   * `everySeconds` (the user, 2026-12-24: as the parry of the wasp queen). While it puts them on, shots still hurt it.
   */
  mirror: { everySeconds: 0.2, speed: 430, radius: 11, from: 70 },
  /**
   * Its snail shell: it puts it on in `putSeconds`, and spins for `whirlSeconds`. It comes after Seven, at most at `speed`,
   * and speeds up by `pull` units per second in each second. Drops fly off it in `arms` arms, one each `dropSeconds`. Then it
   * is dizzy: its weak moment.
   */
  top: {
    putSeconds: 0.75,
    whirlSeconds: 4.4,
    speed: 330,
    pull: 520,
    turnsPerSecond: 2.1,
    arms: 2,
    dropSeconds: 0.17,
    dropSpeed: 235,
    dropRadius: 11,
    dizzySeconds: 2.1,
  },
  /** At its death, this many clumps of pollen. */
  lootClumps: 14,
};

/** A column of its house as a target: the piece of it that looks to Seven, or the soft body behind the hole. */
export const CADDIS_PART = {
  radius: 31,
  /** The piece as a target: a little smaller, so that the stones get into a hole between two pieces. */
  piece: 25,
  /** The life of the piece is in the house. This target never dies by itself. */
  hitPoints: 1_000_000,
  /** The soft body in a hole, and without the house. */
  soft: 29,
};

/** The part of `CADDIS.piece.hitPoints` that a piece of each look has. */
export const PIECE_LIFE: Record<CaddisLook, number> = {
  pebble: 1,
  slate: 1,
  speckle: 1.1,
  ram: 0.8,
  pond: 0.8,
  twig: 0.65,
  sand: 0.5,
  button: 0.9,
  coin: 1.4,
  marble: 1.1,
  glass: 0.75,
  cap: 1.3,
  lead: 1.4,
};

/**
 * The things in the water (`sim/caddis-things.ts`). The brook takes a loose piece down at `drift`. A piece that flies off the
 * house lands `splash` beside it. It pulls a piece to its house in `reelSeconds`.
 */
export const CADDIS_THING = {
  radius: 27,
  hitPoints: 125,
  drift: 52,
  offSeconds: 0.55,
  splash: { least: 60, most: 170, down: 85 },
  reelSeconds: 1.05,
  /** The sizes and the hit points of the things that it throws (5 times as many as at first since 102.2, 3 times in 102.1: they broke
   * too easily, the user, 2026-12-24). */
  stone: { radius: 24, hitPoints: 130 },
  button: { radius: 46, hitPoints: 750 },
  cap: { radius: 62, hitPoints: 1300 },
  marble: { radius: 36, hitPoints: 850 },
  lead: { radius: 48, hitPoints: 2100 },
};

/**
 * A piece of its net: `count` pieces hang side by side between two stones, `apart` from each other. A few hits cut a
 * piece. A net stops the shots and the flight of Seven. It never holds him, and it does not hurt him.
 */
export const CADDIS_NET = {
  radius: 50,
  hitPoints: 70,
  count: 7,
  apart: 96,
  /** Half its height: Seven cannot fly nearer to its line. */
  half: 40,
  /** The last net goes away so long after the next attack started. */
  hangSeconds: 9,
};

/**
 * Its death: it wraps itself in silk as a pupa. Then the cocoon bursts, and a small plain caddisfly sits there, looks at
 * Seven (`lookSeconds`) and flies off (`flySeconds`).
 */
export const CADDIS_FLY = { lookSeconds: 0.85, flySeconds: 1.5 };
