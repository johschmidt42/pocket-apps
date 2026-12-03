import { describe, expect, test } from "vitest";
import { APHID } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { ABOVE_FIELD } from "./enemy-helpers.ts";
import { simOf } from "./enemy-kinds.ts";
import { aphidPlaceOf } from "./aphids.ts";
import { damageOf, hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Aphid, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const GROUP = { count: 5, top: 200 };

const aphidsOf = (state: GameState): Aphid[] =>
  state.enemies.filter((enemy): enemy is Aphid => enemy.kind === "aphid");

describe("the aphids", () => {
  test("fly in from the top edge, one after the other, and float in a loose row", () => {
    const state = createState(1, { aphids: GROUP });
    expect(aphidsOf(state)).toHaveLength(GROUP.count);
    expect(aphidsOf(state).every((aphid) => aphid.y === ABOVE_FIELD)).toBe(true);
    runUntil(state, () => aphidsOf(state).every((aphid) => aphid.state === "floating"), 10);
    for (const aphid of aphidsOf(state)) {
      const place = aphidPlaceOf(GROUP, aphid, state.tick - 1);
      expect(aphid.x).toBeCloseTo(place.x, 5);
      expect(aphid.y).toBeCloseTo(place.y, 5);
    }
  });

  test("do nothing: their bodies do not hurt Seven, and they never shoot", () => {
    const state = createState(1, { aphids: GROUP });
    const [aphid] = aphidsOf(state);
    expect(simOf("aphid").harmless?.(aphid!)).toBe(true);
    runUntil(state, () => state.tick > 10 * 120, 11);
    expect(state.drops).toHaveLength(0);
    expect(state.player.spots).toBeGreaterThan(0);
  });

  test("one stone kills one, and it always drops a grain of pollen", () => {
    const state = createState(1, { aphids: GROUP });
    const [aphid] = aphidsOf(state);
    expect(hurt(state, aphid!, 8, [])).toBe(true);
    expect(APHID.hitPoints).toBeLessThanOrEqual(8);
    const grains = state.loot.filter((piece) => piece.kind === "pollen");
    expect(grains.length).toBeGreaterThanOrEqual(1);
    expect(state.dropped).toBe(grains.reduce((sum, piece) => sum + piece.grains, 0));
  });
});

describe("a swarm that only the gas hurts", () => {
  test("a stone or a rocket glances off with sparks; the gas kills it", () => {
    const state = createState(1, { aphids: { ...GROUP, gasOnly: true } });
    state.player.immortal = true;
    const [aphid] = aphidsOf(state);
    expect(damageOf(aphid!, "stone", 10)).toBe(0);
    expect(damageOf(aphid!, "blast", 10)).toBe(0);
    expect(simOf("aphid").sparks?.(aphid!)).toBe(true);
    // Seven sprays the gas under the swarm.
    runUntil(state, () => aphidsOf(state).every((one) => one.state === "floating"), 10);
    state.player.x = aphid!.x;
    state.player.y = aphid!.y - 120;
    state.player.weapon = "spray";
    for (
      let tick = 0;
      tick < 10 * 120 && aphidsOf(state).some((one) => one.id === aphid!.id);
      tick++
    ) {
      step(state, { ...NO_INPUT, fire: true });
    }
    expect(aphidsOf(state).some((one) => one.id === aphid!.id)).toBe(false);
  });

  test("a normal aphid takes the full damage", () => {
    const [aphid] = aphidsOf(createState(1, { aphids: GROUP }));
    expect(damageOf(aphid!, "stone", 10)).toBe(10);
    expect(simOf("aphid").sparks?.(aphid!)).toBe(false);
  });
});

describe("calm ants", () => {
  test("never spit", () => {
    const state = createState(1, { ants: { ...WAVES.ants.ants!, calm: true } });
    state.player.immortal = true;
    for (let tick = 0; tick < 30 * 120; tick++) step(state, NO_INPUT);
    expect(state.drops).toHaveLength(0);
    expect(state.enemies.some((enemy) => enemy.state === "spitting")).toBe(false);
  });
});
