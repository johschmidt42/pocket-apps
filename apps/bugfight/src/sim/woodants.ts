import { WOODANT, type AntGroup } from "../content/enemies.ts";
import { RETRY_SECONDS, setState, ticksOf, type Countdown } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { blockStarts, entryOf, placeOf, waveTick } from "./formations.ts";
import { inView } from "./motions.ts";
import type { Enemy, GameState, WoodAnt } from "./state.ts";

// The wood ant ("Rote Waldameise"): a big ant of the block that does not spit straight down. Its own attack is the fan
// of acid (the user's choice, 2026-12-07): in turns, the wood ant nearest over Seven rears up and bends its back part
// forward under its body, as the real wood ant does, and aims at him. Then it sprays a fan of drops at the place where
// he was: Seven finds a gap in the fan or gets out of it. See `WOODANT` in `content/enemies.ts`.

/** Adds the block of wood ants of a wave to the list. All wait out of the field. */
export function addWoodAnts(block: AntGroup, enemies: Enemy[]): void {
  for (const { column, row, side, start, delayTicks } of blockStarts(block, "woodant")) {
    enemies.push({
      kind: "woodant",
      id: enemies.length + 1,
      x: start.x,
      y: start.y,
      prevX: start.x,
      prevY: start.y,
      hitPoints: WOODANT.hitPoints,
      state: "waiting",
      stateTicks: 0,
      column,
      row,
      side,
      delayTicks,
      gasTicks: 0,
      aimX: 0,
      aimY: 0,
    });
  }
}

/** True while it rears up to spray, or sprays: it attacks. */
export function isSpraying(ant: WoodAnt): boolean {
  return ant.state === "aiming" || ant.state === "spraying";
}

/** The fan: `WOODANT.fan.drops` drops at the aim, spread evenly over `WOODANT.fan.spread`. */
function sprayFan(state: GameState, ant: WoodAnt, events: SimEvent[]): void {
  const { drops, spread, speed, radius } = WOODANT.fan;
  const y = ant.y - WOODANT.radius * 0.6;
  const toward = Math.atan2(ant.aimY - y, ant.aimX - ant.x);
  for (let index = 0; index < drops; index++) {
    const angle = toward + spread * (index / (drops - 1) - 0.5);
    state.drops.push({
      x: ant.x,
      y,
      prevX: ant.x,
      prevY: y,
      speedX: Math.cos(angle) * speed,
      speedY: Math.sin(angle) * speed,
      radius,
    });
  }
  events.push({ type: "enemy-spit", x: ant.x, y });
}

/**
 * Moves one wood ant for one tick: on its way in to its place in the block, and at its place. While it aims, it
 * follows Seven with its aim. The fan leaves at a moment of its spray.
 */
export function moveWoodAnt(
  state: GameState,
  ant: WoodAnt,
  block: AntGroup,
  events: SimEvent[],
): void {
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
  switch (ant.state) {
    case "waiting":
    case "formation":
      return;
    case "aiming":
      ant.aimX = state.player.x;
      ant.aimY = state.player.y;
      if (ant.stateTicks >= ticksOf(WOODANT.aimSeconds)) setState(ant, "spraying");
      return;
    case "spraying":
      if (ant.stateTicks === ticksOf(WOODANT.sprayLeaveSeconds)) sprayFan(state, ant, events);
      if (ant.stateTicks >= ticksOf(WOODANT.spraySeconds)) setState(ant, "formation");
      return;
  }
}

/** The first fan of the wood ants comes after a time. */
export function firstWoodAntAttack(): Countdown {
  return { ticks: ticksOf(WOODANT.firstAttackSeconds) };
}

/**
 * The wood ants spray one after the other. When it is time, the wood ant at its place nearest over Seven rears up to
 * aim, if not too many aim or spray now. `free` are the wood ants that are not wrapped.
 */
export function startWoodAntAttacks(state: GameState, free: WoodAnt[]): void {
  if (state.over !== null) return;
  const attack = state.attacks.woodant;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const busy = free.filter(isSpraying).length;
  let nearest: WoodAnt | undefined;
  let nearestSide = Infinity;
  for (const ant of free) {
    const side = Math.abs(ant.x - state.player.x);
    // Only a member in the field attacks: a block that flies by waits out of the field.
    if (ant.state === "formation" && inView(ant) && side < nearestSide) {
      nearest = ant;
      nearestSide = side;
    }
  }
  if (nearest === undefined || busy >= WOODANT.mostSpraying) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  setState(nearest, "aiming");
  nearest.aimX = state.player.x;
  nearest.aimY = state.player.y;
  attack.ticks = ticksOf(WOODANT.attackEverySeconds);
}
