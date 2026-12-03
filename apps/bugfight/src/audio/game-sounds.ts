import {
  DEFAULT_CANDIDATES,
  SOUND_NAMES,
  soundOf,
  type Candidate,
  type SoundName,
} from "../content/sounds.ts";
import type { EnemyKindName } from "../content/enemies.ts";
import { isBossKind } from "../sim/boss.ts";
import type { SimEvent } from "../sim/events.ts";
import type { SoundPlayer } from "./player.ts";
import type { Sound } from "./sound.ts";

/** The sound of each event of the game. Some events choose another sound by the kind of the enemy (see `soundFor`). */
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
  "capsule-collected": "capsule",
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
  "boss-call": "bossCall",
  "web-hit": "webHit",
  "web-bounce": "webBounce",
  "web-torn": "webTorn",
  "web-mended": "webMended",
  "leaf-hit": "leafHit",
  "leaf-torn": "leafTorn",
  "wave-done": "waveDone",
  "wave-cleared": "waveCleared",
};

/** The sound of an event: a boss and the carriers of the queen have their own hits, and a boss its own death. */
function soundFor(event: SimEvent): SoundName {
  if (event.type === "enemy-hit") {
    if (isBossKind(event.kind)) return "bossHit";
    return event.kind === "bearer" ? "guardHit" : "hit";
  }
  if (event.type === "armor-hit") return event.kind === "bearer" ? "guardHit" : "armorHit";
  if (event.type === "enemy-died") return isBossKind(event.kind) ? "bossDied" : "enemyDied";
  return EVENT_SOUNDS[event.type];
}

/**
 * A sound that hides other sounds in the same picture. The last spot of Seven is also a hit on Seven. A stone on the
 * wing covers of an earwig or on a carrier of the queen is also a hit. A caterpillar that bursts also dies, and a boss
 * that dies was also hit.
 */
const HIDES: Partial<Record<SoundName, readonly SoundName[]>> = {
  sevenDied: ["sevenHit"],
  armorHit: ["hit"],
  guardHit: ["hit"],
  caterpillarBurst: ["enemyDied"],
  bossDied: ["bossHit", "enemyDied"],
};

/** The shortest time between two plays of the same sound in the game, in seconds, if it is not `INTERVAL`. */
const INTERVALS: Partial<Record<SoundName, number>> = {
  hit: 0.09,
  armorHit: 0.09,
  fluffHit: 0.08,
  leafHit: 0.08,
  webHit: 0.08,
  webMended: 0.1,
  blast: 0.1,
  glowwormCall: 0.15,
  waspHatched: 0.15,
  bossRoar: 0.5,
  bossHit: 0.12,
  guardHit: 0.09,
  enemySpit: 0.12,
  enemyDive: 0.2,
};

/** The number of enemies with wings at which the wings of the swarm have their full volume. */
const FULL_SWARM = 15;

/** What the sounds need of one picture of the game: its events, and what lasts (the wings). */
export type SoundFrame = {
  events: readonly SimEvent[];
  /** True while the game runs: not in the pause, not in the menus, and not after the end. */
  flying: boolean;
  /** The number of enemies with wings on the field (see `hasWings`). */
  winged: number;
};

/** The enemies without wings: the caterpillars, the spiders, the nest, the glowworm female, and the ant queen. */
const WINGLESS: ReadonlySet<EnemyKindName> = new Set([
  "caterpillar",
  "peacock",
  "processionary",
  "glowworm",
  "nest",
  "weaver",
  "argiope",
  "mother",
  "eggsac",
  "spiderling",
  "bigcaterpillar",
  "antqueen",
]);

/** True if the enemy flies with wings: then the player hears it in the swarm. */
export function hasWings(kind: EnemyKindName): boolean {
  return !WINGLESS.has(kind);
}

/**
 * The shortest time between two plays of a sound, in seconds. The gas and the beam hurt an enemy in each tick:
 * without this gap, the hits would rattle. Many deaths or pollen at the same moment give one sound.
 */
const INTERVAL = 0.06;

/**
 * Which candidate of each sound plays, and if each play varies a little. The sound lab and the debug panel set it.
 * A sound without an entry plays candidate A.
 */
export type SoundSettings = {
  candidates: Partial<Record<SoundName, Candidate>>;
  varied: boolean;
};

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  candidates: DEFAULT_CANDIDATES,
  varied: true,
};

/** The settings with another candidate of one sound. */
export function withCandidate(
  settings: SoundSettings,
  name: SoundName,
  candidate: Candidate,
): SoundSettings {
  return { ...settings, candidates: { ...settings.candidates, [name]: candidate } };
}

/** The candidate of a sound in the settings. */
export function candidateIn(settings: SoundSettings, name: SoundName): Candidate {
  return settings.candidates[name] ?? "a";
}

/** The lasting sounds: the wings of Seven, and the wings of the swarm. */
const LASTING = ["sevenWings", "swarmWings"] as const;

/**
 * Plays the sounds of one picture of the game. Each sound of an event plays at most once in a picture, and not again
 * before its interval. The wings last while the game runs. `settings` gives the settings of the moment, `now` the time in
 * seconds.
 */
export function createGameSounds(
  player: SoundPlayer,
  settings: () => SoundSettings,
  now: () => number,
): (frame: SoundFrame) => void {
  const lastPlay = new Map<SoundName, number>();
  /** The sound that each lasting sound played last: a new choice in the debug panel silences the old one. */
  const lastLasting = new Map<SoundName, Sound>();
  return ({ events, flying, winged }) => {
    const current = settings();
    const levels: Record<(typeof LASTING)[number], number> = {
      sevenWings: flying ? 1 : 0,
      // One enemy is already a third of the swarm: else the player hears the wings only with many enemies.
      swarmWings: flying && winged > 0 ? Math.min(0.3 + (0.7 * winged) / FULL_SWARM, 1) : 0,
    };
    for (const name of LASTING) {
      const sound = soundOf(name, candidateIn(current, name));
      const before = lastLasting.get(name);
      if (before !== undefined && before !== sound) player.sustain(before, 0);
      lastLasting.set(name, sound);
      player.sustain(sound, levels[name]);
    }

    const names = new Set(events.map(soundFor));
    for (const name of SOUND_NAMES) {
      if (!names.has(name)) continue;
      for (const hidden of HIDES[name] ?? []) names.delete(hidden);
    }
    const time = now();
    for (const name of names) {
      const last = lastPlay.get(name);
      if (last !== undefined && time - last < (INTERVALS[name] ?? INTERVAL)) continue;
      lastPlay.set(name, time);
      player.play(soundOf(name, candidateIn(current, name)), {
        times: 1,
        varied: current.varied,
      });
    }
  };
}
