import { bodyOf, type EnemyKindName } from "../content/enemies.ts";
import { partNames, type Figure, type FigurePose, type Part } from "../models/model.ts";
import { isBossKind } from "../sim/boss.ts";
import { lookOf } from "./enemy-looks.ts";
import { ease } from "../models/pose.ts";
import { BOSS_DEATH } from "../content/boss-death.ts";

/**
 * What a shot enemy leaves (the user's idea of 2026-12-10; a test with the enemies of the tutorial on 2026-12-15, all
 * enemies since version 73.0): a leg or a wing that a hit tore off, and a stain on the ground where it died. Only the picture: the sim does not know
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
  /** The color of its stain on the ground (`STAIN_COLORS`). */
  stain: string;
  /**
   * The full width of its stain, in field units, when the view does not know the size of its figure: from the radius
   * of its body. A boss has always this width.
   */
  size: number;
  /**
   * The width of its stain for each unit of the size of its figure when it died (`FigureView.bodySize()`): a larger
   * enemy leaves a larger stain (the user, 2026-12-15). `null` for a boss: its stain has the width `size`.
   */
  splash: number | null;
  /** The stain comes this long after the death, in seconds: when the body is on the ground, or when a boss bursts. */
  stainDelay: number;
};

/** A stain comes when the body is on the ground, this long after the death. */
const FALL_SECONDS = 0.3;
/** The width of a stain for each unit of the radius of the body (when the view knows no figure). */
const STAIN_PER_RADIUS = 3.2;
/** The width of a stain for each unit of the size of the figure: a little larger than the body and its wings. */
const STAIN_PER_SIZE = 1.1;
/** The stain of a boss, for each unit of its radius: it bursts. */
const BOSS_STAIN_PER_RADIUS = 4.1;

/**
 * The kinds that leave nothing: things that are not insects (drops, grains, plants, eggs, a nest, parts of a boss),
 * and the doubles of the giant mosquito, which are only a picture.
 */
const NO_REMAINS: ReadonlySet<EnemyKindName> = new Set<EnemyKindName>([
  "raindrop",
  "clod",
  "kernel",
  "lump",
  "pearl",
  "pondtile",
  "bottle",
  "rollball",
  "bigseed",
  "leafblade",
  "fallenleaf",
  "divachoir",
  "stagbranch",
  "ironpart",
  "caddispart",
  "caddisthing",
  "caddisnet",
  "deathwatchpart",
  "bikerpost",
  "watchcrystal",
  "drilllog",
  "paperwall",
  "nest",
  "eggcluster",
  "eggsac",
  "eggraft",
  "pupa",
  "puffball",
  "cattail",
  "waternut",
  "roachkinghead",
  "centipedesegment",
  "harvestmanfoot",
  "mosquitodouble",
  // Iron, not an animal.
  "knightshield",
  // The Great Weaver falls into the shaft: no ground is there. Her nets and her cocoons are silk.
  "greatweaver",
  "weavernet",
  "weavercocoon",
  // A shiny thing of the Fog Crow is metal.
  "crowthing",
]);

/**
 * The color of the stain of each kind that leaves one (the user, 2026-12-15: "die Farben sollen immer passend sein zu
 * den Gegnern"): the color that the player sees on the enemy, light enough to show on a dark ground. A black body
 * takes its brightest color. A mosquito and a horsefly leave the blood that they drank, a firefly its light, a
 * caterpillar the green of the leaves that it ate. The shader makes the edge darker.
 */
