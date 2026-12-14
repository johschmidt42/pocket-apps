import { describe, expect, test } from "vitest";
import { MOUSETRAPS } from "../content/mousetraps.ts";
import type { SimEvent } from "./events.ts";
import { createState, type Drop } from "./state.ts";
import { countOf, laidTraps, runTraps, shootTrap, trapAt } from "./trap-testing.ts";
import { biteOf, trapHits, trapsHurt } from "./trap-hits.ts";
import { addTrap } from "./traps.ts";

const bait = (more: Partial<Drop>): Drop => ({
  ...{ x: 0, y: 0, prevX: 0, prevY: 0, speedX: 0, speedY: 700, radius: 15, look: "cheese" },
  ...{ bounces: 1, ...more },
});

describe("the stones and the mousetraps", () => {
  test("one stone sets off a whole row: each bait flies to the next trap", () => {
    const state = laidTraps([".. s6 s6 s6 s6 s6"]);
    shootTrap(state, trapAt(state));
    const events = runTraps(state, 1.5);
    expect(countOf(events, "trap-snap")).toBe(5);
    expect(events.flatMap((event) => (event.type === "trap-chain" ? [event.number] : []))).toEqual([
      2, 3, 4, 5,
    ]);
  });

  test("a stone pushes a trap in the air on", () => {
    const state = laidTraps([".. .. .. .. ..", ".. .. .. .. .."]);
    const trap = addTrap(state, { kind: "single", toward: 6, awake: false }, { x: 0, y: 0 }, null);
    Object.assign(trap, { phase: "flying", speedX: 0, speedY: 300 });
    shootTrap(state, trap);
    const events = runTraps(state, 0.1);
    expect(countOf(events, "trap-push")).toBe(1);
    expect(trap.speedY).toBeGreaterThan(330);
    expect(state.seeds).toEqual([]);
  });

  test("the giant trap and a jar only clink", () => {
    const state = laidTraps([".. .. .. .. ..", ".. .. .. .. .."]);
    const giant = addTrap(
      state,
      { kind: "giant", toward: 8, awake: false },
      { x: 0, y: 100 },
      null,
    );
    state.attacks.cricket.jars = [{ id: 900, x: 400, y: 100, prevX: 400, prevY: 100 }];
    shootTrap(state, { x: 0, y: 80 });
    shootTrap(state, { x: 400, y: 100 });
    const events = runTraps(state, 0.2);
    expect(countOf(events, "jar-clink")).toBe(2);
    expect(giant.phase).toBe("lying");
    expect(state.seeds).toEqual([]);
  });

  test("a trap over the edge of the field is safe", () => {
    const state = laidTraps([".."]);
    const trap = addTrap(
      state,
      { kind: "single", toward: 8, awake: false },
      { x: 0, y: 470 },
      null,
    );
    shootTrap(state, trap);
    expect(countOf(runTraps(state, 0.15), "trap-snap")).toBe(0);
  });

  test("a stone breaks a bait that comes down. One that flies up flies on", () => {
    const state = laidTraps([".."]);
    state.drops = [bait({ speedY: -400 }), bait({ x: 300, prevX: 300 })];
    shootTrap(state, { x: 0, y: 0 });
    shootTrap(state, { x: 300, y: 30 });
    const events = runTraps(state, 0.1);
    expect(countOf(events, "bait-breaks")).toBe(1);
    expect(state.drops).toHaveLength(1);
  });

  test("a burst throws the traps in its reach away, and the beam takes the nearest one on its line", () => {
    const state = laidTraps([".. s8 s8 .. .. s8", ".. .. .. .. .. .."]);
    const [first, , last] = [trapAt(state), trapAt(state, 1), trapAt(state, 2)];
    const events: SimEvent[] = [];
    const at = { x: first.x + 80, y: first.y };
    state.specialBursts = [{ kind: "rocket", ...at, size: 1, power: 1 }];
    trapHits(state, events);
    expect(state.attacks.cricket.traps.map(({ phase }) => phase)).toEqual([
      ...["snapped", "snapped", "lying"],
    ]);
    expect(first.speedX).toBeLessThan(0);
    state.specialBursts = [];
    const over = addTrap(state, { ...last, kind: "single" }, { x: last.x, y: last.y + 90 }, null);
    state.beam = { x: last.x, fromY: -300, toY: 450 } as never;
    trapHits(state, events);
    expect([last.phase, over.phase]).toEqual(["snapped", "lying"]);
    state.beam = { x: -20, fromY: -300, toY: 450 } as never;
    trapHits(state, events);
    expect(over.phase).toBe("lying");
  });
});

