import { describe, expect, test } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import {
  CATTAIL,
  clegCount,
  STORM,
  STORM_POLLEN,
  type StormGroup,
  type StormStrike,
} from "../content/storm.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { createState, type Cattail, type Cleg, type GameState, type StormBolt } from "./state.ts";
import { step } from "./step.ts";
import {
  boltsOf,
  cattailUnder,
  isStormOn,
  litOf,
  onBolt,
  reachedOf,
  stormClouds,
  stormLength,
  stormPart,
  stormWind,
} from "./storm.ts";
import { weatherOf } from "./weather.ts";

const ROW = [-500, -250, 0, 250, 500].map((x) => ({ x, y: 100 }));
const STRIKE: StormStrike = {
  ...{ at: 1.5, step: 0.1, charge: 0.6, hold: 0.2 },
  way: { kind: "chain", from: "left", links: 4 },
};

function stormGame(group: Partial<StormGroup> = {}): GameState {
  const plants = [{ at: 0, until: 90, places: ROW }];
  const state = createState(1, {
    storm: { plants, strikes: [STRIKE], clegs: [], gusts: [], ...group },
  });
  state.round.budget = STORM_POLLEN;
  return state;
}
function run(
  state: GameState,
  seconds: number,
  input: (state: GameState) => Input = () => NO_INPUT,
): SimEvent[] {
  const events: SimEvent[] = [];
  const end = state.tick + Math.round(seconds * TICKS_PER_SECOND);
  while (state.tick < end) events.push(...step(state, input(state)));
  return events;
}
const typesOf = (events: SimEvent[]) => events.map(({ type }) => type);
const rodsOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is Cattail => enemy.kind === "cattail");
const clegsOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is Cleg => enemy.kind === "cleg");
/** The first lightning. */
function boltOf(state: GameState): StormBolt {
  const [bolt] = boltsOf(state);
  if (bolt === undefined) throw new Error("No lightning.");
  return bolt;
}
/** The places of the cattails on the way of the first lightning, from left to right on the x axis. */
const wayOf = (state: GameState) => boltOf(state).places.map(({ x }) => Math.round(x));
function putCleg(state: GameState, x: number, y: number): Cleg {
  const cleg: Cleg = {
    ...{ id: state.nextId, kind: "cleg", state: "crossing", hitPoints: 30 },
    ...{ x, y, prevX: x, prevY: y, stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ aimX: 0.001, aimY: 0, phase: 0 },
  };
  state.nextId += 1;
  state.enemies.push(cleg);
  return cleg;
}

describe("the level of the thunderstorm", () => {
  test("is about 65 seconds long, with its things in the order of their times", () => {
    expect(stormLength(STORM)).toBeGreaterThan(60);
    expect(stormLength(STORM)).toBeLessThan(80);
    for (const list of [STORM.plants, STORM.strikes, STORM.clegs, STORM.gusts]) {
      const times = list.map(({ at }) => at);
      expect(times).toEqual([...times].sort((a, b) => a - b));
    }
    expect(STORM.strikes.at(-1)?.way.kind).toBe("tree");
    expect(clegCount(STORM)).toBeLessThan(STORM_POLLEN);
    expect(waveOfHazard("storm").storm?.strikes).toBe(STORM.strikes);
  });

  test("shows its hint, and the clouds come", () => {
    const state = stormGame();
    expect(lessonHint(state)).toBe("storm");
    expect(stormPart(state)).toBe(0);
    const dark = stormClouds(state);
    run(state, 6.1);
    expect(stormClouds(state)).toBeGreaterThan(dark);
    expect(weatherOf(state).drizzle).toBe(stormClouds(state));
    expect(lessonHint(state)).toBeNull();
    const other = createState(1);
    expect([stormPart(other), isStormOn(other), stormClouds(other)]).toEqual([0, false, 0]);
    expect(boltsOf(other)).toHaveLength(0);
  });

  test("the cattails rise after rings, and go down at the end of their part", () => {
    const state = stormGame({ plants: [{ at: 0, until: 1.6, places: ROW }], strikes: [] });
    const types = typesOf(run(state, 0.2));
    expect(types).toContain("water-ring");
    expect(types).toContain("cattails-rise");
    expect(rodsOf(state).map(cattailUnder)).toEqual([1, 1, 1, 1, 1]);
    run(state, 1.3);
    expect(rodsOf(state).map(cattailUnder)).toEqual([0, 0, 0, 0, 0]);
    run(state, 0.5);
    expect(rodsOf(state)[0]?.state).toBe("sinking");
    run(state, 1);
    expect(rodsOf(state)).toHaveLength(0);
  });

  test("a ring comes up around Seven and closes", () => {
    const ring = { to: 0.5, seconds: 2 };
    const places = [0, 2, 4].map((turn) => ({ x: Math.cos(turn) * 300, y: Math.sin(turn) * 300 }));
    const state = stormGame({ plants: [{ at: 0, until: 90, places, ring }], strikes: [] });
    state.player.y = 0;
    const size = () => Math.max(...rodsOf(state).map(({ x, y }) => Math.hypot(x, y)));
    run(state, 1.3);
    expect(size()).toBeCloseTo(300, 0);
    run(state, 2.2);
    expect(size()).toBeCloseTo(150, 0);
  });
});

