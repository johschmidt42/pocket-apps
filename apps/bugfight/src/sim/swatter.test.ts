import { describe, expect, test } from "vitest";
import {
  flyCount,
  SWATTER,
  SWATTER_POLLEN,
  type Swat,
  type SwatterGroup,
} from "../content/swatter.ts";
import { fightSwatter } from "./bot-swatter.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { createState, type GameState, type LazyFly } from "./state.ts";
import { step } from "./step.ts";
import {
  fullestFood,
  inField,
  isSwatterComing,
  onHead,
  swatHole,
  swatsOf,
  swatterLength,
  swatterPart,
  underSwat,
} from "./swatter.ts";
import { runUntil } from "./testing.ts";

const SLAM: Swat = {
  ...{ at: 0.1, tool: "red", move: "slam", aim: "seven" },
  ...{ follow: 1, lock: 0.5, turn: 0 },
};

/** A game with these strokes. Seven waits in the middle. */
function swatGame(group: Partial<SwatterGroup>): GameState {
  const state = createState(1, { swatter: { swats: [], flies: [], ...group } });
  state.round.budget = SWATTER_POLLEN;
  state.player.x = 0;
  state.player.y = 0;
  return state;
}
const run = (state: GameState, seconds: number) => {
  const end = state.tick + seconds * TICKS_PER_SECOND;
  return runUntil(state, () => state.tick >= end, seconds + 1);
};
const fliesOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is LazyFly => enemy.kind === "lazyfly");
/** The only stroke over the field. */
function swatOf(state: GameState) {
  const [now] = swatsOf(state);
  if (now === undefined) throw new Error("No swatter.");
  return now;
}

describe("the fly swatter", () => {
  test("comes in the order of the times, in a level of about a minute", () => {
    const times = SWATTER.swats.map(({ at }) => at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(swatterLength(SWATTER)).toBeGreaterThan(50);
    expect(swatterLength(SWATTER)).toBeLessThan(75);
    expect(SWATTER.swats.at(-1)?.move).toBe("last");
    expect(SWATTER.swats[0]?.aim).toBe("flies");
    expect(flyCount(SWATTER)).toBe(50);
  });

  test("follows Seven, stops, slams down and costs him a spot, and the next stroke leaves him alone", () => {
    const state = swatGame({ swats: [SLAM, { ...SLAM, at: 3 }] });
    expect(lessonHint(state)).toBe("swatter");
    const spots = state.player.spots;
    run(state, 1);
    expect(swatOf(state).phase).toBe("follow");
    run(state, 0.3);
    const marked = swatOf(state);
    expect(marked.phase).toBe("lock");
    const { x } = marked;
    state.player.x = x - 20;
    state.player.y = marked.y - 60;
    run(state, 0.2);
    // The shadow does not follow him any more.
    expect(swatOf(state).x).toBe(x);
    expect(state.player.spots).toBe(spots);
    const events = run(state, 0.4);
    expect(events.filter(({ type }) => type === "swat-slam")).toHaveLength(1);
    expect(state.player.spots).toBe(spots - 1);
    run(state, 1.5);
    expect(swatOf(state).swat.aim).toBe("flies");
    expect(swatterPart(state)).toBeGreaterThan(0.2);
  });

  test("does no harm in its round hole and beside it", () => {
    for (const place of ["hole", "beside"] as const) {
      const state = swatGame({ swats: [SLAM] });
      const spots = state.player.spots;
      run(state, 1.3);
      const now = swatOf(state);
      const hole = swatHole(now.swat) ?? { x: 0, y: 0 };
      const at = inField(now, place === "hole" ? hole : { x: 260, y: 0 });
      expect(underSwat(now, at, 10)).toBe(false);
      expect(onHead(now, at).x).toBeCloseTo(place === "hole" ? hole.x : 260);
      state.player.x = at.x;
      state.player.y = at.y;
      run(state, 1);
      expect(state.player.spots).toBe(spots);
      expect(isSwatterComing(state)).toBe(false);
    }
  });

  test("squashes the flies on the food: each further one gives more pollen", () => {
    const state = swatGame({
      swats: [{ ...SLAM, at: 8, aim: "flies" }],
      flies: [{ at: 0, food: 2, count: 4 }],
    });
    state.player.x = -700;
    run(state, 8);
    expect(fliesOf(state).some((fly) => fly.state === "sitting")).toBe(true);
    expect(fullestFood(state)).toEqual(SWATTER.food[2]);
    const events = run(state, 2);
    const squashed = events.filter(({ type }) => type === "fly-squashed");
    expect(squashed.length).toBeGreaterThanOrEqual(2);
    expect(state.dropped).toBeGreaterThan(squashed.length * SWATTER.pollen.squashed);
    expect(fliesOf(state)).toHaveLength(4 - squashed.length);
  });

  test("sweeps through the whole field: its hole helps nobody there", () => {
    const state = swatGame({ swats: [{ ...SLAM, move: "sweep", turn: -Math.PI / 2 }] });
    const spots = state.player.spots;
    const events = run(state, 3.2);
    expect(events.some(({ type }) => type === "swat-sweep")).toBe(true);
    expect(state.player.spots).toBe(spots - 1);
    expect(swatsOf(state)).toHaveLength(0);
  });

  test("hits with a newspaper too: a long bar with no hole", () => {
    const state = swatGame({ swats: [{ ...SLAM, tool: "paper", turn: Math.PI }] });
    run(state, 1.3);
    const now = swatOf(state);
    expect(swatHole(now.swat)).toBeNull();
    expect(underSwat(now, inField(now, { x: 0, y: -600 }), 10)).toBe(true);
    expect(underSwat(now, inField(now, { x: 90, y: 0 }), 10)).toBe(false);
  });

  test("breaks with the last stroke: the flies fly away, and the level is won", () => {
    const state = swatGame({
      swats: [{ ...SLAM, at: 2, move: "last" }],
      flies: [{ at: 0, food: 0, count: 3 }],
    });
    state.player.x = 700;
    const events = run(state, 4.2);
    expect(events.some(({ type }) => type === "swat-broken")).toBe(true);
    expect(fliesOf(state).every((fly) => fly.state === "leaving")).toBe(true);
    runUntil(state, () => state.over !== null, 12);
    expect(state.over).toBe("won");
  });

  test("is no danger to the bot: it leaves the shadow, or it goes into the hole", () => {
    const state = swatGame({ swats: [SLAM] });
    run(state, 1.3);
    expect(fightSwatter(state)).not.toBeUndefined();
    expect(fightSwatter(createState(1))).toBeUndefined();
  });

  test("is in no other level", () => {
    const state = createState(1);
    step(state, NO_INPUT);
    expect(swatsOf(state)).toEqual([]);
    expect(isSwatterComing(state)).toBe(false);
    expect(swatterPart(state)).toBe(0);
  });
});
