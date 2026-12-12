import { describe, expect, test } from "vitest";
import { TRAPJAW } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { ABOVE_FIELD } from "./enemy-helpers.ts";
import { botKeepOf, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState, type Trapjaw } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";
import { isSnapping, shockOf, startTrapjawAttacks, trapjawPlaceOf } from "./trapjaws.ts";

const GROUP = WAVES.trapjaws.trapjaws!;

const antsOf = (state: GameState): Trapjaw[] =>
  state.enemies.filter((enemy): enemy is Trapjaw => enemy.kind === "trapjaw");

/** A game with the wave of trap-jaw ants, all at their places. Nothing can hurt Seven, and no ant jumps on its own. */
function inPlace(): GameState {
  const state = createState(1, WAVES.trapjaws);
  state.player.immortal = true;
  state.attacks.trapjaw.ticks = Infinity;
  runUntil(state, () => antsOf(state).every((ant) => ant.state === "floating"), 10);
  return state;
}

/** The trap-jaw ant over Seven opens its jaws now. */
function cockNow(state: GameState, events: SimEvent[] = []): Trapjaw {
  state.attacks.trapjaw.ticks = 1;
  startTrapjawAttacks(state, antsOf(state), GROUP, events);
  const ant = antsOf(state).find((one) => one.state === "cocking");
  if (ant === undefined) throw new Error("No trap-jaw ant opens its jaws.");
  state.attacks.trapjaw.ticks = Infinity;
  return ant;
}

describe("the trap-jaw ants", () => {
  test("fly in from the top edge and float in a loose row", () => {
    const state = createState(1, WAVES.trapjaws);
    expect(antsOf(state)).toHaveLength(GROUP.count);
    expect(antsOf(state).every((ant) => ant.y === ABOVE_FIELD)).toBe(true);
    const placed = inPlace();
    for (const ant of antsOf(placed)) {
      const place = trapjawPlaceOf(GROUP, ant, placed.tick - 1);
      expect(ant.x).toBeCloseTo(place.x, 5);
      expect(ant.y).toBeCloseTo(place.y, 5);
    }
  });

  test("one opens its jaws, jumps near Seven, braces, snaps a ring of shock, rests and jumps back", () => {
    const state = inPlace();
    state.player.x = 200;
    const events: SimEvent[] = [];
    const ant = cockNow(state, events);
    expect(isSnapping(ant)).toBe(true);
    // Each step of the attack has its own event, for its own sound.
    expect(events).toEqual([{ type: "jaw-open", x: ant.x, y: ant.y }]);
    while (ant.state === "cocking") events.push(...step(state, NO_INPUT));
    expect(events.map((event) => event.type)).toContain("jaw-dash");
    runUntil(state, () => ant.state === "bracing", TRAPJAW.jumpSeconds + 0.1);
    // It landed near Seven.
    const distance = Math.hypot(ant.x - state.player.x, ant.y - state.player.y);
    expect(distance).toBeLessThan(TRAPJAW.landDistance + 10);
    expect(botKeepOf(ant)).not.toBeNull();
    // The snap: an event, and a ring of shock that grows and hurts.
    while (ant.state === "bracing") events.push(...step(state, NO_INPUT));
    expect(events).toContainEqual({ type: "jaw-snap", x: ant.x, y: ant.y });
    const first = shockOf(ant)!.radius;
    step(state, NO_INPUT);
    expect(shockOf(ant)!.radius).toBeGreaterThan(first);
    expect(simOf("trapjaw").moreBodies?.(ant)).toHaveLength(1);
    runUntil(state, () => ant.state === "resting", TRAPJAW.shockSeconds + 0.1);
    expect(shockOf(ant)).toBeNull();
    expect(simOf("trapjaw").moreBodies?.(ant)).toEqual([]);
    runUntil(
      state,
      () => ant.state === "floating",
      TRAPJAW.restSeconds + TRAPJAW.jumpSeconds + 0.1,
    );
    const place = trapjawPlaceOf(GROUP, ant, state.tick - 1);
    expect(ant.x).toBeCloseTo(place.x, 0);
  });

  test("the ring of shock costs Seven a spot when he is in it", () => {
    const state = inPlace();
    state.player.immortal = false;
    const ant = cockNow(state);
    runUntil(state, () => ant.state === "snapping", 3);
    const spots = state.player.spots;
    runUntil(state, () => state.player.spots < spots, TRAPJAW.shockSeconds + 0.1);
    expect(state.player.spots).toBe(spots - 1);
  });

  test("at most two attack at the same time", () => {
    const state = inPlace();
    cockNow(state);
    cockNow(state);
    state.attacks.trapjaw.ticks = 1;
    startTrapjawAttacks(state, antsOf(state), GROUP, []);
    expect(antsOf(state).filter(isSnapping)).toHaveLength(TRAPJAW.mostAttacking);
  });
});
