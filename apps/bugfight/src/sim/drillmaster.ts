import { DRILLMASTER as BOSS, type DrillmasterGroup } from "../content/drillmaster.ts";
import { arrivalLeft } from "./arrival.ts";
import { flinch, followHit, newBossParts, nextPhase, roar } from "./boss.ts";
import { clamp } from "./curves.ts";
import { pushDrop } from "./dragonfly-body.ts";
import { drillAttackTick, flyTo, startDrillAttack } from "./drillmaster-attacks.ts";
import { drillAfter, drillPhase, isDrillHidden, isDrillUntouchable } from "./drillmaster-body.ts";
import { ageWood, moveSeams, openHole } from "./drillmaster-wood.ts";
import { setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { dropHelp, dropShower } from "./loot.ts";
import type { Drillmaster, Enemy, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

/**
 * The Drillmaster, the first mini boss of chapter 9: his entrance out of a log, his three phases and his death. See
 * `DRILLMASTER` in `content/drillmaster.ts`. His attacks are in `drillmaster-attacks.ts`, his ways under the bark and his
 * holes in `drillmaster-wood.ts`, his body in `drillmaster-body.ts`, the grubs and the logs in `drillmaster-things.ts`.
 */

/** Adds the Drillmaster of a boss fight to the list. He is in the wood, and the wood is out of the field. */
export function addDrillmaster(_group: DrillmasterGroup, enemies: Enemy[]): void {
  const { x } = BOSS.entrance;
  const y = BOSS.entrance.y + FIELD.height;
  enemies.push({
    kind: "drillmaster",
    id: enemies.length + 1,
    ...{ x, y, prevX: x, prevY: y },
    hitPoints: BOSS.hitPoints,
    ...{ state: "waiting", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ aimX: 0, aimY: -1, attack: null, attackTicks: 0, attacks: 0, fired: 0 },
    ...{ waySeconds: 0, side: 1, holes: [], tracks: [], seams: [], huntTicks: 0 },
    ...{ exitX: x, exitY: y, jam: 0, gaps: [], markX: 0, markY: 0, air: 0 },
    ...{ stuckSeconds: 0, deep: false, broken: false },
    ...{ fromX: x, fromY: y, toX: x, toY: y, up: 0 },
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The times of his entrance in seconds: short in a new try. */
export function drillEntrance(state: GameState): { arrival: number; cut: number; shake: number } {
  const { cutSeconds, shakeSeconds, again } = BOSS.entrance;
  return state.round.again
    ? { arrival: 0, cut: again.cutSeconds, shake: again.shakeSeconds }
    : { arrival: BOSS.entrySeconds, cut: cutSeconds, shake: shakeSeconds };
}

/** How far his drill cut the round lid of his entrance, from 0 to 1. For the view. */
export function lidCut(state: GameState, boss: Drillmaster): number {
  if (boss.state === "waiting") return 0;
  if (boss.state !== "entering") return 1;
  const { arrival, cut } = drillEntrance(state);
  return clamp((boss.stateTicks * TICK_SECONDS - arrival) / cut, 0, 1);
}

/** His entrance in one tick: the deck comes with the ground, he cuts his lid, climbs out, and cries. */
function enterSite(state: GameState, boss: Drillmaster, events: SimEvent[]): void {
  const { arrival, cut, shake } = drillEntrance(state);
  const { y } = BOSS.entrance;
  if (boss.state === "waiting") setState(boss, "entering");
  if (boss.state === "entering") {
    boss.y = y + (arrival > 0 ? arrivalLeft(boss.stateTicks * TICK_SECONDS) : 0);
    if (boss.stateTicks === ticksOf(arrival) + 1)
      events.push({ type: "drillmaster-lid", x: boss.x, y });
    if (!drillAfter(boss, arrival + cut)) return;
    setState(boss, "noticing");
    boss.y = y;
    openHole(boss, boss);
    events.push({ type: "drillmaster-climb", x: boss.x, y: boss.y });
    return;
  }
  // The dust flies off his shoulders.
  if (boss.stateTicks === ticksOf(shake * 0.4))
    events.push({ type: "drillmaster-dust", x: boss.x, y: boss.y });
  if (drillAfter(boss, shake)) roar(boss, events);
}

/** He hangs in the air and waits for his next attack. */
function hover(boss: Drillmaster): void {
  setState(boss, "hovering");
  boss.attack = null;
  boss.air = 0;
  boss.aimX = 0;
  boss.aimY = -1;
  boss.attackTicks = ticksOf(drillPhase(boss).pauseSeconds);
}

/** After an attack: he flies back to his height, if he is far from it. */
function goHome(state: GameState, boss: Drillmaster): void {
  const top = topOf(state);
  if (boss.attack === null || Math.abs(boss.y - top) < 60) {
    hover(boss);
    return;
  }
  boss.attack = null;
  boss.aimX = 0;
  boss.aimY = -1;
  flyTo(boss, { x: clamp(boss.x, -BOSS.hover.most, BOSS.hover.most), y: top });
}

const topOf = (state: GameState): number => state.wave.drillmaster?.top ?? 215;

/** In the pause, he drifts over Seven and flicks chips at him. */
function drift(state: GameState, boss: Drillmaster): void {
  const { speed, most, flickSeconds, flickSpeed } = BOSS.hover;
  const target = aimPointOf(state, boss);
  const step = speed * TICK_SECONDS;
  boss.x += clamp(clamp(target.x, -most, most) - boss.x, -step, step);
  boss.y += clamp(topOf(state) - boss.y, -step, step);
  if (boss.stateTicks % ticksOf(flickSeconds) === ticksOf(flickSeconds / 2)) {
    const angle = Math.atan2(target.y - boss.y, target.x - boss.x);
    pushDrop(state, boss, angle, flickSpeed, BOSS.bore.splinter, "splinter");
  }
}

/** Moves the Drillmaster for one tick. */
export function moveDrillmaster(
  state: GameState,
  boss: Drillmaster,
  _group: DrillmasterGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  ageWood(boss);
  moveSeams(state, boss, events);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
      enterSite(state, boss, events);
      return;
    case "roaring":
      if (drillAfter(boss, BOSS.roarSeconds)) hover(boss);
      return;
    case "raging":
      moveOnWay(boss, BOSS.rageSeconds * 0.5);
      boss.air = Math.max(boss.air - TICK_SECONDS * 2, 0);
      if (drillAfter(boss, BOSS.rageSeconds)) hover(boss);
      return;
    case "hovering":
      drift(state, boss);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) startDrillAttack(state, boss);
      return;
    case "flying":
    case "setting":
    case "tunneling":
    case "seaming":
    case "bulging":
    case "bursting":
    case "jamming":
    case "stuck":
    case "sawing":
    case "loading":
    case "knocking":
    case "breaking":
    case "rising":
    case "aiming":
    case "diving":
      if (drillAttackTick(state, boss, events)) goHome(state, boss);
  }
}

/** After a hit: he flinches, more in his weak moment. A new phase starts with a cry of rage. */
export function hurtDrillmaster(
  state: GameState,
  boss: Drillmaster,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, boss.state === "stuck");
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.fired = 0;
  boss.attack = null;
  boss.seams = [];
  boss.aimX = 0;
  boss.aimY = -1;
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = clamp(boss.x, -BOSS.hover.most, BOSS.hover.most);
  boss.toY = topOf(state);
  if (boss.phase === 3) dropHelp(state, boss.x, boss.y);
}

/** His death: a shower of pollen. */
export function drillmasterDied(state: GameState, boss: Drillmaster): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}

/** True while the bot does not take him as its target. */
export function botIgnoresDrillmaster(boss: Drillmaster): boolean {
  return isDrillUntouchable(boss) || isDrillHidden(boss);
}

/** The distance that the bot keeps from his middle. In his attacks, `bot-drillmaster.ts` knows better. */
export function drillmasterKeep(boss: Drillmaster): number | null {
  return botIgnoresDrillmaster(boss) ? null : BOSS.keep;
}
