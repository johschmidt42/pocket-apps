import type { Trick } from "../content/campaign.ts";
import type { DropKind } from "../content/drops.ts";
import type { EnemyKindName } from "../content/enemies.ts";
import type { SoundName } from "../content/sounds.ts";
import { isBossKind } from "../sim/boss.ts";
import type { SimEvent } from "../sim/events.ts";

/** The sound of each event of the game. Hits and deaths choose another sound by the kind of the enemy. */
const EVENT_SOUNDS: Record<SimEvent["type"], SoundName> = {
  "seed-shot": "spit",
  "fluff-blown": "fluff",
  "fluff-hit": "fluffHit",
  "drum-empty": "empty",
  "tank-empty": "empty",
  "clock-empty": "empty",
  "special-empty": "empty",
  "lens-hot": "lensHot",
  "special-fired": "launch",
  "rocket-burst": "blast",
  blast: "caterpillarBurst",
  "silk-burst": "silkBurst",
  "loot-collected": "pollen",
  // Each drop has its own sound (`DROP_SOUNDS` in `soundFor()`): this entry is only for the list.
  "drop-caught": "dropRush",
  "boost-ended": "boostEnd",
  "player-hit": "sevenHit",
  "player-died": "sevenDied",
  "enemy-hit": "hit",
  "armor-hit": "armorHit",
  "armor-broke": "armorBroke",
  "enemy-died": "enemyDied",
  "silk-torn": "silkTorn",
  "enemy-spit": "enemySpit",
  "enemy-dive": "enemyDive",
  "carriers-down": "carriersDown",
  "acid-drip": "acidDrip",
  "frass-drop": "frassDrop",
  // The weight of the big caterpillar bends its twig in its entrance: the twig creaks.
  "boss-land": "bossSwing",
  // A clod of the crumbling roof lands: a crumb. A big clod has its own sound (see `soundFor`).
  "clod-impact": "caveinCrumb",
  // Earth falls off as the queen comes up out of her tunnel.
  "queen-emerge": "caveinCrumb",
  // Her carriers take off with a swoosh of wings.
  "queen-takeoff": "enemyDive",
  "roof-crack": "roofCrack",
  "leaf-cut": "leafCut",
  "jaw-snap": "jawSnap",
  bombard: "bombard",
  "mortar-shot": "mortarShot",
  "mortar-burst": "mortarBurst",
  "stink-bomb": "stinkBomb",
  "stink-cloud": "stinkCloud",
  "wasp-hatched": "waspHatched",
  "glowworm-call": "glowwormCall",
  "firefly-volley": "fireflyVolley",
  "boss-roar": "bossRoar",
  "boss-rage": "bossRage",
  "caterpillar-drum": "caterpillarDrum",
  "queen-command": "queenCommand",
  "court-drum": "courtDrum",
  "web-hit": "webHit",
  "web-bounce": "webBounce",
  "web-torn": "webTorn",
  "web-mended": "webMended",
  "leaf-hit": "leafHit",
  "leaf-torn": "leafTorn",
  "wave-done": "waveDone",
  "flower-reached": "flowerGlow",
  "lesson-step": "lessonStep",
  "wave-cleared": "waveCleared",
  lightning: "thunder",
  // The scene of the workshop: a light "pling" when Seven sees the mechanic, a soft tap when he lands.
  "seven-surprised": "flowerGlow",
  "seven-landed": "leafHit",
  // His trick before he lands: each trick has its own whoosh (see `TRICK_SOUNDS`).
  "seven-trick": "trickFlip",
  // A perfect swarm of the nuptial flight: a golden pop, as the confetti of the jar of pollen.
  "swarm-perfect": "confettiPop",
  "honey-laid": "honeyDrop",
  "seed-crack": "seedCrack",
  "seed-toss": "seedToss",
  "seed-slam": "seedSlam",
  "boss-leap": "bossLeap",
  "leap-land": "leapLand",
  "seed-bounce": "seedBounce",
  // The prototype of the stones of the "Kernspucker": a soft tick when a stone flies on through an enemy, a flick when
  // it splits. Own sounds come if the user keeps them.
  "seed-pierce": "fluffHit",
  "seed-split": "leafHit",
  // A hiss when a chili stone sets an enemy on fire, a sticky splat when a resin stone hits.
  "seed-burn": "lensHot",
  "seed-stick": "hitHoney",
  // The blast stone of the finale drum bursts; a kill gives the refill drum stones back.
  // Each tick of the finale drum is higher (`FINALE_TICKS` in `soundFor()`): this entry is only for the list.
  "finale-tick": "finaleTick1",
  "finale-ready": "weaponReady",
  "finale-blast": "blast",
  "stones-back": "reloadTick",
};

/** The sound of each drop when Seven catches it. */
const DROP_SOUNDS: Record<DropKind, SoundName> = {
  spot: "dropSpot",
  charge: "dropCharge",
  shield: "dropShield",
  rush: "dropRush",
};

/** The body of each kind of enemy that sounds other than an ant when a weapon hits it or when it dies. */
type Body =
  "shell" | "soft" | "spider" | "paper" | "wasp" | "mosquito" | "light" | "sac" | "water" | "earth";

