import { describe, expect, test } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { MOUSETRAPS, tableOf } from "../content/mousetraps.ts";
import { lessonHint } from "./lesson.ts";
import { areTrapsThere, trapHint } from "./mousetraps.ts";
import { createState } from "./state.ts";
import { linkChain } from "./trap-chain.ts";
import {
  countOf,
  cricketGroup,
  cricketsOf,
  laidTraps,
  pawStart,
  runTraps,
  stillStretch,
  trapAt,
  trapGame,
} from "./trap-testing.ts";
import { throwBait } from "./traps.ts";

const STROKE = { follow: 0.9, lock: 0.3, turn: 0 };
/** A floor of one row that is over in about two seconds. */
const SHORT = stillStretch([], { speed: 170 });

describe("the floor with the mousetraps", () => {
  test("is not there in other levels", () => {
    const state = createState(1);
    expect(areTrapsThere(state)).toBe(false);
    expect(trapHint(state)).toBeNull();
  });

  test("runs under Seven and brings the rows with their traps, jars and crickets", () => {
    const rows = tableOf("s8 .. .. .. s8", ".. .. .. .. ..", ".. .. c6 jj ..");
    const state = trapGame([stillStretch([], { speed: 200, rows })]);
    runTraps(state, 0.5);
    const { cricket: floor } = state.attacks;
    // The last line of the table comes first.
    expect([floor.jars.length, cricketsOf(state).length, floor.traps.length]).toEqual([1, 2, 0]);
    const y = floor.jars[0]?.y ?? 0;
    runTraps(state, 1.6);
    expect(floor.traps).toHaveLength(2);
    expect(floor.jars[0]?.y).toBeLessThan(y - 200);
    // Its two crickets stand one behind the other.
    const [one, other] = cricketsOf(state);
    expect(Math.abs((one?.x ?? 0) - (other?.x ?? 0))).toBeGreaterThan(30);
  });

  test("the next stretch comes after the last row of the one before, and its traps fall", () => {
    const state = trapGame([SHORT, stillStretch(["s8"], { crickets: [cricketGroup()] })]);
    runTraps(state, 0.5);
    expect(state.attacks.cricket.stretch).toBe(0);
    runTraps(state, 1.2);
    expect(state.attacks.cricket).toMatchObject({ stretch: 1, traps: [{ phase: "lying" }] });
    expect(cricketsOf(state)).toHaveLength(1);
  });

  test("the first stroke of the paw goes to the most traps", () => {
    const paws = [pawStart({ at: 1.4, aim: "traps" })];
    const aimOf = (falls: string[]) => {
      const state = laidTraps(falls, { paws });
      runTraps(state, 0.1);
      return state.attacks.cricket.paws[0]?.aim;
    };
    expect(aimOf(["s8 .. .. .. .. s8 s8 s8"])).toMatchObject({ x: 320 });
    expect(aimOf([".."])).toEqual({ x: 0, y: 120 });
  });

  test("has its wave, and its lamps go with the floor", () => {
    const state = createState(1, waveOfHazard("mousetraps"));
    runTraps(state, 0.5);
    const before = state.lamps[0]?.y ?? 0;
    runTraps(state, 0.5);
    expect(state.lamps[0]?.y).toBeLessThan(before - 30);
  });
});

describe("the hints", () => {
  test("the start, a great chain, the first paw and the giant trap have one", () => {
    const state = trapGame([SHORT, stillStretch([], { paws: [pawStart({ at: 60 })] })], {
      paws: [STROKE],
    });
    runTraps(state, 0.2);
    expect(lessonHint(state)).toBe("mousetraps");
    for (let link = 0; link < MOUSETRAPS.chain.great; link++)
      linkChain(state, { x: 0, y: 0 }, true, []);
    expect(trapHint(state)).toBe("greatchain");
    runTraps(state, MOUSETRAPS.wordSeconds);
    expect(trapHint(state)).toBe("paw");
    runTraps(state, MOUSETRAPS.hintSeconds);
    expect(trapHint(state)).toBeNull();
    state.attacks.cricket.phase = "finale";
    expect(trapHint(state)).toBeNull();
    state.attacks.cricket.traps = [{ ...trapLike(), kind: "giant" }];
    expect(trapHint(state)).toBe("gianttrap");
    state.attacks.cricket.phase = "end";
    expect(trapHint(state)).toBeNull();
  });
  const trapLike = () => trapAt(laidTraps(["s8"]));
});

describe("the finale", () => {
  const strokes = [STROKE, STROKE, STROKE, STROKE];
  const finale = { falls: [tableOf("s8"), tableOf(".. .. .. .. .. .. .. .. s7")], paws: strokes };

  test("the floor stands still, the paw comes, and then the giant trap falls", () => {
    const state = trapGame([SHORT], finale);
    Object.assign(state.player, { x: 600, y: -300 });
    let events = runTraps(state, 2);
    expect(state.attacks.cricket).toMatchObject({ phase: "finale", traps: [{ kind: "single" }] });
    while (countOf(events, "giant-lands") === 0) events = [...events, ...runTraps(state, 0.1)];
    expect(state.attacks.cricket.speed).toBe(0);
    expect(countOf(events, "paw-slam")).toBe(MOUSETRAPS.giant.after);
  });

  /** The finale of a Seven who waits at this place. Returns the pollen of the giant trap. */
  const end = (x: number, y: number) => {
    const state = trapGame([SHORT], finale);
    Object.assign(state.player, { x, y, safeTicks: 9999 });
    const events = [];
    while (state.attacks.cricket.phase !== "end") events.push(...runTraps(state, 0.05));
    return { state, events };
  };

  test("the last time, the mouse wants the cheese: also an idle player gets to the end", () => {
    const { state, events } = end(600, -300);
    expect(events).toContainEqual(expect.objectContaining({ type: "paw-caught", lured: false }));
    expect(state.dropped).toBe(MOUSETRAPS.pollen.cheese);
    expect(areTrapsThere(state)).toBe(true);
    runTraps(state, MOUSETRAPS.endSeconds + 2);
    expect(areTrapsThere(state)).toBe(false);
    expect(state.over).toBe("won");
  });

  test("a Seven who leads the paw onto the giant trap gets much more pollen", () => {
    const { state, events } = end(0, 60);
    expect(events).toContainEqual(expect.objectContaining({ type: "paw-caught", lured: true }));
    expect(state.dropped).toBeGreaterThanOrEqual(MOUSETRAPS.pollen.lured);
  });

  test("the wave of the giant trap sets off all that is left, and nothing hurts Seven", () => {
    const { state } = end(0, 60);
    const { spots, x, y } = state.player;
    state.drops = [];
    throwBait(state, { x, y: y + 100 }, { x: 0, y: -1 }, "cheese");
    const events = runTraps(state, 1);
    expect(countOf(events, "trap-snap")).toBeGreaterThan(0);
    expect(countOf(events, "bait-breaks")).toBeGreaterThan(0);
    expect(state.player.spots).toBe(spots);
    expect(state.attacks.cricket.traps.every(({ phase }) => phase !== "lying")).toBe(true);
  });
});
