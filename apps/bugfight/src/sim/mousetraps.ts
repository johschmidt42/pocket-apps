import { LAMPS } from "../content/lamps.ts";
import {
  MOUSETRAPS,
  type CricketGroup,
  type MousetrapGroup,
  type TrapPicture,
} from "../content/mousetraps.ts";
import type { Jar, Trap, TrapChain, TrapFloor } from "./cellar-hazards-state.ts";
import { addCrickets, dropCrumbs, isCricketGone, isFed, knockCrickets } from "./crickets.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { sendPollen } from "./loot.ts";
import type { Cricket, Drop, GameState } from "./state.ts";
import { cellPlace, isOpen, throwsOf, towardAfter, wayOf } from "./trap-chains.ts";

// The mousetraps ("Die Mausefallen"): a hazard level in the pantry of the cellar. Pictures of open traps fall on the floor.
// A trap that something touches snaps and flings its bait away, and the bait sets off the next trap: a chain. The traps
// that are left wake up and hop at Seven. See `MOUSETRAPS` in `content/mousetraps.ts`.

/** The seconds since the level started. */
export function trapSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** The first state of the level: the first picture comes in a moment. */
export function firstTrapFloor(): TrapFloor {
  return {
    ...{ picture: -1, phase: "rest", ticks: 0, left: ticksOf(1) },
    ...{
      traps: [],
      jars: [],
      chains: 0,
      thieves: [],
      wordTicks: 0,
      full: 0,
      burst: null,
      bitten: false,
    },
  };
}

/** The floor of the level, or null in other levels. */
export function trapFloorOf(state: GameState): TrapFloor | null {
  return state.wave.mousetraps === undefined ? null : state.attacks.cricket;
}

/** True until the crumbs of the last picture fell and Seven has his pollen. */
export function areTrapsThere(state: GameState): boolean {
  const floor = trapFloorOf(state);
  if (floor === null) return false;
  return (
    floor.phase !== "end" ||
    floor.ticks < ticksOf(MOUSETRAPS.endSeconds) ||
    state.loot.some((piece) => piece.kind === "pollen" && piece.homing === true)
  );
}

/** The part of the level that is over, from 0 to 1: by its pictures. */
export function trapPart(state: GameState): number {
  const floor = trapFloorOf(state);
  const { pictures = [] } = state.wave.mousetraps ?? {};
  if (floor === null) return 0;
  if (floor.phase === "end") return 1;
  const hold = pictures[floor.picture]?.hold ?? 1;
  const local = {
    set: 0.65 * Math.min((floor.ticks * TICK_SECONDS) / hold, 1),
    loose: 0.65 + 0.2 * Math.min((floor.ticks * TICK_SECONDS) / MOUSETRAPS.latest, 1),
    rest: 0.85,
  }[floor.phase];
  return clamp((floor.picture + local) / pictures.length, 0, 1);
}

/** True in the first seconds of the level: its hint shows. */
export function showsTrapHint(state: GameState): boolean {
  return trapFloorOf(state) !== null && trapSeconds(state) < MOUSETRAPS.hintSeconds;
}

/** True for a moment after a full chain: its words show. */
export function showsFullChain(state: GameState): boolean {
  return state.attacks.cricket.wordTicks > 0;
}

/** The direction in which a trap throws now. A lid turns, until it wakes up. */
export function towardNow(trap: Trap) {
  return towardAfter(trap, trap.floorTicks * TICK_SECONDS);
}

/** How far a trap is in its hop: from 0 (it starts) to 1 (it landed, and it rests). */
export function hopPart({ phase, ticks }: Trap): number {
  return phase === "hopping" ? Math.min((ticks * TICK_SECONDS) / MOUSETRAPS.hop.seconds, 1) : 1;
}

/** A trap snaps: it belongs to the chain, and its bait flies in a moment. */
function snap(state: GameState, trap: Trap, chain: TrapChain, events: SimEvent[]): void {
  const { pollen } = MOUSETRAPS;
  Object.assign(trap, { phase: "snapped", ticks: 0, chain });
  chain.length += 1;
  if (trap.picture === chain.picture) chain.traps += 1;
  const { x, y, kind } = trap;
  events.push({ type: "trap-snap", x, y, kind, number: chain.length });
  if (chain.shot && chain.length > 1)
    events.push({ type: "trap-chain", x, y, chain: chain.id, number: chain.length });
  if (chain.shot && chain.length % pollen.every === 0) dropCrumbs(state, trap, 1);
  praise(state, trap, chain, events);
}

