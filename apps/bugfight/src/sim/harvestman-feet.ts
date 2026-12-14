import { HARVESTMAN, HARVESTMAN_FOOT, type HarvestmanFootGroup } from "../content/harvestman.ts";
import { isWrapped } from "./cocoons.ts";
import { setState, ticksOf, type Circle } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { hurtByFoot, harvestmanDied, isHarvestmanCalm } from "./harvestman.ts";
import { lostCircles, lostMoment, newLegs, sweepCircles, sweepOf } from "./harvestman-legs.ts";
import {
  PLAYER_HIT_RADIUS,
  type Enemy,
  type GameState,
  type Harvestman,
  type HarvestmanFoot,
  type HarvestmanLeg,
} from "./state.ts";

// The feet of the harvestman (`harvestman.ts`): one target for each leg. A foot follows its leg. On the ground it hurts
// Seven, and a shot at it counts for the life of the harvestman. In the air, nothing touches it. When its leg breaks off,
// it is the lost leg that twitches on the ground.

/** Adds the feet to the list. They wait until their body starts. */
export function addHarvestmanFeet(group: HarvestmanFootGroup, enemies: Enemy[]): void {
  const legs = newLegs();
  for (let leg = 0; leg < group.count; leg++) {
    const { x, y } = legs[leg] ?? { x: 0, y: 0 };
    enemies.push({
      kind: "harvestmanfoot",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: HARVESTMAN_FOOT.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: 0,
      gasTicks: 0,
      leg,
      reach: 0,
      aimX: 0,
      aimY: -1,
      line: [],
    });
  }
}

/** The body of the feet, or `undefined` in the tick of its death. */
export function bodyOfFeet(state: GameState): Harvestman | undefined {
  return state.enemies.find((enemy): enemy is Harvestman => enemy.kind === "harvestman");
}

/** A foot under Seven at the end of a cry stays harmless for this time: he can fly off it. */
const GRACE_SECONDS = 1.2;
/** A foot that is higher than this is in the air. */
const IN_THE_AIR = 0.12;

/** The state of a foot now. */
function stateOf(
  state: GameState,
  boss: Harvestman,
  foot: HarvestmanFoot,
  leg: HarvestmanLeg,
): HarvestmanFoot["state"] {
  if (boss.state === "waiting") return "waiting";
  if (leg.lost !== null) {
    const { doing } = lostMoment(leg.lost);
    if (doing === "falling") return "falling";
    if (isHarvestmanCalm(boss) || doing === "still" || doing === "gone") return "still";
    return "twitching";
  }
  if (leg.lift > IN_THE_AIR) return "air";
  if (isHarvestmanCalm(boss) || isWrapped(state, boss)) return "calm";
  const sweep = sweepOf(boss, leg);
  if (sweep !== undefined) return sweepCircles(sweep).length > 0 ? "sweeping" : "air";
  if (leg.landedTicks < ticksOf(HARVESTMAN.step.hurtSeconds)) return "landing";
  const touches =
    Math.hypot(state.player.x - leg.x, state.player.y - leg.y) <
    HARVESTMAN_FOOT.radius + PLAYER_HIT_RADIUS + 12;
  const leaves = foot.state === "calm" && foot.stateTicks < ticksOf(GRACE_SECONDS);
  return touches && leaves ? "calm" : "standing";
}

/** The circles of the low leg that hurt Seven, besides the foot. */
function lineOfLeg(boss: Harvestman, leg: HarvestmanLeg): Circle[] {
  if (leg.lost !== null) return lostCircles(leg.lost);
  const sweep = sweepOf(boss, leg);
  return sweep === undefined ? [] : sweepCircles(sweep);
}

/** Moves one foot for one tick: to its leg. */
export function moveHarvestmanFoot(state: GameState, foot: HarvestmanFoot): void {
  const boss = bodyOfFeet(state);
  const leg = boss?.legs[foot.leg];
  if (boss === undefined || leg === undefined) return;
  const at = leg.lost ?? leg;
  foot.x = at.x;
  foot.y = at.y + boss.arrival;
  foot.reach = leg.reach;
  if (leg.lost !== null) {
    foot.aimX = Math.cos(leg.lost.angle);
    foot.aimY = Math.sin(leg.lost.angle);
  } else {
    const away = Math.max(Math.hypot(leg.x - boss.x, leg.y - boss.y), 1);
    foot.aimX = (leg.x - boss.x) / away;
    foot.aimY = (leg.y - boss.y) / away;
  }
  foot.line = lineOfLeg(boss, leg);
  const now = stateOf(state, boss, foot, leg);
  // Out of sight, it did not move in the picture: the view draws no way to its new place.
  if (foot.state === "waiting") {
    foot.prevX = foot.x;
    foot.prevY = foot.y;
  }
  if (now !== foot.state) setState(foot, now);
}

/** True while no shot finds a foot: it is in the air, or its leg lies on the ground. */
export function isFootHidden(foot: HarvestmanFoot): boolean {
  return ["air", "falling", "twitching", "still"].includes(foot.state);
}

/** True while the foot itself does not hurt Seven. */
export function isFootHarmless(foot: HarvestmanFoot): boolean {
  return ["calm", "air", "falling", "still"].includes(foot.state);
}

/** The radius in which a foot hurts Seven: wider when it comes down. `hits.ts` counts 80 % of it. */
export function footReach(foot: HarvestmanFoot): number {
  return foot.state === "landing" ? foot.reach / 0.8 : HARVESTMAN_FOOT.radius;
}

/** The part of the damage of a hit on a foot that counts for the life of the harvestman. */
export function footDamage(foot: HarvestmanFoot, damage: number): number {
  return foot.state === "calm" ? 0 : damage * HARVESTMAN.footDamage;
}

/** A hit on a foot: the harvestman loses the life, and the foot is whole again. */
export function hurtFoot(
  state: GameState,
  foot: HarvestmanFoot,
  before: number,
  events: SimEvent[],
): void {
  const loss = before - foot.hitPoints;
  foot.hitPoints = HARVESTMAN_FOOT.hitPoints;
  const boss = bodyOfFeet(state);
  const leg = boss?.legs[foot.leg];
  if (boss === undefined || leg === undefined || loss <= 0) return;
  leg.hurt += loss;
  hurtByFoot(state, boss, loss, events);
}

/**
 * The feet for one tick (`startAttacks` of the kind): a lost leg that lay still long enough is gone. A harvestman that lost
 * its last life through a foot dies here.
 */
export function clearFeet(
  state: GameState,
  feet: readonly HarvestmanFoot[],
  events: SimEvent[],
): void {
  const boss = bodyOfFeet(state);
  if (boss === undefined) return;
  if (boss.hitPoints <= 0) {
    state.enemies = state.enemies.filter((enemy) => enemy !== boss);
    events.push({ type: "enemy-died", id: boss.id, kind: boss.kind, x: boss.x, y: boss.y });
    harvestmanDied(state, boss);
    return;
  }
  const gone = feet.filter((foot) => {
    const lost = boss.legs[foot.leg]?.lost ?? null;
    return lost !== null && lostMoment(lost).doing === "gone";
  });
  if (gone.length > 0) state.enemies = state.enemies.filter((enemy) => !isOneOfFeet(gone, enemy));
}

function isOneOfFeet(feet: readonly HarvestmanFoot[], enemy: Enemy): boolean {
  return enemy.kind === "harvestmanfoot" && feet.includes(enemy);
}
