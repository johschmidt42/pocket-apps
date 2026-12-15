import type { EnemyKindName } from "../content/enemies.ts";
import type { Figure, FigurePose, Part } from "../models/model.ts";
import { ease } from "../models/pose.ts";
import { BOSS_DEATH } from "../content/boss-death.ts";

/**
 * What a shot enemy leaves (the user's idea of 2026-12-10, a test with the enemies of the tutorial on 2026-12-15): a
 * leg or a wing that a hit tore off, and a stain on the ground where it died. Only the picture: the sim does not know
 * them, and an enemy without a leg flies and fights as before.
 */
export type Remains = {
  /**
   * The parts that can come off, by their names in the figure (each with its children). A hit that the enemy lives
   * through can tear off one of them, and its death tears off more.
   */
  loose: readonly string[];
  /**
   * The parts that a hit that the enemy lives through can tear off: its wings, which the player sees. A leg is too
   * thin to see. Its death tears off any part of `loose`.
   */
  wings: readonly string[];
  /** The colors of its stain on the ground (`STAINS`). */
  stain: StainKind;
  /** The full width of its stain, in field units. */
  size: number;
  /** The stain comes this long after the death, in seconds: when the body is on the ground, or when a boss bursts. */
  stainDelay: number;
};

/** The colors of the stains: the juice of an insect, and the acid of a caterpillar. Their order is the order in the shader. */
export const STAINS = ["juice", "embers", "sap", "acid"] as const;
export type StainKind = (typeof STAINS)[number];

const ANT_PARTS = [
  "wing-right",
  "wing-left",
  "wing-small-right",
  "wing-small-left",
  "leg-front-right",
  "leg-front-left",
  "leg-mid-right",
  "leg-mid-left",
  "leg-rear-right",
  "leg-rear-left",
] as const;

const ANT_WINGS = ["wing-right", "wing-left", "wing-small-right", "wing-small-left"] as const;
const APHID_WINGS = ["wing-right", "wing-left"] as const;

const APHID_PARTS = [
  "wing-right",
  "wing-left",
  "leg-front-right",
  "leg-front-left",
  "leg-mid-right",
  "leg-mid-left",
  "leg-rear-right",
  "leg-rear-left",
] as const;

/** A stain comes when the body is on the ground, this long after the death. */
const FALL_SECONDS = 0.3;
/** The width of the stain of a small insect. */
const STAIN_SIZE = 64;

/** The kinds that leave remains. Today the enemies of the tutorial: the test of the user. */
export const REMAINS: Partial<Record<EnemyKindName, Remains>> = {
  ant: {
    loose: ANT_PARTS,
    wings: ANT_WINGS,
    stain: "juice",
    size: STAIN_SIZE,
    stainDelay: FALL_SECONDS,
  },
  fireant: {
    loose: ANT_PARTS,
    wings: ANT_WINGS,
    stain: "embers",
    size: STAIN_SIZE,
    stainDelay: FALL_SECONDS,
  },
  aphid: {
    loose: APHID_PARTS,
    wings: APHID_WINGS,
    stain: "sap",
    size: STAIN_SIZE,
    stainDelay: FALL_SECONDS,
  },
  // A caterpillar bursts: it leaves no parts, only a burn of its acid.
  caterpillar: { loose: [], wings: [], stain: "acid", size: 120, stainDelay: FALL_SECONDS },
  // The caterpillar of the peacock butterfly: the big caterpillar calls them. It shoots its spines: a green stain.
  peacock: { loose: [], wings: [], stain: "sap", size: 90, stainDelay: FALL_SECONDS },
  // The mini boss of the tutorial (the user asked for it): a large burn of acid, at the big blast of its death.
  bigcaterpillar: {
    loose: [],
    wings: [],
    stain: "acid",
    size: 330,
    stainDelay: BOSS_DEATH.blastSeconds,
  },
};

/** The numbers of the remains. All lengths are in field units, all times in seconds. */
export const REMAINS_LOOK = {
  /** The chance that a hit that the enemy lives through tears off a part, and the most parts that it loses so. */
  hitChance: 0.75,
  hitParts: 2,
  /** An enemy without a wing on one side leans to that side this much (radians), and it wobbles at this speed. */
  tilt: 0.22,
  wobble: 9,
  /** The parts that its death tears off. */
  deathParts: 2,
  /** A part flies this long until it lies on the ground. Its speed, away from the body. */
  flySeconds: 0.55,
  slowest: 150,
  fastest: 320,
  /** How fast it gets slower in the air, and how fast it turns (radians per second). */
  drag: 2.6,
  spin: 14,
  /** On the ground, far below, it looks this much smaller than on the enemy. */
  landedSize: 0.62,
  /** A part on the ground gets this much darker: it lies in the shade of the plants. */
  landedShade: 0.6,
  /** How clear a part on the ground is. */
  landedOpacity: 0.8,
  /** A part lies this long, and then it fades in this time. */
  lieSeconds: 7,
  fadeSeconds: 1.5,
  /** A stain spreads in this time. */
  spreadSeconds: 0.14,
  /** A stain stays this long, and then it fades in this time. */
  stainSeconds: 9,
  stainFadeSeconds: 2.5,
  /** The most stains and parts at the same time: the oldest go first. */
  mostStains: 48,
  mostPieces: 40,
} as const;

