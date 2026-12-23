import { NEST, WASP, type WaspGroup } from "../content/enemies.ts";
import {
  ABOVE_FIELD,
  RETRY_SECONDS,
  rowX,
  setState,
  ticksOf,
  type Countdown,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FRONT_FIELD, isOutside, TICK_SECONDS, type Field } from "./field.ts";
import type { Enemy, GameState, Nest, Wasp } from "./state.ts";
import { aimPointOf } from "./target.ts";

/**
 * The wasps and their nests. A nest hangs from a twig at the top and lets a wasp out of its hole from time to time.
 * The wasps swarm around their nest and hunt Seven on a curve, one after the other.
 */

/** The angle between two places on the ring of the swarm: the golden angle spreads the places evenly. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Adds the nests of a wave to the list. They wait over the field and come down on their twigs. */
export function addNests(group: WaspGroup, enemies: Enemy[], field: Field = FRONT_FIELD): void {
  for (let slot = 0; slot < group.nests; slot++) {
    const { x } = nestPlaceOf(group, slot, field);
    enemies.push({
      kind: "nest",
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: NEST.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: 0,
      gasTicks: 0,
      slot,
      hatched: 0,
    });
  }
}

/** The place where a nest hangs. */
export function nestPlaceOf(group: WaspGroup, slot: number, field = FRONT_FIELD): Point {
  return { x: rowX(group.nests, NEST.rowWidth, slot, field), y: group.top };
}

/**
 * Moves one nest for one tick. It comes down on its twig and hangs. From time to time, it swells, two eyes glow in its
 * hole, and a wasp crawls out. While many of its wasps live, it waits.
 */
export function moveNest(state: GameState, nest: Nest, group: WaspGroup, events: SimEvent[]): void {
  const place = nestPlaceOf(group, nest.slot, state.field);
  switch (nest.state) {
    case "waiting":
      if (nest.stateTicks < nest.delayTicks) return;
      setState(nest, "lowering");
      return;
    case "lowering": {
      // Down from the top edge: fast at first, slow at the end, as on a branch that swings down.
      const entryTicks = ticksOf(NEST.entrySeconds);
      const rest = 1 - Math.min(nest.stateTicks / entryTicks, 1);
      nest.y = ABOVE_FIELD + (place.y - ABOVE_FIELD) * (1 - rest * rest);
      if (nest.stateTicks >= entryTicks) setState(nest, "hanging");
      return;
    }
    case "hanging": {
      const alive = state.enemies.filter(
        (enemy) => enemy.kind === "wasp" && enemy.nestId === nest.id,
      ).length;
      const due = nest.stateTicks >= ticksOf(NEST.hatchEverySeconds - NEST.hatchSeconds);
      if (due && alive < NEST.mostWasps && state.over === null) setState(nest, "hatching");
      return;
    }
    case "hatching": {
      if (nest.stateTicks < ticksOf(NEST.hatchSeconds)) return;
      // The new wasp moves in this tick too: `moveEnemies()` reaches the end of the list after it.
      const hole = { x: nest.x, y: nest.y - NEST.holeDepth };
      // Its place in the swarm comes after the places of the wasps of the start.
      state.enemies.push({
        ...newWasp(state.nextId, nest.id, place, group.wasps + nest.hatched),
        x: hole.x,
        y: hole.y,
        prevX: hole.x,
        prevY: hole.y,
      });
      state.nextId += 1;
      nest.hatched += 1;
      events.push({ type: "wasp-hatched", x: hole.x, y: hole.y });
      setState(nest, "hanging");
      return;
    }
  }
}

/** The wasps at the start of the game: they wait over the field and fly in to the swarm around their nest. */
export function addWasps(group: WaspGroup, enemies: Enemy[], field: Field = FRONT_FIELD): void {
  const nests = enemies.filter((enemy): enemy is Nest => enemy.kind === "nest");
  for (let index = 0; index < group.wasps; index++) {
    const nest = nests[index % Math.max(nests.length, 1)];
    // The nest still waits over the field: the swarm is around the place where it will hang.
    const home = nest === undefined ? { x: 0, y: group.top } : nestPlaceOf(group, nest.slot, field);
    const x = home.x + (index % 2 === 0 ? -1 : 1) * (80 + 50 * index);
    enemies.push({
      ...newWasp(enemies.length + 1, nest?.id ?? 0, home, index),
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      state: "waiting",
      delayTicks: ticksOf(0.3 + index * 0.35),
    });
  }
}

