import { KAMIKAZE, type AntGroup } from "../content/enemies.ts";
import { RETRY_SECONDS, setState, ticksOf, type Countdown, type Heading } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { blockStarts, entryOf, placeOf, waveTick } from "./formations.ts";
import { inView } from "./motions.ts";
import type { Enemy, GameState, Kamikaze } from "./state.ts";

// The kamikaze ant ("Kamikaze-Ameise", the user's choice, 2026-12-07; the real animal is an exploding ant of the
// genus Colobopsis): a small block. In turns, the kamikaze ant nearest over Seven swells and blinks (the warning), then
// dives at him; its way bends a little after him. Near him, it bursts in a ring of sticky drops. Each death is a burst:
// also a kamikaze ant that Seven shoots bursts in its ring; only the gas stifles it. Shot far from him, its ring has wide gaps when it reaches
// him. See `KAMIKAZE` in `content/enemies.ts`.

/** Adds the block of kamikaze ants of a wave to the list. All wait out of the field. */
export function addKamikazes(block: AntGroup, enemies: Enemy[]): void {
  for (const { column, row, side, start, delayTicks } of blockStarts(block, "kamikaze")) {
    enemies.push({
      kind: "kamikaze",
      id: enemies.length + 1,
      x: start.x,
      y: start.y,
      prevX: start.x,
      prevY: start.y,
      hitPoints: KAMIKAZE.hitPoints,
      state: "waiting",
      stateTicks: 0,
      column,
      row,
      side,
      delayTicks,
      gasTicks: 0,
      speedX: 0,
      speedY: 0,
      burst: false,
    });
  }
}

/** True while it swells or dives: it attacks. */
export function isAttacking(ant: Kamikaze): boolean {
  return ant.state === "swelling" || ant.state === "diving";
}

/** The line of its dive: where it is, and where it flies. The bot gets out of it. */
export function diveLine(ant: Kamikaze): Heading | null {
  if (ant.state !== "diving") return null;
  return { x: ant.x, y: ant.y, aimX: ant.x + ant.speedX, aimY: ant.y + ant.speedY };
}

/** It starts its dive: at Seven. */
function startDive(state: GameState, ant: Kamikaze): void {
  const dx = state.player.x - ant.x;
  const dy = state.player.y - ant.y;
  const distance = Math.max(Math.hypot(dx, dy), 1);
  ant.speedX = (dx / distance) * KAMIKAZE.diveSpeed;
  ant.speedY = (dy / distance) * KAMIKAZE.diveSpeed;
  setState(ant, "diving");
}

/** Its dive for one tick: its way bends after Seven, at most `turnPerSecond`. Near him or out of the field, it bursts. */
function dive(state: GameState, ant: Kamikaze): void {
  const heading = Math.atan2(ant.speedY, ant.speedX);
  const wanted = Math.atan2(state.player.y - ant.y, state.player.x - ant.x);
  const turn = Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading));
  const most = KAMIKAZE.turnPerSecond * TICK_SECONDS;
  const next = heading + Math.min(Math.max(turn, -most), most);
  ant.speedX = Math.cos(next) * KAMIKAZE.diveSpeed;
  ant.speedY = Math.sin(next) * KAMIKAZE.diveSpeed;
  ant.x += ant.speedX * TICK_SECONDS;
  ant.y += ant.speedY * TICK_SECONDS;
  const near = Math.hypot(state.player.x - ant.x, state.player.y - ant.y) < KAMIKAZE.burstDistance;
  const out = Math.abs(ant.x) > FIELD.width / 2 + 40 || ant.y < -FIELD.height / 2 - 40;
  if (near || out || ant.stateTicks >= ticksOf(KAMIKAZE.diveSeconds)) ant.burst = true;
}

/** Moves one kamikaze ant for one tick: on its way in, at its place, while it swells, and in its dive. */
export function moveKamikaze(state: GameState, ant: Kamikaze, block: AntGroup): void {
  if (ant.state === "diving") {
    dive(state, ant);
    return;
  }
  const place = placeOf(block, ant, waveTick(state));
  if (ant.state === "waiting") {
    if (ant.stateTicks < ant.delayTicks) return;
    setState(ant, "entering");
  }
  if (ant.state === "entering") {
    const { point, arrived } = entryOf(block, ant, place);
    ant.x = point.x;
    ant.y = point.y;
    if (arrived) setState(ant, "formation");
    return;
  }
  ant.x = place.x;
  ant.y = place.y;
  if (ant.state === "swelling" && ant.stateTicks >= ticksOf(KAMIKAZE.swellSeconds)) {
    startDive(state, ant);
  }
}

/** True when it bursts in this tick without a weapon: near Seven, out of the field, or at the end of its dive. */
export function kamikazeBursts(ant: Kamikaze): boolean {
  return ant.burst;
}

/**
 * Its burst: a ring of sticky drops that fly out in all directions. Each death of a kamikaze ant is a burst, but not a
 * death in the gas (`gasTicks`: the gas hit it just now): the gas stifles its poison. Else the gas, which kills many at
 * once near Seven, made a ring around him for each one: the bot lost each game with the gas.
 */
export function burstRing(state: GameState, ant: Kamikaze): void {
  if (ant.gasTicks > 0) return;
  const { drops, speed, radius } = KAMIKAZE.ring;
  // The ring turns a little from burst to burst: its gaps are not always in the same place.
  const turn = (ant.id * 0.61) % ((2 * Math.PI) / drops);
  for (let index = 0; index < drops; index++) {
    const angle = turn + (2 * Math.PI * index) / drops;
    state.drops.push({
      x: ant.x,
      y: ant.y,
      prevX: ant.x,
      prevY: ant.y,
      speedX: Math.cos(angle) * speed,
      speedY: Math.sin(angle) * speed,
      radius,
    });
  }
}

/** The first dive of the kamikaze ants comes after a time. */
export function firstKamikazeAttack(): Countdown {
  return { ticks: ticksOf(KAMIKAZE.firstAttackSeconds) };
}

/**
 * The kamikaze ants dive one after the other. When it is time, the one at its place nearest over Seven swells, if not
 * too many swell or dive now. `free` are the kamikaze ants that are not wrapped.
 */
export function startKamikazeAttacks(state: GameState, free: Kamikaze[]): void {
  if (state.over !== null) return;
  const attack = state.attacks.kamikaze;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const busy = free.filter(isAttacking).length;
  let nearest: Kamikaze | undefined;
  let nearestSide = Infinity;
  for (const ant of free) {
    const side = Math.abs(ant.x - state.player.x);
    // Only a member in the field attacks: a block that flies by waits out of the field.
    if (ant.state === "formation" && inView(ant) && side < nearestSide) {
      nearest = ant;
      nearestSide = side;
    }
  }
  if (nearest === undefined || busy >= KAMIKAZE.mostAttacking) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  setState(nearest, "swelling");
  attack.ticks = ticksOf(KAMIKAZE.attackEverySeconds);
}
