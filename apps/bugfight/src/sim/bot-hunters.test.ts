import { describe, expect, test } from "vitest";
import { WAVES } from "../content/waves.ts";
import { isSinging, throughSongs } from "./bot-hunters.ts";
import { offGapOf, openGapRing, type GapRing } from "./song-rings.ts";
import { createState, type GameState } from "./state.ts";

const DOWN = -Math.PI / 2;

function game(rings: GapRing[]): GameState {
  const state = createState(1, WAVES.cicadas);
  state.player.x = 0;
  state.player.y = -140;
  state.attacks.cicada.rings = rings;
  return state;
}

const ring = (change: Partial<GapRing> = {}): GapRing => ({
  ...openGapRing({
    ...{ id: 1, singer: 1, x: 0, y: 300, radius: 200, speed: 265, reach: 880 },
    ...{ gap: DOWN + 0.6, gapHalf: 0.32, half: 7 },
  }),
  ...change,
});

describe("the bot and the songs of the cicadas", () => {
  test("has nothing to do without a ring, in a gap, and with a ring that passed", () => {
    const here = { x: 0, y: -140 };
    expect(throughSongs(game([]), here, 700)).toBeUndefined();
    expect(throughSongs(game([ring({ gap: DOWN })]), here, 700)).toBeUndefined();
    expect(throughSongs(game([ring({ radius: 520 })]), here, 700)).toBeUndefined();
    expect(throughSongs(game([ring({ radius: 60, speed: 100 })]), here, 700)).toBeUndefined();
  });

  test("flies into the gap of the ring that comes", () => {
    const one = ring({ radius: 280 });
    const goal = throughSongs(game([one]), { x: 0, y: -140 }, 700)!;
    expect(goal.x).toBeGreaterThan(100);
    // It is on its way into the gap: nearer to its middle than before.
    expect(Math.abs(offGapOf(one, goal))).toBeLessThan(0.5);
  });

  test("shoots a cicada first whose song swells or sounds", () => {
    const [cicada] = game([]).enemies;
    expect(isSinging({ ...cicada!, state: "swelling" } as never)).toBe(true);
    expect(isSinging({ ...cicada!, state: "singing" } as never)).toBe(true);
    expect(isSinging({ ...cicada!, state: "sitting" } as never)).toBe(false);
    expect(isSinging(createState(1, WAVES.mosquitoes).enemies[0]!)).toBe(false);
  });
});
