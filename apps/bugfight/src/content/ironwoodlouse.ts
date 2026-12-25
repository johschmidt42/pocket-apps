import type { PhaseNumber } from "./enemies.ts";
import type { FloorEntrance } from "./minibosses.ts";
import { WELL_COVER } from "./scenes.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Iron Woodlouse ("Die Eiserne Assel"), the boss at the end of chapter 5 (the cellar). Its arena is the
// cover of an old well (`WELL_COVER`). A woodlouse is a crustacean: it breathes with gills and needs water. A pill woodlouse
// rolls up into a perfect ball, and it moults in two halves. A blue one is a sick one. This one is a legend: it is of iron.
// It walks broadside over Seven: thus Seven sees its seven plates side by side, and chooses one with his place. See
// `sim/ironwoodlouse.ts` (its moves), `sim/iron-armor.ts` (its plates), `sim/iron-ways.ts` (its ball and its wheel) and
// `sim/iron-parts.ts` (the plates that fly, and its old shells). All lengths are in field units, all times in seconds, all
// angles in radians.

/** The boss fight with the Iron Woodlouse: the height of the line on which it walks. */
export type IronWoodlouseGroup = {
  /** The height of its line, in field units from the middle of the field (y up). */
  top: number;
};

/** Its plates that fly and its old shells. They come only in the fight: their group has none at the start. */
export type IronPartGroup = {
  count: number;
};

/**
 * The attacks of the Iron Woodlouse:
 * - "roll": it rolls up, spins on the spot, draws back as a slingshot and rolls at Seven. It bounces off the walls as a ball
 *   of billiards. Then it comes home in a curve, is dizzy and unrolls: its weak moment.
 * - "bank": the same, but it aims at a wall so that it hits Seven after the bounce.
 * - "slam": it rears up and slams its front down: bricks fall from the vault. Their shadows grow on the floor.
 * - "discs": it throws some of its plates as spinning discs. They come back. Meanwhile it is bare there.
 * - "rust": it lifts its plates and shoots needles of rust in rings with gaps.
 * - "wall": its plates stand up side by side as a wall and push down. Needles fall out of the joints: the safe place is
 *   under a plate.
 * - "call": it knocks on the open well, and its young come out.
 * - "drink": it bends down to the water. If nobody disturbs it, it mends a plate.
 * - "wheel": it rolls so fast that its plates glow: around the arena, into the middle and out again, with a track of sparks.
 */
export type IronAttack =
  "roll" | "bank" | "slam" | "discs" | "rust" | "wall" | "call" | "drink" | "wheel";

/** One phase of the Iron Woodlouse. */
export type IronPhase = {
  /** The phase starts when its hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Its attacks, in this order, again and again. An attack never comes two times in a row. */
  attacks: readonly IronAttack[];
  /** Between two attacks it walks over Seven for this time. Then it turns round: it bends, and its gaps open. */
  walkSeconds: number;
  /** Its roll: this speed, and this many bounces until it comes home. */
  rollSpeed: number;
  bounces: number;
  /** Its slam: this many bricks, and this many at each bounce of its roll. */
  bricks: number;
  bounceBricks: number;
  /** Its discs: this many plates fly. */
  discs: number;
  /** Its rust: this many rings. */
  rings: number;
  /** The speed of its needles of rust in a ring, and the time that a brick falls. */
  rustSpeed: number;
  brickSeconds: number;
  /** The vault crumbles: one brick falls on Seven each time after this. */
  crumbleSeconds: number;
};

