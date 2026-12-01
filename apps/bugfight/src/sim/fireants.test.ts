import { describe, expect, test } from "vitest";
import { FIREANT } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { isAngry } from "./fireants.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type FireAnt, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const BLOCK = WAVES.fireants.fireants!;

const antsOf = (state: GameState): FireAnt[] =>
  state.enemies.filter((enemy): enemy is FireAnt => enemy.kind === "fireant");

/** A game with the block of fire ants, after all of them are at their places. Nothing can hurt Seven. */
function blockGame(): GameState {
  const state = createState(1, WAVES.fireants);
  state.player.immortal = true;
  runUntil(state, () =>
    antsOf(state).every((ant) => ant.state === "formation" || ant.state === "spitting"),
  );
  return state;
}

/** The new drops in a time. `keep` runs before each tick. */
function dropsIn(state: GameState, seconds: number, keep: () => void): number {
  let count = 0;
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick++) {
    keep();
    const before = state.drops.length;
    step(state, NO_INPUT);
    count += Math.max(state.drops.length - before, 0);
  }
  return count;
}

describe("the fire ants", () => {
  test("fly in a block as the flying ants, tougher than them, and calm at first", () => {
    const state = createState(1, WAVES.fireants);
    expect(antsOf(state)).toHaveLength(BLOCK.columns * BLOCK.rows);
    expect(antsOf(state).every((ant) => ant.hitPoints === FIREANT.hitPoints && !isAngry(ant))).toBe(
      true,
    );
  });

  test("the death of one makes its neighbors in the block angry, not the ones far away", () => {
    const state = blockGame();
    const middle = antsOf(state).find((ant) => ant.column === 4 && ant.row === 1)!;
    expect(hurt(state, middle, FIREANT.hitPoints, [])).toBe(true);
    const near = antsOf(state).filter(
      (ant) => ant !== middle && Math.abs(ant.column - 4) <= 1 && Math.abs(ant.row - 1) <= 1,
    );
    expect(near.length).toBeGreaterThanOrEqual(5);
    expect(near.every(isAngry)).toBe(true);
    const far = antsOf(state).filter((ant) => Math.abs(ant.column - 4) >= 3);
    expect(far.some(isAngry)).toBe(false);
    // The anger fades.
    state.enemies = state.enemies.filter((enemy) => enemy !== middle);
    runUntil(state, () => !near.some(isAngry), FIREANT.alarmSeconds + 0.1);
  });

  test("an ant on its way in does not get angry", () => {
    const state = createState(1, WAVES.fireants);
    const [first, second] = antsOf(state);
    runUntil(state, () => first!.state === "formation");
    second!.state = "entering";
    second!.x = first!.x + 10;
    second!.y = first!.y;
    hurt(state, first!, FIREANT.hitPoints, []);
    expect(isAngry(second!)).toBe(false);
  });

  test("angry fire ants spit much more often than calm ones", () => {
    const calm = blockGame();
    const angry = blockGame();
    const calmDrops = dropsIn(calm, 10, () => undefined);
    const angryDrops = dropsIn(angry, 10, () => {
      for (const ant of antsOf(angry)) ant.alarmTicks = 100;
    });
    expect(angryDrops).toBeGreaterThan(calmDrops * 4);
  });
});
