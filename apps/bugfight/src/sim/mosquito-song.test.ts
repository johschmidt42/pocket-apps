import { describe, expect, test } from "vitest";
import { GIANT_MOSQUITO as BOSS, type Pitch } from "../content/giantmosquito.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { inPhase } from "./giantmosquito-testing.ts";
import { moveRings, ringTouches, sing, songHurts, startSong } from "./mosquito-song.ts";

const { whine } = BOSS;

describe("the whine of the giant mosquito", () => {
  test("the gap of the first tone looks to Seven: who stays is safe, who is beside it is not", () => {
    const { state, boss } = inPhase(3);
    Object.assign(state.player, { x: 200, y: whine.gapY });
    startSong(state, boss);
    sing(state, boss, { x: -100, y: 220 }, "low", false, []);
    const ring = boss.rings[0]!;
    expect(ring.gap).toBeCloseTo(Math.atan2(whine.gapY - 220, 300));
    const far = Math.hypot(300, 220 - whine.gapY);
    expect(ringTouches(ring, state.player, far)).toBe(false);
    ring.radius = far;
    expect(songHurts(boss, state.player)).toBe(false);
    const turn = ring.gap + whine.gap.low + 0.1;
    const beside = { x: ring.x + Math.cos(turn) * far, y: ring.y + Math.sin(turn) * far };
    expect(songHurts(boss, beside)).toBe(true);
    expect(songHurts(boss, { x: ring.x, y: ring.y })).toBe(false);
  });

  test("a high tone is fast with a narrow gap, a low one is slow with a wide gap", () => {
    expect(whine.speed.high).toBeGreaterThan(whine.speed.low);
    expect(whine.gap.high).toBeLessThan(whine.gap.low);
    const { state, boss } = inPhase(3);
    startSong(state, boss);
    for (const pitch of ["high", "low"] as const)
      sing(state, boss, { x: 0, y: 220 }, pitch, false, []);
    for (let tick = 0; tick < TICKS_PER_SECOND; tick++) moveRings(boss);
    expect(boss.rings[0]!.radius - whine.from).toBeCloseTo(whine.speed.high);
    expect(boss.rings[1]!.radius - whine.from).toBeCloseTo(whine.speed.low);
    for (let tick = 0; tick < 8 * TICKS_PER_SECOND; tick++) moveRings(boss);
    expect(boss.rings).toHaveLength(0);
  });

  test("Seven can fly from gap to gap in time, in every duet", () => {
    for (const phase of [3, 4, 5] as const) {
      for (const side of [-1, 1]) {
        const { state, boss } = inPhase(phase);
        state.player.x = side * 300;
        startSong(state, boss);
        const visits: { at: number; x: number }[] = [];
        let time = 0;
        const melody: readonly Pitch[] = BOSS.phases[phase].melody;
        for (const [index, pitch] of melody.entries()) {
          boss.fired = index;
          const from = { x: (index % 2 === 0 ? 1 : -1) * side * whine.side, y: 205 };
          sing(state, boss, from, pitch, index % 2 === 1, []);
          const ring = boss.rings.at(-1)!;
          expect(Math.abs(ring.gapX)).toBeLessThanOrEqual(whine.most);
          const far = Math.hypot(ring.gapX - from.x, whine.gapY - from.y);
          visits.push({ at: time + (far - whine.from) / whine.speed[pitch], x: ring.gapX });
          time += whine.beatSeconds[pitch];
          for (let tick = 0; tick < whine.beatSeconds[pitch] * TICKS_PER_SECOND; tick++)
            moveRings(boss);
        }
        visits.sort((a, b) => a.at - b.at);
        visits.slice(1).forEach((visit, index) => {
          const last = visits[index]!;
          // Seven flies 700 units in a second. Half of the gap is left as room.
          expect(Math.abs(visit.x - last.x)).toBeLessThan((visit.at - last.at) * 700 + 60);
        });
        expect(new Set(visits.map(({ x }) => x)).size).toBeGreaterThan(1);
      }
    }
  });
});
