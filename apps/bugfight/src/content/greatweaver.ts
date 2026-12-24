import type { PhaseNumber } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Great Weaver ("Die Große Weberin"), the boss at the end of chapter 8 (the cave). She is a huge, very old
// orb weaver. Her web is the arena: it hangs over a deep shaft, and it is alive. It trembles before all that she does. She plays
// it as a harp: a wave runs along a thread, and then the thread strikes. The player can cut the web: a stone on the knot of a
// panel tears it. She breaks in where a panel is gone: her weak moment. See `sim/greatweaver.ts` (her moves),
// `sim/greatweaver-web.ts` (the shape of her web and its panels), `sim/greatweaver-strings.ts` (her harp),
// `sim/greatweaver-body.ts` (her body), `sim/greatweaver-legs.ts` (her steps from thread to thread) and
// `sim/greatweaver-prey.ts` (her nets, her cocoons and her young). All lengths are in field units, all times in seconds, all
// angles in radians.

/** The boss fight with the Great Weaver: the height of the hub of her web. */
export type GreatWeaverGroup = {
  /** The height, in field units from the middle of the field (y up). */
  hub: number;
};

/** Her nets, her cocoons and her young. They come only in the fight: their groups have none at the start. */
export type WeaverPreyGroup = { count: number };

/**
 * The attacks of the Great Weaver:
 * - "harp": she plucks threads of her web. A wave runs along each one, then the whole thread strikes.
 * - "ring": two pulses run around a ring of the web, from both sides to the place of Seven. Where they meet, a star bursts.
 * - "rush": her lane shows, then she runs at Seven. In phase 5 several times in a row: her hunt.
 * - "nets": she throws nets of silk. They stay on the web for a while.
 * - "cocoons": she hangs up cocoons. Her young come out of them.
 * - "climb": she climbs up to the camera, her shadow hunts Seven, and she drops down on it. Then again.
 * - "pour": her young pour from her back and run over the web in a pattern.
 */
export type WeaverAttack = "harp" | "ring" | "rush" | "nets" | "cocoons" | "climb" | "pour";

/** One stroke of her harp: the threads that it plucks, counted from the thread that is nearest to Seven. */
export type WeaverStroke = readonly number[];

/** One phase of the Great Weaver. */
export type WeaverPhase = {
  /** The phase starts when her hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Her attacks, in this order, again and again. */
  attacks: readonly WeaverAttack[];
  /** She stands and waits for this time before each attack. */
  standSeconds: number;
  /** Her speed on the threads. */
  walkSpeed: number;
  /** The strokes of her harp, one each `strokeSeconds`. The wave runs for `waveSeconds`, then the thread strikes. */
  strokes: readonly WeaverStroke[];
  strokeSeconds: number;
  waveSeconds: number;
  /** A thread that strikes throws off this many pearls of glue to each side. */
  spray: number;
  /** The rings that she plucks, one after the other, and the pearls of a star. */
  rings: number;
  star: number;
  /** Her rushes in a row, the warning of each one, and her speed. */
  rushes: number;
  braceSeconds: number;
  rushSpeed: number;
  /** The nets of a throw, and the cocoons. */
  nets: number;
  cocoons: number;
  /** Her drops in a row, and the time in which her shadow hunts Seven. */
  drops: number;
  huntSeconds: number;
  /** She mends the holes in her web. */
  mends: boolean;
};

const PHASE_1: WeaverPhase = {
  from: 1,
  attacks: ["harp", "rush", "ring", "rush"],
  standSeconds: 0.55,
  walkSpeed: 430,
  strokes: [[0], [0], [0], [-1, 1]],
  strokeSeconds: 0.52,
  waveSeconds: 0.78,
  spray: 0,
  rings: 1,
  star: 10,
  rushes: 1,
  braceSeconds: 0.85,
  rushSpeed: 1350,
  nets: 2,
  cocoons: 2,
  drops: 2,
  huntSeconds: 1.25,
  mends: true,
};