/** The remains of a kind, or `null` for a kind that leaves nothing. */
export function remainsOf(kind: EnemyKindName): Remains | null {
  return REMAINS[kind] ?? null;
}

/**
 * The parts that come off now, out of `parts` that the enemy still has. `count` parts at most, picked with `random`.
 * Each part comes off once.
 */
export function partsToLose(
  parts: readonly string[],
  lost: ReadonlySet<string>,
  count: number,
  random: () => number,
): string[] {
  const left = parts.filter((name) => !lost.has(name));
  const picked: string[] = [];
  while (picked.length < count && left.length > 0) {
    const index = Math.min(Math.floor(random() * left.length), left.length - 1);
    picked.push(...left.splice(index, 1));
  }
  return picked;
}

/**
 * The tilt of an enemy that lost wings, in radians: it flies a little crooked, to the side of the wings that it lost.
 * 0 with the same wings on both sides.
 */
export function tiltOf(remains: Remains, lost: ReadonlySet<string>): number {
  let tilt = 0;
  for (const name of remains.wings) {
    if (lost.has(name)) tilt += name.endsWith("right") ? -REMAINS_LOOK.tilt : REMAINS_LOOK.tilt;
  }
  return tilt;
}

/** How far a part flew since it came off at the speed `speed`, after `seconds`: it gets slower in the air. */
export function flown(speed: number, seconds: number): number {
  const { drag, flySeconds } = REMAINS_LOOK;
  const time = Math.min(seconds, flySeconds);
  return (speed * (1 - Math.exp(-drag * time))) / drag;
}

/** The size of a flying part, from 1 at the start to `landedSize` on the ground: it falls away from the camera. */
export function fallSize(seconds: number): number {
  const { landedSize, flySeconds } = REMAINS_LOOK;
  return 1 - (1 - landedSize) * ease(Math.min(seconds / flySeconds, 1));
}

/** How clear a thing is that stays `stay` seconds and then fades in `fade` seconds, at its age `seconds`. */
export function fadeOf(seconds: number, stay: number, fade: number): number {
  return 1 - Math.min(Math.max((seconds - stay) / fade, 0), 1);
}

/** How far a stain spread, from 0 at its start to 1, at its age `seconds`. It splashes: fast at first. */
export function spreadOf(seconds: number): number {
  const part = Math.min(Math.max(seconds / REMAINS_LOOK.spreadSeconds, 0), 1);
  return 1 - (1 - part) ** 3;
}

/** Finds a part and its children in a figure. */
function findPart(part: Part, name: string): Part | null {
  if (part.name === name) return part;
  for (const child of part.parts ?? []) {
    const found = findPart(child, name);
    if (found !== null) return found;
  }
  return null;
}

/** A copy of a part with its joint at the middle and no turn of its own. */
function atJoint(part: Part): Part {
  const copy = { ...part };
  delete copy.at;
  delete copy.turn;
  delete copy.face;
  return copy;
}

const STILL: FigurePose = { parts: {}, flash: 0 };
const pieces = new Map<string, Figure | null>();

/**
 * A figure of one part of a figure, with its children: a leg or a wing that flies off. Its joint is the middle of the
 * new figure, with no turn: the view turns it as the part was turned. `null` for a name that the figure does not have.
 */
export function pieceOf(figure: Figure, name: string): Figure | null {
  const key = `${figure.name} ${name}`;
  const known = pieces.get(key);
  if (known !== undefined) return known;
  const part = findPart(figure.spec.root, name);
  const piece: Figure | null =
    part === null
      ? null
      : {
          name: `${figure.name}-${name}`,
          label: figure.label,
          spec: { ...figure.spec, root: { name: "piece", parts: [atJoint(part)] } },
          motions: [{ name: "still", label: "Still", seconds: null }],
          pose: () => STILL,
        };
  pieces.set(key, piece);
  return piece;
}
