import { describe, expect, it } from "vitest";
import { GREEN_KNIGHT as BOSS } from "../content/greenknight.ts";
import { FIELD } from "./field.ts";
import { greenKnightPhase } from "./greenknight-testing.ts";
import {
  crackDisc,
  fencePlaces,
  healCracks,
  singFence,
  throwRing,
  throwSpurs,
} from "./greenknight-weapons.ts";

describe("the shots of the Green Knight", () => {
  it.each([1, 2, 3, 4])("a ring of seeds has a gap for Seven (seed %i)", (seed) => {
    const { state, boss } = greenKnightPhase(1, seed);
    state.drops = [];
    boss.ringX = 0;
    boss.ringY = 100;
    throwRing(state, boss);
    expect(state.drops.length).toBeGreaterThan(12);
    const { player } = state;
    // How near each seed passes the place of Seven.
    for (const { x, y, speedX, speedY, radius } of state.drops) {
      const speed = Math.hypot(speedX, speedY);
      const ahead = ((player.x - x) * speedX + (player.y - y) * speedY) / speed;
      const across = Math.abs((player.x - x) * speedY - (player.y - y) * speedX) / speed;
      expect(ahead < 0 || across > radius).toBe(true);
    }
  });

  it("a ring at the edge throws only seeds that are in the field", () => {
    const { state, boss } = greenKnightPhase(1);
    state.drops = [];
    boss.ringX = FIELD.width / 2;
    boss.ringY = 0;
    throwRing(state, boss);
    expect(state.drops.every(({ x }) => x < FIELD.width / 2 + 34)).toBe(true);
  });

  it("his feet throw up two seeds, one to each side of his lane, and none out of the field", () => {
    const { state, boss } = greenKnightPhase(2);
    state.drops = [];
    Object.assign(boss, { x: 0, y: 0, aimX: 0, aimY: -1 });
    throwSpurs(state, boss);
    expect(state.drops.map(({ speedX }) => Math.sign(speedX)).sort()).toEqual([-1, 1]);
    boss.x = 2000;
    throwSpurs(state, boss);
    expect(state.drops).toHaveLength(2);
  });

  it("a fence goes from edge to edge, with one gate", () => {
    const places = fencePlaces(1600, 100);
    expect(places.every((place) => Math.abs(place - 100) >= BOSS.song.gate / 2)).toBe(true);
    expect(Math.min(...places)).toBeLessThan(-740);
    expect(Math.max(...places)).toBeGreaterThan(740);
  });

  it("the next gate is not far: Seven can reach it in time", () => {
    const { state, boss } = greenKnightPhase(2);
    boss.fired = 0;
    singFence(state, boss, []);
    for (let fence = 0; fence < 40; fence++) {
      const before = boss.gate;
      singFence(state, boss, []);
      expect(Math.abs(boss.gate - before)).toBeLessThanOrEqual(BOSS.song.shift);
      expect(Math.abs(boss.gate)).toBeLessThan(FIELD.width / 2 - 100);
    }
  });

  it("in phase 4, each second fence comes from a side: left, then right", () => {
    const { state, boss } = greenKnightPhase(4);
    const ways: string[] = [];
    boss.fired = 0;
    for (let fence = 0; fence < 4; fence++) {
      state.drops = [];
      singFence(state, boss, []);
      const { speedX, speedY } = state.drops[0]!;
      ways.push(speedX > 0 ? "right" : speedX < 0 ? "left" : speedY < 0 ? "down" : "up");
    }
    expect(ways).toEqual(["down", "right", "down", "left"]);
  });

  it("the disc keeps at most three cracks, and they close again", () => {
    const { boss } = greenKnightPhase(1);
    boss.cracks = [];
    for (let landing = 0; landing < 5; landing++) {
      boss.x = landing * 100;
      crackDisc(boss);
    }
    expect(boss.cracks.map(({ x }) => x)).toEqual([200, 300, 400]);
    for (const crack of boss.cracks) crack.ticks = 1;
    healCracks(boss);
    expect(boss.cracks).toHaveLength(0);
  });
});
