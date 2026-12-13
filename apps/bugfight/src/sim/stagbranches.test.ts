import { describe, expect, test } from "vitest";
import { STAG_BRANCH } from "../content/stagbeetle.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import type { SimEvent } from "./events.ts";
import {
  addStagBranches,
  branchEnds,
  branchesLeave,
  branchLine,
  moveStagBranch,
  newStagBranch,
} from "./stagbranches.ts";
import { createState } from "./state.ts";

describe("the pieces of bark of the stag beetle", () => {
  test("a wave has none at its start", () => {
    addStagBranches();
    const state = createState(1, BOSS_WAVES.stagbeetle);
    expect(state.enemies.map((enemy) => enemy.kind)).toEqual(["stagbeetle"]);
  });

  test("a piece flies straight to the place of Seven and turns", () => {
    const branch = newStagBranch(7, { x: 0, y: 100 }, { x: 0, y: -300 });
    for (let tick = 0; tick < TICKS_PER_SECOND; tick++) moveStagBranch(branch);
    expect(branch.x).toBeCloseTo(0);
    expect(branch.y).toBeCloseTo(100 - STAG_BRANCH.speed);
    expect(Math.abs(branch.spin)).toBeCloseTo(2 * Math.PI * STAG_BRANCH.spin);
    const { aimX, aimY } = branchLine(branch);
    expect(aimX).toBeCloseTo(0);
    expect(aimY).toBeCloseTo(-1);
  });

  test("it turns to the side to which it flies, and its two ends hurt too", () => {
    expect(newStagBranch(7, { x: 0, y: 0 }, { x: 10, y: -10 }).turnSide).toBe(-1);
    const left = newStagBranch(7, { x: 0, y: 0 }, { x: -10, y: -10 });
    expect(left.turnSide).toBe(1);
    const [one, other] = branchEnds(left);
    expect(one?.x).toBe(STAG_BRANCH.end);
    expect(other?.x).toBe(-STAG_BRANCH.end);
  });

  test("out of the field, it is gone, and it drops nothing when a stone breaks it", () => {
    const state = createState(1, BOSS_WAVES.stagbeetle);
    const inside = newStagBranch(8, { x: 0, y: 0 }, { x: 0, y: -1 });
    const beside = newStagBranch(9, { x: FIELD.width, y: 0 }, { x: 0, y: 0 });
    const under = newStagBranch(10, { x: 0, y: -FIELD.height }, { x: 0, y: 0 });
    state.enemies.push(inside, beside, under);
    branchesLeave(state);
    expect(state.enemies.map((enemy) => enemy.id)).toEqual([1, 8]);
    const events: SimEvent[] = [];
    expect(hurt(state, inside, STAG_BRANCH.hitPoints, events)).toBe(true);
    expect(state.loot).toHaveLength(0);
  });
});