/**
 * A new wasp of a nest, at the middle of its swarm. `slot` is its place on the ring of the swarm. A wasp with no nest
 * has the nest id 0.
 */
export function newWasp(id: number, nestId: number, home: Point, slot: number): Wasp {
  return {
    kind: "wasp",
    id,
    x: home.x,
    y: home.y,
    prevX: home.x,
    prevY: home.y,
    hitPoints: WASP.hitPoints,
    state: "emerging",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    nestId,
    homeX: home.x,
    homeY: home.y,
    slot,
    angry: false,
    // Its head points down, out of the hole.
    aimX: 0,
    aimY: -1,
  };
}

/**
 * The place of a wasp in the swarm at a tick. The swarm is a flat ring around the nest that turns slowly. Each wasp
 * darts around its place in its own rhythm, as real wasps do.
 */
export function swarmPlaceOf(wasp: Wasp, tick: number, field = FRONT_FIELD): Point {
  const time = tick * TICK_SECONDS;
  const angle = wasp.slot * GOLDEN_ANGLE + time * WASP.swarmTurn;
  // The places are on rings of different size: the swarm is a cloud, not a line.
  const ring = WASP.swarmRadius * (0.7 + 0.3 * ((wasp.slot * 0.618034) % 1));
  const dartX = Math.sin(time * 2.7 + wasp.id) + 0.4 * Math.sin(time * 6.1 + wasp.id * 1.3);
  const dartY = Math.cos(time * 3.1 + wasp.id * 0.7) + 0.4 * Math.sin(time * 5.3 + wasp.id);
  const most = field.right - 60;
  return {
    x: Math.min(Math.max(wasp.homeX + Math.cos(angle) * ring + dartX * WASP.jitter, -most), most),
    y: wasp.homeY - WASP.swarmDrop + Math.sin(angle) * ring * WASP.swarmFlat + dartY * WASP.jitter,
  };
}

/** True while the wasp attacks: it buzzes, hunts, or flies its loop. Its direction is its flight then. */
export function isHunting(enemy: Enemy): enemy is Wasp {
  return (
    enemy.kind === "wasp" &&
    (enemy.state === "buzzing" || enemy.state === "hunting" || enemy.state === "looping")
  );
}

/** An angry wasp is faster. */
function speedUp(wasp: Wasp): number {
  return wasp.angry ? WASP.angrySpeedUp : 1;
}

/** Something that flies in the direction of its head: a wasp or a hornet. The hornet uses the flight of the wasp. */
export type Flier = { x: number; y: number; aimX: number; aimY: number };

/**
 * Turns the direction of the wasp to a point, by at most `most` radians. A wasp cannot turn on the spot: this is its
 * weakness.
 */
export function steer(wasp: Flier, point: Point, most: number): void {
  const now = Math.atan2(wasp.aimY, wasp.aimX);
  const wanted = Math.atan2(point.y - wasp.y, point.x - wasp.x);
  const gap = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
  turn(wasp, Math.min(Math.max(gap, -most), most));
}

/** Turns the direction of the wasp by this angle (radians). A positive angle turns to the left. */
export function turn(wasp: Flier, angle: number): void {
  const next = Math.atan2(wasp.aimY, wasp.aimX) + angle;
  wasp.aimX = Math.cos(next);
  wasp.aimY = Math.sin(next);
}

/** Turns the head of the wasp straight to a point. */
export function face(wasp: Flier, point: Point): void {
  const dx = point.x - wasp.x;
  const dy = point.y - wasp.y;
  const length = Math.hypot(dx, dy);
  if (length < 1) return;
  wasp.aimX = dx / length;
  wasp.aimY = dy / length;
}

