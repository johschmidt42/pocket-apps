import { describe, expect, test } from "vitest";
import { CHAFER } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { chaferPlaceOf, disturbChafer, startChaferAttacks } from "./chafers.ts";
import { ABOVE_FIELD } from "./enemy-helpers.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { beamHits, hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Chafer, type GameState } from "./state.ts";
import { step } from "./step.ts";

const GROUP = WAVES.chafers.chafers!;

const chafersOf = (state: GameState): Chafer[] =>
  state.enemies.filter((enemy): enemy is Chafer => enemy.kind === "chafer");

/** Runs until `done` is true. Fails after `mostSeconds`. */
function runUntil(state: GameState, done: () => boolean, mostSeconds = 30): void {
  for (let tick = 0; tick < mostSeconds * TICKS_PER_SECOND; tick++) {
    if (done()) return;
    step(state, NO_INPUT);
  }
  throw new Error(`Not done after ${String(mostSeconds)} seconds.`);
}

/** A game with the wave of rose chafers, all at their places. Nothing can hurt Seven, and no chafer drops on its own. */
function inPlace(): GameState {
  const state = createState(1, WAVES.chafers);
  state.player.immortal = true;
  state.attacks.chafer.ticks = Infinity;
  runUntil(state, () => chafersOf(state).every((chafer) => chafer.state === "floating"), 10);
  return state;
}

describe("the rose chafers", () => {
  test("fly in from the top edge, one after the other, and float in a loose row", () => {
    const state = createState(1, WAVES.chafers);
    const chafers = chafersOf(state);
    expect(chafers).toHaveLength(GROUP.count);
    expect(chafers.every((chafer) => chafer.y === ABOVE_FIELD)).toBe(true);
    expect(chafers.every((chafer) => chafer.hitPoints === CHAFER.hitPoints)).toBe(true);
    const placed = inPlace();
    for (const chafer of chafersOf(placed)) {
      const place = chaferPlaceOf(GROUP, chafer, placed.tick - 1);
      expect(chafer.x).toBeCloseTo(place.x, 5);
      expect(chafer.y).toBeCloseTo(place.y, 5);
    }
  });

  test("the chafer over Seven folds its wings, drops faster and faster, and comes back from the top edge", () => {
    const state = inPlace();
    const target = chafersOf(state)[2]!;
    state.player.x = target.x;
    state.attacks.chafer.ticks = 1;
    startChaferAttacks(state, chafersOf(state));
    expect(target.state).toBe("warning");

    runUntil(state, () => target.state === "dropping", CHAFER.warnSeconds + 0.1);
    const x = target.x;
    let speed = 0;
    runUntil(
      state,
      () => {
        if (target.state !== "dropping") return true;
        // Straight down, and faster in each tick.
        expect(target.x).toBe(x);
        expect(target.fallSpeed).toBeGreaterThanOrEqual(speed);
        speed = target.fallSpeed;
        return false;
      },
      3,
    );
    expect(speed).toBeGreaterThan(CHAFER.dropSpeed);
    expect(target.state).toBe("returning");
    expect(target.y).toBe(ABOVE_FIELD);
    runUntil(state, () => target.state === "floating", CHAFER.returnSeconds + 0.1);
  });

  test("no chafer drops when none is over Seven, or after the end of the game", () => {
    const state = inPlace();
    // Seven is far to the side of the row.
    state.player.x = 2000;
    state.attacks.chafer.ticks = 1;
    startChaferAttacks(state, chafersOf(state));
    expect(chafersOf(state).some((chafer) => chafer.state === "warning")).toBe(false);

    const over = inPlace();
    over.player.x = chafersOf(over)[0]!.x;
    over.over = "won";
    over.attacks.chafer.ticks = 1;
    startChaferAttacks(over, chafersOf(over));
    expect(chafersOf(over).some((chafer) => chafer.state === "warning")).toBe(false);
  });

  test("a hit disturbs a chafer: it drops; only a few drop at once, and a dead one does not", () => {
    const state = inPlace();
    const chafers = chafersOf(state);
    hurt(state, chafers[0]!, 1, []);
    expect(chafers[0]!.state).toBe("warning");
    for (const chafer of chafers) disturbChafer(state, chafer);
    expect(chafers.filter((chafer) => chafer.state === "warning")).toHaveLength(
      CHAFER.mostDropping,
    );

    const fresh = inPlace();
    const dead = chafersOf(fresh)[0]!;
    dead.hitPoints = 0;
    disturbChafer(fresh, dead);
    expect(dead.state).toBe("floating");
  });

  test("its shell is a mirror: the beam glances off it, with no focus and no harm", () => {
    const state = inPlace();
    const chafer = chafersOf(state)[3]!;
    state.player.x = chafer.x;
    state.player.weapon = "lens";
    state.player.primary = "lens";
    state.player.gauges.lens.active = true;
    for (let tick = 0; tick < 2 * TICKS_PER_SECOND; tick++) beamHits(state, []);
    expect(state.beam?.target).toBe(chafer.id);
    expect(state.beam?.mirror).toBe(true);
    expect(state.beam?.focus).toBe(0);
    expect(chafer.hitPoints).toBe(CHAFER.hitPoints);
    // Stones hurt it.
    expect(hurt(state, chafer, CHAFER.hitPoints, [])).toBe(true);
  });
});
