import { DIVA as BOSS, type DivaAttack, type DivaGroup } from "../content/diva.ts";
import { arrivalLeft } from "./arrival.ts";
import { flinch, followHit, newBossParts, nextPhase, roar } from "./boss.ts";
import {
  after,
  blossomAt,
  divaPhase,
  drumGlow,
  isDivaOpen,
  isDivaUntouchable,
} from "./diva-body.ts";
import {
  choke,
  divaAttackTick,
  falseNote,
  setDivaWay,
  startAria,
  startCall,
  startDive,
  startFlight,
  startNote,
  turnDiva,
} from "./diva-attacks.ts";
import { moveDivaRings } from "./diva-song.ts";
import { setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { dropHelp, dropShower } from "./loot.ts";
import type { Diva, Enemy, GameState } from "./state.ts";

/**
 * The Diva, the first mini boss of chapter 7: her entrance out of the bud, her three phases, her drums, and her death. See
 * `DIVA` in `content/diva.ts`. Her attacks are in `diva-attacks.ts`, her song in `diva-song.ts`, her body in
 * `diva-body.ts`, and the chorus in `diva-choir.ts`.
 */

/** Adds the Diva of a boss fight to the list. She waits in her bud, out of the field. */
export function addDiva(group: DivaGroup, enemies: Enemy[]): void {
  const { x } = blossomAt(group.bud);
  const y = blossomAt(group.bud).y + FIELD.height;
  const { hitPoints } = BOSS.drum;
  enemies.push({
    kind: "diva",
    id: enemies.length + 1,
    ...{ x, y, prevX: x, prevY: y },
    hitPoints: BOSS.hitPoints,
    ...{ state: "waiting", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ aimX: 0, aimY: -1, blossom: group.bud, attackTicks: 0, attacks: 0, fired: 0 },
    ...{ petal: 0, way: 1, rings: [], hurtNow: 0, shield: -Math.PI / 2, drift: 1 },
    drums: { right: { hitPoints }, left: { hitPoints } },
    ...{ bendX: 0, bendY: 0, struck: "body" },
    ...{ fromX: x, fromY: y, toX: x, toY: y, up: 0 },
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The times of her entrance in seconds: short in a new try. */
function entranceTimes(state: GameState): { arrival: number; sleep: number; open: number } {
  const { sleepSeconds, openSeconds, again } = BOSS.entrance;
  return state.round.again
    ? { arrival: 0, sleep: again.sleepSeconds, open: again.openSeconds }
    : { arrival: BOSS.entrySeconds, sleep: sleepSeconds, open: openSeconds };
}

/** The part of her entrance that is over, from 0 (the closed bud) to 1 (she bowed). For the view. */
export function divaOpening(state: GameState, boss: Diva): number {
  if (boss.state === "waiting" || boss.state === "entering") return 0;
  if (boss.state !== "noticing") return 1;
  return Math.min((boss.stateTicks * TICK_SECONDS) / entranceTimes(state).open, 1);
}

/** Her entrance in one tick: the bud comes with the ground, opens, and she cries. */
function enterStage(state: GameState, boss: Diva, events: SimEvent[]): void {
  const times = entranceTimes(state);
  const home = blossomAt(boss.blossom);
  if (boss.state === "waiting") setState(boss, "entering");
  if (boss.state === "entering") {
    boss.x = home.x;
    boss.y = home.y + (times.arrival > 0 ? arrivalLeft(boss.stateTicks * TICK_SECONDS) : 0);
    if (!after(boss, times.arrival + times.sleep)) return;
    setState(boss, "noticing");
    events.push({ type: "diva-bud", x: boss.x, y: boss.y });
    return;
  }
  boss.y = home.y;
  if (after(boss, times.open)) roar(boss, events);
}

/** She waits for her next attack on her blossom. */
function rest(boss: Diva): void {
  setState(boss, "resting");
  const home = blossomAt(boss.blossom);
  boss.x = home.x;
  boss.y = home.y;
  boss.attackTicks = ticksOf(divaPhase(boss).pauseSeconds);
}

/** Her next attack: the next one in the list of her phase. */
function attack(state: GameState, boss: Diva, events: SimEvent[]): void {
  const { attacks } = divaPhase(boss);
  const next: DivaAttack | undefined = attacks[boss.attacks % attacks.length];
  boss.attacks += 1;
  boss.fired = 0;
  switch (next) {
    case "aria":
      startAria(state, boss, events);
      return;
    case "note":
      startNote(state, boss, events);
      return;
    case "fly":
      startFlight(state, boss, events);
      return;
    case "chorus":
      startCall(state, boss, events);
      return;
    case "tour":
      startDive(state, boss, events);
      return;
    case undefined:
  }
}

/** Her cry of rage: she comes back to her blossom. In the last one, she rips off her shell. */
function rage(boss: Diva, events: SimEvent[]): void {
  moveOnWay(boss, BOSS.moultSeconds * 0.7);
  turnDiva(boss, 0, -1, 6);
  if (boss.phase === 3 && boss.stateTicks === ticksOf(BOSS.moultSeconds)) {
    const { hitPoints } = BOSS.drum;
    boss.drums = { right: { hitPoints }, left: { hitPoints } };
    events.push({ type: "diva-moult", x: boss.x, y: boss.y });
  }
  if (after(boss, BOSS.rageSeconds)) rest(boss);
}

/** Moves the Diva for one tick. */
export function moveDiva(
  state: GameState,
  boss: Diva,
  _group: DivaGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  moveDivaRings(boss);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
      enterStage(state, boss, events);
      return;
    case "roaring":
      if (after(boss, BOSS.roarSeconds)) rest(boss);
      return;
    case "raging":
      rage(boss, events);
      return;
    case "resting":
      turnDiva(boss, 0, -1, 4);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss, events);
      return;
    case "singing":
    case "faltering":
    case "breathing":
    case "belting":
    case "choking":
    case "lifting":
    case "flying":
    case "landing":
    case "calling":
    case "aiming":
    case "diving":
    case "dizzy":
      if (divaAttackTick(state, boss, events)) rest(boss);
  }
}

/** A hit on a drum: it can break. Then she stops, offended. Returns true if it broke. */
function hurtDrum(boss: Diva, lost: number, events: SimEvent[]): boolean {
  if (boss.struck === "body") return false;
  const drum = boss.drums[boss.struck];
  if (drum.hitPoints <= 0) return false;
  drum.hitPoints -= lost;
  if (drum.hitPoints > 0) return false;
  events.push({ type: "diva-drum", x: boss.x, y: boss.y });
  return true;
}

/** True if the last stone hit a drum that glows. A broken drum sings no more: it does not count. */
function isOnGlow(boss: Diva): boolean {
  if (boss.struck === "body") return false;
  return drumGlow(boss) > 0 && boss.drums[boss.struck].hitPoints > 0;
}

/**
 * After a hit: she flinches, more in a weak moment or on a drum that glows. Enough damage on her glowing drums spoils her
 * aria, and enough damage in her breath breaks the high note. A drum can break. A new phase starts with a cry of rage.
 */
export function hurtDiva(state: GameState, boss: Diva, before: number, events: SimEvent[]): void {
  const lost = before - boss.hitPoints;
  const onGlow = isOnGlow(boss);
  flinch(boss, before, isDivaOpen(boss) || onGlow);
  const broke = hurtDrum(boss, lost, events);
  boss.struck = "body";
  if (nextPhase(boss, events)) {
    boss.attacks = 0;
    boss.fired = 0;
    boss.rings = [];
    setDivaWay(boss, blossomAt(boss.blossom));
    if (boss.phase === 3) dropHelp(state, boss.x, boss.y);
    return;
  }
  if (boss.state === "singing") {
    if (onGlow) boss.hurtNow += lost;
    if (broke || boss.hurtNow >= BOSS.song.poise) falseNote(boss, events);
    return;
  }
  if (boss.state !== "breathing") return;
  boss.hurtNow += lost;
  if (boss.hurtNow >= BOSS.note.breaks) choke(boss, events);
}

/** Her death: a shower of pollen. */
export function divaDied(state: GameState, boss: Diva): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}

/** The states in which she flies through the field: the bot gets out of her way, and does not follow her. */
const ON_THE_WAY: ReadonlySet<Diva["state"]> = new Set(["lifting", "flying", "aiming", "diving"]);

/** True while the bot does not take her as its target. */
export function botIgnoresDiva(boss: Diva): boolean {
  return isDivaUntouchable(boss) || ON_THE_WAY.has(boss.state);
}

/** The distance that the bot keeps from her middle. In her attacks, `bot-diva.ts` knows better. */
export function divaKeep(boss: Diva): number | null {
  return botIgnoresDiva(boss) ? null : BOSS.keep;
}
