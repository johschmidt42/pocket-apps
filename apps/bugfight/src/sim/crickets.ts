import { CRICKET, MOUSETRAPS, type CricketGroup } from "../content/mousetraps.ts";
import type { TrapChain } from "./cellar-hazards-state.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { dropPollen } from "./loot.ts";
import { openGrains } from "./pollen-budget.ts";
import { random } from "./random.ts";
import type { Cricket, GameState } from "./state.ts";
import { isOpen } from "./trap-chains.ts";

// The house crickets of the mousetraps: the hungry ones hop to the next open trap, nibble at its cheese and set it off. The
// others hop at Seven. A thrown bait knocks them out. See `mousetraps.ts`.

/** Some crickets hop in from a side, one after the other. */
export function addCrickets(
  state: GameState,
  { side, y, count }: CricketGroup,
  hungry: boolean,
  events: SimEvent[],
): void {
  const edge = side * (FIELD.width / 2 + 40);
  for (let index = 0; index < count; index++) {
    const x = edge + side * index * MOUSETRAPS.cricket.gap;
    const high = y + (index % 2 === 0 ? 1 : -1) * 24;
    state.enemies.push({
      id: state.nextId,
      kind: "cricket",
      ...{ x, y: high, prevX: x, prevY: high },
      hitPoints: CRICKET.hitPoints,
      state: "resting",
      ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      ...{
        fromX: x,
        fromY: high,
        toX: x,
        toY: high,
        aim: Math.atan2(0, -side),
        hungry,
        trap: null,
      },
    });
    state.nextId += 1;
  }
  events.push({ type: "cricket-chirp", x: side * (FIELD.width / 2 - 40), y });
}

/** Where a cricket is in its hop: from 0 (it starts) to 1 (it sits). */
export function cricketHop({ state: now, stateTicks }: Cricket): number {
  return now === "hopping" ? Math.min((stateTicks * TICK_SECONDS) / MOUSETRAPS.cricket.hop, 1) : 1;
}

/** True if it nibbled long enough: the trap snaps. */
export function isFed({ state: now, stateTicks }: Cricket): boolean {
  return now === "nibbling" && stateTicks >= ticksOf(MOUSETRAPS.cricket.nibble);
}

/** The next open trap that no other cricket wants. */
function trapFor(state: GameState, cricket: Cricket) {
  const taken = new Set(
    state.enemies.flatMap((other) =>
      other.kind === "cricket" && other.id !== cricket.id && other.trap !== null
        ? [other.trap]
        : [],
    ),
  );
  return state.attacks.cricket.traps
    .filter((trap) => isOpen(trap) && trap.phase === "lying" && !taken.has(trap.id))
    .toSorted((one, other) => distanceOf(one, cricket) - distanceOf(other, cricket))[0];
}

/** Moves a cricket for one tick: it hops, rests and nibbles. */
export function moveCricket(state: GameState, cricket: Cricket, events: SimEvent[]): void {
  const { hop, rest } = MOUSETRAPS.cricket;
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

/** The traps that fall frighten the crickets that came for the crumbs: the player can look at the new picture in peace. */
function isScared({ attacks }: GameState, { hungry }: Cricket): boolean {
  return !hungry && attacks.cricket.phase !== "rest";
}

/** The next hop: to the trap that it wants, else in a wide curve at Seven, and then out at the bottom. */
function nextHop(state: GameState, cricket: Cricket): void {
  const { long, flee } = MOUSETRAPS.cricket;
  const { player } = state;
  const inField = Math.abs(cricket.x) < FIELD.width / 2;
  if (isScared(state, cricket)) {
    // With long hops to the nearest side, and out.
    cricket.aim = cricket.x < 0 ? Math.PI : 0;
    Object.assign(cricket, {
      ...{ state: "hopping", stateTicks: 0, trap: null, fromX: cricket.x, fromY: cricket.y },
      ...{ toX: cricket.x + Math.cos(cricket.aim) * flee, toY: cricket.y },
    });
    return;
  }
  const trap = cricket.hungry && inField ? trapFor(state, cricket) : undefined;
  let goal: Point = { x: player.x, y: player.y };
  if (trap !== undefined) goal = trap;
  const far = distanceOf(goal, cricket);
  const wanted = Math.atan2(goal.y - cricket.y, goal.x - cricket.x);
  const turn = Math.atan2(Math.sin(wanted - cricket.aim), Math.cos(wanted - cricket.aim));
  // It does not turn back to Seven: one that missed him hops on and out.
  const passed = trap === undefined && inField && Math.abs(turn) > 1.9;
  if (inField && !passed) {
    const jitter = trap === undefined ? (random(state) - 0.5) * 0.5 : 0;
    cricket.aim += trap === undefined ? clamp(turn, -0.9, 0.9) + jitter : turn;
  }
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
    Math.abs(y) > FIELD.height / 2 + out ||
    (Math.abs(x) > FIELD.width / 2 + out && x * Math.cos(aim) > 0)
  );
}

/** A thrown bait knocks out the crickets on its way: they count in the chain. */
export function knockCrickets(
  state: GameState,
  at: Point & { radius: number },
  chain: TrapChain,
  events: SimEvent[],
): void {
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.kind !== "cricket" || distanceOf(enemy, at) > CRICKET.radius + at.radius + 6)
      return true;
    const { id, x, y } = enemy;
    chain.length += 1;
    events.push({ type: "cricket-caught", id, x, y, chain: chain.id, number: chain.length });
    dropCrumbs(state, enemy, MOUSETRAPS.pollen.caught);
    return false;
  });
}

/** Each second shot cricket drops a grain. */
export function cricketDied(state: GameState, { id, x, y }: Cricket): void {
  if (id % 2 === 0) dropCrumbs(state, { x, y }, MOUSETRAPS.pollen.shot);
}

/** Drops some grains, but the bonus of the last picture stays in the budget of the level. */
export function dropCrumbs(state: GameState, { x, y }: Point, wanted: number): void {
  const { pictures = [] } = state.wave.mousetraps ?? {};
  const kept = state.attacks.cricket.picture < pictures.length - 1 ? MOUSETRAPS.pollen.finale : 0;
  const grains = Math.min(wanted, openGrains(state) - kept);
  if (grains > 0) dropPollen(state, x, y, grains);
}