export const IRON_WOODLOUSE = {
  /** The circle of its middle plate, and of its ball. The whole animal is about 380 units long. */
  radius: 100,
  hitPoints: 24000,
  /** It rolls in from far over the top edge. */
  entryReach: 120,
  entrySeconds: ARRIVAL.seconds,
  /**
   * A heap of crates stands on the cover. It rattles (from the end of the arrival), and after `crateSeconds` an iron ball
   * breaks through it, rolls down to `floorY` and stands. Then it unrolls, sees Seven and walks up to its line. In a new
   * try there are no crates: the ball lies there.
   */
  entrance: {
    floorY: 40,
    unawareSeconds: 2.9,
    noticeSeconds: 1.3,
    riseSeconds: 0.9,
    sitting: 0,
    again: { unawareSeconds: 0.2, noticeSeconds: 0.7, riseSeconds: 0.5 },
  } satisfies FloorEntrance,
  crates: { y: 185, crateSeconds: 1.5, rollSeconds: 0.75, from: 620 },
  roarSeconds: 1.9,
  rageSeconds: 1.7,
  /** Its mouth is this far under its middle. The rings of its cry come out of it. */
  mouthY: -60,
  /**
   * Its body: seven plates in a row from the head (0) to the tail (6). `gap` is the distance between two plates on the axis,
   * `radii` the half widths. In a curve, its axis bends by `bend` over its full length.
   */
  body: { gap: 41, radii: [74, 92, 101, 105, 101, 91, 72], bend: 1.5 },
  /**
   * The part of the damage of a hit: on a closed plate (`closed`), in an open gap (`open`), on a place without a plate
   * (`bare`), on the soft half after the moult (`soft` when it is fresh, down to `hardening` when it is hard again), and on
   * the glowing iron (`hot`).
   */
  damage: { closed: 0.2, open: 1.4, bare: 1.05, soft: 1.2, hardening: 0.45, hot: 0.6 },
  /**
   * Its plates from phase 2 on: each hit on a closed plate wears it. After `hitPoints` of damage it breaks off for the
   * whole fight. A coat on the stones (chili heats the iron, resin glues the rust and tears it off) wears it `coat` times as
   * fast. At least `least` plates stay. A hit on a plate in the wall counts `wall` times.
   */
  plates: { hitPoints: 330, coat: 1.35, wall: 1.5, least: 2 },
  /** Its walk: at `speed` over Seven, at least `edge` from the sides of the field. It turns round in `turnSeconds`. */
  walk: { speed: 190, edge: 340, turnSeconds: 1.15, ahead: 110 },
  /** A lamp that flares up nearer than this dazzles it: its gaps open for `seconds`, and not again before `restSeconds`. */
  dazzle: { near: 300, seconds: 1.3, restSeconds: 6 },
  /** A ball of one of its young at full speed takes this much from it, and its gaps open for `openSeconds`. */
  young: { damage: 170, openSeconds: 0.7 },
  /** At the start of these phases, one drop falls for sure. */
  helpPhases: [3, 5],
  phases: {
    1: {
      from: 1,
      attacks: ["roll", "slam", "bank", "slam"],
      walkSeconds: 0.7,
      rollSpeed: 780,
      bounces: 2,
      bricks: 9,
      bounceBricks: 3,
      discs: 0,
      rings: 0,
      rustSpeed: 255,
      brickSeconds: 1.15,
      crumbleSeconds: 3.5,
    },
    2: {
      from: 0.8,
      attacks: ["discs", "rust", "wall", "bank"],
      walkSeconds: 0.6,
      rollSpeed: 820,
      bounces: 2,
      bricks: 9,
      bounceBricks: 3,
      discs: 3,
      rings: 3,
      rustSpeed: 265,
      brickSeconds: 1.12,
      crumbleSeconds: 2.5,
    },
    3: {
      from: 0.6,
      attacks: ["roll", "rust", "slam", "discs"],
      walkSeconds: 0.7,
      rollSpeed: 850,
      bounces: 3,
      bricks: 10,
      bounceBricks: 3,
      discs: 3,
      rings: 3,
      rustSpeed: 280,
      brickSeconds: 1.08,
      crumbleSeconds: 2,
    },
    4: {
      from: 0.4,
      attacks: ["call", "drink", "rust", "bank"],
      walkSeconds: 0.5,
      rollSpeed: 870,
      bounces: 3,
      bricks: 10,
      bounceBricks: 3,
      discs: 4,
      rings: 3,
      rustSpeed: 300,
      brickSeconds: 1,
      crumbleSeconds: 1.5,
    },
    5: {
      from: 0.2,
      attacks: ["wheel", "discs", "slam", "wheel", "rust", "roll"],
      walkSeconds: 0.3,
      rollSpeed: 960,
      bounces: 4,
      bricks: 12,
      bounceBricks: 4,
      discs: 4,
      rings: 4,
      rustSpeed: 325,
      brickSeconds: 0.92,
      crumbleSeconds: 1.15,
    },
  } satisfies Record<PhaseNumber, IronPhase>,
  /**
   * Its roll: it rolls up in `curlSeconds` and spins for `windSeconds`: it turns to its goal, scrapes sparks off the stone
   * and draws back by `back`. Its direction is fixed for the last `lockSeconds`. At each bounce its gaps open for
   * `bounceOpenSeconds`. After the last bounce it comes home in a curve in `homeSeconds` and lies dizzy for `dizzySeconds`.
   * Then it unrolls in `unrollSeconds`.
   */
  roll: {
    curlSeconds: 0.45,
    windSeconds: 1.05,
    lockSeconds: 0.25,
    back: 46,
    bounceOpenSeconds: 0.4,
    homeSeconds: 1.1,
    dizzySeconds: 1.6,
    unrollSeconds: 0.45,
  },
  /** Its slam: it rears up for `rearSeconds` (its belly is bare), falls, and stands for `afterSeconds`. */
  slam: { rearSeconds: 1, fallSeconds: 0.16, afterSeconds: 0.8 },
  /**
   * A brick out of the vault: its shadow grows for the `brickSeconds` of its phase, then it lands and hurts in its circle. The rubble lies
   * for `rubbleSeconds`. The bricks fall at least `apart` from each other. The first one falls on Seven.
   */
  brick: { radius: 46, rubbleSeconds: 1.6, apart: 122, spread: 370 },
  /**
   * Its discs: it braces for `braceSeconds`, then a plate flies each `everySeconds`: in a loop of `flySeconds` to the place
   * of Seven and back. The loop is `wide` to the side. A disc keeps the wear of its plate: shot down, the plate is lost. From
   * phase `ringPhase` on, a ring of rust flies too, after `ringSeconds`.
   */
  discs: {
    braceSeconds: 0.75,
    everySeconds: 0.32,
    flySeconds: 2,
    wide: 170,
    over: 70,
    ringSeconds: 1.1,
    ringPhase: 3,
    radius: 36,
    spin: 2.4,
  },
  /**
   * Its rust: its plates lift for `shakeSeconds`, then a ring of `needles` flies each `everySeconds`. `gaps` gaps are
   * `gap` (radians) wide, one of them is `least` to `most` beside Seven. Its plates stay open.
   */
  rust: {
    shakeSeconds: 0.75,
    everySeconds: 0.75,
    needles: 40,
    radius: 10,
    from: 120,
    gaps: 4,
    gap: 0.36,
    least: 0.18,
    most: 0.34,
    afterSeconds: 0.5,
  },
  /**
   * Its wall: in `spreadSeconds` its plates stand up side by side, `gap` apart. They push down to `lowest` in
   * `pushSeconds` and go back in `backSeconds`. Each `everySeconds`, needles fall out of every other joint at `speed`.
   */
  wall: {
    spreadSeconds: 0.8,
    gap: 98,
    radius: 46,
    joint: 15,
    lowest: -60,
    pushSeconds: 3.8,
    backSeconds: 1,
    everySeconds: 0.5,
    speed: 380,
    edge: 400,
  },
  /**
   * Its moult: it strains for `strainSeconds`. Then the shell of one half slips off. The soft half gets hard again in
   * `softSeconds`. Then the other half moults. Its iron half stays over Seven, at `speed`.
   */
  moult: { strainSeconds: 1.5, softSeconds: 12, speed: 150 },
  /** An old shell: it stops stones and needles. Its ball rolls over it: it bursts into `shards` pieces. */
  shell: { radius: 58, hitPoints: 150, shards: 7, shardSpeed: 210, most: 3, y: 35 },
  /**
   * The open well: the hole in the cover. At the start of phase 4 it leaps (`leapSeconds`) and breaks through. From then on
   * it walks on the line `top` behind the well.
   */
  well: { ...WELL_COVER, radius: 158, leapSeconds: 0.75, top: 272 },
  /**
   * Its young: it knocks for `knockSeconds`, then `count` woodlice come out of the well, one each `everySeconds`, at
   * `speed`. There are never more than `most`.
   */
  call: { knockSeconds: 0.9, count: 8, everySeconds: 0.2, speed: 330, most: 11 },
  /**
   * Its drink: it bends down in `bendSeconds` and drinks for `drinkSeconds`. Then a plate is mended. A ball of its young or
   * `disturb` hit points of damage make it choke: its gaps are open for `chokeSeconds`. Its wet face takes the full damage.
   */
  drink: { bendSeconds: 0.6, drinkSeconds: 2.8, chokeSeconds: 1.9, disturb: 170 },
  /**
   * Its wheel: it heats up for `heatSeconds`. Then it runs `laps` times around the middle, on a way of the half axes
   * `wide` and `high`, which shrinks to the part `inner` in the middle of the run. At the two ends it slows down to the
   * part `slow` and opens. Its track burns for `trackSeconds` (the last `trackColdSeconds` do not hurt), each `trackEvery` units a flame of the radius `trackRadius`.
   * At the end it leaps over the well to its line in `leapSeconds` and cools down for `coolSeconds`, with open gaps.
   */
  wheel: {
    heatSeconds: 1.3,
    speed: 900,
    laps: 1.5,
    wide: 590,
    high: 318,
    inner: 0.66,
    slow: 0.4,
    trackSeconds: 0.95,
    trackColdSeconds: 0.2,
    trackEvery: 46,
    trackRadius: 30,
    leapSeconds: 0.8,
    coolSeconds: 2.3,
  },
  /** At its death, this many clumps of pollen. */
  lootClumps: 22,
};

