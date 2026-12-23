import { bodyOf } from "../content/enemies.ts";
import { HARVESTER, type HarvesterGroup } from "../content/harvester.ts";
import { clamp, smooth } from "./curves.ts";
import { isBoss } from "./boss.ts";
import { isReachable } from "./enemy-kinds.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { bringGuests, payGuest, sendGrains } from "./guests.ts";
import { goTo, headLift, isReelTurning, placeOnMachine, roundNow } from "./harvester-places.ts";
import { hurt } from "./hits.ts";
import { random } from "./random.ts";
import type { GameState } from "./state.ts";
import type { Harvester, HarvesterClod, HarvesterHead } from "./state-harvester.ts";

// The flight from the harvester: the reel comes up from below, the insects flee out of it, stones roll into its gears, and
// it throws heads of sunflowers. See `HARVESTER` in `content/harvester.ts`.

const HALF = { width: FIELD.width / 2, height: FIELD.height / 2 };
const DEADLY = 1e6;
/** A guest waits here, under the field, until its turn to flee comes. */
const HIDDEN = -HALF.height - 220;

/** The reel comes up: fast into the field, then slowly to the most of its round. It brings clods and throws heads. */
export function chaseReel(state: GameState, machine: Harvester, events: SimEvent[]): void {
  const round = roundNow(machine);
  const { near, speed } = HARVESTER.start;
  const pace = machine.front < near ? speed : round.creep;
  machine.front = Math.min(
    machine.front + pace * TICK_SECONDS,
    Math.max(round.most, machine.front),
  );
  machine.clodTicks -= 1;
  if (machine.clodTicks <= 0) {
    machine.clodTicks = ticksOf(round.clodEach);
    addClod(state, machine);
  }
  if (round.heads === null || machine.front < near) return;
  machine.headTicks -= 1;
  if (machine.headTicks > 0) return;
  machine.headTicks = ticksOf(round.heads.each);
  addHeads(state, machine, round.heads.count, events);
}

/** A clod comes with the ground, over a gear that still turns: by turns, the middle one first. */
function addClod(state: GameState, machine: Harvester): void {
  const left = [1, 0, 2].filter((gear) => !machine.jammed.includes(gear));
  const gear = left[machine.clodCount % left.length] ?? 1;
  const x = (HARVESTER.gears[gear] ?? 0) + (random(state) - 0.5) * 70;
  const { top, hitPoints } = HARVESTER.clod;
  machine.clodCount += 1;
  machine.clods.push({
    ...{ id: state.nextId, x, y: top, prevX: x, prevY: top, hitPoints },
    ...{ rolling: false, speed: machine.speed, hit: [] },
  });
  state.nextId += 1;
}

/**
 * The reel throws heads: the first one near Seven, a second one under the insects that are far from him, else at the other
 * half of the field.
 */
function addHeads(state: GameState, machine: Harvester, count: number, events: SimEvent[]): void {
  const most = HALF.width - 90;
  const first = clamp(state.player.x + (random(state) - 0.5) * 150, -most, most);
  const prey = state.enemies.filter(
    (enemy) => isReachable(enemy) && !isFleeing(machine, enemy) && Math.abs(enemy.x - first) > 260,
  );
  const side = (first > 0 ? -1 : 1) * (330 + 260 * random(state));
  const second = prey[Math.floor(random(state) * prey.length)]?.x ?? first + side;
  const places = [first, clamp(second, -most, most)];
  for (const x of places.slice(0, count)) {
    const y = machine.front;
    machine.heads.push({
      ...{ id: state.nextId, x, y, prevX: x, prevY: y, ticks: 0, fromY: y, riders: [] },
      hitPoints: HARVESTER.head.hitPoints,
    });
    state.nextId += 1;
    events.push({ type: "harvester-head-warns", x, y });
  }
}

/** The clods lie on the ground and go down with it. A loose stone rolls faster and faster into the reel. */
export function rollClods(state: GameState, machine: Harvester, events: SimEvent[]): void {
  machine.clods = machine.clods.filter((clod) => {
    clod.prevX = clod.x;
    clod.prevY = clod.y;
    if (clod.rolling) {
      clod.speed += HARVESTER.stone.more * TICK_SECONDS;
      strike(state, clod, events);
    } else clod.speed = machine.speed;
    clod.y -= clod.speed * TICK_SECONDS;
    const inReel = clod.y < machine.front + HARVESTER.reel.reach * 0.6;
    if (!inReel) return clod.y > -HALF.height - 100;
    // The machine drives over a clod that is still whole: the earth is soft. Its broken reel passes over all of them.
    if (!clod.rolling) return machine.act !== "chasing" && clod.y > -HALF.height - 100;
    return !jam(state, machine, clod, events);
  });
}