/** A chain of one shot that took all traps of its picture: the bonus. */
function praise(state: GameState, { x, y }: Point, chain: TrapChain, events: SimEvent[]): void {
  const floor = state.attacks.cricket;
  const { pictures = [] } = state.wave.mousetraps ?? {};
  const count = pictures[chain.picture]?.traps.length ?? Infinity;
  if (!chain.shot || chain.traps < count) return;
  const finale = chain.picture === pictures.length - 1;
  const { full, finale: most } = MOUSETRAPS.pollen;
  floor.wordTicks = ticksOf(MOUSETRAPS.wordSeconds);
  floor.full += 1;
  sendPollen(state, x, y, finale ? most : full);
  events.push({ type: "trap-full", x, y, count, finale });
}

/** A new chain. `shot`: a weapon of Seven starts it. */
function newChain(floor: TrapFloor, shot: boolean): TrapChain {
  floor.chains += 1;
  return { id: floor.chains, length: 0, picture: floor.picture, traps: 0, shot };
}

/**
 * The chain of a weapon of Seven. The stones of one burst are one shot: what they set off in the first moment of a chain
 * belongs to it. Else a player who holds the fire key down gets no full chain.
 */
function shotChain(state: GameState, floor: TrapFloor): TrapChain {
  const { burst } = floor;
  const joins = ticksOf(MOUSETRAPS.joinSeconds);
  if (burst?.chain.picture === floor.picture && state.tick - burst.tick <= joins)
    return burst.chain;
  const chain = newChain(floor, true);
  floor.burst = { chain, tick: state.tick };
  return chain;
}

/** The bait of a trap flies away: one thing in each of its directions. */
function fling(state: GameState, trap: Trap): void {
  const { speed, radius } = MOUSETRAPS.thing;
  const { x, y, kind, chain } = trap;
  if (chain === null) return;
  for (const toward of throwsOf(kind, towardNow(trap))) {
    const way = wayOf(toward);
    state.drops.push({
      ...{ x, y, prevX: x, prevY: y },
      speedX: way.x * speed,
      speedY: way.y * speed,
      radius,
      look: kind === "twin" || kind === "rat" ? "nut" : "cheese",
      thrown: chain,
    });
  }
}

/** Lays the next picture: its traps and jars fall one after the other, from the left to the right. */
function lay(state: GameState, floor: TrapFloor, { traps, jars, during }: TrapPicture): void {
  const { gap } = MOUSETRAPS.fall;
  const delayOf = (column: number, row: number) => ticksOf((column * 2 + row) * gap);
  for (const { kind, toward, column, row } of traps) {
    const { x, y } = cellPlace({ column, row });
    floor.traps.push({
      ...{ id: state.nextId, kind, toward, picture: floor.picture, phase: "falling", ticks: 0 },
      ...{ x, y, prevX: x, prevY: y, fromX: x, fromY: y, toX: x, toY: y },
      ...{ delay: delayOf(column, row), floorTicks: 0, chain: null },
    });
    state.nextId += 1;
  }
  for (const { column, row } of jars) {
    const { x, y } = cellPlace({ column, row });
    floor.jars.push({
      id: state.nextId,
      x,
      y,
      ticks: 0,
      delay: delayOf(column, row),
      leaving: null,
    });
    state.nextId += 1;
  }
  floor.thieves.push(...during.map((group) => waitingThieves(group, true)));
}

const waitingThieves = (group: CricketGroup, hungry: boolean) => ({
  left: ticksOf(group.at),
  group,
  hungry,
});

/** The traps that can still do something: they are open, or their bait flies soon. */
const isActive = (trap: Trap) => trap.phase !== "spent";

/**
 * The level for one tick (`startAttacks` of the kind "cricket"): the pictures come and go, the traps fall, wake up and hop,
 * and the crickets run in.
 */
