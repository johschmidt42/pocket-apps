import { describe, expect, it } from "vitest";
import { FLYTRAP, type FlytrapPlan } from "../content/flytraps.ts";
import { WAVES } from "../content/waves.ts";
import { isUnderHead, outOfBites, trapToShoot, trapToWait } from "./bot-flytraps.ts";
import { FIELD } from "./field.ts";
import { moveFlytraps } from "./flytraps.ts";
import { createState, type Enemy, type GameState } from "./state.ts";

/** Two plain traps at the left edge: their heads are at (-714, 0) and (-714, 250). */
const TWO: FlytrapPlan = {
  places: [
    { x: -826, y: 0, turn: 0 },
    { x: -826, y: 250, turn: 0 },
  ],
  size: "plain",
};

function stateWith(plan: FlytrapPlan, feeding = false): GameState {
  const wave = { ...WAVES.ants, stinkbugs: { count: 1, top: 270 }, flytraps: plan };
  const state = createState(1, feeding ? { ...wave, feeding: { swarms: [], goal: 10 } } : wave);
  moveFlytraps(state, []);
  // The enemies wait over the field: none is in reach.
  return state;
}

function place(enemy: Enemy | undefined, x: number, y: number): void {
  Object.assign(enemy!, { state: "hovering", x, y });
}

describe("the bot and the flytraps", () => {
  it("shoots the trap with the most enemies in its jaws, and only one over it", () => {
    const state = stateWith(TWO);
    expect(trapToShoot(state, 1)).toBeNull();
    const ants = state.enemies.filter(({ kind }) => kind === "ant");
    place(ants[0], -700, 20);
    expect(trapToShoot(state, 1)).toEqual({ x: -714, y: 0 });
    expect(trapToShoot(state, 2)).toBeNull();
    // A tough enemy is worth two small ones.
    place(
      state.enemies.find(({ kind }) => kind === "stinkbug"),
      -700,
      260,
    );
    expect(trapToShoot(state, 2)).toEqual({ x: -714, y: 250 });
    // Over the bot only.
    state.player.y = 220;
    expect(trapToShoot(state, 1)).toBeNull();
  });

  it("waits under the ready trap near the swarm in Feeding Time, and not when an enemy is near", () => {
    expect(trapToWait(stateWith(TWO))).toBeNull();
    const state = stateWith(TWO, true);
    expect(trapToWait(state)).toBeNull();
    const ants = state.enemies.filter(({ kind }) => kind === "ant");
    place(ants[0], -300, 300);
    expect(trapToWait(state)).toBeNull();
    // Two prey are the last few: the bot hunts them. With three, it waits.
    place(ants[1], -200, 260);
    place(ants[3], -250, 320);
    expect(trapToWait(state)).toEqual({ x: -714, y: 250 });
    place(ants[2], state.player.x + 50, state.player.y + 50);
    expect(trapToWait(state)).toBeNull();
  });

  it("knows when its gun is under a head", () => {
    const state = stateWith(TWO);
    state.player.x = -700;
    expect(isUnderHead(state, { x: -714, y: 0 })).toBe(true);
    expect(isUnderHead(state, { x: -600, y: 0 })).toBe(false);
  });

  it("keeps out of the mark of a hungry trap, and in the field", () => {
    const state = stateWith(TWO, true);
    const want = { x: -600, y: -100 };
    expect(outOfBites(state, want)).toEqual(want);
    const trap = state.flytraps[0]!;
    Object.assign(trap, { phase: "warning", aim: { x: -600, y: -100 } });
    Object.assign(state.player, { x: -650, y: -120 });
    const at = outOfBites(state, want);
    const keep = FLYTRAP.sizes.plain.jawRadius + 55;
    expect(Math.hypot(at.x + 600, at.y + 100)).toBeGreaterThanOrEqual(keep);
    expect(Math.abs(at.x)).toBeLessThanOrEqual(FIELD.width / 2 - 60);
    // On the mark itself, it goes toward the middle.
    Object.assign(state.player, { x: -600, y: -100 });
    expect(outOfBites(state, { x: -600, y: -100 }).x).toBeGreaterThan(-600);
    // An open head snaps at a touch: the bot keeps off it.
    const head = { x: trap.headX, y: trap.headY };
    Object.assign(state.player, { x: head.x + 200, y: head.y });
    const beside = outOfBites(state, { x: head.x + 40, y: head.y });
    expect(Math.hypot(beside.x - head.x, beside.y - head.y)).toBeGreaterThan(40);
    // A trap that a stone set off does not bite Seven.
    Object.assign(trap, { phase: "snapping", impatient: false });
    expect(outOfBites(state, want)).toEqual(want);
  });
});