/** A rolling stone runs over the enemies in its way. */
function strike(state: GameState, clod: HarvesterClod, events: SimEvent[]): void {
  for (const enemy of [...state.enemies]) {
    if (enemy.hitPoints <= 0 || !isReachable(enemy) || clod.hit.includes(enemy.id)) continue;
    if (distanceOf(clod, enemy) > HARVESTER.stone.radius + bodyOf(enemy.kind).radius) continue;
    clod.hit.push(enemy.id);
    if (!hurt(state, enemy, HARVESTER.stone.damage, events)) continue;
    state.enemies = state.enemies.filter(({ id }) => id !== enemy.id);
    payGuest(state, machineBook(state, enemy.id), enemy.id, enemy, false);
  }
}

/** The book in which a guest stands. */
function machineBook(state: GameState, id: number) {
  const { flight, aboard } = state.attacks.harvester;
  return aboard.guests.some((guest) => guest.id === id) ? aboard : flight;
}

/** A stone comes into the reel. At a gear that still turns, it jams the machine. True when the stone is gone. */
function jam(
  state: GameState,
  machine: Harvester,
  clod: HarvesterClod,
  events: SimEvent[],
): boolean {
  const at = { x: clod.x, y: machine.front };
  if (machine.act !== "chasing") return true;
  const gear = HARVESTER.gears.findIndex((x) => Math.abs(x - clod.x) < HARVESTER.gearReach);
  if (gear === -1 || machine.jammed.includes(gear)) {
    events.push({ type: "harvester-clinks", ...at });
    return true;
  }
  machine.jammed.push(gear);
  machine.clodTicks = ticksOf(HARVESTER.clod.first);
  machine.headTicks = ticksOf(1.2);
  sendGrains(state, at, HARVESTER.pollen.gear);
  const last = machine.jammed.length === HARVESTER.gears.length;
  goTo(machine, last ? "breaking" : "jammed");
  const { x, y } = placeOnMachine(machine, HARVESTER.gears[gear] ?? 0, 0);
  events.push({ type: last ? "harvester-breaks" : "harvester-jams", x, y });
  return true;
}

/** The heads shake in the reel, fly up in a curve and fall back into it. */
export function flyHeads(state: GameState, machine: Harvester, events: SimEvent[]): void {
  const { warn, seconds, high } = HARVESTER.head;
  machine.heads = machine.heads.filter((head) => {
    head.prevX = head.x;
    head.prevY = head.y;
    // The machine stopped before it threw this head.
    if (head.ticks < ticksOf(warn) && !isReelTurning(machine)) return false;
    head.ticks += 1;
    if (head.ticks <= ticksOf(warn)) {
      head.fromY = machine.front;
      head.y = machine.front;
      if (head.ticks === ticksOf(warn))
        events.push({ type: "harvester-tosses", x: head.x, y: head.y });
      return true;
    }
    head.y = head.fromY + high * headLift(head);
    carryRiders(state, machine, head);
    return head.ticks < ticksOf(warn + seconds);
  });
}

/** The insects near the way of a head cling to it. When it falls back into the reel, the reel takes them with it. */
function carryRiders(state: GameState, machine: Harvester, head: HarvesterHead): void {
  const { grab, most } = HARVESTER.head;
  for (const enemy of state.enemies) {
    const free = !machine.heads.some(({ riders }) => riders.includes(enemy.id));
    if (free && head.riders.length < most && isReachable(enemy) && !isBoss(enemy))
      if (distanceOf(enemy, head) < grab && !isFleeing(machine, enemy)) head.riders.push(enemy.id);
    const place = head.riders.indexOf(enemy.id);
    if (place === -1) continue;
    const turn = place * 1.7 + head.ticks * TICK_SECONDS * 2;
    enemy.x += (head.x + Math.cos(turn) * 34 - enemy.x) * 0.2;
    enemy.y = head.y + Math.sin(turn) * 34;
  }
}