const BODIES: Partial<Record<EnemyKindName, Body>> = {
  beetle: "shell",
  chafer: "shell",
  bombardier: "shell",
  mortar: "shell",
  earwig: "shell",
  guard: "shell",
  stinkbug: "shell",
  aphid: "soft",
  raindrop: "water",
  clod: "earth",
  caterpillar: "soft",
  peacock: "soft",
  processionary: "soft",
  weaver: "spider",
  argiope: "spider",
  mother: "spider",
  spiderling: "spider",
  eggsac: "sac",
  nest: "paper",
  wasp: "wasp",
  hornet: "wasp",
  mosquito: "mosquito",
  anopheles: "mosquito",
  firefly: "light",
  glowworm: "light",
};

/** The hit on each body. An ant and a body without its own hit get "hit". */
const HITS: Record<Body, SoundName> = {
  shell: "hitShell",
  soft: "hitSquish",
  spider: "hitSpider",
  paper: "hitPaper",
  wasp: "hit",
  mosquito: "hit",
  light: "hit",
  sac: "hitSquish",
  water: "hitSquish",
  earth: "hitShell",
};

/** The death of each body. An ant gets "enemyDied". */
const DEATHS: Record<Body, SoundName> = {
  shell: "deathShell",
  // A caterpillar bursts with its own event ("blast"). The other soft bodies die as an ant does.
  soft: "enemyDied",
  spider: "deathSpider",
  paper: "nestDeath",
  wasp: "deathWasp",
  mosquito: "deathMosquito",
  light: "deathFirefly",
  sac: "eggsacBurst",
  // A big raindrop splashes.
  water: "raindropSplash",
  // A big clod bursts into crumbs.
  earth: "clodBurst",
};

/** The sound of a hit on an enemy of this kind: a boss and the carriers of the queen have their own. */
function hitOf(kind: EnemyKindName): SoundName {
  if (isBossKind(kind)) return "bossHit";
  if (kind === "bearer") return "guardHit";
  if (kind === "honeypot") return "hitHoney";
  const body = BODIES[kind];
  return body === undefined ? "hit" : HITS[body];
}

/**
 * The death of each kind of ant (the user's wish, 2026-12-09: each ant dies with its own sound). The flying ant, the
 * simplest ant, keeps "enemyDied". The guard ant has a shell, but its death is its own too.
 */
const ANT_DEATHS: Partial<Record<EnemyKindName, SoundName>> = {
  carpenter: "deathCarpenter",
  fireant: "deathFireant",
  leafcutter: "deathLeafcutter",
  woodant: "deathWoodant",
  armyant: "deathArmyant",
  kamikaze: "deathKamikaze",
  trapjaw: "deathTrapjaw",
  guard: "deathGuard",
  soldier: "deathSoldier",
  bearer: "deathBearer",
  drone: "deathDrone",
  princess: "deathPrincess",
  honeypot: "deathHoneypot",
  // A big seed cracks as the grain in the jaws of the seed cracker.
  bigseed: "seedCrack",
};

/** The whoosh of each trick of Seven before he lands at a workshop. */
const TRICK_SOUNDS: Record<Trick, SoundName> = { flip: "trickFlip", twist: "trickTwist" };

/** The sound of the death of an enemy of this kind: a boss has its build-up to the big blast (see `bossBlast`). */
function deathOf(kind: EnemyKindName): SoundName {
  if (isBossKind(kind)) return "bossDying";
  const ant = ANT_DEATHS[kind];
  if (ant !== undefined) return ant;
  const body = BODIES[kind];
  return body === undefined ? "enemyDied" : DEATHS[body];
}

/** The landing of a fall of the crumbling roof: a crumb, a big clod. */
const IMPACTS: Record<1 | 3, SoundName> = {
  1: "caveinCrumb",
  3: "caveinClod",
};

/** The ticks of the finale drum, from 6 stones left (the lowest) to 2 (the highest). */
const FINALE_TICKS = [
  "finaleTick1",
  "finaleTick2",
  "finaleTick3",
  "finaleTick4",
  "finaleTick5",
] as const satisfies readonly SoundName[];

/** The tick of the finale drum with `left` stones: higher with fewer stones. */
function finaleTickOf(left: number): SoundName {
  const step = Math.min(Math.max(FINALE_TICKS.length + 1 - left, 0), FINALE_TICKS.length - 1);
  return FINALE_TICKS[step] ?? "finaleTick1";
}

/** The sound of an event. */
export function soundFor(event: SimEvent): SoundName {
  if (event.type === "enemy-hit") return hitOf(event.kind);
  if (event.type === "armor-hit") return event.kind === "bearer" ? "guardHit" : "armorHit";
  if (event.type === "enemy-died") return deathOf(event.kind);
  if (event.type === "seven-trick") return TRICK_SOUNDS[event.trick];
  if (event.type === "drop-caught") return DROP_SOUNDS[event.kind];
  if (event.type === "finale-tick") return finaleTickOf(event.left);
  if (event.type === "clod-impact") return IMPACTS[event.size];
  return EVENT_SOUNDS[event.type];
}

/**
 * The sounds that hide other sounds in the same picture. The last spot of Seven is also a hit on Seven. A stone on the
 * wing covers of an earwig or on a carrier of the queen is also a hit. A caterpillar that bursts also dies, and a boss
 * that dies was also hit.
 */
export const HIDES: Partial<Record<SoundName, readonly SoundName[]>> = {
  sevenDied: ["sevenHit"],
  armorHit: ["hit", "hitShell"],
  guardHit: ["hit"],
  caterpillarBurst: ["enemyDied", "hitSquish"],
  bossDying: ["bossHit", "enemyDied"],
  deathShell: ["hitShell"],
  nestDeath: ["hitPaper"],
};