describe("a lightning", () => {
  test("lights up its cattails one after the other, then it hits its whole way", () => {
    const state = stormGame();
    run(state, 1.55);
    expect(wayOf(state)).toEqual([-500, -250, 0, 250, 500]);
    expect(litOf(boltOf(state))).toBe(1);
    const glows = run(state, 0.6).filter((event) => event.type === "cattail-glow");
    expect(glows.map(({ number }) => number)).toEqual([2, 3, 4, 5]);
    const types = typesOf(run(state, 0.4));
    expect(types).toContain("storm-strike");
    expect(reachedOf(boltOf(state))).toBe(5);
    expect(onBolt(boltOf(state), { x: 120, y: 110 }, 5)).toBe(true);
    expect(onBolt(boltOf(state), { x: 120, y: 200 }, 5)).toBe(false);
    run(state, 1);
    expect(boltsOf(state)).toHaveLength(0);
  });

  test("hurts Seven on its way, and not beside it", () => {
    const hits = (y: number) => {
      const state = stormGame();
      Object.assign(state.player, { x: 120, y });
      return typesOf(run(state, 3)).filter((type) => type === "player-hit").length;
    };
    expect(hits(100)).toBe(1);
    expect(hits(0)).toBe(0);
  });

  test("takes the clegs on its way, with more pollen for each one", () => {
    const state = stormGame();
    run(state, 2.4);
    putCleg(state, -100, 100);
    putCleg(state, 100, 100);
    putCleg(state, 100, -100);
    const zapped = run(state, 0.4).filter((event) => event.type === "cleg-zapped");
    expect(zapped.map(({ count }) => count)).toEqual([1, 2]);
    expect(state.dropped).toBe(STORM.pollen.first * 2 + 1);
    expect(clegsOf(state)).toHaveLength(1);
  });

  test("keeps grains for the clegs that still come", () => {
    const later = { at: 50, side: 1, y: 0, count: 9, way: "line" } as const;
    const state = stormGame({ clegs: [later] });
    state.round.budget = 10;
    run(state, 2.4);
    putCleg(state, 100, 100);
    run(state, 0.4);
    expect(state.dropped).toBe(1);
  });

  test("takes another way when a cattail breaks: the new lines show for a while", () => {
    const places = [...ROW, { x: 20, y: -120 }];
    const strike: StormStrike = { ...STRIKE, way: { kind: "chain", from: "left", links: 3 } };
    const state = stormGame({ plants: [{ at: 0, until: 90, places }], strikes: [strike] });
    run(state, 2.2);
    expect(wayOf(state)).toEqual([-500, -250, 0, 20]);
    state.enemies = state.enemies.filter(({ x, y }) => x !== 0 || y !== 100);
    run(state, 0.05);
    expect(wayOf(state)).toEqual([-500, -250]);
    // The next one is too far away: 295 units is the way of no lightning... but here it is 345.
    expect(boltOf(state).phase).toBe("glow");
  });

  test("ends where no cattail is near enough, and starts again if its first one breaks", () => {
    const state = stormGame();
    run(state, 1.7);
    state.enemies = state.enemies.filter(({ x }) => x !== -500);
    run(state, 0.05);
    expect(wayOf(state)).toEqual([-250, 0, 250, 500]);
    expect(boltOf(state).left).toBeGreaterThan((STORM.again - 0.1) * TICKS_PER_SECOND);
    state.enemies = [];
    const types = typesOf(run(state, 2));
    expect(types).not.toContain("storm-strike");
  });

  test("looks for Seven, or keeps away from him", () => {
    const places = [...ROW, ...ROW.map(({ x }) => ({ x, y: -250 }))];
    const rowOf = (from: "seven" | "away") => {
      const way = { kind: "chain", from, links: 3 } as const;
      const strikes = [{ ...STRIKE, way }];
      const state = stormGame({ plants: [{ at: 0, until: 90, places }], strikes });
      run(state, 1.6);
      return boltOf(state).places.map(({ y }) => y);
    };
    expect(rowOf("seven")).toEqual([-250, -250, -250, -250]);
    expect(rowOf("away")).toEqual([100, 100, 100, 100]);
  });

  test("along fixed seats, it leaves out a broken cattail and a gap that is too wide", () => {
    const way = { kind: "seats", seats: [0, 1, 2, 3, 4] } as const;
    const state = stormGame({ strikes: [{ ...STRIKE, way }] });
    run(state, 1.6);
    state.enemies = state.enemies.filter(({ x }) => x !== 0);
    run(state, 0.1);
    expect(wayOf(state)).toEqual([-500, -250, 250, 500]);
    expect(boltOf(state).links).toEqual([
      { from: 0, to: 1 },
      { from: 2, to: 3 },
    ]);
  });

  test("the finale runs out from the middle and burns all cattails, then the sun comes", () => {
    const strikes = [{ ...STRIKE, way: { kind: "tree" }, hold: 0.6 } as const];
    const state = stormGame({ strikes });
    const cleg = putCleg(state, 0, 400);
    run(state, 2.5);
    expect(wayOf(state)[0]).toBe(0);
    const before = run(state, 0.05);
    expect(before).toContainEqual(expect.objectContaining({ type: "storm-strike", finale: true }));
    expect(reachedOf(boltOf(state))).toBeLessThan(5);
    run(state, 0.5);
    expect(rodsOf(state)).toHaveLength(0);
    expect(cleg.state).toBe("fleeing");
    expect(isStormOn(state)).toBe(true);
    run(state, STORM.endSeconds + 0.5);
    expect(stormClouds(state)).toBe(0);
    expect(state.over).toBe("won");
  });
});

