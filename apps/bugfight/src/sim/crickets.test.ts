import { describe, expect, test } from "vitest";
import { MOUSETRAPS } from "../content/mousetraps.ts";
import { addCricket, isCricketGone } from "./crickets.ts";
import { FIELD } from "./field.ts";
import {
  countOf,
  cricketGroup,
  cricketsOf,
  laidTraps,
  runTraps,
  shootTrap,
  trapAt,
} from "./trap-testing.ts";

describe("the crickets", () => {
  test("march in a line from a side or from the top, one behind the other", () => {
    const state = laidTraps([".."], {
      crickets: [
        cricketGroup({ from: "left", count: 3, march: 3 }),
        cricketGroup({ from: "right", count: 3, march: 3 }),
        cricketGroup({ from: "top", place: 100, count: 3, march: 3 }),
      ],
    });
    const aims = cricketsOf(state).map(({ aim }) => aim);
    expect(aims).toEqual([
      0,
      0,
      0,
      Math.PI,
      Math.PI,
      Math.PI,
      ...Array<number>(3).fill(-Math.PI / 2),
    ]);
    const before = cricketsOf(state).map(({ x, y }) => ({ x, y }));
    expect(countOf(runTraps(state, 0.6), "cricket-chirp")).toBe(0);
    const after = cricketsOf(state);
    expect(after[0]?.x).toBeGreaterThan(before[0]?.x ?? 0);
    expect(after[3]?.x).toBeLessThan(before[3]?.x ?? 0);
    expect(after[6]?.y).toBeLessThan(before[6]?.y ?? 0);
    expect(after[0]?.y).toBeCloseTo(before[0]?.y ?? 0);
  });

  test("a hungry one hops to a trap, nibbles and gets caught: no chain of Seven", () => {
    const state = laidTraps([".. s6 .. .. .. s6"]);
    state.nextId += state.nextId % 2;
    addCricket(state, { x: -600, y: 300 }, 0, 0);
    const events = runTraps(state, 2.2);
    expect(countOf(events, "cricket-nibbles")).toBe(1);
    expect(countOf(events, "cricket-caught")).toBe(1);
    expect(countOf(events, "trap-snap")).toBe(1);
    expect(countOf(events, "trap-chain")).toBe(0);
    expect(trapAt(state).caught).toBe(true);
    expect(cricketsOf(state)).toEqual([]);
  });

  test("two of them want two traps, and one whose trap snapped looks for the next one", () => {
    const state = laidTraps([".. s8 .. s8 .. .. .. .. s8"]);
    state.nextId += state.nextId % 2;
    addCricket(state, { x: -600, y: 300 }, 0, 0);
    state.nextId += 1;
    addCricket(state, { x: -640, y: 250 }, 0, 0);
    while (!cricketsOf(state).some((one) => one.state === "nibbling")) runTraps(state, 0.05);
    const wanted = cricketsOf(state).map(({ trap }) => trap);
    expect(new Set(wanted).size).toBe(2);
    for (const trap of state.attacks.cricket.traps.slice(0, 2)) trap.phase = "flying";
    runTraps(state, 0.5);
    expect(cricketsOf(state).map(({ trap }) => trap)).toContain(trapAt(state, 2).id);
  });

  test("the others hop at Seven in a curve, and past him out of the field", () => {
    const state = laidTraps([".."]);
    Object.assign(state.player, { x: 0, y: -200 });
    state.nextId += 1 - (state.nextId % 2);
    addCricket(state, { x: -300, y: 200 }, 0, 0);
    runTraps(state, 1);
    expect(cricketsOf(state)[0]?.aim).toBeLessThan(-0.5);
    runTraps(state, 6);
    expect(cricketsOf(state)).toEqual([]);
    const [one] = laidTraps([".."], { crickets: [cricketGroup()] }).enemies;
    if (one?.kind !== "cricket") throw new Error("No cricket.");
    const top = { ...one, x: 0, y: FIELD.height, aim: 1 };
    expect(isCricketGone(top)).toBe(true);
    expect(isCricketGone({ ...top, aim: -1 })).toBe(false);
    expect(isCricketGone({ ...top, x: -FIELD.width, y: 0, aim: 0 })).toBe(false);
    expect(isCricketGone({ ...top, x: FIELD.width, y: 0, aim: 0 })).toBe(true);
  });

  test("a bait bowls a whole line over, and each one is a link of the chain", () => {
    const state = laidTraps([".. .. s6"]);
    for (const x of [-200, -140, -80]) addCricket(state, { x, y: 312 }, 0, 9999);
    for (const cricket of cricketsOf(state)) cricket.stateTicks = -900;
    shootTrap(state, trapAt(state));
    const events = runTraps(state, 0.6);
    expect(countOf(events, "cricket-caught")).toBe(3);
    expect(state.attacks.cricket.longest).toBe(4);
  });

  test("a line turns where its first one turned", () => {
    const { gap, long, hop, rest } = MOUSETRAPS.cricket;
    const state = laidTraps([".."], { crickets: [cricketGroup({ count: 2, march: 2 })] });
    const [first, second] = cricketsOf(state);
    expect((second?.march ?? 0) - (first?.march ?? 0)).toBeCloseTo(
      (gap / long) * (hop + rest) * 120,
      -1,
    );
  });
});
