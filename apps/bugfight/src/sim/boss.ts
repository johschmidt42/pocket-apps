import {
  BOSS_RULES,
  type BossInfo,
  type MiniBossPhase,
  type PhaseNumber,
} from "../content/enemies.ts";
import { BOSS_CHOICES, BOSS_INFO, CHAPTER_BOSSES } from "../content/waves.ts";
import { isOneOf } from "@pocket-apps/core/one-of";
import { ABOVE_FIELD, setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import type { BossParts, Enemy, GameState } from "./state.ts";

/**
 * The parts that all bosses share: their phases, their flinch after a hit, a shot that bounces off, and the bar of
 * their life. Each boss has its own file for its moves and its attacks (`bigcaterpillar.ts`). A new boss needs: its
 * name in `BOSS_CHOICES`, its entry in `BOSS_INFO`, `BOSS_KINDS` and `BOSS_WAVES` (`content/waves.ts`), `BossParts` in
 * its state with the states "waiting", "entering", "roaring" and "raging", and its case in `cryLengthOf()` in
 * `boss-bar.ts`. The compiler shows each missing part. A boss of a chapter also goes into `CHAPTER_BOSSES`.
 */

/** The numbers of all phases, in their order. */
const PHASE_NUMBERS = [1, 2, 3, 4, 5] as const satisfies readonly PhaseNumber[];
/** The numbers of the phases of a mini boss. */
const MINI_BOSS_PHASES = [1, 2, 3] as const satisfies readonly MiniBossPhase[];

/** A boss in the field. */
export type Boss = Extract<Enemy, { kind: (typeof BOSS_CHOICES)[number] }>;

/** A boss at the end of a chapter: it has 5 phases. */
type ChapterBoss = Extract<Boss, { kind: (typeof CHAPTER_BOSSES)[number] }>;

const isChapterBoss = (boss: Boss): boss is ChapterBoss => isOneOf(CHAPTER_BOSSES, boss.kind);

/** True if the enemy is a boss. */
export function isBoss(enemy: Enemy): enemy is Boss {
  return isOneOf(BOSS_CHOICES, enemy.kind);
}

/** The shared parts of a new boss: phase 1, no flinch, the bar full. */
export function newBossParts(hitPoints: number): BossParts {
  return {
    phase: 1,
    hitTicks: 0,
    hitWeak: false,
    blockTicks: 0,
    trail: hitPoints,
    trailTicks: 0,
    cardTicks: 0,
  };
}

/** True if the kind of an enemy is a boss. */
export function isBossKind(kind: Enemy["kind"]): boolean {
  return isOneOf(BOSS_CHOICES, kind);
}

/**
 * The parts of a boss that give their damage to the boss: the feet of the harvestman, the head of the Cockroach King,
 * the barrel of the Deathwatch and the house of the Master Builder.
 */
const BOSS_PARTS = ["harvestmanfoot", "roachkinghead", "deathwatchpart", "caddispart"] as const;

/** True if a hit on an enemy of this kind hurts a boss: the boss itself, or one of its parts (`BOSS_PARTS`). */
export function hurtsBoss(kind: Enemy["kind"]): boolean {
  return isBossKind(kind) || isOneOf(BOSS_PARTS, kind);
}

/**
 * True if the coatings of the stones do not work on it, as on a boss: it does not burn and does not stick. Also the house of
 * the Master Builder and the barrel of the Deathwatch: the flames hid the holes. And the plants of the water pearl: they are wet, and flames on all of them
 * would hide what is in them. And the doubles of the giant mosquito: the real one does not burn, so the flames would
 * show the doubles. And the head of the Cockroach King: his life is the one of a boss.
 */
export function isCoatProof(kind: Enemy["kind"]): boolean {
  return (
    isBossKind(kind) ||
    kind === "caddispart" ||
    kind === "deathwatchpart" ||
    kind === "bikerpost" ||
    kind === "watchcrystal" ||
    kind === "drilllog" ||
    kind === "pondtile" ||
    kind === "mosquitodouble" ||
    kind === "roachkinghead" ||
    kind === "knightshield" ||
    kind === "weavernet" ||
    kind === "crowthing"
  );
}

/**
 * True while nothing hurts the boss in its entrance and its cries of rage: it waits, it enters, it roars, or it rages.
 * A boss adds its other cries in which nothing hurts it.
 */
export function isShielded(boss: Boss): boolean {
  return isEntering(boss) || boss.state === "roaring" || boss.state === "raging";
}

/** The height over the field where a boss starts its entrance: nothing of it shows there. */
export function entryStart(info: BossInfo): number {
  return ABOVE_FIELD + (info.entryReach ?? info.radius);
}

/** Its first cry, at the end of its entrance: its name card shows for the cry and a moment more. */
export function roar(boss: Boss, events: SimEvent[]): void {
  const info = BOSS_INFO[boss.kind];
  setState(boss, "roaring");
  boss.cardTicks = ticksOf(info.roarSeconds + BOSS_RULES.cardSeconds);
  events.push({ type: "boss-roar", x: boss.x, y: boss.y, boss: boss.kind });
}

/**
 * The entrance of a boss in one tick: from its start over the field to its place `y`, slower at the end. At the end of
 * the entrance it roars. Returns false when its state is not its entrance.
 */
export function enter(boss: Boss, y: number, events: SimEvent[]): boolean {
  if (boss.state === "waiting") {
    setState(boss, "entering");
    return true;
  }
  if (boss.state !== "entering") return false;
  const info = BOSS_INFO[boss.kind];
  const part = Math.min(boss.stateTicks / ticksOf(info.entrySeconds), 1);
  const ease = 1 - (1 - part) ** 3;
  const start = entryStart(info);
  boss.y = start + (y - start) * ease;
  if (part >= 1) roar(boss, events);
  return true;
}

/** True while it enters the field (also while it sees Seven, before its cry): then the displays do not show it yet. */
export function isEntering(boss: Boss): boolean {
  return boss.state === "waiting" || boss.state === "entering" || boss.state === "noticing";
}

/**
 * For each tick of a boss: its name card, its flinch and its shine end, and the lost part of the bar of its life
 * follows its hit points down.
 */
export function followHit(boss: Boss): void {
  boss.cardTicks = Math.max(boss.cardTicks - 1, 0);
  boss.hitTicks = Math.max(boss.hitTicks - 1, 0);
  boss.blockTicks = Math.max(boss.blockTicks - 1, 0);
  if (boss.trailTicks > 0) {
    boss.trailTicks -= 1;
    return;
  }
  const full = BOSS_INFO[boss.kind].hitPoints;
  boss.trail = Math.max(boss.trail - full * BOSS_RULES.trailSpeed * TICK_SECONDS, boss.hitPoints);
}

/**
 * After a hit: a hit that took hit points makes it flinch, more on its weak spot (`open`). A hit that took nothing (in
 * its entrance and its cries) bounced off: it shines for a moment, and it does not flinch.
 */
export function flinch(boss: Boss, before: number, open: boolean): void {
  if (boss.hitPoints >= before) {
    boss.blockTicks = ticksOf(BOSS_RULES.flinchSeconds);
    return;
  }
  boss.hitTicks = ticksOf(BOSS_RULES.flinchSeconds);
  boss.hitWeak = open;
  boss.trailTicks = ticksOf(BOSS_RULES.trailSeconds);
}

/** Where its phase `phase` starts (a part of its full hit points), or null if the boss has no such phase. */
function phaseStart(boss: Boss, phase: number): number | null {
  const number = PHASE_NUMBERS.find((each) => each === phase);
  if (number === undefined) return null;
  return BOSS_INFO[boss.kind].phases[number]?.from ?? null;
}

/** The hit points of its phase now: from the start of the phase to the start of the next one, or to its death. */
export function phaseHitPoints(boss: Boss): number {
  const from = phaseStart(boss, boss.phase) ?? 1;
  const to = phaseStart(boss, boss.phase + 1) ?? 0;
  return BOSS_INFO[boss.kind].hitPoints * (from - to);
}

/**
 * The boss gets its phase `phase`. A boss of a chapter has the phases 1 to 5, a mini boss the phases 1 to 3.
 * `nextPhase()` gives a mini boss no phase 4 or 5: its info has no start for them. Only the type of its phase needs
 * the check.
 */
function setPhase(boss: Boss, phase: PhaseNumber): void {
  if (isChapterBoss(boss)) {
    boss.phase = phase;
    return;
  }
  const mini = MINI_BOSS_PHASES.find((each) => each === phase);
  if (mini !== undefined) boss.phase = mini;
}

/** The number of its phases: 3 for a mini boss, 5 for the boss of a chapter. */
export function phaseCount(boss: Boss): number {
  return PHASE_NUMBERS.filter((phase) => phaseStart(boss, phase) !== null).length;
}

/**
 * True in the last third of its phases: the last phase of a mini boss, the phases 4 and 5 of the boss of a chapter.
 * Then it loses its mind (its face), and its music and its bar get faster.
 */
export function isDesperate(boss: Boss): boolean {
  return boss.phase > (phaseCount(boss) * 2) / 3;
}

/** The parts of its full hit points where its phases after the first start, in their order: its bar has a notch there. */
export function phaseStarts(boss: Boss): number[] {
  return PHASE_NUMBERS.slice(1).flatMap((phase) => phaseStart(boss, phase) ?? []);
}

/**
 * After a hit: when its hit points fall to the start of its next phase, the next phase starts with a cry of rage
 * (the state "raging"). One hit starts one phase at most: nothing hurts it in its cry. Returns true if a phase started:
 * then the boss sets up its new phase. Its last phase has no next phase.
 */
export function nextPhase(boss: Boss, events: SimEvent[]): boolean {
  const next = PHASE_NUMBERS.find((phase) => phase === boss.phase + 1);
  const start = next === undefined ? null : phaseStart(boss, next);
  if (next === undefined || start === null || boss.hitPoints <= 0) return false;
  if (boss.hitPoints > BOSS_INFO[boss.kind].hitPoints * start) return false;
  setPhase(boss, next);
  setState(boss, "raging");
  events.push({ type: "boss-rage", x: boss.x, y: boss.y, boss: boss.kind });
  return true;
}

/** The things that a boss sent at Seven and that fly or roll as shots, but are enemies: Seven can shoot most of them. */
const THROWN = ["stagbranch", "bigseed", "leafblade", "drilllog", "countbat"] as const;

/**
 * While a boss cries at the start of a new phase, no enemy shot is in the field (the user, 2026-12-26): the rings of the cry
 * hide the shots, and Seven got hit by one that the player did not see. Also the shots of its helpers are gone. A boss ends
 * its own attacks (its waves, its lanes) itself, after `nextPhase()`. The step calls it after all hits on the boss and before
 * the hits on Seven.
 */
export function clearInRage(state: GameState): void {
  const boss = state.enemies.find((enemy) => isBossKind(enemy.kind) && enemy.state === "raging");
  if (boss === undefined) return;
  state.drops = [];
  state.shells = [];
  state.stinkBombs = [];
  state.enemies = state.enemies.filter(({ kind }) => !isOneOf(THROWN, kind));
  // The sparks of its exhaust lie on the road.
  if (boss.kind === "blackbiker") boss.embers = [];
  if (boss.kind === "thornking") boss.husks = [];
  // The rings of her chorus.
  for (const enemy of state.enemies) if (enemy.kind === "divachoir") enemy.ring = 0;
}

/**
 * When a boss dies, all other enemies in the field burst with it (the user's wish): its helpers, its carriers and the
 * enemies of its wave. Their shots in the flight are gone too. They drop no loot: the boss drops its shower. The step
 * calls it after all hits of a tick, so that no hit loop loses its place in the list of the enemies.
 */
export function burstWithBoss(state: GameState, events: SimEvent[]): void {
  const bossDied = events.some((event) => event.type === "enemy-died" && isBossKind(event.kind));
  if (!bossDied) return;
  for (const enemy of state.enemies) {
    events.push({ type: "enemy-died", id: enemy.id, kind: enemy.kind, x: enemy.x, y: enemy.y });
  }
  state.enemies = [];
  state.drops = [];
  state.shells = [];
  state.stinkBombs = [];
  state.chains = [];
}
