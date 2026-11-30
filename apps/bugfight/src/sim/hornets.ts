import { HORNET, WASP, type HornetGroup } from "../content/enemies.ts";
import {
  ABOVE_FIELD,
  RETRY_SECONDS,
  rowX,
  setState,
  ticksOf,
  type Countdown,
  type Point,
} from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Enemy, GameState, Hornet } from "./state.ts";
import { face, fly, leavesField, steer, turn } from "./wasps.ts";

// The hornet ("Hornisse"), a variant of the wasp. It flies as a wasp does: the steering, the turn, the flight and the
// wall at the edge are the ones of `wasps.ts`. Its own parts are the station that it patrols alone, and the attack in
// three passes.

/** The part of the width of the field that the stations of the hornets share. */
const STATION_WIDTH = 0.8;
/** The hornets fly in one after the other, with this time between two of them. */
const ENTRY_GAP_SECONDS = 0.7;

/** Adds the hornets of a wave to the list. They wait over the top edge, over their stations. */
export function addHornets(group: HornetGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const x = rowX(group.count, STATION_WIDTH, slot);
    enemies.push({
      kind: "hornet",
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: HORNET.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(slot * ENTRY_GAP_SECONDS),
      gasTicks: 0,
      slot,
      passes: 0,
      aimX: 0,
      aimY: -1,
    });
  }
}

/** The place of a hornet on its patrol at a tick: a figure of eight around its station. */
export function patrolPlaceOf(group: HornetGroup, hornet: Hornet, tick: number): Point {
  const phase = (2 * Math.PI * tick * TICK_SECONDS) / HORNET.patrolSeconds + hornet.slot * 2;
  return {
    x: rowX(group.count, STATION_WIDTH, hornet.slot) + Math.sin(phase) * HORNET.patrolX,
    y: group.top + Math.sin(phase * 2) * HORNET.patrolY,
  };
}

/** True while the hornet attacks: it buzzes, hunts, turns or flies back. Its direction is its flight then. */
export function isHornetHunting(enemy: Enemy): enemy is Hornet {
  return enemy.kind === "hornet" && enemy.state !== "waiting" && enemy.state !== "patrolling";
}

/** Moves one hornet for one tick. */
export function moveHornet(state: GameState, hornet: Hornet, group: HornetGroup): void {
  const { player } = state;
  switch (hornet.state) {
    case "waiting":
      if (hornet.stateTicks < hornet.delayTicks) return;
      setState(hornet, "patrolling");
      return;
    case "patrolling": {
      // It flies to its place on the patrol, with a limit on the speed. Its eyes stay on Seven.
      const place = patrolPlaceOf(group, hornet, state.tick);
      const dx = place.x - hornet.x;
      const dy = place.y - hornet.y;
      const distance = Math.hypot(dx, dy);
      const most = HORNET.hoverSpeed * TICK_SECONDS;
      const part = distance > most ? most / distance : 1;
      hornet.x += dx * part;
      hornet.y += dy * part;
      face(hornet, player);
      return;
    }
    case "buzzing":
      // It holds still and turns to Seven. After the end of the game, it does not attack.
      face(hornet, player);
      if (hornet.stateTicks < ticksOf(HORNET.buzzSeconds)) return;
      setState(hornet, state.over === null ? "hunting" : "patrolling");
      return;
    case "hunting": {
      steer(hornet, player, HORNET.turnSpeed * TICK_SECONDS);
      fly(hornet, HORNET.huntSpeed);
      // The pass: Seven is behind it, or it leaves the field, or the pass is long enough.
      const toSeven = Math.atan2(player.y - hornet.y, player.x - hornet.x);
      const heading = Math.atan2(hornet.aimY, hornet.aimX);
      const behind = Math.abs(Math.atan2(Math.sin(toSeven - heading), Math.cos(toSeven - heading)));
      const out = Math.abs(hornet.x) > FIELD.width / 2 || Math.abs(hornet.y) > FIELD.height / 2;
      if (out || behind > HORNET.passAngle || hornet.stateTicks >= ticksOf(HORNET.passSeconds)) {
        hornet.passes -= 1;
        // It does not give up: it brakes and turns back for the next pass.
        setState(hornet, hornet.passes > 0 && state.over === null ? "turning" : "returning");
      }
      return;
    }
    case "turning":
      // It brakes and turns back to Seven, much faster than in a pass.
      steer(hornet, player, HORNET.turnSpeed * HORNET.turnSpeedUp * TICK_SECONDS);
      fly(hornet, HORNET.turnFlySpeed);
      if (hornet.stateTicks >= ticksOf(HORNET.turnSeconds)) setState(hornet, "hunting");
      return;
    case "returning": {
      // Back to its station, as a wasp flies its loop: while it flies down, it turns away from Seven. Thus it does
      // not fly through him.
      const place = patrolPlaceOf(group, hornet, state.tick);
      const most = HORNET.turnSpeed * TICK_SECONDS;
      if (leavesField(hornet)) {
        steer(hornet, place, most * WASP.edgeTurnSpeedUp);
      } else if (hornet.aimY < WASP.loopUp) {
        const side = hornet.aimX * (player.y - hornet.y) - hornet.aimY * (player.x - hornet.x);
        turn(hornet, side > 0 ? -most : most);
      } else {
        steer(hornet, place, most);
      }
      fly(hornet, HORNET.returnSpeed);
      const near = Math.hypot(place.x - hornet.x, place.y - hornet.y) < HORNET.returnEnd;
      if (near || hornet.stateTicks >= ticksOf(HORNET.returnSeconds)) {
        setState(hornet, "patrolling");
      }
      return;
    }
  }
}

/** The first attack of the hornets comes after a time. */
export function firstHornetAttack(): Countdown {
  return { ticks: ticksOf(HORNET.firstAttackSeconds) };
}

/**
 * The hornets attack one after the other. When it is time, the hornet that patrolled longest starts to buzz. Only a
 * few hunt at the same time. `free` are the hornets that are not wrapped.
 */
export function startHornetAttacks(state: GameState, free: Hornet[]): void {
  if (state.over !== null) return;
  const attack = state.attacks.hornet;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  // A wrapped hornet in its attack counts too: it hunts again after its cocoon.
  const hunters = state.enemies.filter(
    (enemy) => isHornetHunting(enemy) && enemy.state !== "returning",
  ).length;
  let ready: Hornet | undefined;
  for (const hornet of free) {
    const rested =
      hornet.state === "patrolling" && hornet.stateTicks >= ticksOf(HORNET.restSeconds);
    if (rested && hornet.stateTicks > (ready?.stateTicks ?? -1)) ready = hornet;
  }
  if (ready === undefined || hunters >= HORNET.mostHunters) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  setState(ready, "buzzing");
  ready.passes = HORNET.passes;
  attack.ticks = ticksOf(HORNET.attackEverySeconds);
}
