import { describe, expect, test } from "vitest";
import { POISON, type PoisonGroup } from "../content/poison.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import type { GasCan } from "./greenhouse-hazards-state.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import {
  isPoisonRunning,
  isSick,
  pestControlOf,
  poisonHint,
  poisonPart,
  poisonPlay,
} from "./poison.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

const EMPTY: PoisonGroup = { guests: [], cans: [] };
/** A crowd that comes too late for the test: the level goes on. */
const LATER = { at: 500, wave: { aphids: { count: 1, top: 100 } }, grains: 1 };

function poisonGame(group: Partial<PoisonGroup> = {}): GameState {
  const state = createState(1, { poison: { ...EMPTY, ...group } });
  state.round.budget = 100;
  state.player.immortal = true;
  return state;
}
function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  const end = state.tick + Math.round(seconds * TICKS_PER_SECOND);
  while (state.tick < end && state.over === null) events.push(...step(state, NO_INPUT));
  return events;
}
const typesOf = (events: SimEvent[]) => events.map(({ type }) => type);
function controlOf(state: GameState) {
  const control = pestControlOf(state);
  if (control === null) throw new Error("No pest control.");
  return control;
}
/** Rows of ants at their places, as one crowd with these grains. */
function crowd(columns: number, rows: number, grains: number): GameState {
  const wave = { ants: { ...FIRST_ANTS, columns, rows, spacingX: 70, spacingY: 70 } };
  const state = poisonGame({ guests: [{ at: 0, wave, grains }, LATER] });
  run(state, 5);
  return state;
}
/** A puff of the gas of Seven at a place, for one tick. */
function sprayAt(state: GameState, { x, y }: { x: number; y: number }): SimEvent[] {
  const { player } = state;
  Object.assign(player, { x, y: y - 120 });
  const events: SimEvent[] = [];
  for (let tick = 0; tick < TICKS_PER_SECOND / 2; tick++) {
    const more = step(state, { ...NO_INPUT, fire: true });
    events.push(...more);
    if (more.some(({ type }) => type === "pest-infected")) break;
  }
  return events;
}
const can = (x: number, y: number, more: Partial<GasCan> = {}): GasCan => ({
  ...{ id: 900, homeX: x, x, y, prevX: x, prevY: y, ticks: 0, fuse: null },
  ...more,
});

describe("the sprayer of Seven", () => {
  test("is his only weapon in this level", () => {
    const state = poisonGame({ guests: [LATER] });
    Object.assign(state.player, { weapon: "seeds", primary: "seeds", hasGas: true });
    step(state, NO_INPUT);
    expect(state.player).toMatchObject({ weapon: "spray", hasGas: false });
    step(state, { ...NO_INPUT, weapon: "primary" });
    expect(state.player.weapon).toBe("spray");
  });

  test("makes a pest sick: it bursts a moment later", () => {
    const state = crowd(1, 1, 3);
    const [ant] = state.enemies;
    const events = sprayAt(state, ant!);
    expect(typesOf(events)).toContain("pest-infected");
    expect(isSick(controlOf(state), ant!.id)).toBe(true);
    expect(state.enemies).toContain(ant);
    const more = run(state, POISON.sick.seconds + POISON.sick.spread + 0.05);
    expect(more).toContainEqual(expect.objectContaining({ type: "pest-poisoned", number: 1 }));
    expect(state.enemies).not.toContain(ant);
    // Alone, it pays its share one time.
    expect(state.dropped).toBe(3);
    expect(controlOf(state).clouds).toHaveLength(1);
    run(state, POISON.sick.cloudSeconds + 0.1);
    expect(controlOf(state).clouds).toHaveLength(0);
  });
});

