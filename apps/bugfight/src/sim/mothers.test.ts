import { describe, expect, test } from "vitest";
import { EGGSAC, MOTHER, SPIDERLING } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Eggsac, type GameState, type Mother, type Spiderling } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";
import { ANCHOR_TOP } from "./webs.ts";

const GROUP = WAVES.mothers.mothers!;

const mothersOf = (state: GameState): Mother[] =>
  state.enemies.filter((enemy): enemy is Mother => enemy.kind === "mother");
const sacsOf = (state: GameState): Eggsac[] =>
  state.enemies.filter((enemy): enemy is Eggsac => enemy.kind === "eggsac");
const spiderlingsOf = (state: GameState): Spiderling[] =>
  state.enemies.filter((enemy): enemy is Spiderling => enemy.kind === "spiderling");

/** A game with one mother, after she spun her first egg sac. Nothing can hurt Seven. */
function oneMother(): { state: GameState; mother: Mother; sac: Eggsac } {
  const state = createState(1, WAVES.mothers);
  state.player.immortal = true;
  const mother = mothersOf(state)[0]!;
  state.enemies = [mother];
  runUntil(state, () => sacsOf(state).length > 0);
  return { state, mother, sac: sacsOf(state)[0]! };
}

/** Removes the dead enemies from the list, as the hits of a weapon do. */
function removeDead(state: GameState): void {
  state.enemies = state.enemies.filter((enemy) => enemy.hitPoints > 0);
}

describe("the spider mothers", () => {
  test("lower themselves on their threads and swing as pendulums", () => {
    const state = createState(1, WAVES.mothers);
    expect(mothersOf(state)).toHaveLength(GROUP.count);
    expect(sacsOf(state)).toHaveLength(0);
    const mother = mothersOf(state)[0]!;
    runUntil(state, () => mother.state === "swinging");
    const xs: number[] = [];
    runUntil(
      state,
      () => {
        xs.push(mother.x);
        // Always at the end of her thread.
        expect(Math.hypot(mother.x - mother.anchorX, mother.y - ANCHOR_TOP)).toBeCloseTo(
          MOTHER.threadLength,
          6,
        );
        return xs.length > MOTHER.swingSeconds * TICKS_PER_SECOND;
      },
      MOTHER.swingSeconds + 1,
    );
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(300);
  });

  test("hold the egg sac at the head, on the line of the thread, also at the ends of the swing", () => {
    const { state, mother, sac } = oneMother();
    runUntil(state, () => Math.abs(mother.x - mother.anchorX) > 150, MOTHER.swingSeconds);
    step(state, NO_INPUT);
    // The point of the thread, the mother and her egg sac are on one line.
    const thread = { x: mother.x - mother.anchorX, y: mother.y - ANCHOR_TOP };
    const toSac = { x: sac.x - mother.x, y: sac.y - mother.y };
    expect(thread.x * toSac.y - thread.y * toSac.x).toBeCloseTo(0, 6);
    expect(thread.x * toSac.x + thread.y * toSac.y).toBeGreaterThan(0);
  });

  test("spin an egg sac that hangs at the head; a ripe one bursts into a brood of spiderlings, without loot", () => {
    const { state, mother, sac } = oneMother();
    step(state, NO_INPUT);
    expect(Math.hypot(sac.x - mother.x, sac.y - mother.y)).toBeCloseTo(EGGSAC.below, 6);
    runUntil(state, () => !state.enemies.includes(sac), EGGSAC.ripeSeconds + 0.1);
    expect(spiderlingsOf(state)).toHaveLength(SPIDERLING.brood);
    expect(state.loot).toHaveLength(0);
  });

  test("the spiderlings drop no loot when they die: the player cannot farm them", () => {
    const { state } = oneMother();
    runUntil(state, () => spiderlingsOf(state).length > 0, EGGSAC.ripeSeconds + 1);
    const capsuleCount = state.sinceCapsule;
    for (const spiderling of spiderlingsOf(state)) {
      expect(hurt(state, spiderling, 1000, [])).toBe(true);
    }
    expect(state.loot).toHaveLength(0);
    // They do not count toward the next capsule either.
    expect(state.sinceCapsule).toBe(capsuleCount);
  });

  test("a shot egg sac lets no spiderling out, and the mother spins a new one after a time", () => {
    const { state, sac } = oneMother();
    expect(hurt(state, sac, EGGSAC.hitPoints, [])).toBe(true);
    removeDead(state);
    step(state, NO_INPUT);
    expect(spiderlingsOf(state)).toHaveLength(0);
    expect(sacsOf(state)).toHaveLength(0);
    runUntil(state, () => sacsOf(state).length > 0, MOTHER.sacGapSeconds + 0.1);
  });

  test("when the mother dies, her egg sac falls and ripens on", () => {
    const { state, mother, sac } = oneMother();
    expect(hurt(state, mother, MOTHER.hitPoints, [])).toBe(true);
    removeDead(state);
    expect(sac.mother).toBeNull();
    const before = sac.y;
    step(state, NO_INPUT);
    expect(sac.y).toBeLessThan(before);
    runUntil(state, () => spiderlingsOf(state).length > 0, EGGSAC.ripeSeconds);
  });

  test("the spiderlings spread out, then crawl at Seven", () => {
    const { state, sac } = oneMother();
    state.player.x = 500;
    runUntil(state, () => !state.enemies.includes(sac), EGGSAC.ripeSeconds + 0.1);
    const brood = spiderlingsOf(state);
    const middle = { x: sac.x, y: sac.y };
    runUntil(state, () => brood.every((one) => one.state === "crawling"), 1);
    // They spread out to all sides.
    expect(brood.every((one) => Math.hypot(one.x - middle.x, one.y - middle.y) > 60)).toBe(true);
    const distance = () =>
      Math.min(...brood.map((one) => Math.hypot(one.x - state.player.x, one.y - state.player.y)));
    const far = distance();
    runUntil(state, () => distance() < far - 100, 5);
    expect(brood.every((one) => Math.hypot(one.aimX, one.aimY) > 0.99)).toBe(true);
  });

  test("after the end of the game, no new egg sac comes, and a ripe egg sac lets nothing out", () => {
    const { state, sac } = oneMother();
    state.over = "won";
    runUntil(state, () => !state.enemies.includes(sac), EGGSAC.ripeSeconds + 0.1);
    expect(spiderlingsOf(state)).toHaveLength(0);
    for (let tick = 0; tick < (MOTHER.sacGapSeconds + 1) * TICKS_PER_SECOND; tick++)
      step(state, NO_INPUT);
    expect(sacsOf(state)).toHaveLength(0);
  });
});
