import { describe, expect, test } from "vitest";
import { POISON, type PoisonGroup, type Puff } from "../content/poison.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import type { PoisonCloud } from "./greenhouse-hazards-state.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import {
  cloudRadius,
  cloudThickness,
  isPoisonRunning,
  pestControlOf,
  poisonHint,
  poisonHurts,
  poisonPart,
  poisonPlay,
  tipOf,
} from "./poison.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

const EMPTY: PoisonGroup = { puffs: [], guests: [] };

function poisonGame(group: Partial<PoisonGroup> = {}): GameState {
  const state = createState(1, { poison: { ...EMPTY, ...group } });
  state.round.budget = 100;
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
const puff = (
  at: number,
  rail: Puff["rail"],
  place: number,
  pattern: Puff["pattern"],
  to?: number,
): Puff => ({
  ...{ at, hand: 0, rail, place, pattern },
  ...(to !== undefined && { to }),
});
/** A cloud that rests at this place, thick and wide. */
const restingCloud = (x: number, y: number, speed = 0): PoisonCloud => ({
  ...{ id: 900, x, y, prevX: x, prevY: y, speedX: speed, speedY: 0 },
  ...{ ticks: TICKS_PER_SECOND * 2, phase: 0 },
});
/** A row of one aphid at this height, as a guest that shares these grains. */
const oneAphid = (grains: number) => [{ at: 0, wave: { aphids: { count: 1, top: 100 } }, grains }];

describe("the nozzle of the gardener", () => {
  test("slides in, warns, and sprays a fan of three clouds out of its rail", () => {
    const state = poisonGame({ puffs: [puff(1.5, "left", 0, "fan")] });
    const warned = run(state, 1.6);
    expect(typesOf(warned)).toContain("sprayer-warn");
    expect(controlOf(state).clouds).toHaveLength(0);
    const sprayed = run(state, POISON.warn);
    const spray = sprayed.find((event) => event.type === "sprayer-puff");
    expect(spray).toMatchObject({ pattern: "fan", ...tipOf("left", 0, 1) });
    const { clouds } = controlOf(state);
    expect(clouds).toHaveLength(3);
    expect(clouds.every((cloud) => cloud.speedX > 0)).toBe(true);
  });

  test("a burst sprays three clouds one after the other, and a sweep moves the nozzle along its rail", () => {
    const burst = poisonGame({ puffs: [puff(1.5, "top", 200, "burst")] });
    run(burst, 1.6 + POISON.warn + 0.05);
    expect(controlOf(burst).clouds).toHaveLength(1);
    run(burst, POISON.burstGap * 2);
    expect(controlOf(burst).clouds).toHaveLength(3);
    const sweep = poisonGame({ puffs: [puff(1.5, "right", -200, "sweep", 200)] });
    run(sweep, 1.6 + POISON.warn + POISON.sweep.seconds + 0.1);
    const [nozzle] = controlOf(sweep).nozzles;
    expect(nozzle?.place).toBeCloseTo(200);
    expect(controlOf(sweep).clouds.length).toBeGreaterThan(5);
  });

  test("changes its rail: it leaves the field first, and then it comes in on the other rail", () => {
    const state = poisonGame({ puffs: [puff(2, "right", 100, "puff")] });
    const [nozzle] = controlOf(state).nozzles;
    if (nozzle === undefined) throw new Error("No nozzle.");
    Object.assign(nozzle, { rail: "top", out: 1 });
    run(state, 0.1);
    expect(nozzle.rail).toBe("top");
    expect(nozzle.out).toBeLessThan(1);
    run(state, 2.2);
    expect(nozzle.rail).toBe("right");
    expect(nozzle.phase).toBe("warning");
  });

  test("slides out of the field after its last spray", () => {
    const state = poisonGame({ puffs: [puff(0.5, "top", 0, "puff")] });
    run(state, 0.6 + POISON.warn + 1);
    const [nozzle] = controlOf(state).nozzles;
    expect(nozzle?.phase).toBe("done");
    expect(nozzle?.out).toBe(0);
  });
});

describe("the clouds of poison", () => {
  test("spread, and fade at the end of their life", () => {
    const control = { endTicks: null };
    const young = restingCloud(0, 0);
    young.ticks = 1;
    const old = restingCloud(0, 0);
    old.ticks = Math.round((POISON.cloud.life - 0.2) * TICKS_PER_SECOND);
    expect(cloudRadius(young)).toBeLessThan(cloudRadius(restingCloud(0, 0)));
    expect(cloudThickness(control, young)).toBeLessThan(0.1);
    expect(cloudThickness(control, restingCloud(0, 0))).toBe(1);
    expect(cloudThickness(control, old)).toBeLessThan(0.2);
    expect(cloudThickness({ endTicks: POISON.clear * TICKS_PER_SECOND }, restingCloud(0, 0))).toBe(
      0,
    );
  });

  test("a cloud hurts Seven", () => {
    const state = poisonGame({ puffs: [puff(60, "top", 0, "puff")] });
    controlOf(state).clouds.push(restingCloud(state.player.x, state.player.y));
    const events = step(state, NO_INPUT);
    expect(poisonHurts(state)).toBe(true);
    expect(typesOf(events)).toContain("player-hit");
  });

  test("a cloud that rests kills a pest in it, and its pollen flies to Seven: two times its share", () => {
    const state = poisonGame({ puffs: [puff(60, "top", 0, "puff")], guests: oneAphid(3) });
    step(state, NO_INPUT);
    const [aphid] = state.enemies;
    if (aphid === undefined) throw new Error("No aphid.");
    expect(aphid.guest).toBe(true);
    controlOf(state).clouds.push(restingCloud(aphid.x, aphid.y));
    const events = step(state, NO_INPUT);
    expect(typesOf(events)).toContain("pest-poisoned");
    expect(state.enemies).toHaveLength(0);
    expect(controlOf(state).poisoned).toBe(1);
    expect(state.dropped).toBe(6);
  });

  test("a cloud that still flies fast does not kill a pest", () => {
    const state = poisonGame({ puffs: [puff(60, "top", 0, "puff")], guests: oneAphid(3) });
    step(state, NO_INPUT);
    const [aphid] = state.enemies;
    if (aphid === undefined) throw new Error("No aphid.");
    controlOf(state).clouds.push(restingCloud(aphid.x, aphid.y, 400));
    expect(typesOf(step(state, NO_INPUT))).not.toContain("pest-poisoned");
  });

  test("a pest that a stone kills pays only its share", () => {
    const state = poisonGame({ puffs: [puff(60, "top", 0, "puff")], guests: oneAphid(3) });
    step(state, NO_INPUT);
    const [aphid] = state.enemies;
    if (aphid === undefined) throw new Error("No aphid.");
    const events: SimEvent[] = [];
    hurt(state, aphid, 1e9, events);
    poisonPlay(state, events);
    expect(typesOf(events)).toContain("enemy-died");
    expect(state.dropped).toBe(3);
  });
});

describe("the level of the pest control", () => {
  test("ends when the sprays are over and the pests are gone: the clouds clear, and the end gives its pollen", () => {
    const state = poisonGame({ puffs: [puff(0.5, "top", 600, "puff")] });
    expect(poisonHint(state)).toBe("poison");
    expect(lessonHint(state)).toBe("poison");
    expect(poisonPart(state)).toBe(0);
    const events = run(state, 3);
    expect(typesOf(events)).toContain("pests-gone");
    expect(state.dropped).toBe(POISON.pollen.end);
    expect(poisonPart(state)).toBe(1);
    expect(poisonHint(state)).toBe("pestsGone");
    expect(isPoisonRunning(state)).toBe(true);
    run(state, POISON.endSeconds + 4);
    expect(isPoisonRunning(state)).toBe(false);
  });

  test("shows the hint of the second sprayer a moment before it comes", () => {
    const second: Puff = { ...puff(10, "right", 0, "puff"), hand: 1 };
    const state = poisonGame({ puffs: [puff(9, "top", 0, "puff"), second] });
    run(state, 7);
    expect(poisonHint(state)).toBeNull();
    expect(poisonPart(state)).toBeGreaterThan(0.3);
    run(state, 2);
    expect(poisonHint(state)).toBe("sprayers");
  });

  test("does nothing in other levels", () => {
    const state = createState(1, {});
    poisonPlay(state, []);
    expect(pestControlOf(state)).toBeNull();
    expect(poisonPart(state)).toBe(0);
    expect(poisonHint(state)).toBeNull();
    expect(poisonHurts(state)).toBe(false);
    expect(isPoisonRunning(state)).toBe(false);
  });
});
