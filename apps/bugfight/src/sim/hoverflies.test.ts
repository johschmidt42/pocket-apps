import { describe, expect, test } from "vitest";
import { HOVERFLY } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { lineOf, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { isShadowing, startHoverflyAttacks } from "./hoverflies.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState, type Hoverfly } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const fliesOf = (state: GameState): Hoverfly[] =>
  state.enemies.filter((enemy): enemy is Hoverfly => enemy.kind === "hoverfly");

/** A game with the block of hover flies, all at their places. Nothing can hurt Seven, and no fly shadows him alone. */
function inPlace(): GameState {
  const state = createState(1, WAVES.hoverflies);
  state.player.immortal = true;
  state.attacks.hoverfly.ticks = Infinity;
  runUntil(state, () => fliesOf(state).every((fly) => fly.state === "formation"), 20);
  return state;
}

/** It is time for the next shadow: gives the fly that darts, or `undefined`. */
function shadowNow(state: GameState): Hoverfly | undefined {
  const before = fliesOf(state).filter(isShadowing);
  state.attacks.hoverfly.ticks = 1;
  startHoverflyAttacks(state, fliesOf(state), WAVES.hoverflies.hoverflies!, []);
  state.attacks.hoverfly.ticks = Infinity;
  return fliesOf(state).find((fly) => isShadowing(fly) && !before.includes(fly));
}

/** Runs the game for some seconds. Seven flies `speed` units per second to the side. Gives the events. */
function fly(state: GameState, seconds: number, speed = 0): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick++)
    events.push(...step(state, { ...NO_INPUT, moveX: speed / TICKS_PER_SECOND }));
  return events;
}

const until = (state: GameState, shadow: Hoverfly, wanted: Hoverfly["state"], speed = 0) => {
  for (let tick = 0; shadow.state !== wanted && tick < 5 * TICKS_PER_SECOND; tick++)
    step(state, { ...NO_INPUT, moveX: speed / TICKS_PER_SECOND });
  expect(shadow.state).toBe(wanted);
};

describe("the hover flies", () => {
  test("fly in as a block of 40, and the block itself does not shoot", () => {
    const state = inPlace();
    expect(fliesOf(state)).toHaveLength(40);
    fly(state, 3);
    expect(state.drops).toHaveLength(0);
  });

  test("the one nearest over Seven darts to his side and copies his moves a moment later", () => {
    const state = inPlace();
    state.player.x = 200;
    const nearest = Math.min(...fliesOf(state).map((one) => Math.abs(one.x - 200)));
    const before = fliesOf(state).map((one) => one.x);
    const shadow = shadowNow(state)!;
    expect(Math.abs(before[shadow.id - 1]! - 200)).toBeCloseTo(nearest, 5);
    until(state, shadow, "shadowing");
    expect(Math.abs(shadow.x - state.player.x)).toBeCloseTo(HOVERFLY.asideDistance, 0);
    // Seven flies to the left: it follows, and it is a little behind.
    const start = state.player.x;
    fly(state, 0.6, -400);
    const behind = shadow.x - (state.player.x + shadow.aside);
    expect(state.player.x).toBeCloseTo(start - 240, 0);
    expect(behind).toBeGreaterThan(20);
    expect(behind).toBeLessThan(90);
    // It is not in his line of fire, and it has no line yet.
    expect(simOf("hoverfly").inLine?.(shadow)).toBeNull();
  });

  test("it blinks, strikes at the place where Seven will be, and shoots a string straight down", () => {
    const state = inPlace();
    state.player.x = -400;
    const shadow = shadowNow(state)!;
    until(state, shadow, "warning");
    until(state, shadow, "shooting", 300);
    // Seven flies to the right: it stands ahead of him.
    expect(shadow.x - state.player.x).toBeGreaterThan(90);
    expect(lineOf(shadow)).not.toBeNull();
    const still = shadow.x;
    const events = fly(state, 0.4);
    expect(events.filter((event) => event.type === "hover-string")).toHaveLength(1);
    expect(state.drops).toHaveLength(HOVERFLY.string.drops);
    for (const drop of state.drops) {
      expect(drop.speedX).toBe(0);
      expect(drop.x).toBeCloseTo(still, 5);
    }
    expect(shadow.x).toBe(still);
    until(state, shadow, "formation");
    const place = fliesOf(state).find((one) => one.row === shadow.row && one !== shadow)!;
    expect(shadow.y).toBeCloseTo(place.y, 3);
  });

  test("a player who turns around at the last moment is not where the string falls", () => {
    const state = inPlace();
    const shadow = shadowNow(state)!;
    until(state, shadow, "warning");
    until(state, shadow, "shooting", 350);
    fly(state, 0.6, -350);
    expect(Math.abs(shadow.x - state.player.x)).toBeGreaterThan(150);
  });

  test("at most two are away at a time, one at each side of Seven; at the edge, none stands over him", () => {
    const state = inPlace();
    const one = shadowNow(state)!;
    const two = shadowNow(state)!;
    expect(Math.sign(one.aside)).toBe(-Math.sign(two.aside));
    expect(shadowNow(state)).toBeUndefined();
    // In the right corner, there is no room at the outer side.
    const corner = inPlace();
    corner.player.x = FIELD.width / 2 - 40;
    expect(shadowNow(corner)!.aside).toBeLessThan(0);
  });

  test("the last ones come one at a time, and they wait at their places between two shadows", () => {
    const state = inPlace();
    state.enemies.length = HOVERFLY.last.flies;
    const one = shadowNow(state)!;
    expect(one).toBeDefined();
    expect(shadowNow(state)).toBeUndefined();
    // After the shadow is back, a pause: for a moment, all of them are at their places.
    state.attacks.hoverfly.ticks = 1;
    let calm = 0;
    for (let tick = 0; tick < 10 * TICKS_PER_SECOND; tick++) {
      step(state, NO_INPUT);
      if (!fliesOf(state).some(isShadowing)) calm += 1;
    }
    expect(calm).toBeGreaterThan(TICKS_PER_SECOND);
  });

  test("none comes while Seven flies so high that it has no room over him", () => {
    const state = inPlace();
    state.player.y = HOVERFLY.highest - HOVERFLY.leastOver + 10;
    expect(shadowNow(state)).toBeUndefined();
    state.player.y -= 30;
    expect(shadowNow(state)).toBeDefined();
  });

  test("after the end of the game, a shadow flies home, and no other one comes", () => {
    const state = inPlace();
    const shadow = shadowNow(state)!;
    until(state, shadow, "shadowing");
    state.over = "lost";
    expect(shadowNow(state)).toBeUndefined();
    simOf("hoverfly").move(state, shadow, WAVES.hoverflies.hoverflies!, []);
    expect(shadow.state).toBe("returning");
  });
});
