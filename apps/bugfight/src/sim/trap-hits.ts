import { isFriendShot } from "./friend-shots.ts";
import { LAMPS } from "../content/lamps.ts";
import { MOUSETRAPS } from "../content/mousetraps.ts";
import type { Trap, TrapFloor } from "./cellar-hazards-state.ts";
import { knockCrickets } from "./crickets.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { pawHurts } from "./mouse-paw.ts";
import { trapFloorOf } from "./trap-chain.ts";
import type { Drop, GameState } from "./state.ts";
import { pushTrap, snap } from "./traps.ts";
import { isOpen, wayFrom } from "./trap-ways.ts";

// What the weapons of Seven, the baits and Seven himself do to the mousetraps, and what they do to him. See `mousetraps.ts`.

const UP: Point = { x: 0, y: 1 };

/** A trap that still comes over the top edge is safe: the player must see what he hits. */
const inSight = ({ y }: Point) => y < FIELD.height / 2 - 12;

/** After all things moved: the hits of this tick. */
export function trapHits(state: GameState, events: SimEvent[]): void {
  const floor = trapFloorOf(state);
  if (floor === null) return;
  shotsOnBaits(state, events);
  state.seeds = state.seeds.filter(
    (seed) => isFriendShot(seed) || !stopsShot(state, floor, seed, seed.radius, events),
  );
  state.fluffs = state.fluffs.filter((fluff) => !stopsShot(state, floor, fluff, 8, events));
  beamOnTraps(state, floor, events);
  burstsOnTraps(state, floor, events);
  state.drops = state.drops.filter((drop) => !baitHits(state, floor, drop, events));
  floor.bitten = false;
  if (state.over !== null || floor.phase === "end") return;
  for (const trap of floor.traps) bite(state, floor, trap, events);
}

/** An open trap feels Seven and bites him at this distance. */
export function biteOf({ kind }: Pick<Trap, "kind">): number {
  return MOUSETRAPS.bite + MOUSETRAPS.radius[kind] - MOUSETRAPS.radius.single;
}

/**
 * A trap under Seven clicks, and it snaps a moment later: he flies on, or it bites him. One that hops snaps at once as it
 * lands. Seven is too light for the giant one.
 */
function bite(state: GameState, floor: TrapFloor, trap: Trap, events: SimEvent[]): void {
  if (trap.kind === "giant" || distanceOf(trap, state.player) > biteOf(trap)) return;
  if (trap.phase === "lying" || trap.phase === "rattling") {
    Object.assign(trap, { phase: "clicking", ticks: 0 });
    events.push({ type: "trap-clicks", x: trap.x, y: trap.y });
  } else if (trap.phase === "hopping") {
    snap(state, trap, { way: UP, speed: MOUSETRAPS.push.buzz, starts: false }, events);
    floor.bitten = true;
  } else if (trap.phase === "clicking" && trap.ticks >= ticksOf(MOUSETRAPS.clickSeconds) - 1)
    floor.bitten = true;
}

/** True if a trap or the paw of the mouse got Seven in this tick. */
export function trapsHurt(state: GameState): boolean {
  return trapFloorOf(state) !== null && (state.attacks.cricket.bitten || pawHurts(state));
}

/** A shot breaks a bait that comes down into crumbs. One that flies up flies on: it is on the side of Seven. */
function shotsOnBaits(state: GameState, events: SimEvent[]): void {
  state.drops = state.drops.filter((drop) => {
    if (drop.bounces === undefined || drop.speedY > 60) return true;
    const seed = state.seeds.findIndex(
      (one) => !isFriendShot(one) && distanceOf(one, drop) < one.radius + drop.radius + 8,
    );
    if (seed === -1) return true;
    state.seeds.splice(seed, 1);
    events.push({ type: "bait-breaks", x: drop.x, y: drop.y });
    return false;
  });
}

/** From below, a trap always flies up a little: else a stone at its side pushes it only to the side. */
function wayOfShot(shot: Point, trap: Point): Point {
  return wayFrom({ x: shot.x, y: Math.min(shot.y, trap.y - 34) }, trap);
}

