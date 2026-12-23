import { bodyOf } from "../content/enemies.ts";
import { HARVESTER } from "../content/harvester.ts";
import type { Circle, Point } from "./enemy-helpers.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { sendGrains } from "./guests.ts";
import { harvesterOf, isReelTurning, placeOnMachine } from "./harvester-places.ts";
import { hurt } from "./hits.ts";
import { PLAYER_HIT_RADIUS, type GameState, type Harvester, type HarvesterHead } from "./state.ts";
import { onThing } from "./thing-damage.ts";

// The stones of Seven on the things of the harvester: the clods of earth, the heads of the sunflowers, the fuses and the
// bolts. And the reel and the heads on Seven. See `HARVESTER` in `content/harvester.ts`.

/** A thing that Seven can shoot: where it is, and what a hit does. */
export type HarvesterTarget = Circle & { hit: (damage: number) => void };

/** All things that Seven can shoot now. */
export function harvesterTargets(
  state: GameState,
  machine: Harvester,
  events: SimEvent[],
): HarvesterTarget[] {
  const { clod, head, fuse, bolt } = HARVESTER;
  const clods = machine.clods
    .filter(({ rolling }) => !rolling)
    .map((one) => ({
      ...{ x: one.x, y: one.y, radius: clod.radius },
      hit: (damage: number) => {
        one.hitPoints -= damage;
        const { x, y } = one;
        if (one.hitPoints > 0) {
          events.push({ type: "harvester-clod-hit", id: one.id, x, y });
          return;
        }
        one.rolling = true;
        one.speed = HARVESTER.stone.speed;
        events.push({ type: "harvester-clod-breaks", x, y });
      },
    }));
  const heads = machine.heads
    .filter(({ ticks }) => ticks > ticksOf(head.warn))
    .map((one) => ({
      ...{ x: one.x, y: one.y, radius: head.radius },
      hit: (damage: number) => {
        one.hitPoints -= damage;
        if (one.hitPoints <= 0) burstHead(state, machine, one, events);
      },
    }));
  if (machine.act !== "holding" && machine.act !== "passing") return [...clods, ...heads];
  const fuses = HARVESTER.fuses.flatMap((plan, index) => {
    const at = placeOnMachine(machine, plan.x, plan.back);
    const open = machine.act === "holding" && plan.station === machine.station;
    if (!open || (machine.fuses[index] ?? 0) <= 0) return [];
    return {
      ...{ ...at, radius: fuse.radius },
      hit: (damage: number) => {
        const left = (machine.fuses[index] ?? 0) - damage;
        machine.fuses[index] = Math.max(left, 0);
        events.push({ type: "harvester-fuse-hit", index, ...at });
        if (left > 0) return;
        sendGrains(state, at, HARVESTER.pollen.fuse);
        events.push({ type: "harvester-fuse-blows", index, ...at });
      },
    };
  });
  const bolts = HARVESTER.bolts.flatMap((plan, index) => {
    if ((machine.bolts[index] ?? 0) <= 0) return [];
    const at = placeOnMachine(machine, plan.x, plan.back);
    return {
      ...{ ...at, radius: bolt.radius },
      hit: (damage: number) => {
        machine.bolts[index] = Math.max((machine.bolts[index] ?? 0) - damage, 0);
        if (machine.bolts[index] > 0) return;
        sendGrains(state, at, HARVESTER.pollen.bolt);
        events.push({ type: "harvester-bolt-pops", ...at });
      },
    };
  });
  return [...clods, ...heads, ...fuses, ...bolts];
}

/** A head bursts: its seeds hurt the enemies near it. The first ones give a grain. */
function burstHead(
  state: GameState,
  machine: Harvester,
  head: HarvesterHead,
  events: SimEvent[],
): void {
  const { splash, damage } = HARVESTER.head;
  machine.heads = machine.heads.filter(({ id }) => id !== head.id);
  events.push({ type: "harvester-head-bursts", x: head.x, y: head.y });
  if (machine.headsPaid < HARVESTER.pollen.mostHeads) {
    machine.headsPaid += 1;
    sendGrains(state, head, HARVESTER.pollen.head);
  }
  const near = state.enemies.filter(
    (enemy) =>
      enemy.hitPoints > 0 &&
      isReachable(enemy) &&
      distanceOf(head, enemy) < splash + bodyOf(enemy.kind).radius,
  );
  const dead = near.filter((enemy) => hurt(state, enemy, damage, events)).map(({ id }) => id);
  if (dead.length > 0) state.enemies = state.enemies.filter(({ id }) => !dead.includes(id));
}

/** True if a special shot at a place touches something of the harvester that Seven can shoot: it bursts there. */
export function touchesHarvester(state: GameState, shot: Point, size: number): boolean {
  const machine = harvesterOf(state);
  if (machine === null) return false;
  return harvesterTargets(state, machine, []).some(
    (one) => distanceOf(one, shot) < one.radius + size,
  );
}

/** The stones, the fluff, the beam and the special weapons of Seven for one tick. A stone is gone at its hit. */
export function shotsOnHarvester(state: GameState, machine: Harvester, events: SimEvent[]): void {
  const hits = (shot: { x: number; y: number }, size: number, damage: number): boolean => {
    const target = harvesterTargets(state, machine, events).find(
      (one) => distanceOf(one, shot) < one.radius + size,
    );
    target?.hit(onThing(state, damage));
    return target !== undefined;
  };
  state.seeds = state.seeds.filter((seed) => !hits(seed, seed.radius, seed.damage));
  state.fluffs = state.fluffs.filter((fluff) => !hits(fluff, 8, fluff.damage));
  for (const burst of state.specialBursts)
    for (const target of harvesterTargets(state, machine, events))
      if (distanceOf(target, burst) < 130 * burst.size) target.hit(400);
  const { beam } = state;
  if (beam === null) return;
  const inBeam = harvesterTargets(state, machine, events).find(
    ({ x, y, radius }) => Math.abs(x - beam.x) < radius && y > beam.fromY && y < beam.toY,
  );
  inBeam?.hit(300 * TICK_SECONDS);
}

/** True if a place is in the turning reel. */
export function reelLine(machine: Harvester): number {
  return isReelTurning(machine) ? machine.front + HARVESTER.reel.reach : -Infinity;
}

export function reelHurts(state: GameState, machine: Harvester): boolean {
  return state.player.y - PLAYER_HIT_RADIUS < reelLine(machine);
}

/** A head of a sunflower in flight hits Seven. */
export function headHurts(state: GameState, machine: Harvester): boolean {
  const { radius, warn } = HARVESTER.head;
  return machine.heads.some(
    (head) =>
      head.ticks > ticksOf(warn) && distanceOf(head, state.player) < radius + PLAYER_HIT_RADIUS,
  );
}
