import { describe, expect, test } from "vitest";
import { HORNET } from "../content/enemies.ts";
import { PLAYER } from "../content/tuning.ts";
import { WAVES } from "../content/waves.ts";
import { ABOVE_FIELD, ticksOf } from "./enemy-helpers.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { playerHits } from "./hits.ts";
import { isHornetHunting, patrolPlaceOf, startHornetAttacks } from "./hornets.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState, type Hornet } from "./state.ts";
import { step } from "./step.ts";

const GROUP = WAVES.hornets.hornets!;

const hornetsOf = (state: GameState): Hornet[] =>
  state.enemies.filter((enemy): enemy is Hornet => enemy.kind === "hornet");

/** Runs until `done` is true. Fails after `mostSeconds`. */
function runUntil(state: GameState, done: () => boolean, mostSeconds = 30): void {
  for (let tick = 0; tick < mostSeconds * TICKS_PER_SECOND; tick++) {
    if (done()) return;
    step(state, NO_INPUT);
  }
  throw new Error(`Not done after ${String(mostSeconds)} seconds.`);
}

/** A game with the wave of hornets. Nothing can hurt Seven. */
function hornetGame(): GameState {
  const state = createState(1, WAVES.hornets);
  state.player.immortal = true;
  return state;
}

describe("the hornets", () => {
  test("wait over the top edge, then patrol each at its own station, with their eyes on Seven", () => {
    const state = hornetGame();
    const hornets = hornetsOf(state);
    expect(hornets).toHaveLength(GROUP.count);
    expect(state.enemies).toHaveLength(GROUP.count);
    expect(hornets.every((hornet) => hornet.y === ABOVE_FIELD)).toBe(true);
    expect(hornets.every((hornet) => hornet.hitPoints === HORNET.hitPoints)).toBe(true);

    // No attack in this test.
    state.attacks.hornet.ticks = Infinity;
    runUntil(state, () => hornetsOf(state).every((hornet) => hornet.state !== "waiting"), 5);
    runUntil(
      state,
      () => {
        const first = hornetsOf(state)[0]!;
        const place = patrolPlaceOf(GROUP, first, state.tick - 1);
        return Math.hypot(place.x - first.x, place.y - first.y) < 1;
      },
      5,
    );
    const first = hornetsOf(state)[0]!;
    // It looks down at Seven.
    expect(first.aimY).toBeLessThan(0);
    expect(isHornetHunting(first)).toBe(false);
  });

  test("a hornet buzzes, then hunts Seven in its passes with a turn between them, then flies back", () => {
    const state = hornetGame();
    runUntil(state, () => hornetsOf(state).some((hornet) => hornet.state === "buzzing"), 10);
    const hornet = hornetsOf(state).find((candidate) => candidate.state === "buzzing")!;
    expect(hornet.passes).toBe(HORNET.passes);
    expect(isHornetHunting(hornet)).toBe(true);

    // Seven moves to the side: the passes miss him.
    const states: Hornet["state"][] = [];
    runUntil(
      state,
      () => {
        state.player.x = Math.sin(state.tick / 40) * 500;
        if (states.at(-1) !== hornet.state) states.push(hornet.state);
        return hornet.state === "patrolling";
      },
      20,
    );
    // Each pass is a hunt, with a turn between two passes.
    expect(HORNET.passes).toBeGreaterThan(1);
    const passes = Array.from({ length: HORNET.passes }, (_, pass) =>
      pass === 0 ? ["hunting"] : ["turning", "hunting"],
    ).flat();
    expect(states).toEqual(["buzzing", ...passes, "returning", "patrolling"]);
    expect(hornet.passes).toBe(0);
  });

  test("only a few hornets hunt at the same time, and none after the end of the game", () => {
    const state = hornetGame();
    runUntil(state, () => hornetsOf(state).every((hornet) => hornet.state !== "waiting"), 5);
    for (const hornet of hornetsOf(state)) {
      hornet.state = "patrolling";
      hornet.stateTicks = ticksOf(HORNET.restSeconds);
    }
    for (let attack = 0; attack < GROUP.count; attack++) {
      state.attacks.hornet.ticks = 1;
      startHornetAttacks(state, hornetsOf(state));
    }
    expect(hornetsOf(state).filter((hornet) => hornet.state === "buzzing")).toHaveLength(
      HORNET.mostHunters,
    );

    const over = hornetGame();
    runUntil(over, () => hornetsOf(over).every((hornet) => hornet.state !== "waiting"), 5);
    for (const hornet of hornetsOf(over)) {
      hornet.state = "patrolling";
      hornet.stateTicks = ticksOf(HORNET.restSeconds);
    }
    over.over = "won";
    over.attacks.hornet.ticks = 1;
    startHornetAttacks(over, hornetsOf(over));
    expect(hornetsOf(over).some((hornet) => hornet.state === "buzzing")).toBe(false);
  });

  test("a hornet that buzzes at the end of the game does not hunt", () => {
    const state = hornetGame();
    runUntil(state, () => hornetsOf(state).some((hornet) => hornet.state === "buzzing"), 10);
    const hornet = hornetsOf(state).find((candidate) => candidate.state === "buzzing")!;
    state.over = "lost";
    runUntil(state, () => hornet.state !== "buzzing", 2);
    expect(hornet.state).toBe("patrolling");
  });

  test("its sting costs Seven two spots", () => {
    const state = createState(1, WAVES.hornets);
    const hornet = hornetsOf(state)[0]!;
    hornet.state = "hunting";
    hornet.x = state.player.x;
    hornet.y = state.player.y;
    const events: Parameters<typeof playerHits>[1] = [];
    playerHits(state, events);
    expect(state.player.spots).toBe(PLAYER.spots - HORNET.stingSpots);
    expect(events).toContainEqual({ type: "player-hit" });
  });
});