describe("the baits", () => {
  test("a jar throws one back, until it breaks", () => {
    const state = laidTraps([".."]);
    state.attacks.cricket.jars = [{ id: 900, x: 0, y: 130, prevX: 0, prevY: 130 }];
    state.drops = [bait({})];
    const events = runTraps(state, 0.2);
    expect(countOf(events, "jar-clink")).toBe(1);
    expect(state.drops[0]).toMatchObject({ bounces: 0 });
    expect(state.drops[0]?.speedY).toBeLessThan(0);
    state.drops = [bait({ bounces: 0 })];
    runTraps(state, 0.2);
    expect(state.drops).toEqual([]);
  });

  test("a bait hurts Seven", () => {
    const state = laidTraps([".."]);
    const { x, y, spots } = state.player;
    state.drops = [bait({ x, y: y + 60, prevX: x, prevY: y + 60, speedY: -470 })];
    runTraps(state, 0.3);
    expect(state.player.spots).toBe(spots - 1);
  });

  test("the drops of other levels fly through the traps", () => {
    const state = laidTraps([".. .. .. .. s8"]);
    const drop = bait({ y: 250, prevY: 250 });
    delete drop.bounces;
    state.drops = [drop];
    expect(countOf(runTraps(state, 0.2), "trap-snap")).toBe(0);
  });
});

describe("Seven and the traps", () => {
  const under = (seconds: number) => {
    const state = laidTraps([".."]);
    const { x, y, spots } = state.player;
    const trap = addTrap(
      state,
      { kind: "single", toward: 8, awake: false },
      { x: x + 20, y },
      null,
    );
    const events = runTraps(state, seconds);
    return { state, spots, trap, events };
  };

  test("a trap under him clicks, and it bites him if he stays", () => {
    const { state, spots, events } = under(0.1);
    expect(countOf(events, "trap-clicks")).toBe(1);
    expect(state.player.spots).toBe(spots);
    const later = runTraps(state, MOUSETRAPS.clickSeconds);
    expect(countOf(later, "trap-snap")).toBe(1);
    expect(state.player.spots).toBe(spots - 1);
  });

  test("it snaps behind him if he flies on", () => {
    const { state, spots, events } = under(0.1);
    expect(countOf(events, "trap-snap")).toBe(0);
    state.player.x += 200;
    expect(countOf(runTraps(state, MOUSETRAPS.clickSeconds), "trap-snap")).toBe(1);
    expect(state.player.spots).toBe(spots);
  });

  test("one that hops on him bites at once, and the giant one does not feel him", () => {
    const state = laidTraps([".."]);
    const { x, y, spots } = state.player;
    addTrap(state, { kind: "giant", toward: 8, awake: false }, { x, y }, null);
    runTraps(state, 0.5);
    expect(state.player.spots).toBe(spots);
    const trap = addTrap(state, { kind: "single", toward: 8, awake: true }, { x, y }, null);
    Object.assign(trap, { phase: "hopping" });
    runTraps(state, 0.05);
    expect(state.player.spots).toBe(spots - 1);
    expect(biteOf({ kind: "rat" })).toBeGreaterThan(biteOf({ kind: "single" }));
  });

  test("nothing bites in other levels", () => {
    const state = createState(1);
    trapHits(state, []);
    expect(trapsHurt(state)).toBe(false);
  });
});
