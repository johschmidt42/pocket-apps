import { describe, expect, it } from "vitest";
import { BOSS_WAVES, WAVES } from "../content/waves.ts";
import { createCompanion, moveCompanion } from "./companion.ts";
import type { SimEvent } from "./events.ts";
import { flytrapHits, isReady, moveFlytraps } from "./flytraps.ts";
import { isSpared, ownStones } from "./friend-shots.ts";
import { seedHits } from "./hits.ts";
import { moveSeeds } from "./seeds.ts";
import { createState, type GameState, type Seed } from "./state.ts";

/** A shot of the firefly at this place, or a stone of Seven. */
function shotAt(x: number, y: number, friend: boolean): Seed {
  return {
    ...{ x, y, prevX: x, prevY: y, speedX: 0, speedY: 760, radius: 6, damage: 5 },
    ...{ kind: "stone", pierce: 0, finale: false, hit: [] },
    ...(friend && { side: true, glow: { kind: "friend" } }),
  };
}

/** A game with the firefly, and only this one enemy over Seven, awake in the field. */
function against(state: GameState, kind: string, changes: object): GameState {
  const enemy = state.enemies.find((one) => one.kind === kind)!;
  Object.assign(enemy, { x: 0, y: 100, prevX: 0, prevY: 100 }, changes);
  state.enemies = [enemy];
  Object.assign(state.player, { x: 0, y: -200 });
  state.player.companion = { ...createCompanion(state.player), waitTicks: 0 };
  return state;
}

describe("the shots of the little firefly", () => {
  it.each([
    ["the wasp queen in her parry", BOSS_WAVES.waspqueen, "waspqueen", { state: "parrying" }],
    ["the Master Builder in its cap", BOSS_WAVES.caddis, "caddis", { state: "hiding", phase: 3 }],
    [
      "a sleeping water scorpion",
      { waterscorpions: { count: 1, flow: 85, leafEvery: 0.5 } },
      "waterscorpion",
      { state: "drifting" },
    ],
  ])(
    "leave %s alone: it does not shoot at it, and a shot on its way flies through",
    (_, wave, kind, changes) => {
      const state = against(createState(1, wave), kind, changes);
      const [enemy] = state.enemies;
      expect(isSpared(enemy!)).toBe(true);
      const events: SimEvent[] = [];
      moveCompanion(state, events);
      expect(state.seeds).toEqual([]);
      state.seeds = [shotAt(0, 100, true)];
      seedHits(state, events);
      expect(state.seeds).toHaveLength(1);
      expect(events).toEqual([]);
      expect(enemy).toMatchObject(changes);
      // A stone of Seven hits it.
      state.seeds = [shotAt(0, 100, false)];
      seedHits(state, events);
      expect(state.seeds).toEqual([]);
      expect(events).not.toEqual([]);
    },
  );

  it("put no mark of the sight on an enemy, and get no bonus from it", () => {
    const state = against(createState(1, WAVES.ants), "ant", {
      state: "formation",
      hitPoints: 100,
    });
    Object.assign(state.player, { top: "sight", topStep: 3 });
    const [ant] = state.enemies;
    state.seeds = [shotAt(0, 100, true)];
    seedHits(state, []);
    expect(state.sighted).toEqual([]);
    state.seeds = [shotAt(0, 100, false)];
    seedHits(state, []);
    expect(state.sighted).toMatchObject([{ id: ant!.id, hits: 1 }]);
    const before = ant!.hitPoints;
    state.seeds = [shotAt(0, 100, true)];
    seedHits(state, []);
    expect(before - ant!.hitPoints).toBe(5);
    expect(state.sighted).toMatchObject([{ hits: 1 }]);
  });

  it("do not bounce back with the rubber ring", () => {
    const state = createState();
    // The next stone that misses is a third one.
    Object.assign(state.player, { talismans: ["rubber"], ringMisses: 2 });
    const { top } = state.field;
    state.seeds = [shotAt(0, top, true), shotAt(0, top, false)];
    moveSeeds(state);
    expect(state.seeds.map(({ back }) => back)).toEqual([undefined, true]);
  });

  it("fly over the head of a flytrap: only Seven sets it off", () => {
    const plan = { places: [{ x: -826, y: 0, turn: 0 }], size: "plain" } as const;
    const state = createState(1, { ...WAVES.ants, flytraps: plan });
    moveFlytraps(state, []);
    const [trap] = state.flytraps;
    state.seeds = [shotAt(trap!.headX, trap!.headY, true)];
    flytrapHits(state, []);
    expect(isReady(trap!)).toBe(true);
    expect(state.seeds).toHaveLength(1);
    state.seeds = [shotAt(trap!.headX, trap!.headY, false)];
    flytrapHits(state, []);
    expect(isReady(trap!)).toBe(false);
  });

  it("are not stones of Seven", () => {
    const own = shotAt(0, 0, false);
    expect(ownStones({ seeds: [shotAt(0, 0, true), own] })).toEqual([own]);
  });
});
