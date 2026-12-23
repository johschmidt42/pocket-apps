import { describe, expect, test } from "vitest";
import { CRAB_SPIDER } from "../content/hunters.ts";
import {
  catchInPetal,
  curlOf,
  isBare,
  isOnPetal,
  lineOfCrabSpider,
  rearOf,
  wholePetal,
} from "./crabspiders.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import type { CrabPetal, CrabSpider } from "./state-hunters.ts";
import { createState, type GameState } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const { leap, petal: PETAL, exposed } = CRAB_SPIDER;

const crabsOf = (state: GameState): CrabSpider[] =>
  state.enemies.filter((enemy): enemy is CrabSpider => enemy.kind === "crabspider");
const petalsOf = (state: GameState): CrabPetal[] => state.attacks.crabspider.petals;

/** A wave of crab spiders with a Seven that nothing hurts. No leap comes unless the test wants it. */
function game(many = 1, { leaps = false } = {}): GameState {
  const state = createState(1, { crabspiders: { count: many, top: 330 } });
  state.player.immortal = true;
  if (!leaps) state.attacks.crabspider.gapTicks = Infinity;
  return state;
}

/** The first spider sits on its petal, in the field. */
function riding(many = 1, options = {}): { state: GameState; crab: CrabSpider } {
  const state = game(many, options);
  const [crab] = crabsOf(state);
  runUntil(state, () => crab!.state === "riding" && crab!.y < 340, 12);
  return { state, crab: crab! };
}

const curl = (state: GameState, crab: CrabSpider): SimEvent[] => {
  const events: SimEvent[] = [];
  const petal = wholePetal(state, crab.petal)!;
  catchInPetal(state, { x: petal.x, y: petal.y, radius: 6, damage: 1000 }, events);
  return events;
};

describe("the petals", () => {
  test("carry each spider down in its color, and empty ones drift between them", () => {
    const { state, crab } = riding(4);
    const own = wholePetal(state, crab.petal)!;
    expect(own.tint).toBe(crab.tint);
    expect({ x: crab.x, y: crab.y }).toEqual({ x: own.x, y: own.y });
    runFor(state, 3);
    const taken = crabsOf(state).map(({ petal }) => petal);
    expect(petalsOf(state).filter(({ id }) => !taken.includes(id)).length).toBeGreaterThanOrEqual(
      2,
    );
    const y = own.y;
    runFor(state, 1);
    expect(own.y).toBeLessThan(y);
  });

  test("have the form of a leaf: long to the tip, narrow to the side", () => {
    const petal = { ...petalsOf(riding().state)[0]!, x: 0, y: 0, turn: 0 };
    expect(isOnPetal(petal, { x: PETAL.long * 0.85, y: 0, radius: 4 })).toBe(true);
    expect(isOnPetal(petal, { x: 0, y: PETAL.long * 0.85, radius: 4 })).toBe(false);
    expect(isOnPetal({ ...petal, turn: Math.PI / 2 }, { x: 0, y: 70, radius: 4 })).toBe(true);
  });

  test("stop the stones, and curl after enough damage", () => {
    const { state, crab } = riding();
    const petal = wholePetal(state, crab.petal)!;
    const events: SimEvent[] = [];
    const stone = { x: petal.x, y: petal.y, radius: 6, damage: PETAL.hitPoints - 1 };
    expect(catchInPetal(state, { ...stone, x: petal.x + 400 }, events)).toBe(false);
    expect(catchInPetal(state, stone, events)).toBe(true);
    expect(curlOf(petal)).toBe(0);
    expect(catchInPetal(state, stone, events)).toBe(true);
    expect(events.map(({ type }) => type)).toEqual(["petal-hit", "petal-curl"]);
    // A curled petal stops nothing, and it is gone soon.
    expect(catchInPetal(state, stone, events)).toBe(false);
    runFor(state, PETAL.curlSeconds / 2);
    expect(curlOf(petal)).toBeCloseTo(0.5, 1);
    runFor(state, PETAL.curlSeconds);
    expect(petalsOf(state)).not.toContain(petal);
  });

  test("the last ones curl when no spider lives", () => {
    const { state } = riding();
    expect(petalsOf(state).length).toBeGreaterThan(0);
    state.enemies = [];
    simOf("crabspider").startAttacks!(state, [], { count: 1, top: 330 }, []);
    expect(petalsOf(state).every(({ curlTicks }) => curlTicks !== null)).toBe(true);
  });
});

