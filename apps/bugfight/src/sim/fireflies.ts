import { FIREFLY, GLOWWORM, type FireflyGroup } from "../content/enemies.ts";
import { ABOVE_FIELD, rowX, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Enemy, Firefly, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

/**
 * The fireflies. Each one has its own rhythm: the rhythm of the swarm plus its `offset`. The offsets get smaller in
 * each tick, so the fireflies blink more and more together. When two thirds of them are close to the rhythm of the
 * swarm, these spit a volley at the next flash. A hit throws a firefly out of the rhythm.
 *
 * A rhythm is a number that grows by 1 in each cycle. A firefly is lit while the part after the point is less than
 * `FIREFLY.lightShare`. It spits at the peak of the flash, in the middle of the light.
 */

/** The peak of a flash, as a part of a cycle. */
const PEAK = FIREFLY.lightShare / 2;

/** The firefly cannot spit again in this time. Thus a jump of its rhythm cannot make two drops at once. */
const RELOAD_TICKS = ticksOf(FIREFLY.cycleSeconds * 0.9);

/** After a volley, the light of each firefly stays full for this time. */
const FLARE_TICKS = ticksOf(0.45);

/** At the start, no firefly is closer than this to the rhythm of the swarm. */
const LEAST_START_OFFSET = 0.08;

/**
 * The difference of a firefly to the rhythm of the swarm at the start: the fireflies of a swarm spread over a cycle.
 * None is in the rhythm at once: else it would wait for the volley from the start.
 */
function startOffset(slot: number): number {
  const spread = ((slot * 0.618034) % 1) - 0.5;
  const side = spread >= 0 ? 1 : -1;
  return side * (LEAST_START_OFFSET + (1 - 2 * LEAST_START_OFFSET) * Math.abs(spread));
}

/** The rhythm of the swarm at a tick. */
function swarmRhythm(tick: number): number {
  return (tick * TICK_SECONDS) / FIREFLY.cycleSeconds;
}

/** True if the rhythm passed the peak of a flash from `before` to `now`. */
function passedPeak(before: number, now: number): boolean {
  return Math.floor(now - PEAK) > Math.floor(before - PEAK);
}

/** A new firefly for a place in the swarm: it waits over the field for this time. */
function newFirefly(
  group: FireflyGroup,
  place: { slot: number; id: number; delaySeconds: number },
): Firefly {
  const { slot, id } = place;
  const offset = startOffset(slot);
  const home = homeOf(group, slot);
  return {
    kind: "firefly",
    id,
    x: home.x,
    y: ABOVE_FIELD,
    prevX: home.x,
    prevY: ABOVE_FIELD,
    hitPoints: FIREFLY.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: ticksOf(place.delaySeconds),
    gasTicks: 0,
    slot,
    offset,
    rhythm: offset,
    reloadTicks: 0,
    flareTicks: 0,
    lure: null,
    lureTicks: 0,
    lureX: 0,
    lureY: 0,
    pull: 0,
    called: false,
    // Its head points down at first, to the field.
    aimX: 0,
    aimY: -1,
  };
}

/** Adds the fireflies of a wave to the list. They wait over the field and come one after the other. */
export function addFireflies(group: FireflyGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const delaySeconds = slot * FIREFLY.entryGapSeconds;
    enemies.push(newFirefly(group, { slot, id: enemies.length + 1, delaySeconds }));
  }
}

/**
 * New males fly in to the free places of the swarm, at most `count`: a female called them. They
 * drop no loot: else the player lets her live and shoots her males again and again for their pollen.
 */
export function bringFireflies(state: GameState, count: number): void {
  const group = state.wave.fireflies;
  if (group === undefined) return;
  const taken = new Set(
    state.enemies.flatMap((enemy) => (enemy.kind === "firefly" ? [enemy.slot] : [])),
  );
  const free = Array.from({ length: group.count }, (_, slot) => slot).filter(
    (slot) => !taken.has(slot),
  );
  free.slice(0, count).forEach((slot, index) => {
    const delaySeconds = index * FIREFLY.entryGapSeconds;
    const male = newFirefly(group, { slot, id: state.nextId, delaySeconds });
    state.enemies.push({ ...male, called: true });
    state.nextId += 1;
  });
}

/**
 * The middle of the place of a firefly in the swarm: two loose rows. The second row is a half place to the side, so the
 * fireflies do not fly one over the other.
 */
function homeOf(group: FireflyGroup, slot: number): Point {
  const perRow = Math.ceil(group.count / 2);
  const row = Math.floor(slot / perRow);
  const spacing = (FIREFLY.swarmWidth * FIELD.width) / perRow;
  return {
    x: rowX(perRow, FIREFLY.swarmWidth, slot % perRow) + (row - 0.5) * (spacing / 2),
    y: group.top - row * FIREFLY.rowGap,
  };
}

