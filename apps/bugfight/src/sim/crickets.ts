import { CRICKET, MOUSETRAPS, type CricketGroup } from "../content/mousetraps.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { random } from "./random.ts";
import type { Cricket, GameState } from "./state.ts";
import { linkChain } from "./trap-chain.ts";
import { isOpen } from "./trap-ways.ts";

// The house crickets of the mousetraps: they march in lines, and then the hungry ones hop to the next open trap, nibble at
// its cheese and set it off. The others hop at Seven. The baits and the traps in the air knock them out. See
// `mousetraps.ts`.

/** A cricket at this place that marches in the direction `aim` (in radians) for `march` ticks. */
export function addCricket(state: GameState, { x, y }: Point, aim: number, march: number): void {
  state.enemies.push({
    id: state.nextId,
    kind: "cricket",
    ...{ x, y, prevX: x, prevY: y, hitPoints: CRICKET.hitPoints, state: "resting" },
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0, march },
    ...{ fromX: x, fromY: y, toX: x, toY: y, aim, trap: null },
    // Each second one wants the cheese.
    hungry: state.nextId % 2 === 0,
  });
  state.nextId += 1;
}

/** Some crickets hop in from a side or from the top, one behind the other. */
export function addCrickets(
  state: GameState,
  { from, place, count, march }: CricketGroup,
  events: SimEvent[],
): void {
  const { gap } = MOUSETRAPS.cricket;
  const side = from === "left" ? -1 : 1;
  for (let index = 0; index < count; index++) {
    const far = 40 + index * gap;
    const sway = (index % 2 === 0 ? 1 : -1) * 16;
    const at =
      from === "top"
        ? { x: place + sway, y: FIELD.height / 2 + far }
        : { x: side * (FIELD.width / 2 + far), y: place + sway };
    const aim = from === "top" ? -Math.PI / 2 : from === "left" ? 0 : Math.PI;
    // Each one turns at the same place as the one before it.
    addCricket(state, at, aim, ticksOf(march + (index * gap) / marchSpeed()));
  }
  const edge = { x: side * (FIELD.width / 2 - 40), y: place };
  const at = from === "top" ? { x: place, y: FIELD.height / 2 - 40 } : edge;
  events.push({ type: "cricket-chirp", ...at });
}

/** The speed of a line, with its rests. */
function marchSpeed(): number {
  const { long, hop, rest } = MOUSETRAPS.cricket;
  return long / (hop + rest);
}

/** Where a cricket is in its hop: from 0 (it starts) to 1 (it sits). */
export function cricketHop({ state: now, stateTicks }: Cricket): number {
  return now === "hopping" ? Math.min((stateTicks * TICK_SECONDS) / MOUSETRAPS.cricket.hop, 1) : 1;
}

/** True if it nibbled long enough: the trap snaps. */
export function isFed({ state: now, stateTicks }: Cricket): boolean {
  return now === "nibbling" && stateTicks >= ticksOf(MOUSETRAPS.cricket.nibble);
}

/** The next open trap over the bottom of the field that no other cricket wants. */
function trapFor(state: GameState, cricket: Cricket) {
  const taken = new Set(
    state.enemies.flatMap((other) =>
      other.kind === "cricket" && other.id !== cricket.id && other.trap !== null
        ? [other.trap]
        : [],
    ),
  );
  return state.attacks.cricket.traps
    .filter(
      (trap) =>
        trap.phase === "lying" && trap.kind !== "giant" && trap.y > -200 && !taken.has(trap.id),
    )
    .toSorted((one, other) => distanceOf(one, cricket) - distanceOf(other, cricket))[0];
}

/** Moves a cricket for one tick: the floor takes it along, and it hops, rests and nibbles. */
export function moveCricket(state: GameState, cricket: Cricket, events: SimEvent[]): void {
  const { hop, rest } = MOUSETRAPS.cricket;
  const floor = state.attacks.cricket.speed * TICK_SECONDS;
  cricket.y -= floor;
  cricket.fromY -= floor;
  cricket.toY -= floor;
  cricket.march = Math.max(cricket.march - 1, 0);
  switch (cricket.state) {
    case "hopping": {
      const part = cricketHop(cricket);
      cricket.x = cricket.fromX + (cricket.toX - cricket.fromX) * part;
      cricket.y = cricket.fromY + (cricket.toY - cricket.fromY) * part;
      if (cricket.stateTicks < ticksOf(hop)) return;
      const trap = state.attacks.cricket.traps.find(({ id }) => id === cricket.trap);
      const there = trap !== undefined && isOpen(trap) && distanceOf(trap, cricket) < 8;
      Object.assign(cricket, { state: there ? "nibbling" : "resting", stateTicks: 0 });
      if (there) events.push({ type: "cricket-nibbles", x: cricket.x, y: cricket.y });
      return;
    }
    case "resting":
      if (cricket.stateTicks >= ticksOf(rest)) nextHop(state, cricket);
      return;
    case "nibbling": {
      const trap = state.attacks.cricket.traps.find(({ id }) => id === cricket.trap);
      if (trap === undefined || !isOpen(trap))
        Object.assign(cricket, { state: "resting", stateTicks: 0, trap: null });
    }
  }
}

/** The next hop: straight on in the march, then to the trap that it wants, or in a wide curve at Seven and out. */
function nextHop(state: GameState, cricket: Cricket): void {
  const { long, turn: most } = MOUSETRAPS.cricket;
  const { player } = state;
  const marches = cricket.march > 0;
  const inField = Math.abs(cricket.x) < FIELD.width / 2 && Math.abs(cricket.y) < FIELD.height / 2;
  const trap = !marches && cricket.hungry && inField ? trapFor(state, cricket) : undefined;
  const goal: Point = trap ?? player;
  const far = distanceOf(goal, cricket);
  const wanted = Math.atan2(goal.y - cricket.y, goal.x - cricket.x);
  const turn = Math.atan2(Math.sin(wanted - cricket.aim), Math.cos(wanted - cricket.aim));
  // It does not turn back to Seven: one that missed him hops on and out.
  const passed = trap === undefined && Math.abs(turn) > 2.2;
  if (trap !== undefined) cricket.aim += turn;
  else if (!marches && inField && !passed)
    cricket.aim += clamp(turn, -most, most) + (random(state) - 0.5) * 0.5;
  const step = trap === undefined ? long : Math.min(long, far);
  Object.assign(cricket, {
    ...{ state: "hopping", stateTicks: 0, trap: trap?.id ?? null },
    ...{ fromX: cricket.x, fromY: cricket.y },
    toX: cricket.x + Math.cos(cricket.aim) * step,
    toY: cricket.y + Math.sin(cricket.aim) * step,
  });
}

/** True for a cricket that hopped out of the field. */
export function isCricketGone({ x, y, aim }: Cricket): boolean {
  const out = 60;
  return (
    y < -FIELD.height / 2 - out ||
    (y > FIELD.height / 2 + out && Math.sin(aim) > 0.1) ||
    (Math.abs(x) > FIELD.width / 2 + out && x * Math.cos(aim) > 0)
  );
}

/** A bait, a trap in the air or the paw knocks out the crickets that it touches: each one is a link of the chain. */
export function knockCrickets(
  state: GameState,
  at: Point & { radius: number },
  starts: boolean,
  events: SimEvent[],
): void {
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind !== "cricket" || distanceOf(enemy, at) > CRICKET.radius + at.radius + 6)
      return true;
    const { id, x, y } = enemy;
    events.push({ type: "cricket-caught", id, x, y });
    linkChain(state, enemy, starts, events);
    return false;
  });
}
