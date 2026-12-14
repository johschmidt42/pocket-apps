import { rainPart } from "./rain.ts";
import { nuptialPart } from "./nuptial.ts";
import { floodPart } from "./flood.ts";
import { thiefPart } from "./egg-thieves.ts";
import { honeyPart } from "./honey.ts";
import { puffPart } from "./puffballs.ts";
import { rollPart } from "./rollers.ts";
import { bottlePart } from "./bottles.ts";
import { popcornPart } from "./popcorn.ts";
import { swatterPart } from "./swatter.ts";
import { isLessonOver, lessonPart } from "./lesson.ts";
import { createEnemies } from "./enemies.ts";
import { firstAttacks } from "./enemy-kinds.ts";
import { WAVE_BREAK_SECONDS } from "../content/tuning.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { GROUP_OF, type Wave } from "../content/waves.ts";
import type { Enemy, GameState } from "./state.ts";

/** The big words of a new wave show this long after its start. */
const BANNER_SECONDS = 1.6;

/** The number of a wave for the displays, and if the big words of the wave show now. */
export type WaveBanner = { number: number; count: number; banner: boolean };

/**
 * The wave for the displays. In a round of more waves, the big words "Wave 2 / 5" show in the second part of the pause
 * (with the number of the next wave: first Seven cheers) and at the start of each wave, also of the first one.
 */
export function waveBanner(state: GameState): WaveBanner {
  const { number, count, breakTicks, startTick } = state.round;
  const pause = breakTicks > 0 && breakTicks < ticksOf(WAVE_BREAK_SECONDS) * 0.6;
  const started = state.tick - startTick < ticksOf(BANNER_SECONDS);
  return {
    number: pause ? number + 1 : number,
    count,
    banner: count > 1 && state.over === null && (pause || started),
  };
}

/**
 * The progress of the round to its end, from 0 to 1: the waves that are over, and the part of the enemies of this wave
 * that are dead. In the pause after a wave, the wave is over. Enemies that come later in a wave (for example the
 * spiderlings of an egg sac) can make it smaller again: the game keeps the highest value of a game.
 */
export function roundProgress(state: GameState): number {
  const { number, count, startCount, breakTicks } = state.round;
  if (state.over === "won") return 1;
  // A lesson is the first part of its round: its steps count as its first wave.
  if (state.lesson !== null && !isLessonOver(state.lesson)) return lessonPart(state.lesson) / count;
  // A shower of rain counts its time: its drops are not a number of enemies.
  if (state.wave.rain !== undefined) return (number - 1 + rainPart(state)) / count;
  // The nuptial flight counts its time: the swarms come on time, and many get away.
  if (state.wave.nuptial !== undefined) return (number - 1 + nuptialPart(state)) / count;
  // The honey chamber counts its time: the passes come on time, and some get away.
  if (state.wave.honey !== undefined) return (number - 1 + honeyPart(state)) / count;
  if (state.wave.flood !== undefined) return (number - 1 + floodPart(state)) / count;
  if (state.wave.puffballs !== undefined) return (number - 1 + puffPart(state)) / count;
  if (state.wave.eggThieves !== undefined) return (number - 1 + thiefPart(state)) / count;
  if (state.wave.rollers !== undefined) return (number - 1 + rollPart(state)) / count;
  if (state.wave.bottles !== undefined) return (number - 1 + bottlePart(state)) / count;
  if (state.wave.swatter !== undefined) return (number - 1 + swatterPart(state)) / count;
  if (state.wave.popcorn !== undefined) return (number - 1 + popcornPart(state)) / count;
  if (breakTicks > 0) return number / count;
  // The big clods of a crumbling roof come and go: they do not count.
  const living = state.enemies.filter((enemy) => enemy.kind !== "clod").length;
  const dead = startCount === 0 ? 0 : Math.min(Math.max(1 - living / startCount, 0), 1);
  return (number - 1 + dead) / count;
}

/**
 * The pause between two waves of a round: it counts down. At its end, the next wave comes: its enemies wait out of
 * the field, with new ids, and the attacks of the kinds start again from their first delay. The enemies of the old
 * wave that stay (`round.staying`) fight on with the new ones. Without them, the chains of the processionary
 * caterpillars of the old wave go. The pollen, the shots, the level and the spots of Seven stay. A game that is over
 * gets no next wave.
 */
export function nextWave(state: GameState): void {
  const { round } = state;
  if (round.breakTicks === 0 || state.over !== null) return;
  round.breakTicks -= 1;
  if (round.breakTicks > 0) return;
  const wave = round.next.shift();
  if (wave === undefined) return;
  const coming = createEnemies(wave, state.nextId);
  state.wave = withGroupsOf(state.enemies, state.wave, wave);
  // The chains of the processionary caterpillars belong to their wave: a new chain starts new.
  if (state.enemies.length === 0) state.chains = [];
  state.enemies = [...state.enemies, ...coming];
  state.nextId += coming.length;
  state.attacks = firstAttacks();
  round.startCount = state.enemies.length;
  round.number += 1;
  round.startTick = state.tick;
  round.marchTicks = 0;
}

/**
 * The next wave with the groups of the old wave that the enemies that stay need: each enemy moves and attacks with
 * the group of its kind in the wave (the caterpillars hung still in the air without it). A group of the next wave
 * comes first.
 */
function withGroupsOf(staying: Enemy[], old: Wave, next: Wave): Wave {
  const kept: Wave = {};
  for (const enemy of staying) copyGroup(old, kept, GROUP_OF[enemy.kind]);
  return { ...kept, ...next };
}

function copyGroup<K extends keyof Wave>(from: Pick<Wave, K>, to: Pick<Wave, K>, key: K): void {
  to[key] = from[key];
}
