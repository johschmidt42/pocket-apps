import { describe, expect, it } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import {
  FEEDING,
  FEEDING_KINDS,
  FEEDING_POLLEN,
  swarmMembers,
  swarmWave,
} from "../content/feeding.ts";
import { WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import {
  feedingHint,
  feedingPart,
  feedingTime,
  feedTheCount,
  isFeedingDone,
  isFeedingOn,
  patienceNow,
} from "./feeding.ts";
import { feedingKept } from "./feeding-pollen.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { moveFlytraps } from "./flytraps.ts";
import { createState, type GameState } from "./state.ts";

function feedingState(): GameState {
  const state = createState(1, waveOfHazard("feeding"), { budget: FEEDING_POLLEN });
  moveFlytraps(state, []);
  return state;
}

/** Lets the time of the level run alone, without the enemies. */
function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    feedingTime(state, events);
    state.tick += 1;
  }
  return events;
}

describe("Feeding Time", () => {
  it("starts with no enemies, six big hungry traps and the first hint", () => {
    const state = feedingState();
    expect(state.enemies).toEqual([]);
    expect(state.flytraps).toHaveLength(6);
    expect(state.flytraps.every(({ size }) => size === "big")).toBe(true);
    expect(isFeedingOn(state)).toBe(true);
    expect(feedingHint(state)).toBeNull();
    run(state, 0.5);
    expect(feedingHint(state)).toBe("feeding");
    run(state, 6);
    expect(feedingHint(state)).toBeNull();
  });

  it("sends the first swarm at its time, and the next one only when the swarm of its kind is gone", () => {
    const state = feedingState();
    const first = FEEDING.swarms[0]!;
    const events = run(state, first.at + 0.1);
    expect(events).toContainEqual(expect.objectContaining({ type: "feeding-swarm" }));
    expect(state.enemies).toHaveLength(first.count);
    expect(state.enemies.every(({ kind }) => kind === FEEDING_KINDS[first.slot])).toBe(true);
    // The gnats come at their time; the second cloud waits while the first one is in the field.
    run(state, 20);
    expect(state.feeding?.next).toBe(2);
    state.enemies = state.enemies.filter(({ kind }) => kind !== FEEDING_KINDS.cloud);
    run(state, 0.1);
    expect(state.feeding?.next).toBe(3);
    expect(state.feeding?.released).toBe(
      FEEDING.swarms.slice(0, 3).reduce((sum, { count }) => sum + count, 0),
    );
  });

  it("counts the fed enemies, and at the goal the traps stop and give a shower of pollen", () => {
    const state = feedingState();
    run(state, 0.1);
    const events: SimEvent[] = [];
    feedTheCount(state, FEEDING.goal - 1, { x: 0, y: 0 }, events);
    expect(isFeedingDone(state)).toBe(false);
    expect(feedingPart(state)).toBeCloseTo((FEEDING.goal - 1) / FEEDING.goal, 5);
    const grains = state.loot.length;
    feedTheCount(state, 2, { x: 10, y: 20 }, events);
    expect(events).toEqual([{ type: "feeding-goal", x: 10, y: 20 }]);
    expect(isFeedingDone(state)).toBe(true);
    expect(isFeedingOn(state)).toBe(false);
    expect(feedingPart(state)).toBe(1);
    expect(state.loot.length).toBeGreaterThan(grains);
    run(state, 0.1);
    expect(feedingHint(state)).toBe("fed");
    // After the goal, nothing more counts, and no swarm comes.
    feedTheCount(state, 5, { x: 0, y: 0 }, events);
    expect(events).toHaveLength(1);
    run(state, 30);
    expect(state.enemies).toEqual([]);
  });

  it("shows the hint of the hungry traps at the first warning", () => {
    const state = feedingState();
    run(state, 7);
    state.flytraps[0]!.phase = "warning";
    run(state, 0.1);
    expect(feedingHint(state)).toBe("hungry");
    run(state, FEEDING.hintSeconds);
    expect(feedingHint(state)).toBeNull();
  });

  it("makes the traps less patient with the time of the level", () => {
    const state = feedingState();
    const [first, last] = FEEDING.patienceSeconds;
    expect(patienceNow(state)).toBe(first * TICKS_PER_SECOND);
    run(state, 200);
    expect(patienceNow(state)).toBe(Math.round(last * TICKS_PER_SECOND));
    expect(patienceNow(createState(1, WAVES.ants))).toBe(first * TICKS_PER_SECOND);
  });

  it("keeps the pollen of the swarms that did not come yet, and the shower of the goal", () => {
    const state = feedingState();
    expect(feedingKept(state)).toBe(FEEDING_POLLEN);
    const first = FEEDING.swarms[0]!;
    run(state, first.at + 0.1);
    const members = swarmMembers(FEEDING);
    const later = FEEDING.pollen.kills * (1 - first.count / members);
    expect(feedingKept(state)).toBe(FEEDING.pollen.goal + Math.round(later));
    feedTheCount(state, FEEDING.goal, { x: 0, y: 0 }, []);
    expect(feedingKept(state)).toBe(Math.round(later));
    expect(feedingKept(createState(1, WAVES.ants))).toBe(0);
  });

  it("does nothing in other levels", () => {
    const state = createState(1, WAVES.ants);
    const events: SimEvent[] = [];
    feedingTime(state, events);
    feedTheCount(state, 3, { x: 0, y: 0 }, events);
    expect(events).toEqual([]);
    expect(state.feeding).toBeNull();
    expect(isFeedingOn(state)).toBe(false);
    expect(feedingPart(state)).toBe(0);
    expect(feedingHint(state)).toBeNull();
  });

  it("has a wave for each kind of swarm, and enough fliers for the goal", () => {
    expect(swarmWave({ slot: "cloud", count: 3 })).toEqual({ whiteflies: { count: 3, top: 300 } });
    expect(swarmWave({ slot: "gnats", count: 2 })).toEqual({ fungusgnats: { count: 2, top: 280 } });
    expect(swarmMembers(FEEDING)).toBeGreaterThan(2 * FEEDING.goal);
  });
});