describe("the chain", () => {
  test("goes through a whole crowd, and pays double from its 6th pest on", () => {
    const state = crowd(9, 3, 27);
    const events = [...sprayAt(state, state.enemies[0]!), ...run(state, 6)];
    const numbers = events.flatMap((event) =>
      event.type === "pest-poisoned" ? [event.number] : [],
    );
    expect(numbers.length).toBe(27);
    expect(Math.max(...numbers)).toBe(27);
    expect(controlOf(state).poisoned).toBe(27);
    expect(state.dropped).toBe(27 * 2 - (POISON.chain.double - 1));
    expect(events).toContainEqual(expect.objectContaining({ type: "pest-chain", number: 27 }));
    expect(controlOf(state).chain).toBe(0);
  });

  test("a pest far away stays healthy", () => {
    const wave = {
      ants: { ...FIRST_ANTS, columns: 2, rows: 1, spacingX: POISON.sick.reach + 120 },
    };
    const state = poisonGame({ guests: [{ at: 0, wave, grains: 2 }, LATER] });
    run(state, 5);
    const [near, far] = state.enemies;
    sprayAt(state, near!);
    run(state, 1.2);
    expect(state.enemies).not.toContain(near);
    expect(state.enemies).toContain(far);
  });

  test("a sick pest that dies by other means pays its share, and it bursts no more", () => {
    const state = crowd(1, 1, 3);
    const [ant] = state.enemies;
    sprayAt(state, ant!);
    const events: SimEvent[] = [];
    hurt(state, ant!, 1e9, events);
    state.enemies = [];
    poisonPlay(state, events);
    expect(state.dropped).toBe(3);
    expect(controlOf(state).sick).toHaveLength(0);
    expect(typesOf(run(state, 1))).not.toContain("pest-poisoned");
  });

  test("a long chain gets its words, a great one gets greater words", () => {
    const state = poisonGame({ guests: [LATER] });
    const control = controlOf(state);
    run(state, 2.2);
    for (const [chain, hint] of [
      [POISON.chain.good, "plague"],
      [POISON.chain.great, "greatPlague"],
    ] as const) {
      control.chain = chain;
      const events = run(state, POISON.chain.pauseSeconds + 0.1);
      expect(typesOf(events)).toContain("pest-chain");
      expect(poisonHint(state)).toBe(hint);
      run(state, POISON.chain.wordSeconds + 0.1);
    }
    control.chain = 2;
    expect(typesOf(run(state, POISON.chain.pauseSeconds + 0.1))).not.toContain("pest-chain");
    run(state, POISON.hintSeconds);
    expect(poisonHint(state)).toBeNull();
  });
});

describe("the cans of gas", () => {
  test("float down through the field, swing, and leave it at the bottom", () => {
    const state = poisonGame({ guests: [LATER], cans: [{ at: 0, x: 100 }] });
    run(state, 1);
    const [first] = controlOf(state).cans;
    expect(first!.y).toBeGreaterThan(300);
    run(state, 2);
    expect(first!.x).not.toBe(100);
    expect(Math.abs(first!.x - 100)).toBeLessThanOrEqual(POISON.can.sway);
    run(state, 14);
    expect(controlOf(state).cans).toHaveLength(0);
  });

  test("the gas sets a can off: all pests around it get sick, and the shots there are gone", () => {
    const state = crowd(3, 1, 3);
    const [, middle] = state.enemies;
    controlOf(state).cans.push(can(middle!.x, middle!.y - 60));
    state.drops = [
      { x: middle!.x, y: middle!.y - 90, prevX: 0, prevY: 0, speedX: 0, speedY: 0, radius: 6 },
    ];
    const events = [...sprayAt(state, { x: middle!.x, y: middle!.y - 80 }), ...run(state, 1)];
    expect(typesOf(events)).toContain("gas-can");
    expect(controlOf(state).poisoned).toBe(3);
    expect(state.drops).toHaveLength(0);
  });

  test("a can sets off the next one", () => {
    const state = poisonGame({ guests: [LATER] });
    const { cans } = controlOf(state);
    cans.push(can(0, 0, { fuse: 1 }), can(200, 0, { id: 901 }), can(-700, 0, { id: 902 }));
    const events = run(state, 0.5);
    expect(typesOf(events).filter((type) => type === "gas-can")).toHaveLength(2);
    expect(controlOf(state).cans).toHaveLength(1);
    expect(controlOf(state).clouds.every(({ large }) => large)).toBe(true);
  });
});

describe("the level of the pest control", () => {
  test("runs faster while no pest lives, and ends when the last pest is gone", () => {
    const wave = { ants: { ...FIRST_ANTS, columns: 1, rows: 1 } };
    const state = poisonGame({ guests: [{ at: 6, wave, grains: 2 }] });
    expect(poisonHint(state)).toBe("poison");
    expect(lessonHint(state)).toBe("poison");
    expect(poisonPart(state)).toBe(0);
    run(state, 6 / POISON.rush + 0.1);
    expect(state.enemies).toHaveLength(1);
    expect(poisonPart(state)).toBeGreaterThan(0.3);
    expect(isPoisonRunning(state)).toBe(true);
    run(state, 3);
    const events = [...sprayAt(state, state.enemies[0]!), ...run(state, 1)];
    expect(typesOf(events)).toContain("pests-gone");
    expect(state.dropped).toBe(2 + POISON.pollen.end);
    expect(poisonPart(state)).toBe(1);
    expect(poisonHint(state)).toBe("pestsGone");
    run(state, POISON.endSeconds + 4);
    expect(isPoisonRunning(state)).toBe(false);
  });

  test("does nothing in other levels", () => {
    const state = createState(1, {});
    poisonPlay(state, []);
    expect(pestControlOf(state)).toBeNull();
    expect(poisonPart(state)).toBe(0);
    expect(poisonHint(state)).toBeNull();
    expect(isPoisonRunning(state)).toBe(false);
  });
});
