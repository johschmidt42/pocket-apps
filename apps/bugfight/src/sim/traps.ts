import { MOUSETRAPS, type Toward, type TrapKind, type TrapStart } from "../content/mousetraps.ts";
import type { Trap } from "./cellar-hazards-state.ts";
import { knockCrickets } from "./crickets.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import type { GameState } from "./state.ts";
import { linkChain } from "./trap-chain.ts";
import { isOpen, throwsOf, wayFrom, wayOf } from "./trap-ways.ts";

// One mousetrap: it falls on the floor, snaps, flings its bait away and flies off itself, or it wakes up and hops after
// Seven. See `mousetraps.ts` for the level.

const SIDE = FIELD.width / 2 - 36;
const TOP = FIELD.height / 2;

/** A new trap at this place. `delay`: it falls from above after so many ticks. Null: it comes with the floor. */
export function addTrap(
  state: GameState,
  { kind, toward, awake }: Pick<TrapStart, "kind" | "toward" | "awake">,
  { x, y }: Point,
  delay: number | null,
): Trap {
  const trap: Trap = {
    ...{ id: state.nextId, kind, toward, awake, x, y, prevX: x, prevY: y },
    ...{ phase: delay === null ? "lying" : "falling", ticks: 0, delay: delay ?? 0 },
    ...{ fromX: x, fromY: y, toX: x, toY: y, speedX: 0, speedY: 0, turn: 0, caught: false },
  };
  state.attacks.cricket.traps.push(trap);
  state.nextId += 1;
  return trap;
}

/** The time of the fall of a trap. */
export function fallSeconds(kind: TrapKind): number {
  return kind === "giant" ? MOUSETRAPS.giant.fall : MOUSETRAPS.fall.seconds;
}

/** How far a trap is in its hop: from 0 (it starts) to 1 (it landed, and it rests). */
export function hopPart({ phase, ticks }: Trap): number {
  return phase === "hopping" ? Math.min((ticks * TICK_SECONDS) / MOUSETRAPS.hop.seconds, 1) : 1;
}

/** The speed of a push for a trap of this kind. */
function pushed(kind: TrapKind, way: Point, speed: number): { speedX: number; speedY: number } {
  const share = kind === "rat" || kind === "lid" ? MOUSETRAPS.heavy : 1;
  return { speedX: way.x * speed * share, speedY: way.y * speed * share };
}

/** A trap snaps, and it will fly off in the direction `way`. `starts`: Seven did it, so it can start a chain. */
export function snap(
  state: GameState,
  trap: Trap,
  { way, speed, starts }: { way: Point; speed: number; starts: boolean },
  events: SimEvent[],
): void {
  Object.assign(trap, { phase: "snapped", ticks: 0, ...pushed(trap.kind, way, speed) });
  const { x, y, kind } = trap;
  events.push({ type: "trap-snap", x, y, kind });
  linkChain(state, trap, starts, events);
}

/** A stone hits a trap in the air: it flies on, away from the stone. */
export function pushTrap(trap: Trap, way: Point): void {
  const { most } = MOUSETRAPS.flight;
  const more = pushed(trap.kind, way, MOUSETRAPS.push.more);
  trap.speedX += more.speedX;
  trap.speedY += more.speedY;
  const speed = Math.hypot(trap.speedX, trap.speedY);
  if (speed <= most) return;
  trap.speedX *= most / speed;
  trap.speedY *= most / speed;
}

/** A bait flies off. One that comes down is slower. */
export function throwBait(state: GameState, { x, y }: Point, way: Point, look: "cheese" | "nut") {
  const { speed, down, radius, bounces } = MOUSETRAPS.thing;
  const fast = way.y < -0.2 ? down : speed;
  state.drops.push({
    ...{ x, y, prevX: x, prevY: y, speedX: way.x * fast, speedY: way.y * fast },
    ...{ radius, look, bounces },
  });
}

/** True for a trap that lay there long enough after its flight, or that is out of the field. */
export function isGone({ phase, ticks, y }: Trap): boolean {
  return (
    (phase === "spent" && ticks >= ticksOf(MOUSETRAPS.lieSeconds)) ||
    y < -TOP - 90 ||
    (phase === "flying" && y > TOP + 90)
  );
}

/** Moves a trap for one tick. `floor`: the way of the floor down in this tick. */
export function moveTrap(state: GameState, trap: Trap, floor: number, events: SimEvent[]): void {
  const { hop: hops, wake, snapSeconds, clickSeconds } = MOUSETRAPS;
  trap.prevX = trap.x;
  trap.prevY = trap.y;
  trap.y -= floor;
  trap.fromY -= floor;
  trap.toY -= floor;
  trap.ticks += 1;
  switch (trap.phase) {
    case "falling":
      if (trap.ticks < trap.delay + ticksOf(fallSeconds(trap.kind))) return;
      Object.assign(trap, { phase: "lying", ticks: 0 });
      events.push(
        trap.kind === "giant"
          ? { type: "giant-lands", x: trap.x, y: trap.y }
          : { type: "trap-lands", x: trap.x, y: trap.y },
      );
      return;
    case "lying":
      if (!trap.awake || trap.y > wake.under) return;
      Object.assign(trap, { phase: "rattling", ticks: 0 });
      events.push({ type: "traps-wake", x: trap.x, y: trap.y });
      return;
    case "clicking":
      if (trap.ticks < ticksOf(clickSeconds)) return;
      snap(state, trap, { way: { x: 0, y: 1 }, speed: MOUSETRAPS.push.buzz, starts: true }, events);
      return;
    case "rattling":
      if (trap.ticks >= ticksOf(wake.rattle)) hop(state, trap, events);
      return;
    case "hopping": {
      const part = hopPart(trap);
      trap.x = trap.fromX + (trap.toX - trap.fromX) * part;
      trap.y = trap.fromY + (trap.toY - trap.fromY) * part;
      if (trap.ticks === ticksOf(hops.seconds)) landOnOther(state, trap, events);
      else if (trap.ticks >= ticksOf(hops.seconds + hops.rest)) hop(state, trap, events);
      return;
    }
    case "snapped":
      if (trap.ticks < ticksOf(snapSeconds)) return;
      for (const toward of throwsOf(trap.kind, trap.toward))
        throwBait(state, trap, wayOf(toward), trap.kind === "single" ? "cheese" : "nut");
      Object.assign(trap, { phase: trap.kind === "lid" ? "spinning" : "flying", ticks: 0 });
      return;
    case "spinning":
      spin(state, trap, events);
      return;
    case "flying":
      fly(state, trap, events);
      return;
    case "spent":
      return;
  }
}