export function trapsPlay(
  state: GameState,
  _free: Cricket[],
  { pictures }: MousetrapGroup,
  events: SimEvent[],
): void {
  const floor = state.attacks.cricket;
  floor.ticks += 1;
  floor.wordTicks = Math.max(floor.wordTicks - 1, 0);
  for (const trap of floor.traps) moveTrap(state, trap, events);
  for (const jar of floor.jars) moveJar(jar, events);
  floor.traps = floor.traps.filter((trap) => !isGone(trap));
  floor.jars = floor.jars.filter(({ leaving }) => leaving === null || leaving < ticksOf(0.6));
  state.enemies = state.enemies.filter(
    (enemy) => enemy.kind !== "cricket" || !isCricketGone(enemy),
  );
  if (state.over !== null) return;
  for (const thieves of floor.thieves) thieves.left -= 1;
  for (const { left, group, hungry } of floor.thieves)
    if (left <= 0) addCrickets(state, group, hungry, events);
  floor.thieves = floor.thieves.filter(({ left }) => left > 0);
  catchThieves(state, floor, events);
  direct(state, floor, pictures, events);
}

/** A cricket that nibbled long enough sets its trap off: the trap catches it, and the bait flies. */
function catchThieves(state: GameState, floor: TrapFloor, events: SimEvent[]): void {
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind !== "cricket" || !isFed(enemy)) return true;
    const trap = floor.traps.find(({ id }) => id === enemy.trap);
    if (trap === undefined || !isOpen(trap)) return true;
    const { id, kind, x, y } = enemy;
    events.push({ type: "enemy-died", id, kind, x, y });
    dropCrumbs(state, enemy, MOUSETRAPS.pollen.shot);
    snap(state, trap, newChain(floor, false), events);
    return false;
  });
}

function setPhase(floor: TrapFloor, phase: TrapFloor["phase"]): void {
  floor.phase = phase;
  floor.ticks = 0;
}

/** Goes on to the next part of the level when its time is there. */
function direct(
  state: GameState,
  floor: TrapFloor,
  pictures: readonly TrapPicture[],
  events: SimEvent[],
): void {
  const picture = pictures[floor.picture];
  const last = floor.picture === pictures.length - 1;
  const busy = floor.traps.some(isActive) || state.drops.some(({ thrown }) => thrown !== undefined);
  switch (floor.phase) {
    case "rest": {
      floor.left -= 1;
      if (floor.left > 0) return;
      const next = pictures[floor.picture + 1];
      if (next === undefined) {
        // The last crickets of the level go first.
        if (floor.thieves.length === 0 && state.enemies.length === 0) setPhase(floor, "end");
        return;
      }
      floor.picture += 1;
      setPhase(floor, "set");
      lay(state, floor, next);
      return;
    }
    case "set":
      if (!busy) clear(state, picture, events);
      else if (floor.ticks * TICK_SECONDS >= (picture?.hold ?? 0)) {
        setPhase(floor, "loose");
        wake(floor, events);
      }
      return;
    case "loose":
      if (!busy || (!last && floor.ticks * TICK_SECONDS >= MOUSETRAPS.latest))
        clear(state, picture, events);
      return;
    case "end":
      return;
  }
}

/** The picture is over: its jars go, the crickets come for the crumbs, and the next picture comes after a rest. */
function clear(state: GameState, picture: TrapPicture | undefined, events: SimEvent[]): void {
  const floor = state.attacks.cricket;
  setPhase(floor, "rest");
  floor.left = ticksOf(picture?.rest ?? 0);
  floor.thieves.push(...(picture?.after ?? []).map((group) => waitingThieves(group, false)));
  for (const jar of floor.jars) jar.leaving ??= 0;
  // The thieves that are left want no trap of the next picture.
  for (const enemy of state.enemies) if (enemy.kind === "cricket") enemy.hungry = false;
  events.push({ type: "traps-clear" });
}

/** The traps that are left rattle, and then one after the other hops: the lowest one first. */
function wake(floor: TrapFloor, events: SimEvent[]): void {
  const { rattle, gap } = MOUSETRAPS.wake;
  const left = floor.traps.filter(isOpen).toSorted((one, other) => one.y - other.y);
  left.forEach((trap, index) => {
    Object.assign(trap, { phase: "rattling", ticks: 0, delay: ticksOf(rattle + index * gap) });
  });
  const first = left[0];
  if (first !== undefined) events.push({ type: "traps-wake", x: first.x, y: first.y });
}