/** A shot at this place: an open trap, a trap in the air, a jar and the giant trap stop it. */
function stopsShot(
  state: GameState,
  floor: TrapFloor,
  shot: Point,
  size: number,
  events: SimEvent[],
): boolean {
  const { radius, jarRadius, push } = MOUSETRAPS;
  const trap = floor.traps.find(
    (one) =>
      (isOpen(one) || one.phase === "flying") &&
      inSight(one) &&
      distanceOf(one, shot) < radius[one.kind] + size,
  );
  if (trap !== undefined) {
    const way = wayOfShot(shot, trap);
    if (trap.kind === "giant") events.push({ type: "jar-clink", x: shot.x, y: shot.y });
    else if (trap.phase === "flying") {
      pushTrap(trap, way);
      events.push({ type: "trap-push", x: shot.x, y: shot.y });
    } else snap(state, trap, { way, speed: push.shot, starts: true }, events);
    return true;
  }
  if (!floor.jars.some((jar) => distanceOf(jar, shot) < jarRadius + size)) return false;
  events.push({ type: "jar-clink", x: shot.x, y: shot.y });
  return true;
}

/** The beam of the burning glass sets off the nearest trap on its line. */
function beamOnTraps(state: GameState, floor: TrapFloor, events: SimEvent[]): void {
  const { beam } = state;
  if (beam === null) return;
  const trap = floor.traps
    .filter(
      (one) =>
        one.kind !== "giant" &&
        isOpen(one) &&
        one.y > beam.fromY &&
        one.y < beam.toY &&
        Math.abs(one.x - beam.x) < MOUSETRAPS.radius[one.kind] * 0.7,
    )
    .toSorted((one, other) => one.y - other.y)[0];
  if (trap !== undefined)
    snap(state, trap, { way: UP, speed: MOUSETRAPS.push.shot, starts: true }, events);
}

/** The burst of a special weapon throws all traps in its reach away from its middle. */
function burstsOnTraps(state: GameState, floor: TrapFloor, events: SimEvent[]): void {
  for (const burst of state.specialBursts) {
    for (const trap of floor.traps) {
      const reach = LAMPS.burstReach * burst.size + MOUSETRAPS.radius[trap.kind];
      if (trap.kind === "giant" || !isOpen(trap) || distanceOf(trap, burst) > reach) continue;
      const way = wayFrom(burst, trap);
      snap(state, trap, { way, speed: MOUSETRAPS.push.paw, starts: true }, events);
    }
  }
}

/** A bait hits a trap, a jar or a cricket. Returns true if it is gone. A cricket does not stop it, and a jar throws it back. */
function baitHits(state: GameState, floor: TrapFloor, drop: Drop, events: SimEvent[]): boolean {
  if (drop.bounces === undefined) return false;
  // A cricket that set a trap off alone starts no chain with its bait.
  knockCrickets(state, drop, false, events);
  const trap = floor.traps.find(
    (one) =>
      one.kind !== "giant" &&
      isOpen(one) &&
      distanceOf(one, drop) < MOUSETRAPS.radius[one.kind] + drop.radius,
  );
  if (trap !== undefined) {
    const speed = Math.hypot(drop.speedX, drop.speedY);
    const way = { x: drop.speedX / speed, y: drop.speedY / speed };
    snap(state, trap, { way, speed: MOUSETRAPS.push.bait, starts: false }, events);
    return true;
  }
  const jar = floor.jars.find((one) => distanceOf(one, drop) < MOUSETRAPS.jarRadius + drop.radius);
  if (jar === undefined) return false;
  const away = wayFrom(jar, drop);
  const into = drop.speedX * away.x + drop.speedY * away.y;
  if (into >= 0) return false;
  events.push({ type: "jar-clink", x: drop.x, y: drop.y });
  drop.bounces -= 1;
  drop.speedX -= 2 * into * away.x;
  drop.speedY -= 2 * into * away.y;
  return drop.bounces < 0;
}
