import { describe, expect, test } from "vitest";
import { MOUSETRAPS } from "../content/mousetraps.ts";
import { addCricket } from "./crickets.ts";
import { FIELD } from "./field.ts";
import { armWay } from "./mouse-paw.ts";
import { countOf, laidTraps, pawStart, runTraps, trapAt } from "./trap-testing.ts";
import { addTrap } from "./traps.ts";

const giantAt = (x: number, y: number) =>
  [{ kind: "giant", toward: 8, awake: false }, { x, y }, null] as const;

describe("the paw of the mouse", () => {
  test("its shadow follows Seven, stops at the mark, and the paw slams down and goes away", () => {
    const state = laidTraps([".."], { paws: [pawStart({ at: 1.4 })] });
    Object.assign(state.player, { x: 300, y: -100 });
    const follow = runTraps(state, 1.25);
    const [paw] = state.attacks.cricket.paws;
    expect(countOf(follow, "paw-mark")).toBe(1);
    expect(paw?.phase).toBe("lock");
    expect(Math.hypot((paw?.x ?? 0) - 300, (paw?.y ?? 0) + 100)).toBeLessThan(
      MOUSETRAPS.paw.radius,
    );
    const { spots } = state.player;
    state.player.x = -300;
    expect(countOf(runTraps(state, 0.55), "paw-slam")).toBe(1);
    expect(state.player.spots).toBe(spots);
    runTraps(state, 1);
    expect(state.attacks.cricket.paws).toEqual([]);
  });

  test("it hurts Seven in its mark, and knocks the crickets out", () => {
    const state = laidTraps([".."], { paws: [pawStart({ at: 1.4 })] });
    Object.assign(state.player, { x: 0, y: 0 });
    runTraps(state, 1.6);
    addCricket(state, { x: 60, y: 60 }, 0, 0);
    for (const enemy of state.enemies) enemy.stateTicks = -900;
    const { spots } = state.player;
    const events = runTraps(state, 0.3);
    expect(state.player.spots).toBe(spots - 1);
    expect(countOf(events, "cricket-caught")).toBe(1);
  });

  test("all traps around it fly up and away from it. One far away lies on", () => {
    const state = laidTraps([".. .. .. s8 s8 .. .. .. s8"], {
      paws: [pawStart({ at: 1.4, aim: "traps" })],
    });
    const [left, right, far] = [trapAt(state), trapAt(state, 1), trapAt(state, 2)];
    runTraps(state, 1.9);
    expect([left.phase, right.phase]).not.toContain("lying");
    expect(left.x).toBeLessThan(right.x);
    expect(far.phase).toBe("lying");
  });

  test("it always hits where the player sees the whole mark", () => {
    const state = laidTraps([".."], { paws: [pawStart({ at: 1.4, turn: Math.PI })] });
    Object.assign(state.player, { x: FIELD.width / 2 - 20, y: -FIELD.height / 2 + 20 });
    runTraps(state, 1.3);
    const [paw] = state.attacks.cricket.paws;
    expect(paw?.x).toBeLessThan(MOUSETRAPS.paw.most.x + 10);
    expect(paw?.y).toBeGreaterThan(-MOUSETRAPS.paw.most.y - 10);
    expect(armWay(0).y).toBe(-1);
    expect(armWay(Math.PI / 2).x).toBe(1);
  });

  test("the giant trap catches it: it shakes, squeaks and pulls the trap away", () => {
    const state = laidTraps([".."], { paws: [pawStart({ at: 1.4, turn: Math.PI / 2 })] });
    addTrap(state, ...giantAt(0, 130));
    Object.assign(state.player, { x: 0, y: 60 });
    const events = runTraps(state, 1.8);
    expect(events).toContainEqual({ type: "paw-caught", x: 0, y: 130, lured: true });
    expect(state.attacks.cricket.phase).toBe("end");
    const shaking = runTraps(state, MOUSETRAPS.giant.shakeSeconds - 0.1);
    expect(countOf(shaking, "mouse-squeaks")).toBeGreaterThanOrEqual(2);
    expect(trapAt(state).x).toBe(0);
    runTraps(state, 0.6);
    expect(trapAt(state).x).toBeGreaterThan(200);
    runTraps(state, 1.5);
    expect(state.attacks.cricket.paws).toEqual([]);
  });

  test("beside the giant trap, it hits the floor", () => {
    const state = laidTraps([".."], { paws: [pawStart({ at: 1.4 })] });
    const giant = addTrap(state, ...giantAt(-500, 130));
    state.player.x = 400;
    expect(countOf(runTraps(state, 1.9), "paw-slam")).toBe(1);
    expect(giant.phase).toBe("lying");
  });
});