describe("the leap", () => {
  test("comes from the spider whose lane Seven is in: a warning, then a leap past his place, and back", () => {
    const { state, crab } = riding();
    state.player.x = crab.x + 40;
    crab.restTicks = 0;
    state.attacks.crabspider.gapTicks = 1;
    const warned = runUntil(state, () => crab.state === "rearing", 1);
    expect(warned.some(({ type }) => type === "crabspider-rear")).toBe(true);
    expect(rearOf(crab)).toBeLessThan(0.1);
    // Its aim still follows him: no line yet. Then it is fixed.
    expect(lineOfCrabSpider(crab)).toBeNull();
    runFor(state, leap.warnSeconds * leap.aimPart + 0.02);
    const line = lineOfCrabSpider(crab)!;
    expect(line.aimY).toBeLessThan(0);
    state.player.x -= 300;
    const { goalX } = crab;
    runUntil(state, () => crab.state === "leaping", 1);
    expect(lineOfCrabSpider(crab)).not.toBeNull();
    runUntil(state, () => crab.state === "snapping", 1);
    expect(crab.goalX).toBe(goalX);
    expect(crab.x).toBeCloseTo(goalX);
    expect(crab.y).toBeLessThan(state.player.y);
    expect(rearOf(crab)).toBe(0);
    runUntil(state, () => crab.state === "reeling", 1);
    runUntil(state, () => crab.state === "riding", 2);
    expect(crab.restTicks).toBeGreaterThan(0);
    expect(wholePetal(state, crab.petal)).toBeDefined();
  });

  test("waits while Seven is far from all lanes, but not for long", () => {
    const { state, crab } = riding();
    state.player.x = crab.x > 0 ? -700 : 700;
    crab.restTicks = 0;
    state.attacks.crabspider.gapTicks = 1;
    runFor(state, 0.8);
    expect(crab.state).toBe("riding");
    runUntil(state, () => crab.state === "rearing", leap.impatientSeconds);
  });

  test("the bite costs a spot", () => {
    const state = createState(1, { crabspiders: { count: 6, top: 330 } });
    const { spots } = state.player;
    runUntil(state, () => state.player.spots < spots, 20);
    expect(state.over).toBeNull();
  });
});

describe("a spider without its petal", () => {
  test("hangs in the open, gets white, takes more damage and does not bite", () => {
    const { state, crab } = riding();
    const sim = simOf("crabspider");
    expect(isBare(crab)).toBe(false);
    expect(sim.damage!(crab, "stone", 10)).toBe(10);
    curl(state, crab);
    const events = runFor(state, 0.5);
    expect(events.some(({ type }) => type === "crabspider-exposed")).toBe(true);
    expect(crab.state).toBe("exposed");
    expect(crab.pale).toBe(1);
    expect(isBare(crab)).toBe(true);
    expect(sim.harmless!(crab)).toBe(true);
    expect(sim.damage!(crab, "stone", 10)).toBe(10 * exposed.damage);
  });

  test("climbs out, and comes back on a new petal", () => {
    const { state, crab } = riding();
    curl(state, crab);
    runUntil(state, () => crab.state === "climbing", exposed.seconds + 0.5);
    expect(isBare(crab)).toBe(true);
    runUntil(state, () => crab.state === "waiting", 2);
    expect(crab.y).toBeGreaterThan(FIELD.height / 2);
    runUntil(state, () => crab.state === "riding", 2);
    expect(wholePetal(state, crab.petal)?.tint).toBe(crab.tint);
  });

  test("hangs too when the petal curls during its leap, or on its way back", () => {
    for (const during of ["snapping", "reeling"] as const) {
      const { state, crab } = riding();
      state.player.x = crab.x;
      crab.restTicks = 0;
      state.attacks.crabspider.gapTicks = 1;
      state.attacks.crabspider.emptyTicks = Infinity;
      runUntil(state, () => crab.state === during, 4);
      curl(state, crab);
      runUntil(state, () => crab.state === "exposed", 1);
      expect(crab.petal).toBeNull();
    }
  });
});

describe("a petal that is too low", () => {
  test("the spider climbs to another one high in the field", () => {
    const { state, crab } = riding();
    runUntil(state, () => petalsOf(state).some(({ id, y }) => id !== crab.petal && y < 400), 12);
    const old = crab.petal;
    wholePetal(state, old)!.y = CRAB_SPIDER.lowest - 5;
    runUntil(state, () => crab.state === "reeling", 1);
    expect(crab.petal).not.toBe(old);
    expect(wholePetal(state, crab.petal)?.tint).toBe(crab.tint);
  });

  test("with no other petal, it climbs out of the field", () => {
    const { state, crab } = riding();
    state.attacks.crabspider.petals = [wholePetal(state, crab.petal)!];
    state.attacks.crabspider.emptyTicks = ticksOf(9);
    petalsOf(state)[0]!.y = CRAB_SPIDER.lowest - 5;
    runUntil(state, () => crab.state === "climbing", 1);
    expect(crab.petal).toBeNull();
  });
});
