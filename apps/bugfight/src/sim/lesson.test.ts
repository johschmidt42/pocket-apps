import { describe, expect, test } from "vitest";
import type { LessonStep } from "../content/campaign.ts";
import { WAVES } from "../content/waves.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { isLessonOver, lessonHint, lessonPart, startLesson } from "./lesson.ts";
import { roundProgress } from "./round.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const STEPS: LessonStep[] = [
  {
    kind: "fly",
    flowers: [
      { x: -300, y: 0 },
      { x: 300, y: 0 },
    ],
  },
  { kind: "shoot", wave: { aphids: { count: 3, top: 200 } } },
  { kind: "collect" },
  { kind: "empty" },
];

/** A game of a lesson: an empty field first, then one wave of ants. Nothing hurts Seven. */
function lessonGame(): GameState {
  const state = createState(1, {}, { next: [WAVES.ants] });
  state.player.immortal = true;
  startLesson(state, STEPS);
  return state;
}

/** Puts Seven on a point and makes one tick. */
function flyTo(state: GameState, x: number, y: number) {
  state.player.x = x;
  state.player.y = y;
  return step(state, NO_INPUT);
}

describe("a lesson", () => {
  test("has no hint without a lesson", () => {
    expect(lessonHint(createState())).toBeNull();
  });

  test("first asks Seven to fly to its flowers: a reached flower is gone", () => {
    const state = lessonGame();
    expect(lessonHint(state)).toBe("fly");
    expect(state.lesson?.flowers.map((flower) => flower.id)).toEqual([1, 2]);
    const events = flyTo(state, -300, 0);
    expect(events).toContainEqual({ type: "flower-reached", x: -300, y: 0 });
    expect(state.lesson?.flowers.map((flower) => flower.id)).toEqual([2]);
    const last = flyTo(state, 300, 0);
    expect(last).toContainEqual({ type: "lesson-step" });
    expect(lessonHint(state)).toBe("shoot");
  });

  test("then its aphids come; when they are dead, Seven collects their pollen", () => {
    const state = lessonGame();
    flyTo(state, -300, 0);
    flyTo(state, 300, 0);
    expect(state.enemies.map((enemy) => enemy.kind)).toEqual(["aphid", "aphid", "aphid"]);
    // The game waits for the steps: an empty field does not win it.
    runUntil(state, () => state.enemies.every((enemy) => enemy.state === "floating"));
    for (const enemy of state.enemies) hurt(state, enemy, 100, []);
    state.enemies = [];
    step(state, NO_INPUT);
    expect(lessonHint(state)).toBe("collect");
    expect(state.loot.filter((piece) => piece.kind === "pollen").length).toBeGreaterThanOrEqual(3);
    expect(state.over).toBeNull();
    state.loot = [];
    step(state, NO_INPUT);
    expect(lessonHint(state)).toBe("empty");
  });

  test("asks Seven to empty his magazine, waits until it is full again, and then its waves come", () => {
    const state = lessonGame();
    state.lesson!.step = 3;
    // The step "empty" starts with this tick: it has no flowers and no enemies.
    step(state, NO_INPUT);
    expect(lessonHint(state)).toBe("empty");
    // Seven fires until the drum is empty.
    for (let tick = 0; tick < 10 * TICKS_PER_SECOND && lessonHint(state) !== "refill"; tick++) {
      step(state, { ...NO_INPUT, fire: true });
    }
    expect(lessonHint(state)).toBe("refill");
    expect(state.player.gauges.seeds.locked).toBe(true);
    expect(roundProgress(state)).toBeCloseTo(lessonPart(state.lesson!) / state.round.count);
    runUntil(state, () => isLessonOver(state.lesson!), 10);
    expect(lessonHint(state)).toBeNull();
    expect(roundProgress(state)).toBe(1 / state.round.count);
    runUntil(state, () => state.enemies.length > 0, 3);
    expect(state.enemies.every((enemy) => enemy.kind === "ant")).toBe(true);
  });
});