/** Moves the wasp forward, in its direction. It never flies more than `WASP.edgeOut` out of the field. */
export function fly(wasp: Flier, speed: number, field: Field = FRONT_FIELD): void {
  const { left, right, top, bottom } = field;
  const x = wasp.x + wasp.aimX * speed * TICK_SECONDS;
  const y = wasp.y + wasp.aimY * speed * TICK_SECONDS;
  wasp.x = Math.min(Math.max(x, left - WASP.edgeOut), right + WASP.edgeOut);
  wasp.y = Math.min(Math.max(y, bottom - WASP.edgeOut), top + WASP.edgeOut);
}

/** True if the wasp is out of the field, or near an edge on its way out. */
export function leavesField(wasp: Flier, field: Field = FRONT_FIELD): boolean {
  if (isOutside(field, wasp, 0)) return true;
  const { left, right, top, bottom } = field;
  return (
    (wasp.x > right - WASP.edgeTurn && wasp.aimX > 0) ||
    (wasp.x < left + WASP.edgeTurn && wasp.aimX < 0) ||
    (wasp.y > top - WASP.edgeTurn && wasp.aimY > 0) ||
    (wasp.y < bottom + WASP.edgeTurn && wasp.aimY < 0)
  );
}

/**
 * True when one pass of a hunter (a wasp or a hornet) ends: Seven is more than `passAngle` behind it (it cannot turn
 * so far), or the pass is `passTicks` long, or it is over the edge of the field. The edge counts only after
 * `outAfterTicks`: a hornet can start its next pass a little out of the field.
 */
export function passEnds(
  hunter: Flier & { stateTicks: number },
  player: Point,
  passAngle: number,
  passTicks: number,
  outAfterTicks: number,
  field: Field = FRONT_FIELD,
): boolean {
  const toSeven = Math.atan2(player.y - hunter.y, player.x - hunter.x);
  const heading = Math.atan2(hunter.aimY, hunter.aimX);
  const behind = Math.abs(Math.atan2(Math.sin(toSeven - heading), Math.cos(toSeven - heading)));
  const out = isOutside(field, hunter, 0);
  return (
    (out && hunter.stateTicks >= outAfterTicks) ||
    behind > passAngle ||
    hunter.stateTicks >= passTicks
  );
}

/**
 * One tick of the loop of a hunter back to its place (the swarm of a wasp, the station of a hornet). Near the edge, it
 * turns back much faster: the edge is a wall. While it flies down, it turns away from Seven: the loop goes around him,
 * not through him. Then it flies on a curve to its place. `most` is its turn in this tick. Returns true when it is
 * nearer than `end` to its place.
 */
export function loopHome(
  hunter: Flier,
  place: Point,
  player: Point,
  most: number,
  speed: number,
  end: number,
  field: Field = FRONT_FIELD,
): boolean {
  if (leavesField(hunter, field)) {
    steer(hunter, place, most * WASP.edgeTurnSpeedUp);
  } else if (hunter.aimY < WASP.loopUp) {
    const side = hunter.aimX * (player.y - hunter.y) - hunter.aimY * (player.x - hunter.x);
    turn(hunter, side > 0 ? -most : most);
  } else {
    steer(hunter, place, most);
  }
  fly(hunter, speed, field);
  return Math.hypot(place.x - hunter.x, place.y - hunter.y) < end;
}

