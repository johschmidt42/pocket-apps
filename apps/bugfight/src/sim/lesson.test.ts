import { describe, expect, test } from "vitest";
import { CAMPAIGN_LEVELS, lessonOf, wavesOfLevel, type LessonStep } from "../content/campaign.ts";
import { createBot } from "./bot.ts";
import { WAVES } from "../content/waves.ts";
import { SPECIAL } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import {
  isLessonOver,
  lessonHint,
  lessonPart,
  sceneInput,
  spotOf,
  startLesson,
  VISIT,
} from "./lesson.ts";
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
    flyTo(state, 300, 0);
    // The step lasts a moment more: the player sees its hint.
    expect(lessonHint(state)).toBe("fly");
    const next = runUntil(state, () => lessonHint(state) === "shoot", 2);
    expect(next).toContainEqual({ type: "lesson-step" });
  });

  test("then its aphids come; when they are dead, Seven collects their pollen", () => {
    const state = lessonGame();
    flyTo(state, -300, 0);
    flyTo(state, 300, 0);
    runUntil(state, () => lessonHint(state) === "shoot", 2);
    expect(state.enemies.map((enemy) => enemy.kind)).toEqual(["aphid", "aphid", "aphid"]);
    // The game waits for the steps: an empty field does not win it.
    runUntil(state, () => state.enemies.every((enemy) => enemy.state === "floating"));
    for (const enemy of state.enemies) hurt(state, enemy, 100, []);
    state.enemies = [];
    runUntil(state, () => lessonHint(state) === "collect", 2);
    expect(state.over).toBeNull();
    // In a lesson, the pollen lies until Seven collects it.
    runUntil(state, () => state.tick > 20 * 120, 21);
    expect(state.loot.filter((piece) => piece.kind === "pollen").length).toBeGreaterThanOrEqual(3);
    expect(lessonHint(state)).toBe("collect");
    state.loot = [];
    runUntil(state, () => lessonHint(state) === "empty", 2);
  });

  test("waits for a full magazine first when it was empty at the start of the step", () => {
    const state = lessonGame();
    state.lesson!.step = 3;
    state.player.gauges.seeds.locked = true;
    state.player.gauges.seeds.rounds = 0;
    step(state, NO_INPUT);
    state.lesson!.drum = "filling";
    // Not "It refills by itself": Seven did not empty it in this step.
    expect(lessonHint(state)).toBe("empty");
    runUntil(state, () => !state.player.gauges.seeds.locked, 10);
    step(state, NO_INPUT);
    expect(state.lesson?.drum).toBe("full");
    expect(isLessonOver(state.lesson!)).toBe(false);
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

  test("asks Seven to take the gas, then to spray the swarm", () => {
    const state = createState(1, {}, { next: [WAVES.ants] });
    state.player.immortal = true;
    startLesson(state, [{ kind: "spray", wave: { aphids: { count: 4, top: 100, width: 0.2 } } }]);
    expect(state.enemies).toHaveLength(4);
    expect(lessonHint(state)).toBe("gas");
    step(state, { ...NO_INPUT, weapon: "spray" });
    expect(lessonHint(state)).toBe("spray");
    for (const enemy of state.enemies) hurt(state, enemy, 100, []);
    state.enemies = [];
    runUntil(state, () => isLessonOver(state.lesson!), 3);
  });

  test("asks for a special shot: it fills the charges, and a group that dies without one comes again", () => {
    const state = createState(1, {}, { next: [WAVES.ants] });
    state.player.immortal = true;
    state.player.charges = 0;
    const wave = { aphids: { count: 3, top: 200, width: 0.2 } };
    startLesson(state, [{ kind: "rocket", wave }]);
    expect(state.player.charges).toBe(SPECIAL.charges);
    expect(lessonHint(state)).toBe("rocket");
    // The group dies without a special shot: it comes again.
    state.enemies = [];
    step(state, NO_INPUT);
    expect(state.enemies).toHaveLength(3);
    expect(isLessonOver(state.lesson!)).toBe(false);
    // A special shot, then the rest of the group: the step is done.
    runUntil(state, () => state.enemies.every((enemy) => enemy.state === "floating"), 5);
    step(state, { ...NO_INPUT, special: true });
    expect(state.player.charges).toBe(SPECIAL.charges - 1);
    expect(lessonHint(state)).toBe("shoot");
    state.enemies = [];
    runUntil(state, () => isLessonOver(state.lesson!), 3);
  });

  test.each(["first-wings", "toolbox"])(
    "the bot wins the lesson %s, from its first step to its last wave",
    (id) => {
      const level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === id)?.level;
      if (level?.kind !== "lesson") throw new Error(`No lesson ${id}.`);
      const state = createState(1, {}, { next: wavesOfLevel(level), upgrades: 0 });
      state.player.onlyPrimary = level.onlyPrimary;
      startLesson(state, level.steps);
      const bot = createBot();
      for (let tick = 0; tick < 180 * TICKS_PER_SECOND && state.over === null; tick++) {
        step(state, bot(state));
      }
      expect(state.over).toBe("won");
    },
  );
});

describe("the scene of the visit of the workshop", () => {
  test("shows the shop; Seven is surprised, flies to the platform by himself and lands; the level is won", () => {
    const state = createState(1, {});
    startLesson(state, [{ kind: "visit", x: 705, y: 130 }]);
    expect(state.lesson?.shop).toEqual({ x: 705, y: 130 });
    // The player does nothing in the scene: no hint.
    expect(lessonHint(state)).toBeNull();
    const start = { x: state.player.x, y: state.player.y };
    // The input of the player does not count: Seven waits while the tree comes.
    const pull = { ...NO_INPUT, moveX: -5, fire: true };
    const waiting: SimEvent[] = [];
    for (let tick = 0; tick < (VISIT.waitSeconds - 0.1) * TICKS_PER_SECOND; tick++) {
      waiting.push(...step(state, pull));
    }
    expect(state.player).toMatchObject(start);
    expect(state.seeds).toHaveLength(0);
    // He sees the mechanic: he is surprised, one time.
    expect(waiting.filter((event) => event.type === "seven-surprised")).toHaveLength(1);
    expect(state.player.perched).toBe(false);
    const flight: SimEvent[] = [];
    runUntil(state, () => {
      flight.push(...step(state, pull));
      return state.over === "won";
    });
    // He lands on her platform and sits there.
    expect(flight.filter((event) => event.type === "seven-landed")).toHaveLength(1);
    expect(state.player.perched).toBe(true);
    const spot = spotOf(state.lesson!.shop!);
    expect(Math.hypot(state.player.x - spot.x, state.player.y - spot.y)).toBeLessThan(3);
    // After the visit, Seven waits at the hollow: the input of the player still does not count.
    expect(sceneInput(state)).toEqual(NO_INPUT);
  });

  test("lets Seven fly straight up to the mechanic in the workshop of the campaign, not on a slant", () => {
    const workshop = CAMPAIGN_LEVELS.find(({ level }) => level.kind === "workshop")!.level;
    const state = createState(1, {});
    startLesson(state, lessonOf(workshop)!);
    const start = state.player.x;
    runUntil(state, () => {
      expect(state.player.x).toBe(start);
      return state.over === "won";
    });
    expect(state.player.perched).toBe(true);
  });

  test("has no scene input outside of the visit", () => {
    expect(sceneInput(createState())).toBeNull();
  });
});
