import { describe, expect, test } from "vitest";
import { MOUSETRAPS, MOUSETRAPS_POLLEN } from "../content/mousetraps.ts";
import type { SimEvent } from "./events.ts";
import { createState, type GameState } from "./state.ts";
import { linkChain, tickChain, trapFloorOf, trapPart, wayOfStretch } from "./trap-chain.ts";
import { countOf, laidTraps, runTraps, stillStretch, trapGame } from "./trap-testing.ts";

const { every, great, lured } = MOUSETRAPS.pollen;

/** So many links of the chain at one time. */
function links(state: GameState, count: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let link = 0; link < count; link++) linkChain(state, { x: 0, y: 0 }, true, events);
  return events;
}

describe("the chain of the mousetraps", () => {
  test("only Seven starts one, and everything makes it longer", () => {
    const state = laidTraps([".."]);
    const { cricket: floor } = state.attacks;
    linkChain(state, { x: 0, y: 0 }, false, []);
    expect(floor.chain).toBeNull();
    linkChain(state, { x: 0, y: 0 }, true, []);
    linkChain(state, { x: 0, y: 0 }, false, []);
    expect(floor).toMatchObject({ chain: { length: 2 }, longest: 2 });
  });

  test("ends when nothing happens for a moment. The next one has a new number", () => {
    const state = laidTraps([".."]);
    const { cricket: floor } = state.attacks;
    links(state, 3);
    const first = floor.chain?.id ?? 0;
    for (let tick = 0; tick < MOUSETRAPS.chain.seconds * 120; tick++) tickChain(state);
    expect(floor.chain).toBeNull();
    links(state, 1);
    expect(floor.chain?.id).toBe(first + 1);
    expect(floor.longest).toBe(3);
  });

  test("each second link gives a grain, and a great chain gives more, with its words once", () => {
    const state = laidTraps([".."]);
    state.attacks.cricket.phase = "end";
    const { cricket: floor } = state.attacks;
    links(state, every * 2);
    expect(state.dropped).toBe(2);
    const events = links(state, MOUSETRAPS.chain.great - every * 2);
    expect(countOf(events, "trap-great")).toBe(1);
    expect(floor.wordTicks).toBeGreaterThan(0);
    expect(state.dropped).toBe(Math.floor((MOUSETRAPS.chain.great - 1) / every) + great);
    floor.wordTicks = 0;
    expect(countOf(links(state, MOUSETRAPS.chain.great), "trap-great")).toBe(1);
    expect(floor.wordTicks).toBe(0);
  });

  test("the pollen opens with the way of the level, and the giant trap keeps its part", () => {
    const state = laidTraps([".."]);
    links(state, 300);
    const early = state.dropped;
    expect(early).toBeGreaterThan(0);
    expect(early).toBeLessThanOrEqual((MOUSETRAPS_POLLEN - lured) * MOUSETRAPS.pollen.early);
    state.attacks.cricket.travelled = 1e6;
    links(state, 900);
    expect(state.dropped).toBeGreaterThan(early);
    expect(state.dropped).toBeLessThanOrEqual(MOUSETRAPS_POLLEN - lured);
  });
});

describe("the way of the level", () => {
  test("grows with the floor, then with the strokes of the finale, and is full at the end", () => {
    const paw = { follow: 5, lock: 5, turn: 0 };
    const state = trapGame([stillStretch(["s8"], { speed: 200 })], { paws: [paw, paw] });
    runTraps(state, 0.3);
    const start = trapPart(state);
    runTraps(state, 0.3);
    expect(trapPart(state)).toBeGreaterThan(start);
    const { cricket: floor } = state.attacks;
    Object.assign(floor, { phase: "finale", strokes: 1 });
    const one = trapPart(state);
    floor.strokes = 2;
    expect(trapPart(state)).toBeGreaterThan(one);
    expect(trapPart(state)).toBeLessThan(1);
    floor.phase = "end";
    expect(trapPart(state)).toBe(1);
    expect(wayOfStretch(stillStretch([]))).toBe(MOUSETRAPS.grid.high);
  });

  test("is not there in other levels", () => {
    const state = createState(1);
    expect(trapFloorOf(state)).toBeNull();
    expect(trapPart(state)).toBe(0);
  });
});