/** The lid turns and throws one wedge of cheese after the other, all around. Then it flies off. */
function spin(state: GameState, trap: Trap, events: SimEvent[]): void {
  const { things, gap, turn } = MOUSETRAPS.lid;
  trap.turn -= (turn / gap) * TICK_SECONDS;
  const each = ticksOf(gap);
  if (trap.ticks % each !== 0) return;
  // It starts with the direction of its board.
  const start = wayOf(trap.toward);
  const angle = Math.atan2(start.y, start.x) + trap.turn;
  throwBait(state, trap, { x: Math.cos(angle), y: Math.sin(angle) }, "cheese");
  events.push({ type: "lid-turns", x: trap.x, y: trap.y });
  if (trap.ticks >= things * each) Object.assign(trap, { phase: "flying", ticks: 0 });
}

/** A trap in the air: it gets slower, bounces off the sides, bowls the crickets over and sets off what it touches. */
function fly(state: GameState, trap: Trap, events: SimEvent[]): void {
  const { drag, lands, least, sweeps } = MOUSETRAPS.flight;
  trap.x += trap.speedX * TICK_SECONDS;
  trap.y += trap.speedY * TICK_SECONDS;
  const keep = 1 - drag * TICK_SECONDS;
  trap.speedX *= keep;
  trap.speedY *= keep;
  if (Math.abs(trap.x) > SIDE && trap.x * trap.speedX > 0) trap.speedX *= -0.7;
  const speed = Math.hypot(trap.speedX, trap.speedY);
  trap.turn += (trap.id % 2 === 0 ? 1 : -1) * (3 + speed * 0.018) * TICK_SECONDS;
  if (speed < lands && trap.ticks >= ticksOf(least)) {
    Object.assign(trap, { phase: "spent", ticks: 0 });
    events.push({ type: "trap-lands", x: trap.x, y: trap.y });
    return;
  }
  if (speed < sweeps) return;
  const radius = MOUSETRAPS.radius[trap.kind];
  knockCrickets(state, { x: trap.x, y: trap.y, radius }, true, events);
  for (const jar of state.attacks.cricket.jars) {
    if (distanceOf(jar, trap) > radius + MOUSETRAPS.jarRadius) continue;
    const away = wayFrom(jar, trap);
    const into = trap.speedX * away.x + trap.speedY * away.y;
    if (into >= 0) continue;
    trap.speedX -= 1.7 * into * away.x;
    trap.speedY -= 1.7 * into * away.y;
    events.push({ type: "jar-clink", x: jar.x, y: jar.y });
  }
  for (const other of touched(state, trap, trap.x, trap.y)) {
    snap(
      state,
      other,
      {
        way: wayFrom(trap, other),
        speed: Math.max(speed * 0.7, MOUSETRAPS.push.trap),
        starts: false,
      },
      events,
    );
    trap.speedX *= 0.85;
    trap.speedY *= 0.85;
  }
}

/** The open traps that a trap at this place touches. The giant one is too stiff for it. */
function touched(state: GameState, trap: Trap, x: number, y: number): Trap[] {
  const { radius } = MOUSETRAPS;
  return state.attacks.cricket.traps.filter(
    (other) =>
      other !== trap &&
      other.kind !== "giant" &&
      isOpen(other) &&
      distanceOf(other, { x, y }) < (radius[other.kind] + radius[trap.kind]) * 0.86,
  );
}

/** Two traps that land on each other snap: Seven can lead a hopping one onto the others. */
function landOnOther(state: GameState, trap: Trap, events: SimEvent[]): void {
  const [other] = touched(state, trap, trap.x, trap.y);
  if (other === undefined) return;
  const speed = MOUSETRAPS.push.trap;
  snap(state, other, { way: wayFrom(trap, other), speed, starts: true }, events);
  snap(state, trap, { way: wayFrom(other, trap), speed, starts: true }, events);
}

/** A trap starts its next hop: down the field, and to Seven. */
function hop(state: GameState, trap: Trap, events: SimEvent[]): void {
  const { long, most } = MOUSETRAPS.hop;
  const { player } = state;
  const below = trap.y - player.y;
  const angle = below < 30 ? 0 : clamp(Math.atan2(player.x - trap.x, below), -most, most);
  // It hops where its board points: a shot flings its bait that way, to Seven.
  const toward: Toward = angle < -0.35 ? 1 : angle > 0.35 ? 3 : 2;
  Object.assign(trap, {
    ...{ phase: "hopping", ticks: 0, fromX: trap.x, fromY: trap.y, toward },
    toX: clamp(trap.x + Math.sin(angle) * long, -SIDE, SIDE),
    toY: trap.y - Math.cos(angle) * long,
  });
  events.push({ type: "trap-hops", x: trap.x, y: trap.y });
}