export const GREAT_WEAVER = {
  /** The circle of her waist. Her body is about 270 units long, and her legs span more than 600. */
  radius: 46,
  hitPoints: 12000,
  /** Her figure reaches this far from her middle. */
  entryReach: 300,
  entrySeconds: ARRIVAL.seconds,
  /**
   * Her entrance: the empty web comes with the ground. After the arrival it hangs still for `stillSeconds`. Then it trembles,
   * more and more, for `trembleSeconds`: her eyes shine deep in the shaft. She climbs up out of it in `riseSeconds`, sees Seven
   * (`noticeSeconds`), and cries out. A new try after a death has the short times `again`.
   */
  entrance: {
    arrivalSeconds: ARRIVAL.seconds,
    stillSeconds: 0.7,
    trembleSeconds: 1.7,
    riseSeconds: 1.7,
    noticeSeconds: 1.1,
    again: {
      arrivalSeconds: 0,
      stillSeconds: 0,
      trembleSeconds: 0.35,
      riseSeconds: 0.75,
      noticeSeconds: 0.35,
    },
  },
  roarSeconds: 2.1,
  rageSeconds: 1.8,
  /** In her cry she faces down the screen: her mouth is this far under her middle. */
  mouthY: -105,
  /** The circles of her body along her axis, from her middle: `along` to her head (negative: to the end of her back). */
  body: [
    { along: 62, radius: 38 },
    { along: 6, radius: 34 },
    { along: -58, radius: 64 },
    { along: -108, radius: 46 },
  ],
  /** In a rush, the claws of her front legs hurt too: this far ahead, to both sides. */
  claws: { along: 128, across: 46, radius: 24 },
  /** The part of the damage of a hit. `young`: while her young sit on her back. `weak`: she hangs in a hole of her web. */
  damage: { normal: 1, young: 0.7, tired: 1.4, weak: 2.1 },
  /**
   * Her web: the half width and the half height of the orb, its spokes, and its rings (parts of the way from the hub to the
   * edge). The threads of the spiral lie between `free` and the edge.
   */
  web: {
    halfWidth: 810,
    halfHeight: 480,
    spokes: 16,
    rings: [0.2, 0.27, 0.34, 0.41, 0.48, 0.55, 0.62, 0.69, 0.76, 0.83, 0.9, 0.97],
    free: 0.17,
  },
  /**
   * The panels of her web: `sectors` around the hub, in two bands. A panel goes from one strong spoke to the next one, over a
   * thin one between them. Its knot sits on the thin spoke at `knots`. `strength`: the damage that tears it. After a hit it
   * trembles for `shakeSeconds`. A hole is at least `openSeconds` old before she mends it.
   */
  panels: {
    sectors: 8,
    middle: 0.58,
    knots: [0.4, 0.76],
    knotRadius: 21,
    strength: 520,
    shakeSeconds: 0.35,
    openSeconds: 5,
  },
  /** In phase 5 these panels tear for good. */
  lastTear: [9, 11, 12, 14],
  /** Her places on the strong threads: the number of the spoke (0 is right, 4 is up) and the part of the way to the edge. */
  stands: [
    { spoke: 0, part: 0 },
    { spoke: 2, part: 0.36 },
    { spoke: 6, part: 0.36 },
    { spoke: 0, part: 0.34 },
    { spoke: 8, part: 0.34 },
    { spoke: 4, part: 0.32 },
  ],
  /** Her body turns `turn` radians in a second, and `fast` in a rush. */
  turn: 3.4,
  fastTurn: 9,
  /**
   * Her harp: a thread strikes for `strikeSeconds`, `half` to each side. Her first stroke comes after `liftSeconds`, and she
   * lets the threads ring out for `endSeconds`. The pearls of the spray fly at `spraySpeed`.
   */
  harp: {
    liftSeconds: 0.4,
    endSeconds: 0.7,
    strikeSeconds: 0.2,
    half: 15,
    spraySpeed: 210,
  },
  /**
   * The ring: two pulses run for `seconds` from the far side to the place of Seven. They hurt in `radius`. The next ring comes
   * after `againSeconds`. The place is between `least` and `most` of the way to the edge.
   */
  ring: {
    seconds: 1.15,
    againSeconds: 0.75,
    radius: 17,
    least: 0.3,
    most: 0.97,
    starSpeed: 300,
    endSeconds: 0.8,
  },
  /** The pearls of glue: all her shots. */
  pearlRadius: 10,
  /**
   * Her rush: she turns with Seven, and her lane is fixed for the last `lockSeconds`. She runs `beyond` past him and slides for
   * `brakeSeconds`. After several rushes she pants for `pantSeconds`. The lane is `width` wide to each side.
   */
  rush: { lockSeconds: 0.3, beyond: 170, brakeSeconds: 0.32, pantSeconds: 1.9, width: 66 },
  /** A hole in the web catches her: she breaks in for `fallSeconds`, and she hangs there. Then she pulls herself up. */
  hang: { seconds: 3, fallSeconds: 0.35, upSeconds: 0.5 },
  /** She mends a hole for this time. She sits at its edge. */
  mendSeconds: 1.15,
  /** She throws a net or a cocoon each `everySeconds`, after `liftSeconds`. It flies for `flySeconds`. */
  throwing: { liftSeconds: 0.45, everySeconds: 0.24, flySeconds: 0.75, endSeconds: 0.45 },
  /**
   * Her climb: she gathers for `crouchSeconds` and is near the camera after `upSeconds`. Her shadow hunts Seven at `shadowSpeed`
   * and stops for `stopSeconds`: there she lands, `fallSeconds` before the end. The landing hurts in `radius`. She gets up in
   * `riseSeconds`, and between two drops in `againSeconds`. High up, she is `larger` times as large.
   */
  climb: {
    crouchSeconds: 0.5,
    upSeconds: 0.55,
    shadowSpeed: 600,
    stopSeconds: 0.55,
    fallSeconds: 0.17,
    radius: 128,
    riseSeconds: 0.75,
    againSeconds: 0.35,
    larger: 1.1,
  },
  /**
   * The web answers a landing: a wave runs out at `waveSpeed`. Where it finds the knot of a whole panel, the knot shines for
   * `warnSeconds` and throws `pearls` away from her. A panel with a hole stays still.
   */
  answer: { waveSpeed: 900, warnSeconds: 0.45, pearls: 3, spread: 0.28, speed: 330 },
  /** Her young leave her back: she shakes for `shakeSeconds` first, and the pattern runs for `seconds`. */
  pour: { shakeSeconds: 0.7, seconds: 2.4, backSeconds: 5 },
  /** At the start of these phases, one drop falls for sure. */
  helpPhases: [3, 5],
  phases: {
    1: PHASE_1,
    2: {
      ...PHASE_1,
      from: 0.8,
      attacks: ["nets", "harp", "cocoons", "rush", "ring"],
      standSeconds: 0.45,
      walkSpeed: 470,
      strokes: [[0], [-1, 1], [0], [-2, 2], [-1, 0, 1]],
      strokeSeconds: 0.48,
      waveSeconds: 0.74,
      rings: 2,
      rushes: 2,
      braceSeconds: 0.72,
      rushSpeed: 1450,
      nets: 3,
    },
    3: {
      ...PHASE_1,
      from: 0.6,
      attacks: ["climb", "harp", "nets", "climb", "ring", "rush"],
      standSeconds: 0.4,
      walkSpeed: 500,
      strokes: [[0], [-1, 1], [0, -3, 3], [-1, 1], [0]],
      strokeSeconds: 0.46,
      waveSeconds: 0.7,
      spray: 3,
      rings: 2,
      star: 12,
      rushes: 2,
      braceSeconds: 0.66,
      rushSpeed: 1500,
      nets: 3,
      drops: 3,
      huntSeconds: 1.05,
    },
    4: {
      ...PHASE_1,
      from: 0.4,
      attacks: ["pour", "rush", "harp", "climb", "cocoons", "ring"],
      standSeconds: 0.34,
      walkSpeed: 540,
      strokes: [[0], [-1, 1], [-2, 0, 2], [-3, -1, 1, 3], [0]],
      strokeSeconds: 0.45,
      waveSeconds: 0.66,
      spray: 3,
      rings: 3,
      star: 12,
      rushes: 2,
      braceSeconds: 0.6,
      rushSpeed: 1600,
      cocoons: 3,
      drops: 2,
      huntSeconds: 0.95,
    },
    5: {
      ...PHASE_1,
      from: 0.2,
      attacks: ["rush", "harp", "pour", "rush", "climb"],
      standSeconds: 0.28,
      walkSpeed: 640,
      strokes: [
        [0, 2, 4, 6, 8, 10, 12, 14],
        [1, 3, 5, 7, 9, 11, 13, 15],
        [0, 2, -2],
        [-1, 1],
      ],
      strokeSeconds: 0.62,
      waveSeconds: 0.7,
      spray: 2,
      rings: 2,
      star: 12,
      rushes: 4,
      braceSeconds: 0.46,
      rushSpeed: 1750,
      drops: 3,
      huntSeconds: 0.75,
      mends: false,
    },
  } satisfies Record<PhaseNumber, WeaverPhase>,
  /** At her death, this many clumps of pollen. */
  lootClumps: 30,
};

