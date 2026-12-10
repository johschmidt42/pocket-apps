import { describe, expect, test } from "vitest";
import { CAVEIN, CLOD, ROOF } from "../content/enemies.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { clodImpactRadius, clodRadius, fallHurts, inShadow, rumbleOf } from "./cavein.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { roundProgress } from "./round.ts";
import { createState, type Clod, type Fall, type GameState } from "./state.ts";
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

/** A crumb that lands now at (0, 0). */
function landing(): Fall {
  return { x: 0, y: 0, radius: 40, ticks: 10, fallTicks: 10, look: 0 };
}

describe("the crumbling roof", () => {
  test("while the ants fight, big clods and crumbs fall after a calm start, one at a time, with a hint in the first wave", () => {
    const state = game();
    runUntil(state, () => state.tick >= (ROOF.calmSeconds - 0.1) * TICKS_PER_SECOND, 5);
    expect(state.falls).toHaveLength(0);
    expect(clodsOf(state)).toHaveLength(0);
    expect(lessonHint(state)).toBeNull();
    let clods = 0;
    let crumbs = 0;
    const impacts: SimEvent[] = [];
    for (let tick = 0; tick < 30 * TICKS_PER_SECOND; tick++) {
      const before = state.falls.length;
      const events = step(state, NO_INPUT);
      clods += events.filter((event) => event.type === "roof-crack").length;
      impacts.push(...events.filter((event) => event.type === "clod-impact"));
      // One crumb at a time (and the rubble of a big clod).
      expect(state.falls.length - before).toBeLessThanOrEqual(2);
      crumbs += Math.max(state.falls.length - before, 0);
      const seconds = state.tick / TICKS_PER_SECOND;
      expect(lessonHint(state)).toBe(
        seconds >= ROOF.calmSeconds && seconds < ROOF.calmSeconds + ROOF.hintSeconds
          ? "roof"
          : null,
      );
    }
    // About one big clod each `clodEvery` and one crumb each `crumbEvery`. Each one lands with an event.
    expect(clods).toBeGreaterThan(30 / ROOF.waves.clodEvery / 2);
    expect(clods).toBeLessThan((30 / ROOF.waves.clodEvery) * 2);
    expect(crumbs).toBeGreaterThan(30 / ROOF.waves.crumbEvery / 2);
    expect(impacts.length).toBeGreaterThan(30 / ROOF.waves.crumbEvery / 2);
    expect(rumbleOf(state)).toBe(ROOF.rumble);
  });

  test("in a later wave of the level, the hint of the roof does not show again", () => {
    const state = game();
    state.round.number = 2;
    runUntil(state, () => state.tick >= (ROOF.calmSeconds + 1) * TICKS_PER_SECOND, 10);
    expect(lessonHint(state)).toBeNull();
  });

  test("the crumbs and the big clods differ: each has its own size and falls at its own speed", () => {
    const state = game();
    const crumbs = new Set<Fall>();
    const clods = new Set<Clod>();
    for (let tick = 0; tick < 30 * TICKS_PER_SECOND; tick++) {
      step(state, NO_INPUT);
      for (const fall of state.falls) {
        if (fall.ticks === 1) crumbs.add(fall);
      }
      for (const clod of clodsOf(state)) clods.add(clod);
    }
    const spread = (values: number[]) => Math.max(...values) - Math.min(...values);
    const second = TICKS_PER_SECOND;
    const crumbList = [...crumbs];
    expect(spread(crumbList.map((fall) => fall.radius))).toBeGreaterThan(25);
    expect(spread(crumbList.map((fall) => fall.fallTicks))).toBeGreaterThan(0.4 * second);
    for (const fall of crumbList) {
      expect(fall.radius).toBeGreaterThanOrEqual(CAVEIN.crumb.radius.min);
      expect(fall.radius).toBeLessThanOrEqual(CAVEIN.crumb.radius.max);
    }
    const clodList = [...clods];
    expect(clodList.length).toBeGreaterThan(3);
    expect(spread(clodList.map((clod) => clod.size))).toBeGreaterThan(0.25);
    expect(spread(clodList.map((clod) => clod.fallTicks))).toBeGreaterThan(0.4 * second);
    // A bigger clod is a bigger target, needs more stones, and hurts in a wider circle.
    const [small, big] = [...clodList]
      .sort((one, two) => one.size - two.size)
      .filter((_, index, all) => index === 0 || index === all.length - 1);
    expect(clodRadius(big!)).toBeGreaterThan(clodRadius(small!));
    expect(simOf("clod").targetRadius?.(big!)).toBe(clodRadius(big!));
    expect(clodImpactRadius(big!)).toBeGreaterThan(clodImpactRadius(small!));
  });

  test("a crumb hurts Seven in its circle when it lands, and not before", () => {
    expect(inShadow(landing(), 30, 0, 15)).toBe(true);
    expect(inShadow(landing(), 70, 0, 15)).toBe(false);
    const state = game();
    state.player.x = 0;
    state.player.y = 0;
    state.falls = [landing()];
    expect(fallHurts(state)).toBe(true);
    state.falls = [{ ...landing(), ticks: 5 }];
    expect(fallHurts(state)).toBe(false);
  });

  test("a big clod falls; its body does not hurt in its fall; when it lands, its shadow hurts, and it is gone", () => {
    const state = game();
    runUntil(state, () => clodsOf(state).length > 0, 20);
    const clod = clodsOf(state)[0]!;
    // A clod without veins of pollen, even a big one: it does not lie on the floor.
    clod.size = CLOD.size.max;
    clod.rich = false;
    expect(simOf("clod").harmless?.(clod)).toBe(true);
    expect(simOf("clod").moreBodies?.(clod)).toEqual([]);
    runUntil(state, () => clod.state === "landed", CLOD.fallSeconds.max + 0.1);
    expect(simOf("clod").harmless?.(clod)).toBe(false);
    expect(simOf("clod").moreBodies?.(clod)).toEqual([
      { x: clod.x, y: clod.y, radius: CLOD.impactRadius * clod.size },
    ]);
    step(state, NO_INPUT);
    expect(state.enemies.includes(clod)).toBe(false);
    // A landed clod drops no pollen.
    expect(state.loot.filter((loot) => loot.kind === "pollen")).toHaveLength(0);
  });

  test("only a rich clod, with veins of pollen, lies on the floor as a boulder: its body hurts, and a shot drops much pollen", () => {
    const state = game();
    runUntil(state, () => clodsOf(state).length > 0, 20);
    const clod = clodsOf(state)[0]!;
    clod.size = CLOD.size.min;
    clod.rich = true;
    runUntil(state, () => clod.state === "lying", CLOD.fallSeconds.max + 0.2);
    expect(clod.lieTicks).toBe(CLOD.lieSeconds * TICKS_PER_SECOND);
    expect(simOf("clod").harmless?.(clod)).toBe(false);
    expect(simOf("clod").moreBodies?.(clod)).toEqual([
      { x: clod.x, y: clod.y, radius: clodRadius(clod) },
    ]);
    expect(simOf("clod").botKeep?.(clod)).toBe(clodRadius(clod) + 30);
    expect(hurt(state, clod, 1000, [])).toBe(true);
    const grains = state.loot.reduce(
      (sum, loot) => sum + (loot.kind === "pollen" ? loot.grains : 0),
      0,
    );
    expect(grains).toBe(CLOD.richPollen);
  });

  test("a boulder crumbles after its time, without pollen", () => {
    const state = game();
    runUntil(state, () => clodsOf(state).length > 0, 20);
    const clod = clodsOf(state)[0]!;
    clod.rich = true;
    runUntil(state, () => clod.state === "lying", CLOD.fallSeconds.max + 0.2);
    runUntil(state, () => !state.enemies.includes(clod), CLOD.lieSeconds + 0.2);
    expect(state.loot.filter((loot) => loot.kind === "pollen")).toHaveLength(0);
  });

  test("a landed fall lies as rubble for a time; it does not hurt, and then it is gone", () => {
    const state = game();
    state.player.x = 0;
    state.player.y = 0;
    state.falls = [{ ...landing(), ticks: 9 }];
    step(state, NO_INPUT);
    expect(state.falls).toHaveLength(1);
    step(state, NO_INPUT);
    expect(state.falls).toHaveLength(1);
    expect(fallHurts(state)).toBe(false);
    runUntil(
      state,
      () => state.falls.every((fall) => fall.radius !== 40),
      CAVEIN.rubbleSeconds + 0.1,
    );
  });

  test("the roof cracks over each new big clod, and a landed clod leaves its rubble", () => {
    const state = game();
    const events: SimEvent[] = [];
    while (clodsOf(state).length === 0) events.push(...step(state, NO_INPUT));
    const clod = clodsOf(state)[0]!;
    expect(events).toContainEqual({ type: "roof-crack", x: clod.x, y: clod.y });
    runUntil(state, () => clod.state === "landed", CLOD.fallSeconds.max + 0.1);
    expect(
      state.falls.some(
        (fall) => fall.x === clod.x && fall.y === clod.y && fall.ticks > fall.fallTicks,
      ),
    ).toBe(true);
  });

  test("a big clod that Seven shoots in its fall drops its pollen", () => {
    const state = game();
    runUntil(state, () => clodsOf(state).length > 0, 20);
    const clod = clodsOf(state)[0]!;
    clod.rich = false;
    expect(hurt(state, clod, 100, [])).toBe(true);
    const grains = state.loot.reduce(
      (sum, loot) => sum + (loot.kind === "pollen" ? loot.grains : 0),
      0,
    );
    expect(grains).toBe(CLOD.pollen);
  });

  test("without a crumbling roof, nothing falls and nothing rumbles", () => {
    const state = createState(1, { ants: FIRST_ANTS });
    runUntil(state, () => state.tick >= (ROOF.calmSeconds + 5) * TICKS_PER_SECOND, 10);
    expect(state.falls).toHaveLength(0);
    expect(clodsOf(state)).toHaveLength(0);
    expect(rumbleOf(state)).toBe(0);
  });

  test("when the last ant is dead, nothing more falls, a boulder crumbles without pollen, and the wave is won", () => {
    const state = game();
    runUntil(state, () => clodsOf(state).length > 0, 20);
    const clod = clodsOf(state)[0]!;
    clod.rich = true;
    runUntil(state, () => clod.state === "lying", CLOD.fallSeconds.max + 0.2);
    expect(clod.lieTicks).toBe(CLOD.lieSeconds * TICKS_PER_SECOND);
    state.enemies = state.enemies.filter((enemy) => enemy.kind === "clod");
    const pollen = state.loot.length;
    step(state, NO_INPUT);
    step(state, NO_INPUT);
    expect(state.enemies).not.toContain(clod);
    expect(state.loot).toHaveLength(pollen);
    expect(rumbleOf(state)).toBe(0);
    runUntil(state, () => state.over !== null, CLOD.fallSeconds.max + 1);
    expect(state.over).toBe("won");
    expect(state.enemies).toHaveLength(0);
  });

  test("a big clod does not move the way to the goal back: only the ants count", () => {
    const state = game();
    runUntil(state, () => clodsOf(state).length > 0, 20);
    const ants = state.enemies.filter((enemy) => enemy.kind === "ant");
    state.enemies = [...ants.slice(10), ...clodsOf(state)];
    const progress = roundProgress(state);
    expect(progress).toBeCloseTo(10 / 40, 5);
    state.enemies.push({ ...clodsOf(state)[0]!, id: 999 });
    expect(roundProgress(state)).toBe(progress);
  });
});