/** True for a trap that lay there long enough after its jump, or that hopped out of the field. */
function isGone({ phase, ticks, y }: Trap): boolean {
  const { jumpSeconds, lieSeconds } = MOUSETRAPS.spent;
  return (
    (phase === "spent" && ticks >= ticksOf(jumpSeconds + lieSeconds)) ||
    (phase === "hopping" && y < -FIELD.height / 2 - 60)
  );
}

/** Moves a trap for one tick. */
function moveTrap(state: GameState, trap: Trap, events: SimEvent[]): void {
  trap.prevX = trap.x;
  trap.prevY = trap.y;
  trap.ticks += 1;
  switch (trap.phase) {
    case "falling":
      if (trap.ticks < trap.delay + ticksOf(MOUSETRAPS.fall.seconds)) return;
      Object.assign(trap, { phase: "lying", ticks: 0 });
      events.push({ type: "trap-lands", x: trap.x, y: trap.y });
      return;
    case "lying":
      trap.floorTicks += 1;
      if (trap.kind === "lid" && trap.floorTicks % ticksOf(MOUSETRAPS.lidSeconds) === 0)
        events.push({ type: "lid-turns", x: trap.x, y: trap.y });
      return;
    case "rattling":
      if (trap.ticks >= trap.delay) hop(state, trap, events);
      return;
    case "hopping": {
      const part = hopPart(trap);
      trap.x = trap.fromX + (trap.toX - trap.fromX) * part;
      trap.y = trap.fromY + (trap.toY - trap.fromY) * part;
      if (trap.ticks >= ticksOf(MOUSETRAPS.hop.seconds + MOUSETRAPS.hop.rest))
        hop(state, trap, events);
      return;
    }
    case "snapped":
      if (trap.ticks < ticksOf(MOUSETRAPS.snapSeconds)) return;
      fling(state, trap);
      Object.assign(trap, { phase: "spent", ticks: 0 });
      return;
    case "spent":
      return;
  }
}

/** A trap starts its next hop: down the field, and a little to Seven. */
function hop(state: GameState, trap: Trap, events: SimEvent[]): void {
  const { long, most } = MOUSETRAPS.hop;
  const { player } = state;
  const below = trap.y - player.y;
  const angle = below < 30 ? 0 : clamp(Math.atan2(player.x - trap.x, below), -most, most);
  const side = FIELD.width / 2 - 40;
  Object.assign(trap, {
    ...{ phase: "hopping", ticks: 0, fromX: trap.x, fromY: trap.y },
    // It hops where its board points: a shot flings its bait that way, to Seven.
    toward: angle < -0.35 ? 1 : angle > 0.35 ? 3 : 2,
    kind: trap.kind === "lid" ? "single" : trap.kind,
    toX: clamp(trap.x + Math.sin(angle) * long, -side, side),
    toY: trap.y - Math.cos(angle) * long,
  });
  events.push({ type: "trap-hops", x: trap.x, y: trap.y });
}

function moveJar(jar: Jar, events: SimEvent[]): void {
  jar.ticks += 1;
  if (jar.leaving !== null) jar.leaving += 1;
  if (jar.ticks === jar.delay + ticksOf(MOUSETRAPS.fall.seconds))
    events.push({ type: "trap-lands", x: jar.x, y: jar.y });
}

/** True while a jar stands on the floor. */
function stands({ ticks, delay, leaving }: Jar): boolean {
  return leaving === null && ticks >= delay + ticksOf(MOUSETRAPS.fall.seconds);
}

/**
 * What the weapons and the thrown things do to the traps in this tick, and what the traps do to Seven. It comes after
 * all things moved.
 */