/** The place of a firefly at a tick, and the direction of its flight: soft waves around its place. */
function flightOf(
  group: FireflyGroup,
  firefly: Firefly,
  tick: number,
): Point & { dx: number; dy: number } {
  const home = homeOf(group, firefly.slot);
  const time = tick * TICK_SECONDS;
  const speedX = 0.45 + (firefly.slot % 3) * 0.06;
  const speedY = 0.8 + (firefly.slot % 4) * 0.05;
  const phaseX = time * speedX + firefly.slot * 1.3;
  const phaseY = time * speedY + firefly.slot * 2.1;
  return {
    x: home.x + Math.sin(phaseX) * FIREFLY.wanderX,
    y: home.y + Math.sin(phaseY) * FIREFLY.wanderY,
    dx: Math.cos(phaseX) * speedX * FIREFLY.wanderX,
    dy: Math.cos(phaseY) * speedY * FIREFLY.wanderY,
  };
}

/**
 * The lure of a female: while it lasts and the female lives, the firefly moves to her circle. Then it moves back to the
 * swarm. The move takes `GLOWWORM.pullSeconds` each way.
 */
function followLure(state: GameState, firefly: Firefly): void {
  if (firefly.lure !== null) {
    const id = firefly.lure;
    const female = state.enemies.find((enemy) => enemy.id === id && enemy.hitPoints > 0);
    firefly.lureTicks -= 1;
    if (female === undefined || firefly.lureTicks <= 0) firefly.lure = null;
  }
  const step = TICK_SECONDS / GLOWWORM.pullSeconds;
  firefly.pull = Math.min(Math.max(firefly.pull + (firefly.lure === null ? -step : step), 0), 1);
}

/** The place of a firefly: its place in the swarm, or on its circle around a female, or a smooth mix of both. */
function placeOf(firefly: Firefly, flight: Point, tick: number): Point {
  if (firefly.pull <= 0) return flight;
  const angle = (2 * Math.PI * tick * TICK_SECONDS) / GLOWWORM.orbitSeconds + firefly.slot * 1.9;
  const orbit = {
    x: firefly.lureX + Math.cos(angle) * GLOWWORM.orbitRadius,
    y: firefly.lureY + Math.sin(angle) * GLOWWORM.orbitRadius * 0.7,
  };
  const mix = firefly.pull * firefly.pull * (3 - 2 * firefly.pull);
  return { x: flight.x + (orbit.x - flight.x) * mix, y: flight.y + (orbit.y - flight.y) * mix };
}

/** A female lures the firefly: it leaves the swarm and circles her. */
export function lureFirefly(firefly: Firefly, female: Point & { id: number }): void {
  firefly.lure = female.id;
  firefly.lureTicks = ticksOf(GLOWWORM.lureSeconds);
  firefly.lureX = female.x;
  firefly.lureY = female.y;
}

/**
 * How bright the lantern of a firefly is: from 0 (dark, only a faint glow) to 1 (the peak of a flash). The light grows
 * and fades in the flash. After a volley, it stays full for a moment.
 */
export function lightOf(firefly: Firefly): number {
  if (firefly.state === "waiting") return 0;
  const part = firefly.rhythm - Math.floor(firefly.rhythm);
  const flash = part < FIREFLY.lightShare ? Math.sin((Math.PI * part) / FIREFLY.lightShare) : 0;
  return firefly.flareTicks > 0 ? 1 : flash;
}

/** The firefly spits one slow drop at Seven. */
function spit(state: GameState, firefly: Firefly): void {
  const target = aimPointOf(state, firefly);
  const dx = target.x - firefly.x;
  const dy = target.y - firefly.y;
  const length = Math.max(Math.hypot(dx, dy), 1);
  state.drops.push({
    x: firefly.x,
    y: firefly.y,
    prevX: firefly.x,
    prevY: firefly.y,
    speedX: (dx / length) * FIREFLY.dropSpeed,
    speedY: (dy / length) * FIREFLY.dropSpeed,
    radius: FIREFLY.dropRadius,
  });
  firefly.reloadTicks = RELOAD_TICKS;
}

/** The ticks of the rest of the lure at which the males around a female spit. */
const LURE_SPITS = GLOWWORM.spitAfterSeconds.map((seconds) =>
  ticksOf(GLOWWORM.lureSeconds - seconds),
);

/**
 * The males around a female spit at Seven together: first their lanterns flash for a moment, then each one spits. They
 * came at the same time, so they spit at the same time.
 */
