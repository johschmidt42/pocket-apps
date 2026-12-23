import { describe, expect, test } from "vitest";
import { CLOD, ROOF } from "../content/enemies.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { clodRadius, rumbleOf } from "./cavein.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { roundProgress } from "./round.ts";
import { createState, type Clod, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

/** A wave of ants under a crumbling roof. Nothing can hurt Seven. */
function game(): GameState {
  const state = createState(1, { ants: FIRST_ANTS, cavein: ROOF.waves });
  state.player.immortal = true;
  return state;
}

const clodsOf = (state: GameState): Clod[] =>
  state.enemies.filter((enemy): enemy is Clod => enemy.kind === "clod");

/** A game with its first rock, in its warning. */
function withRock(change: Partial<Clod> = {}): { state: GameState; clod: Clod } {
  const state = game();
  runUntil(state, () => clodsOf(state).length > 0, 20);
  const clod = clodsOf(state)[0]!;
  return { state, clod: Object.assign(clod, change) };
}

/** The grains of pollen in the field. */
const grainsOf = (state: GameState) =>
  state.loot.reduce((sum, loot) => sum + (loot.kind === "pollen" ? loot.grains : 0), 0);

describe("the crumbling roof", () => {
  test("while the ants fight, rocks fall after a calm start, each with a crack at the top edge, and with a hint in the first wave", () => {
    const state = game();
    runUntil(state, () => state.tick >= (ROOF.calmSeconds - 0.1) * TICKS_PER_SECOND, 5);
    expect(clodsOf(state)).toHaveLength(0);
    expect(lessonHint(state)).toBeNull();
    const cracks: SimEvent[] = [];
    for (let tick = 0; tick < 30 * TICKS_PER_SECOND; tick++) {
      cracks.push(...step(state, NO_INPUT).filter((event) => event.type === "roof-crack"));
      const seconds = state.tick / TICKS_PER_SECOND;
      expect(lessonHint(state)).toBe(
        seconds >= ROOF.calmSeconds && seconds < ROOF.calmSeconds + ROOF.hintSeconds
          ? "roof"
          : null,
      );
    }
    expect(cracks.length).toBeGreaterThan(30 / ROOF.waves.every / 2);
    expect(cracks.length).toBeLessThan((30 / ROOF.waves.every) * 2);
    for (const crack of cracks) expect(crack).toMatchObject({ y: FIELD.height / 2 });
    expect(rumbleOf(state)).toBe(ROOF.rumble);
  });

  test("in a later wave of the level, the hint of the roof does not show again", () => {
    const state = game();
    state.round.number = 2;
    runUntil(state, () => state.tick >= (ROOF.calmSeconds + 1) * TICKS_PER_SECOND, 10);
    expect(lessonHint(state)).toBeNull();
  });

  test("the rocks differ: small and big ones, each at its own speed, and golden ones only among the big ones", () => {
    const state = game();
    const clods = new Set<Clod>();
    for (let tick = 0; tick < 60 * TICKS_PER_SECOND; tick++) {
      step(state, NO_INPUT);
      for (const clod of clodsOf(state)) clods.add(clod);
    }
    const all = [...clods];
    const big = all.filter(({ size }) => size >= CLOD.big.min);
    expect(big.length).toBeGreaterThan(3);
    expect(all.length - big.length).toBeGreaterThan(big.length / 2);
    expect(new Set(all.map(({ speed }) => speed)).size).toBe(all.length);
    expect(big.some(({ rich }) => rich)).toBe(true);
    expect(all.filter(({ rich }) => rich).every((clod) => big.includes(clod))).toBe(true);
    for (const clod of all) expect(simOf("clod").targetRadius?.(clod)).toBe(clodRadius(clod));
  });

  test("a rock waits over the top edge first: nothing hits it, and it hurts nobody; then it falls out of the field", () => {
    const { state, clod } = withRock({ x: 700 });
    expect(clod.state).toBe("loose");
    expect(clod.y - clodRadius(clod)).toBeGreaterThan(FIELD.height / 2);
    expect(isReachable(clod)).toBe(false);
    expect(simOf("clod").harmless?.(clod)).toBe(true);
    expect(simOf("clod").moreBodies?.(clod)).toEqual([]);
    expect(simOf("clod").botKeep?.(clod)).toBeNull();
    runUntil(state, () => clod.state === "falling", CLOD.warnSeconds + 0.1);
    expect(isReachable(clod)).toBe(true);
    expect(simOf("clod").moreBodies?.(clod)).toEqual([
      { x: clod.x, y: clod.y, radius: clodRadius(clod) },
    ]);
    expect(simOf("clod").botKeep?.(clod)).toBeGreaterThan(clodRadius(clod));
    // It leaves the field without a burst.
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 8 * TICKS_PER_SECOND && state.enemies.includes(clod); tick++)
      events.push(...step(state, NO_INPUT));
    expect(state.enemies).not.toContain(clod);
    expect(events).not.toContainEqual(
      expect.objectContaining({ type: "enemy-died", kind: "clod" }),
    );
    expect(clod.y).toBeLessThan(-FIELD.height / 2);
    expect(grainsOf(state)).toBe(0);
  });

  test("a rock hurts Seven", () => {
    const { state, clod } = withRock();
    state.enemies = [clod, ...state.enemies.filter(({ kind }) => kind === "ant")];
    Object.assign(state.player, { immortal: false, x: 0, y: -300, spots: 5 });
    Object.assign(clod, { state: "falling", x: 0, y: -290 });
    expect(step(state, NO_INPUT)).toContainEqual({ type: "player-hit" });
    expect(state.player.spots).toBe(4);
  });

  test("a rock hits each enemy in its way one time, and flies on: a weak one dies, a tough one only loses life", () => {
    const { state, clod } = withRock({ size: 1, look: 0 });
    const [weak, tough] = state.enemies.filter(({ kind }) => kind === "ant");
    state.enemies = [clod, weak!, tough!];
    Object.assign(weak!, { hitPoints: 1 });
    Object.assign(tough!, { hitPoints: 500 });
    clod.state = "falling";
    const events: SimEvent[] = [];
    // It stays on each ant for a while.
    for (const ant of [weak!, tough!])
      for (let tick = 0; tick < ticksOf(0.15); tick++) {
        Object.assign(clod, { x: ant.x, y: ant.y });
        events.push(...step(state, NO_INPUT));
      }
    expect(state.enemies).not.toContain(weak);
    expect(state.enemies).toContain(tough);
    expect(tough!.hitPoints).toBeCloseTo(500 - CLOD.damage);
    expect(state.enemies).toContain(clod);
    expect(events.filter(({ type }) => type === "clod-impact")).toHaveLength(2);
    expect(events).toContainEqual(expect.objectContaining({ type: "clod-impact", size: 3 }));
  });

  test("a small rock that hits an ant has the small sound", () => {
    const { state, clod } = withRock({ size: CLOD.small.min, state: "falling" });
    const ant = state.enemies.find(({ kind }) => kind === "ant")!;
    ant.state = "formation";
    Object.assign(clod, { x: ant.x, y: ant.y });
    expect(step(state, NO_INPUT)).toContainEqual(
      expect.objectContaining({ type: "clod-impact", size: 1 }),
    );
  });

  test.each([
    ["small", { size: CLOD.small.min, rich: false }, CLOD.pollen.small],
    ["big", { size: CLOD.big.min, rich: false }, CLOD.pollen.big],
    ["golden", { size: CLOD.big.min, rich: true }, CLOD.richPollen],
  ])("a %s rock that Seven shoots drops its pollen", (_name, change, grains) => {
    const { state, clod } = withRock({ ...change, state: "falling", y: 0 });
    expect(hurt(state, clod, 1000, [])).toBe(true);
    expect(grainsOf(state)).toBe(grains);
  });

  test("without a crumbling roof, nothing falls and nothing rumbles", () => {
    const state = createState(1, { ants: FIRST_ANTS });
    runUntil(state, () => state.tick >= (ROOF.calmSeconds + 5) * TICKS_PER_SECOND, 10);
    expect(clodsOf(state)).toHaveLength(0);
    expect(rumbleOf(state)).toBe(0);
  });

  test("when the last ant is dead, nothing more falls, and the wave is won when the last rock is gone", () => {
    const { state } = withRock();
    state.enemies = state.enemies.filter((enemy) => enemy.kind === "clod");
    expect(rumbleOf(state)).toBe(0);
    const events = runUntil(state, () => state.over !== null, 8);
    expect(events.some(({ type }) => type === "roof-crack")).toBe(false);
    expect(state.over).toBe("won");
    expect(state.enemies).toHaveLength(0);
  });

  test("a rock does not move the way to the goal back: only the ants count", () => {
    const { state } = withRock();
    const ants = state.enemies.filter((enemy) => enemy.kind === "ant");
    state.enemies = [...ants.slice(10), ...clodsOf(state)];
    const progress = roundProgress(state);
    expect(progress).toBeCloseTo(10 / 40, 5);
    state.enemies.push({ ...clodsOf(state)[0]!, id: 999 });
    expect(roundProgress(state)).toBe(progress);
  });
});