const STAIN_COLORS: Partial<Record<EnemyKindName, string>> = {
  ant: "#c8583a",
  carpenter: "#9a3a2a",
  fireant: "#ff6a2a",
  leafcutter: "#d88a34",
  woodant: "#c03a22",
  armyant: "#c07a34",
  kamikaze: "#d0a03a",
  hoverfly: "#ffb21e",
  trapjaw: "#9a5028",
  mosquito: "#b3202a",
  anopheles: "#b3202a",
  firefly: "#f2e04a",
  glowworm: "#c8f05a",
  caterpillar: "#9ade52",
  peacock: "#8a82a8",
  processionary: "#b0b2ba",
  earwig: "#b0602e",
  beetle: "#9a5a32",
  chafer: "#1a9a56",
  guard: "#c99a62",
  bombardier: "#e07a30",
  mortar: "#7a8a3a",
  stinkbug: "#a87a3a",
  wasp: "#ffc61a",
  hornet: "#f2ac16",
  harlequinlead: "#c83a2a",
  harlequin: "#ff8a1c",
  cuckoowasp: "#2a8ad0",
  housefly: "#c0b494",
  fruitfly: "#f0bd62",
  greenbottle: "#2cbc68",
  divingbeetle: "#beac62",
  waterscorpion: "#b5482a",
  whirligig: "#e08a35",
  strider: "#a8784e",
  damselfly: "#12b5a4",
  mayfly: "#f0e2b8",
  woodlouse: "#6a8ab8",
  cockroach: "#a85a2e",
  cellarspider: "#dcc79f",
  millipede: "#7a64a8",
  mealmoth: "#c9b7a1",
  silverfish: "#cfd9e6",
  fungusgnat: "#8f8a86",
  potatobeetle: "#d9803a",
  froghopper: "#c8a874",
  weaver: "#a85a2e",
  argiope: "#f2c623",
  mother: "#a8947c",
  spiderling: "#f0c93a",
  bigcaterpillar: "#8fd34f",
  antqueen: "#b03a22",
  soldier: "#c04428",
  bearer: "#c99a62",
  aphid: "#9ad45a",
  drone: "#8a6252",
  princess: "#d4912e",
  honeypot: "#f4b947",
  raft: "#e8481f",
  thief: "#2f9a52",
  roller: "#6a7aaa",
  chaser: "#ffc61a",
  lazyfly: "#7a92b8",
  dancemidge: "#6cc27c",
  midge: "#c8d46a",
  cleg: "#b3202a",
  cricket: "#d9a45c",
  hawkmoth: "#f2b73d",
  mealybug: "#b07a84",
  herder: "#6a4a40",
  owlbutterfly: "#c9a35e",
  crabspider: "#c9b26a",
  robberfly: "#a8854a",
  cicada: "#a3a552",
  locust: "#d9b45a",
  clickbeetle: "#a87a44",
  springtail: "#d9923a",
  cavecricket: "#d6b592",
  trapdoor: "#8a4a34",
  whipspider: "#8f6450",
  spitter: "#c08a52",
  ivybee: "#8f6c42",
  cranefly: "#a39c7e",
  admiral: "#7a4a5c",
  acornweevil: "#9a7440",
  wintermoth: "#8d8576",
  wintermothfemale: "#8d8576",
  seedcracker: "#8a5a44",
  giantcutter: "#b04e24",
  bulletant: "#8a5040",
  stagbeetle: "#a84a20",
  ironwoodlouse: "#8a9ab0",
  centipede: "#c0522a",
  harvestman: "#b4602a",
  flylord: "#5a6ca8",
  courtier: "#2f9e58",
  roachking: "#a85a2e",
  caddis: "#a8844e",
  deathwatch: "#9a7358",
  walkingleaf: "#9cbc5a",
  leafnymph: "#a8583a",
  waspqueen: "#f7b516",
  waspguard: "#f2ac14",
  dragonfly: "#3aa0d8",
  giantmosquito: "#b3202a",
  wriggler: "#a86a50",
  hatchling: "#8f96c8",
  mantis: "#b9c93c",
  ootheca: "#cdb88c",
  mantisnymph: "#b9c93c",
  greenknight: "#a9c25a",
  greatweaver: "#7f8f6a",
  weaverling: "#a89a78",
  knightsquire: "#a9c25a",
  thornking: "#8a5a3a",
  atlasmoth: "#b0583a",
  blackbiker: "#6a5a94",
  bikerbee: "#6a5a94",
  watchman: "#b8703a",
  // She leaves no juice: only dull down.
  fogcrow: "#6f6a70",
  diva: "#a9c98f",
  count: "#7a1c2c",
  countmoth: "#c98a5a",
  countbat: "#6a2c3e",
  drillmaster: "#8f7440",
  drillgrub: "#b9a583",
};

/** The color of a stain of a kind with no color in `STAIN_COLORS`: the juice of an insect, yellow green. */
const JUICE = "#c4cf3c";

/**
 * A color for the shader of the stains, as one number: 6 bits for each of red, green and blue. One value of the mark
 * is free for it, and a float holds such a whole number exactly.
 */
export function stainCode(color: string): number {
  const value = Number.parseInt(color.slice(1), 16);
  const six = (channel: number) => Math.round((((value >> channel) & 255) / 255) * 63);
  return six(16) * 4096 + six(8) * 64 + six(0);
}

/** The kinds whose stain is larger for their size: a caterpillar bursts. */
const BURSTS: ReadonlySet<EnemyKindName> = new Set<EnemyKindName>([
  "caterpillar",
  "peacock",
  "processionary",
]);
const BURST = 1.8;

/** A wing of a figure: the front and the hind wings, on the right and on the left. Not the spots on it. */
const WING = /^(wing|hindwing)(-(small|hind|fore))?-(right|left)$/;
/** A leg of a figure, with its number or its place: "leg-front-right", "leg-2-left", "leg-one-right". */
const LEG = /^leg-[a-z0-9]+-(right|left)$/;

const known = new Map<EnemyKindName, Remains | null>();

/**
 * The remains of a kind, or `null` for a kind that leaves nothing. Its wings and its legs come from the names of the
 * parts of its figure. A boss leaves no parts (its death is a big blast), only a large stain when it bursts.
 */
export function remainsOf(kind: EnemyKindName): Remains | null {
  const cached = known.get(kind);
  if (cached !== undefined) return cached;
  const remains = NO_REMAINS.has(kind) ? null : remainsOfBody(kind);
  known.set(kind, remains);
  return remains;
}

function remainsOfBody(kind: EnemyKindName): Remains {
  const stain = STAIN_COLORS[kind] ?? JUICE;
  const { radius } = bodyOf(kind);
  if (isBossKind(kind)) {
    return {
      loose: [],
      wings: [],
      stain,
      size: radius * BOSS_STAIN_PER_RADIUS,
      splash: null,
      stainDelay: BOSS_DEATH.blastSeconds,
    };
  }
  const names = partNames(lookOf(kind).figure.spec.root);
  const wings = names.filter((name) => WING.test(name));
  return {
    loose: [...wings, ...names.filter((name) => LEG.test(name))],
    wings,
    stain,
    size: radius * STAIN_PER_RADIUS,
    splash: STAIN_PER_SIZE * (BURSTS.has(kind) ? BURST : 1),
    stainDelay: FALL_SECONDS,
  };
}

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