/** Moves one wasp for one tick. */
export function moveWasp(state: GameState, wasp: Wasp): void {
  // It hunts the bark doll while it stands.
  const player = aimPointOf(state, wasp);
  switch (wasp.state) {
    case "waiting":
      if (wasp.stateTicks < wasp.delayTicks) return;
      setState(wasp, "hovering");
      return;
    case "emerging": {
      // It crawls down out of the hole, head first.
      wasp.y -= (WASP.emergeDrop / WASP.emergeSeconds) * TICK_SECONDS;
      if (wasp.stateTicks >= ticksOf(WASP.emergeSeconds)) setState(wasp, "hovering");
      return;
    }
    case "hovering": {
      // It flies to its place in the swarm, with a limit on the speed. Thus it does not jump after its loop.
      const place = swarmPlaceOf(wasp, state.tick, state.field);
      const dx = place.x - wasp.x;
      const dy = place.y - wasp.y;
      const distance = Math.hypot(dx, dy);
      const most = WASP.hoverSpeed * speedUp(wasp) * TICK_SECONDS;
      const part = distance > most ? most / distance : 1;
      wasp.x += dx * part;
      wasp.y += dy * part;
      // Its angry eyes stay on Seven.
      face(wasp, player);
      return;
    }
    case "buzzing": {
      // It holds still and turns to Seven. After the end of the game, it does not attack.
      face(wasp, player);
      const buzz = wasp.angry ? WASP.angryBuzzSeconds : WASP.buzzSeconds;
      if (wasp.stateTicks < ticksOf(buzz)) return;
      setState(wasp, state.over === null ? "hunting" : "hovering");
      return;
    }
    case "hunting": {
      steer(wasp, player, WASP.turnSpeed * speedUp(wasp) * TICK_SECONDS);
      fly(wasp, WASP.huntSpeed * speedUp(wasp), state.field);
      // The pass: Seven is behind it. It cannot turn so far, so it flies on and makes a loop.
      if (passEnds(wasp, player, WASP.passAngle, ticksOf(WASP.huntSeconds), 0, state.field)) {
        setState(wasp, "looping");
      }
      return;
    }
    case "looping": {
      // A loop back to its place in the swarm. While it flies down, it turns away from Seven: the loop goes around
      // him, not through him. Then it flies on a curve to its place. When it is near, it slows down and hovers again.
      const place = swarmPlaceOf(wasp, state.tick, state.field);
      const most = WASP.turnSpeed * speedUp(wasp) * TICK_SECONDS;
      const near = loopHome(
        wasp,
        place,
        player,
        most,
        WASP.loopSpeed * speedUp(wasp),
        WASP.loopEnd,
        state.field,
      );
      if (near || wasp.stateTicks >= ticksOf(WASP.loopSeconds)) setState(wasp, "hovering");
      return;
    }
  }
}

/** The first attack of the wasps comes after a time. */
export function firstWaspAttack(): Countdown {
  return { ticks: ticksOf(WASP.firstAttackSeconds) };
}

/**
 * The wasps attack one after the other. When it is time, the wasp that rested longest in the swarm starts to buzz.
 * Only a few wasps hunt at the same time. Angry wasps attack more often, and more of them at the same time. `free`
 * are the wasps that are not wrapped.
 */
export function startWaspAttacks(state: GameState, free: Wasp[]): void {
  if (state.over !== null) return;
  const attack = state.attacks.wasp;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  // The wrapped wasps count too: a wasp in a cocoon can be angry, and it can be a hunter.
  const wasps = state.enemies.filter((enemy): enemy is Wasp => enemy.kind === "wasp");
  const angry = wasps.some((wasp) => wasp.angry);
  const hunters = wasps.filter(
    (wasp) => wasp.state === "buzzing" || wasp.state === "hunting",
  ).length;
  let ready: Wasp | undefined;
  for (const wasp of free) {
    const rested = wasp.state === "hovering" && wasp.stateTicks >= ticksOf(WASP.restSeconds);
    if (rested && wasp.stateTicks > (ready?.stateTicks ?? -1)) ready = wasp;
  }
  if (ready === undefined || hunters >= (angry ? WASP.angryMostHunters : WASP.mostHunters)) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  setState(ready, "buzzing");
  attack.ticks = ticksOf(angry ? WASP.angryAttackEverySeconds : WASP.attackEverySeconds);
}

/** A nest broke: its wasps get angry. */
export function enrageWasps(state: GameState, nestId: number): void {
  for (const enemy of state.enemies) {
    if (enemy.kind === "wasp" && enemy.nestId === nestId) enemy.angry = true;
  }
}