export function trapHits(state: GameState, events: SimEvent[]): void {
  const floor = trapFloorOf(state);
  if (floor === null) return;
  shotsOnThings(state, events);
  state.seeds = state.seeds.filter((seed) => !stopsShot(state, floor, seed, seed.radius, events));
  state.fluffs = state.fluffs.filter((fluff) => !stopsShot(state, floor, fluff, 8, events));
  beamOnTraps(state, floor, events);
  burstsOnTraps(state, floor, events);
  state.drops = state.drops.filter((drop) => !thrownHits(state, floor, drop, events));
  floor.bitten = false;
  if (state.over !== null) return;
  for (const trap of floor.traps) {
    const ready = trap.phase !== "lying" || trap.ticks > ticksOf(0.5);
    if (!isOpen(trap) || !ready || distanceOf(trap, state.player) > biteOf(trap)) continue;
    snap(state, trap, newChain(floor, false), events);
    floor.bitten = true;
  }
}

/** An open trap catches Seven at this distance. */
export function biteOf({ kind }: Pick<Trap, "kind">): number {
  return MOUSETRAPS.bite + MOUSETRAPS.radius[kind] - MOUSETRAPS.radius.single;
}

/** True if a trap caught Seven in this tick. */
export function trapsHurt(state: GameState): boolean {
  return trapFloorOf(state)?.bitten === true;
}

/** A shot breaks a thrown thing into crumbs: then it sets off no trap any more. */
function shotsOnThings(state: GameState, events: SimEvent[]): void {
  state.drops = state.drops.filter((drop) => {
    if (drop.thrown === undefined) return true;
    const seed = state.seeds.findIndex(
      (one) => distanceOf(one, drop) < one.radius + drop.radius + 8,
    );
    if (seed === -1) return true;
    state.seeds.splice(seed, 1);
    events.push({ type: "bait-breaks", x: drop.x, y: drop.y });
    return false;
  });
}

/** A shot at this place: the first trap or jar there stops it. An open trap snaps: a new chain starts. */
function stopsShot(
  state: GameState,
  floor: TrapFloor,
  shot: Point,
  size: number,
  events: SimEvent[],
): boolean {
  const { radius, jarRadius, coverSeconds } = MOUSETRAPS;
  const trap = floor.traps.find(
    (one) =>
      (isOpen(one) ||
        one.phase === "snapped" ||
        (one.phase === "spent" && one.ticks < ticksOf(coverSeconds))) &&
      distanceOf(one, shot) < radius[one.kind] + size,
  );
  if (trap !== undefined) {
    if (isOpen(trap)) snap(state, trap, shotChain(state, floor), events);
    return true;
  }
  if (!floor.jars.some((jar) => stands(jar) && distanceOf(jar, shot) < jarRadius + size))
    return false;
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
        one.y > beam.fromY &&
        one.y < beam.toY &&
        Math.abs(one.x - beam.x) < MOUSETRAPS.radius[one.kind] * 0.7,
    )
    .toSorted((one, other) => one.y - other.y)[0];
  if (trap !== undefined && isOpen(trap)) snap(state, trap, shotChain(state, floor), events);
}

/** The burst of a special weapon sets off all traps in its reach: one chain. */
function burstsOnTraps(state: GameState, floor: TrapFloor, events: SimEvent[]): void {
  for (const burst of state.specialBursts) {
    const near = floor.traps.filter(
      (trap) =>
        isOpen(trap) &&
        distanceOf(trap, burst) < LAMPS.burstReach * burst.size + MOUSETRAPS.radius[trap.kind],
    );
    if (near.length === 0) continue;
    const chain = shotChain(state, floor);
    for (const trap of near) snap(state, trap, chain, events);
  }
}

/** A thrown thing hits a trap, a jar or a cricket. Returns true if it is gone. A cricket does not stop it. */
function thrownHits(state: GameState, floor: TrapFloor, drop: Drop, events: SimEvent[]): boolean {
  const { thrown, radius: size } = drop;
  if (thrown === undefined) return false;
  knockCrickets(state, drop, thrown, events);
  const trap = floor.traps.find(
    (one) => isOpen(one) && distanceOf(one, drop) < MOUSETRAPS.radius[one.kind] + size,
  );
  if (trap !== undefined) {
    snap(state, trap, thrown, events);
    return true;
  }
  if (!floor.jars.some((jar) => stands(jar) && distanceOf(jar, drop) < MOUSETRAPS.jarRadius + size))
    return false;
  events.push({ type: "jar-clink", x: drop.x, y: drop.y });
  return true;
}