/** A net of silk: it flies in a bow, opens on the web, and stays for `seconds`. It hurts, and it stops the stones. */
export const WEAVER_NET = {
  radius: 46,
  hitPoints: 520,
  seconds: 9,
  fadeSeconds: 0.5,
  /** The nets land this far apart. */
  apart: 210,
};

/** A cocoon: it hangs on the web, and it trembles more and more. After `ripeSeconds`, `young` of her young come out. */
export const WEAVER_COCOON = {
  radius: 34,
  hitPoints: 700,
  ripeSeconds: 4.6,
  young: 5,
};

/**
 * Her young. In a pattern they run along the threads at `runSpeed`, from the hub out of the field. Out of a cocoon they scatter
 * for `scatterSeconds`. Then they hunt Seven for `huntSeconds` at `huntSpeed`, and turn `turn` radians in a second.
 */
export const WEAVERLING = {
  radius: 15,
  hitPoints: 60,
  runSpeed: 300,
  scatterSeconds: 0.4,
  huntSeconds: 4.5,
  huntSpeed: 250,
  turn: 2.6,
  /** No more than this many at a time. */
  most: 46,
  /** The gap between two young in a row, in seconds. */
  rowSeconds: 0.2,
};

/** The number of her legs. The legs 0 to 3 are her right ones, from the front to the back, and 4 to 7 her left ones. */
export const WEAVER_LEGS = 8;

/** The place of the feet of her right legs at rest: `along` her axis (more: to her head) and `across` it. */
export const WEAVER_FEET = [
  { along: 272, across: 150 },
  { along: 128, across: 258 },
  { along: -62, across: 222 },
  { along: -230, across: 168 },
] as const;

/** What the figure must know of her. */
export type WeaverLook = {
  /** The place of each foot from her middle, in field units: `x` to her right side, `y` to the end of her back. */
  feet: readonly { x: number; y: number; lift: number }[];
  /** How near she is to the camera, from 0 (on the web) to 1. */
  air: number;
  /** How far she broke in, from 0 to 1. */
  sunk: number;
  /** How many of her young sit on her back, from 0 to 1. */
  young: number;
};