/** True for an enemy that flees out of the reel, until it turns to its place. */
export function isFleeing(
  { runners }: Pick<Harvester, "runners">,
  { id }: { id: number },
): boolean {
  const { gap, seconds } = HARVESTER.flee;
  return runners.some(
    (runner) => runner.id === id && runner.ticks * TICK_SECONDS < runner.order * gap + seconds,
  );
}

/** The next guests: out of the reel in the flight, out of the tank over the machine. */
export function bringRunners(state: GameState, machine: Harvester, group: HarvesterGroup): void {
  const coming = isReelTurning(machine) || machine.act === "jammed";
  const known = new Set(state.enemies.map(({ id }) => id));
  if (coming) {
    const seconds = (state.tick - state.round.startTick) / TICKS_PER_SECOND;
    bringGuests(state, group.flight, machine.flight, seconds);
  }
  if (machine.aboardTicks > 0) {
    machine.aboardTicks += 1;
    if (machine.act !== "coughing")
      bringGuests(state, group.aboard, machine.aboard, machine.aboardTicks * TICK_SECONDS);
  }
  const fresh = state.enemies.filter(({ id }) => !known.has(id));
  fresh.forEach((enemy, order) => {
    const places = Math.max(fresh.length - 1, 1);
    const x = machine.aboardTicks > 0 ? 300 : HALF.width - 200;
    machine.runners.push({
      ...{ id: enemy.id, order, ticks: 0 },
      // By turns from the left and from the right: they come out of the whole reel.
      x: (((order * 7) % fresh.length) / places - 0.5) * 2 * x,
    });
    Object.assign(enemy, { y: HIDDEN, prevY: HIDDEN });
  });
}

/**
 * The guests flee: one after the other, in wild curves up past Seven. Then each one goes over to the place that its own
 * kind gives it. This works for all kinds: here only the place of an enemy changes.
 */
export function moveRunners(state: GameState, machine: Harvester): void {
  const { gap, seconds, high, wobble, join } = HARVESTER.flee;
  machine.runners = machine.runners.filter((runner) => {
    const enemy = state.enemies.find(({ id }) => id === runner.id);
    if (enemy === undefined) return false;
    runner.ticks += 1;
    const time = runner.ticks * TICK_SECONDS - runner.order * gap;
    if (time <= 0) {
      Object.assign(enemy, { x: runner.x, y: HIDDEN, prevX: runner.x, prevY: HIDDEN });
      return true;
    }
    const aboard = machine.aboardTicks > 0;
    const from = aboard
      ? placeOnMachine(machine, 0, HARVESTER.end.back).y
      : Math.max(Math.min(machine.front, -HALF.height + 30), -HALF.height - 60);
    const part = clamp(time / seconds, 0, 1);
    // Out of the reel, they are fast. At the top, they turn.
    const rise = 1 - (1 - part) ** 2;
    const start = aboard ? runner.x * 0.4 : runner.x;
    const x =
      start + (runner.x - start) * rise + Math.sin(time * 9 + runner.order * 2.4) * wobble * part;
    const y = from + (high + ((runner.order * 37) % 90) - from) * rise;
    const own = smooth((time - seconds) / join);
    enemy.x = x + (enemy.x - x) * own;
    enemy.y = y + (enemy.y - y) * own;
    if (time < TICK_SECONDS * 1.5) Object.assign(enemy, { prevX: enemy.x, prevY: enemy.y });
    return own < 1;
  });
}

/** The reel takes each enemy that comes back into it: two times its pollen. It never takes one that just fled out of it. */
export function takeEnemies(state: GameState, machine: Harvester, events: SimEvent[]): void {
  const { reach, ahead } = HARVESTER.reel;
  const line = machine.front + reach;
  const reel = isReelTurning(machine);
  const taken: number[] = [];
  const inFront = new Set(machine.ahead);
  for (const enemy of state.enemies) {
    if (enemy.y > line + ahead) inFront.add(enemy.id);
    if (!reel || !inFront.has(enemy.id) || enemy.y > line || enemy.hitPoints <= 0) continue;
    if (!hurt(state, enemy, DEADLY, events)) continue;
    taken.push(enemy.id);
    machine.taken += 1;
    events.push({ type: "harvester-takes", x: enemy.x, y: line });
    payGuest(state, machine.flight, enemy.id, enemy, true);
  }
  machine.ahead = state.enemies.map(({ id }) => id).filter((id) => inFront.has(id));
  if (taken.length > 0) state.enemies = state.enemies.filter(({ id }) => !taken.includes(id));
}