function spitAroundHer(state: GameState, firefly: Firefly, events: SimEvent[]): void {
  if (firefly.lure === null || state.over !== null) return;
  if (LURE_SPITS.some((ticks) => firefly.lureTicks === ticks + FLARE_TICKS)) {
    firefly.flareTicks = FLARE_TICKS;
  }
  if (!LURE_SPITS.includes(firefly.lureTicks)) return;
  spit(state, firefly);
  events.push({ type: "enemy-spit", x: firefly.x, y: firefly.y });
}

/** Moves one firefly for one tick. */
export function moveFirefly(
  state: GameState,
  firefly: Firefly,
  group: FireflyGroup,
  events: SimEvent[],
): void {
  if (firefly.state === "waiting") {
    if (firefly.stateTicks < firefly.delayTicks) return;
    setState(firefly, "entering");
  }
  const flight = flightOf(group, firefly, state.tick);
  if (firefly.reloadTicks > 0) firefly.reloadTicks -= 1;
  if (firefly.flareTicks > 0) firefly.flareTicks -= 1;
  if (firefly.state === "entering") {
    // From the top edge down to its place: fast at first, slow at the end.
    const entryTicks = ticksOf(FIREFLY.entrySeconds);
    const rest = 1 - Math.min(firefly.stateTicks / entryTicks, 1);
    firefly.x = flight.x;
    firefly.y = ABOVE_FIELD + (flight.y - ABOVE_FIELD) * (1 - rest * rest);
    if (firefly.stateTicks >= entryTicks) setState(firefly, "flying");
  } else {
    followLure(state, firefly);
    spitAroundHer(state, firefly, events);
    const place = placeOf(firefly, flight, state.tick);
    firefly.x = place.x;
    firefly.y = place.y;
    // Its rhythm comes closer to the rhythm of the swarm.
    firefly.offset *= Math.exp(-TICK_SECONDS / FIREFLY.syncSeconds);
  }
  // In the swarm, its head points in the direction of its flight in the swarm. On its way to a female and around her,
  // in the direction of its move.
  const lured = firefly.pull > 0;
  const dx = lured ? firefly.x - firefly.prevX : flight.dx;
  const dy = lured ? firefly.y - firefly.prevY : flight.dy;
  const length = Math.hypot(dx, dy);
  if (length > (lured ? 0.01 : 1)) {
    firefly.aimX = dx / length;
    firefly.aimY = dy / length;
  }
  const before = firefly.rhythm;
  firefly.rhythm = swarmRhythm(state.tick) + firefly.offset;
  // At the peak of each second flash, it spits. A firefly in the rhythm of the swarm waits for the volley.
  // The number of the flash. It is negative before the first flash of the swarm: the modulo stays positive.
  const flash = Math.floor(firefly.rhythm - PEAK);
  const turn = ((flash % FIREFLY.spitEvery) + FIREFLY.spitEvery) % FIREFLY.spitEvery;
  const itsTurn = turn === firefly.slot % FIREFLY.spitEvery;
  const inRhythm = Math.abs(firefly.offset) <= FIREFLY.syncedBy;
  if (
    firefly.state === "flying" &&
    state.over === null &&
    passedPeak(before, firefly.rhythm) &&
    itsTurn &&
    !inRhythm &&
    firefly.reloadTicks === 0
  ) {
    spit(state, firefly);
    events.push({ type: "enemy-spit", x: firefly.x, y: firefly.y });
  }
}

/**
 * The volley: when most fireflies of the swarm fly in the rhythm of the swarm (`FIREFLY.volleyShare`), these spit
 * together at the peak of the flash of the swarm. Then their rhythms spread out again, as at the start. `free` are the
 * fireflies that are not wrapped: a wrapped firefly does not count.
 */
export function startFireflyVolley(
  state: GameState,
  free: Firefly[],
  _group: FireflyGroup,
  events: SimEvent[],
): void {
  if (state.over !== null) return;
  if (!passedPeak(swarmRhythm(state.tick - 1), swarmRhythm(state.tick))) return;
  const flying = free.filter((firefly) => firefly.state === "flying");
  const inRhythm = flying.filter((firefly) => Math.abs(firefly.offset) <= FIREFLY.syncedBy);
  if (inRhythm.length < 2 || inRhythm.length < flying.length * FIREFLY.volleyShare) return;
  for (const firefly of inRhythm) {
    spit(state, firefly);
    firefly.flareTicks = FLARE_TICKS;
    firefly.offset = startOffset(firefly.slot);
  }
  events.push({ type: "firefly-volley" });
}

/** A hit throws the firefly out of the rhythm of the swarm: ahead of it or behind it, as it was before. */
export function stumble(firefly: Firefly): void {
  const side = firefly.offset >= 0 ? 1 : -1;
  firefly.offset = side * Math.max(Math.abs(firefly.offset), FIREFLY.stumble);
}
