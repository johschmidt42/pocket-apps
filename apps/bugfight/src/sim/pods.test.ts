import { describe, expect, it } from "vitest";
import { TOUCH_ME_NOT } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { isRipe, movePods, OPEN_TICKS, openPods, podHits, STAY_TICKS } from "./pods.ts";
import { POD_TICKS } from "./specials.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

/** A game with one ant that waits far away. Nobody disturbs the pods. */
function quiet(): GameState {
  const state = createState();
  state.player.immortal = true;
  state.enemies = state.enemies.slice(0, 1);
  Object.assign(state.enemies[0]!, { state: "hovering", x: 700, y: 400, hitPoints: 1000 });
  return state;
}

/** Moves only the pods: the ant stands still where the test puts it. */
function run(state: GameState, ticks: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < ticks; tick++) {
    movePods(state);
    podHits(state, events);
  }
  return events;
}

const burstsIn = (events: SimEvent[]) => events.filter((event) => event.type === "pod-burst");

describe("the ripe pods of the touch-me-not", () => {
  it("come out of the pod that Seven throws, and wait at their places", () => {
    const state = quiet();
    state.player.special = "balsam";
    const events = step(state, { ...NO_INPUT, special: true });
    expect(events).toContainEqual(
      expect.objectContaining({ type: "special-fired", kind: "balsam" }),
    );
    for (let tick = 0; tick < POD_TICKS + OPEN_TICKS + 5; tick++)
      events.push(...step(state, NO_INPUT));
    expect(events.some(({ type }) => type === "balsam-burst")).toBe(true);
    expect(state.pods).toHaveLength(TOUCH_ME_NOT.places.length);
    expect(state.pods.every(isRipe)).toBe(true);
    expect(burstsIn(events)).toHaveLength(0);
    // They hang around the place to which he threw the pod.
    const middle = state.pods.reduce((sum, { x }) => sum + x, 0) / state.pods.length;
    expect(middle).toBeCloseTo(state.player.x, 0);
  });

  it("burst one by one at the touch of an enemy: each pod is a mine of its own, and the others wait", () => {
    const state = quiet();
    openPods(state, { kind: "balsam", x: 0, y: 0, size: 1, power: 1 });
    run(state, OPEN_TICKS + 2);
    const left = state.pods.reduce((one, other) => (one.x < other.x ? one : other));
    const ant = state.enemies[0]!;
    Object.assign(ant, { x: left.x, y: left.y });
    const first = run(state, 1);
    expect(burstsIn(first)).toEqual([expect.objectContaining({ x: left.x, y: left.y })]);
    expect(ant.hitPoints).toBeLessThanOrEqual(1000 - TOUCH_ME_NOT.damage);
    // The ant goes away: the other pods stay until their time is over.
    Object.assign(ant, { x: 700, y: 400 });
    expect(burstsIn(run(state, 90))).toHaveLength(0);
    expect(state.pods).toHaveLength(TOUCH_ME_NOT.places.length - 1);
    // No circle of a pod reaches the next pod: the zone is wide.
    const xs = TOUCH_ME_NOT.places.map(({ x }) => x).sort((a, b) => a - b);
    const gaps = xs.slice(1).map((x, index) => x - xs[index]!);
    expect(Math.min(...gaps)).toBeGreaterThan(TOUCH_ME_NOT.blastRadius);
  });

  it("do not burst before they are ripe, and burst by themselves at the end of their time", () => {
    const state = quiet();
    openPods(state, { kind: "balsam", x: 0, y: 0, size: 1, power: 1 });
    Object.assign(state.enemies[0]!, { x: 0, y: 0 });
    expect(burstsIn(run(state, 5))).toHaveLength(0);
    Object.assign(state.enemies[0]!, { x: 700, y: 400 });
    expect(burstsIn(run(state, OPEN_TICKS + STAY_TICKS - 10))).toHaveLength(0);
    expect(burstsIn(run(state, 10))).toHaveLength(TOUCH_ME_NOT.places.length);
  });

  it("are stronger and reach farther with the steps of the special power, and destroy the shots near them", () => {
    const damageAt = (size: number, power: number, away: number) => {
      const state = quiet();
      openPods(state, { kind: "balsam", x: 0, y: 0, size, power });
      run(state, OPEN_TICKS + 2);
      // Its time is over: it bursts in the next tick.
      state.pods = [{ ...state.pods[0]!, age: OPEN_TICKS + STAY_TICKS }];
      const [pod] = state.pods;
      Object.assign(state.enemies[0]!, { x: pod!.x + away, y: pod!.y });
      state.drops = [
        {
          ...{ x: pod!.x, y: pod!.y + 60, prevX: pod!.x, prevY: pod!.y + 60 },
          speedX: 0,
          speedY: 0,
          radius: 8,
        },
      ];
      run(state, 2);
      expect(state.drops).toHaveLength(0);
      return 1000 - state.enemies[0]!.hitPoints;
    };
    const far = TOUCH_ME_NOT.blastRadius + 60;
    expect(damageAt(1, 1, 90)).toBeCloseTo(TOUCH_ME_NOT.damage);
    expect(damageAt(1, 1.5, 90)).toBeCloseTo(TOUCH_ME_NOT.damage * 1.5);
    expect(damageAt(1, 1, far)).toBe(0);
    expect(damageAt(1.5, 1, far)).toBeGreaterThan(0);
  });

  it("stay in the field when Seven throws at its edge", () => {
    const state = quiet();
    openPods(state, { kind: "balsam", x: FIELD.width / 2, y: FIELD.height / 2, size: 1, power: 1 });
    run(state, OPEN_TICKS + 2);
    for (const { x, y } of state.pods) {
      expect(Math.abs(x)).toBeLessThan(FIELD.width / 2);
      expect(y).toBeLessThan(FIELD.height / 2);
    }
  });
});
