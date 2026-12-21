import { describe, expect, test } from "vitest";
import { OWL_BUTTERFLY } from "../content/owlbutterflies.ts";
import { WAVES } from "../content/waves.ts";
import { damageOf, targetRadiusOf } from "./hits.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { openness } from "./owlbutterflies.ts";
import { createState, type GameState, type OwlButterfly } from "./state.ts";
import { step } from "./step.ts";
import { runFor, runUntil } from "./testing.ts";

const GROUP = WAVES.owlbutterflies.owlbutterflies!;

const owlsOf = (state: GameState): OwlButterfly[] =>
  state.enemies.filter((enemy): enemy is OwlButterfly => enemy.kind === "owlbutterfly");

/** A game with the wave of owl butterflies, all on their loops. Nothing can hurt Seven. */
function onLoops(): GameState {
  const state = createState(1, WAVES.owlbutterflies);
  state.player.immortal = true;
  runUntil(state, () =>
    owlsOf(state).every((owl) => owl.state !== "waiting" && owl.state !== "entering"),
  );
  return state;
}

describe("the owl butterflies", () => {
  test("come down from the top edge to their loops and stay in the upper field, on slow, wide loops", () => {
    const state = createState(1, WAVES.owlbutterflies);
    expect(owlsOf(state)).toHaveLength(GROUP.count);
    expect(owlsOf(state).every((owl) => owl.y > FIELD.height / 2)).toBe(true);
    state.player.immortal = true;
    runUntil(state, () => owlsOf(state).every((owl) => owl.state === "gliding"), 6);
    let lowest = Infinity;
    let widest = 0;
    for (let tick = 0; tick < 20 * TICKS_PER_SECOND; tick++) {
      step(state, NO_INPUT);
      for (const owl of owlsOf(state)) {
        lowest = Math.min(lowest, owl.y);
        widest = Math.max(widest, Math.abs(owl.x));
      }
    }
    expect(widest).toBeLessThan(FIELD.width / 2);
    expect(lowest).toBeGreaterThan(-FIELD.height / 2 + 300);
  });

  test("closed, its wings are bark: a hit does half its damage; open, it does double, and the wings are a wider target", () => {
    const state = onLoops();
    const owl = owlsOf(state)[0]!;
    owl.state = "gliding";
    expect(damageOf(owl, "stone", 10)).toBe(10 * OWL_BUTTERFLY.closedDamage);
    expect(targetRadiusOf(owl)).toBe(OWL_BUTTERFLY.closedRadius);
    expect(openness(owl)).toBe(0);
    owl.state = "open";
    owl.stateTicks = 0;
    expect(damageOf(owl, "stone", 10)).toBe(10 * OWL_BUTTERFLY.openDamage);
    expect(targetRadiusOf(owl)).toBe(OWL_BUTTERFLY.openRadius);
    // The picture: its wings spread fast, and they close again in its time to close.
    expect(openness(owl)).toBe(0);
    owl.stateTicks = TICKS_PER_SECOND;
    expect(openness(owl)).toBe(1);
    owl.state = "closing";
    owl.stateTicks = 0;
    expect(openness(owl)).toBe(1);
    owl.stateTicks = TICKS_PER_SECOND;
    expect(openness(owl)).toBe(0);
  });

  test("now and then one flutters (the warning), opens, stares at Seven and shoots two fans, then closes", () => {
    const state = onLoops();
    state.player.x = -200;
    const flutter = runUntil(
      state,
      () => owlsOf(state).some((owl) => owl.state === "fluttering"),
      8,
    );
    expect(flutter.some((event) => event.type === "owl-flutter")).toBe(true);
    const owl = owlsOf(state).find((one) => one.state === "fluttering")!;
    // It flutters only well over Seven.
    expect(owl.y).toBeGreaterThan(state.player.y + OWL_BUTTERFLY.over);

    const opening = runUntil(state, () => owl.state === "open", OWL_BUTTERFLY.flutterSeconds + 0.1);
    expect(opening.some((event) => event.type === "owl-open")).toBe(true);
    state.drops.length = 0;
    const fans = runUntil(state, () => owl.state === "closing", OWL_BUTTERFLY.openSeconds + 0.1);
    expect(fans.filter((event) => event.type === "owl-fan")).toHaveLength(2);
    // Its head points at Seven, and the second fan has one shot less, between the lines of the first.
    expect(Math.sign(owl.aimX)).toBe(Math.sign(state.player.x - owl.x));
    expect(owl.aimY).toBeLessThan(0);
    expect(state.drops).toHaveLength(OWL_BUTTERFLY.shots * 2 - 1);
    expect(state.drops.every((drop) => drop.speedY < 0)).toBe(true);

    runUntil(state, () => owl.state === "gliding", OWL_BUTTERFLY.closeSeconds + 0.1);
  });

  test("only a few are open at a time", () => {
    const state = onLoops();
    let most = 0;
    for (let tick = 0; tick < 25 * TICKS_PER_SECOND; tick++) {
      step(state, NO_INPUT);
      const showing = owlsOf(state).filter(
        (owl) => owl.state === "fluttering" || owl.state === "open",
      ).length;
      most = Math.max(most, showing);
    }
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(OWL_BUTTERFLY.mostOpen);
  });

  test("with few left, they open more often", () => {
    const state = onLoops();
    state.enemies = state.enemies.filter((enemy) => enemy !== owlsOf(state)[0]);
    state.enemies = state.enemies.filter((enemy) => enemy !== owlsOf(state)[0]);
    const events = runFor(state, 12);
    const flutters = events.filter((event) => event.type === "owl-flutter").length;
    expect(flutters).toBeGreaterThanOrEqual(
      Math.floor(12 / (OWL_BUTTERFLY.everySeconds / OWL_BUTTERFLY.fewFaster)) - 3,
    );
  });
});