describe("the clegs, the gusts and the cattails", () => {
  test("clegs cross the field in a line or hunt Seven", () => {
    const clegs = [
      { at: 0, side: -1, y: 200, count: 2, way: "line" },
      { at: 0, side: 1, y: 200, count: 2, way: "hunt" },
    ] as const;
    const state = stormGame({ clegs, strikes: [{ ...STRIKE, at: 60 }] });
    run(state, 2);
    const [line, , hunter] = clegsOf(state);
    expect(line?.y).toBeGreaterThan(170);
    expect(hunter?.y).toBeLessThan(100);
    expect(typesOf(run(state, 3))).toContain("player-hit");
    run(state, 7);
    // Those that crossed the field are gone.
    expect(clegsOf(state).every((cleg) => cleg.state === "hunting")).toBe(true);
  });

  test("a shot cleg gives a grain, and some volleys break a cattail", () => {
    const state = stormGame({ strikes: [{ ...STRIKE, at: 60 }] });
    Object.assign(state.player, { weapon: "seeds", primary: "seeds", level: 5 });
    run(state, 1.4);
    putCleg(state, 0, -100);
    const events = run(state, 2, () => ({ ...NO_INPUT, fire: true }));
    const died = events.filter((event) => event.type === "enemy-died").map(({ kind }) => kind);
    expect(died).toEqual(["cleg", "cattail"]);
    expect(state.dropped).toBe(STORM.pollen.shot);
    expect(CATTAIL.hitPoints).toBeGreaterThan(60);
  });

  test("a gust bends the rain to its side and lets big drops fall", () => {
    const state = stormGame({ gusts: [{ at: 0.1, side: 1, drops: 6 }] });
    expect(typesOf(run(state, 0.2))).toContain("storm-gust");
    expect(state.drops).toHaveLength(6);
    expect(state.drops.every(({ speedX, speedY }) => speedX > 0 && speedY < 0)).toBe(true);
    run(state, 0.8);
    expect(stormWind(state)).toBeGreaterThan(0.8);
    run(state, 1.2);
    expect(stormWind(state)).toBe(0);
    expect(state.drops.length).toBeGreaterThan(0);
    const left = stormGame({ gusts: [{ at: 0.1, side: -1, drops: 6 }] });
    run(left, 1);
    expect(stormWind(left)).toBeLessThan(-0.8);
  });
});
