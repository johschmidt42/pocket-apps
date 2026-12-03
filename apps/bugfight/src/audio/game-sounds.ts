import type { EnemyKindName } from "../content/enemies.ts";
import {
  DEFAULT_CANDIDATES,
  SOUND_NAMES,
  soundOf,
  type Candidate,
  type SoundName,
} from "../content/sounds.ts";
import type { Screen } from "../game/flow.ts";
import type { SimEvent } from "../sim/events.ts";
import type { GameState } from "../sim/state.ts";
import { HIDES, soundFor } from "./event-sounds.ts";
import type { SoundPlayer } from "./player.ts";
import type { Sound } from "./sound.ts";
import { createWatcher } from "./watch.ts";

/** The shortest time between two plays of the same sound in the game, in seconds, if it is not `DEFAULT_INTERVAL`. */
const INTERVALS: Partial<Record<SoundName, number>> = {
  hit: 0.09,
  hitShell: 0.09,
  hitSquish: 0.09,
  hitSpider: 0.09,
  hitPaper: 0.09,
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
  reloadTick: 0.15,
  sevenGag: 1.5,
  acidDrip: 0.25,
  mosquitoWarn: 0.3,
  mosquitoDive: 0.2,
  waspHunt: 0.3,
  hornetHunt: 0.3,
  beetleWarn: 0.3,
  spiderLower: 0.3,
  webSpin: 0.5,
  fireantAlarm: 0.4,
  uiChoice: 0.05,
};

/**
 * The shortest time between two plays of a sound, in seconds. The gas and the beam hurt an enemy in each tick:
 * without this interval, the hits would rattle. Many deaths or pollen at the same moment give one sound.
 */
const DEFAULT_INTERVAL = 0.06;

/** The number of enemies with wings at which the wings of the swarm have their full volume. */
const FULL_SWARM = 15;

/** What the sounds need of one picture of the game. */
export type SoundFrame = {
  events: readonly SimEvent[];
  /** The state of the game in the picture. The sounds only read it. */
  state: GameState;
  screen: Screen;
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

/** Plays the chosen candidate of a sound once, with the variation of the settings. */
export function playChosen(player: SoundPlayer, settings: SoundSettings, name: SoundName): void {
  player.play(soundOf(name, candidateIn(settings, name)), { times: 1, varied: settings.varied });
}

/** The lasting sounds: the wings of Seven, the wings of the swarm, the gas and the beam of the Brennglas. */
const LASTING = ["sevenWings", "swarmWings", "gasLoop", "beamLoop"] as const;

/** The level of each lasting sound in a picture, from 0 (silent) to 1. */
function levelsOf(state: GameState, screen: Screen): Record<(typeof LASTING)[number], number> {
  if (screen !== "playing" || state.over !== null) {
    return { sevenWings: 0, swarmWings: 0, gasLoop: 0, beamLoop: 0 };
  }
  const winged = state.enemies.filter((enemy) => hasWings(enemy.kind)).length;
  return {
    sevenWings: 1,
    // One enemy is already a third of the swarm: else the player hears the wings only with many enemies.
    swarmWings: winged > 0 ? Math.min(0.3 + (0.7 * winged) / FULL_SWARM, 1) : 0,
    gasLoop: state.player.gauges.spray.active ? 1 : 0,
    beamLoop: state.beam === null ? 0 : 1,
  };
}

/**
 * Plays the sounds of one picture of the game: the sounds of its events and of the changes that the watcher finds
 * (see `watch.ts`). Each sound plays at most once in a picture, and not again before its interval. The lasting sounds
 * follow the game. `settings` gives the settings of the moment, `now` the time in seconds.
 */
export function createGameSounds(
  player: SoundPlayer,
  settings: () => SoundSettings,
  now: () => number,
): (frame: SoundFrame) => void {
  const lastPlay = new Map<SoundName, number>();
  /** The sound that each lasting sound played last: a new choice in the debug panel silences the old one. */
  const lastLasting = new Map<SoundName, Sound>();
  const watch = createWatcher();
  return ({ events, state, screen }) => {
    const current = settings();
    const levels = levelsOf(state, screen);
    for (const name of LASTING) {
      const sound = soundOf(name, candidateIn(current, name));
      const before = lastLasting.get(name);
      if (before !== undefined && before !== sound) player.sustain(before, 0);
      lastLasting.set(name, sound);
      player.sustain(sound, levels[name]);
    }

    const names = new Set([...events.map(soundFor), ...watch(state, screen)]);
    for (const name of SOUND_NAMES) {
      if (!names.has(name)) continue;
      for (const hidden of HIDES[name] ?? []) names.delete(hidden);
    }
    const time = now();
    for (const name of names) {
      const last = lastPlay.get(name);
      if (last !== undefined && time - last < (INTERVALS[name] ?? DEFAULT_INTERVAL)) continue;
      lastPlay.set(name, time);
      playChosen(player, current, name);
    }
  };
}