/** The number of its plates. */
export const IRON_PLATES = IRON_WOODLOUSE.body.radii.length;

/** A plate that flies, or an old shell: what the shared tables of the kinds need. */
export const IRON_PART = {
  radius: IRON_WOODLOUSE.discs.radius,
  hitPoints: IRON_WOODLOUSE.shell.hitPoints,
};

/** The shape of its body now, for the sim and for the figure. */
export type IronShape = {
  /** 0: flat on its legs. 1: a ball. */
  curl: number;
  /** The bend of its axis, from -1 (to its right) to 1 (to its left). */
  bend: number;
  /** 0: its plates lie on its back. 1: they stand side by side as a wall. */
  spread: number;
};

/** How one of its plates looks now. */
export type IronPlateLook = {
  /** The stage of its cracks: 0 (whole) to 3 (nearly broken). */
  cracks: number;
  /** True for a place without a plate: it is broken, or it flies. */
  bare: boolean;
  /** How soft it is after the moult: 1 (fresh and pale) to 0 (iron). */
  soft: number;
};

/** What the figure must know of it. */
export type IronLook = IronShape & {
  /** How far the gaps between its plates are open, from 0 to 1. */
  open: number;
  /** How much it glows, from 0 to 1. */
  heat: number;
  plates: IronPlateLook[];
};

/** The place of a plate in the frame of its body: `x` to its head, `y` to its left, and the turn of the plate. */
export type PlatePlace = { x: number; y: number; angle: number; radius: number };

/** The places of its seven plates, from the head to the tail. */
export function ironPlatePlaces({ curl, bend, spread }: IronShape): PlatePlace[] {
  const { gap, radii, bend: most } = IRON_WOODLOUSE.body;
  const { gap: wallGap, radius: wallRadius } = IRON_WOODLOUSE.wall;
  const step = (gap + (wallGap - gap) * spread) * (1 - curl);
  const last = radii.length - 1;
  const turn = (bend * most) / last;
  return radii.map((flat, plate) => {
    const from = last / 2 - plate;
    // On a circle: the chord of the part of the arc from its middle to this plate.
    const angle = turn * from;
    const chord = Math.abs(turn) < 1e-6 ? from : Math.sin(angle / 2) / Math.sin(turn / 2);
    const round = flat + (IRON_WOODLOUSE.radius - flat) * curl;
    return {
      x: Math.cos(angle / 2) * chord * step,
      y: Math.sin(angle / 2) * chord * step,
      angle,
      radius: round + (wallRadius - round) * spread,
    };
  });
}
