import { describe, expect, test } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import {
  floorOf,
  MOUSETRAPS,
  MOUSETRAPS_POLLEN,
  type CricketGroup,
  type TrapPicture,
} from "../content/mousetraps.ts";
import type { Trap } from "./cellar-hazards-state.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import {
  areTrapsThere,
  biteOf,
  hopPart,
  showsFullChain,
  trapHits,
  trapFloorOf,
  trapPart,
  trapsHurt,
} from "./mousetraps.ts";
import { createState, type Cricket, type GameState, type Seed } from "./state.ts";
import { step } from "./step.ts";
import { cellPlace } from "./trap-chains.ts";

type Picture = Partial<Omit<TrapPicture, "traps" | "jars">>;
const pictureOf = (rows: string[], more: Picture = {}): TrapPicture => ({
  ...floorOf(...rows),
  ...{ hold: 30, during: [], after: [], rest: 1, ...more },
});

function trapGame(...pictures: TrapPicture[]): GameState {
  const state = createState(1, { mousetraps: { pictures } });
  state.round.budget = MOUSETRAPS_POLLEN;
  return state;
}
function run(state: GameState, seconds: number, input: Input = NO_INPUT): SimEvent[] {
  const events: SimEvent[] = [];
  const end = state.tick + Math.round(seconds * TICKS_PER_SECOND);
  while (state.tick < end) events.push(...step(state, input));
  return events;
}
/** A game whose first picture lies on the floor. */
function laid(rows: string[], more: Picture = {}, ...next: TrapPicture[]): GameState {
  const state = trapGame(pictureOf(rows, more), ...next);
  run(state, 2.6);
  return state;
}
const trapsOf = (state: GameState) => state.attacks.cricket.traps;
function trapAt(state: GameState, index = 0): Trap {
  const trap = trapsOf(state)[index];
  if (trap === undefined) throw new Error("No trap.");
  return trap;
}
const phases = (state: GameState) => trapsOf(state).map(({ phase }) => phase);
const typesOf = (events: SimEvent[]) => events.map(({ type }) => type);
const count = (events: SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

/** A stone of Seven just under this place. */
function shoot(state: GameState, x: number, y: number): void {
  const seed: Seed = {
    ...{ x, y: y - 60, prevX: x, prevY: y - 60, speedX: 0, speedY: 900, radius: 7, damage: 30 },
    ...{ kind: "stone", pierce: 0, hit: [], finale: false },
  };
  state.seeds.push(seed);
}
function shootAt(state: GameState, index = 0): void {
  const { x, y } = trapAt(state, index);
  shoot(state, x, y);
}

describe("the floor with the mousetraps", () => {
  test("the traps fall one after the other, and they land with a clack", () => {
    const state = trapGame(pictureOf(["s6 .. s6 jj"]));
    run(state, 1.2);
    expect(phases(state)).toEqual(["falling", "falling"]);
    const events = run(state, 1);
    expect(count(events, "trap-lands")).toBe(3);
    expect(phases(state)).toEqual(["lying", "lying"]);
    expect(trapAt(state, 1)).toMatchObject(cellPlace({ column: 2, row: 0 }));
  });

  test("is not there in other levels", () => {
    const state = createState(1);
    expect(trapFloorOf(state)).toBeNull();
    expect(areTrapsThere(state)).toBe(false);
    expect(trapPart(state)).toBe(0);
    expect(trapsHurt(state)).toBe(false);
  });

  test("shows its hint at the start, and the words of a full chain", () => {
    const state = laid(["s6 s6"], {}, pictureOf(["s6"]));
    expect(lessonHint(state)).toBe("mousetraps");
    run(state, MOUSETRAPS.hintSeconds);
    expect(lessonHint(state)).toBeNull();
    shootAt(state);
    run(state, 0.6);
    expect(showsFullChain(state)).toBe(true);
    expect(lessonHint(state)).toBe("fullchain");
    run(state, MOUSETRAPS.wordSeconds);
    expect(lessonHint(state)).toBeNull();
  });

  test("the way to the goal grows from picture to picture", () => {
    const state = laid(["s6"], {}, pictureOf(["s6"], { hold: 1 }));
    const first = trapPart(state);
    shootAt(state);
    run(state, 1.5);
    const rest = trapPart(state);
    expect(rest).toBeGreaterThan(first);
    run(state, 4);
    expect(state.attacks.cricket.phase).toBe("loose");
    expect(trapPart(state)).toBeGreaterThan(rest);
  });
});

describe("the chain of the traps", () => {
  test("one stone sets off one trap after the other, with a number at each one", () => {
    const state = laid(["s6 s6 s6 s6 s6"]);
    shootAt(state);
    const events = run(state, 2);
    expect(count(events, "trap-snap")).toBe(5);
    expect(events.flatMap((event) => (event.type === "trap-chain" ? [event.number] : []))).toEqual([
      2, 3, 4, 5,
    ]);
    expect(events).toContainEqual(
      expect.objectContaining({ type: "trap-full", count: 5, finale: true }),
    );
  });

  test("a full chain sends more pollen than the crumbs, and the last one the most", () => {
    const first = laid(["s6 s6"], {}, pictureOf(["s6"]));
    shootAt(first);
    run(first, 1);
    const last = laid(["s6 s6"]);
    shootAt(last);
    run(last, 1);
    expect(first.dropped).toBe(MOUSETRAPS.pollen.full);
    expect(last.dropped).toBe(MOUSETRAPS.pollen.finale);
  });

  test("a jar stops the bait with a clink, and the chain is not full", () => {
    const state = laid(["s6 jj s6"]);
    shootAt(state);
    const events = run(state, 1);
    expect(typesOf(events)).toContain("jar-clink");
    expect(typesOf(events)).not.toContain("trap-full");
    expect(phases(state)).toContain("lying");
  });

  test("the stones of one burst are one shot, a later one starts a new chain", () => {
    const state = laid(["s8 .. s8 .. s8"]);
    shootAt(state, 0);
    run(state, 0.3);
    shootAt(state, 1);
    run(state, 0.3);
    expect(trapAt(state, 1).chain).toBe(trapAt(state, 0).chain);
    run(state, 0.4);
    shoot(state, cellPlace({ column: 4, row: 0 }).x, cellPlace({ column: 4, row: 0 }).y);
    const events = run(state, 0.2);
    expect(events).toContainEqual(expect.objectContaining({ type: "trap-snap", number: 1 }));
  });

  test("a trap that jumps covers the next one for a moment, and a jar stops a stone", () => {
    const state = laid(["s8", "s8"]);
    const top = trapAt(state, 0);
    shootAt(state, 1);
    run(state, 0.15);
    shootAt(state, 1);
    run(state, 0.1);
    expect(state.seeds).toEqual([]);
    // Only the bait of the lower trap gets to the upper one.
    expect(top.chain).toBe(trapAt(state, 1).chain);
    const jar = laid(["jj s6"]);
    shoot(jar, cellPlace({ column: 0, row: 0 }).x, cellPlace({ column: 0, row: 0 }).y);
    expect(typesOf(run(jar, 0.2))).toContain("jar-clink");
    expect(jar.seeds).toEqual([]);
  });

  test("the twins, the rat trap and the giant trap throw more things", () => {
    const thrown = (word: string) => {
      const state = laid([".. .. .. ..", `.. .. .. .. ${word}`]);
      shootAt(state);
      run(state, 0.25);
      return state.drops.map(({ look }) => look);
    };
    expect(thrown("s8")).toEqual(["cheese"]);
    expect(thrown("t8")).toEqual(["nut", "nut"]);
    expect(thrown("r8")).toEqual(["nut", "nut", "nut"]);
    expect(thrown("g8")).toHaveLength(8);
  });

  test("a stone breaks a bait in the air", () => {
    const state = laid(["s2"]);
    shootAt(state);
    run(state, 0.3);
    const [bait] = state.drops;
    shoot(state, bait?.x ?? 0, (bait?.y ?? 0) - 40);
    expect(typesOf(run(state, 0.2))).toContain("bait-breaks");
    expect(state.drops).toEqual([]);
  });

  test("a bait hurts Seven", () => {
    const state = laid([".. .. .. .. s2"]);
    shootAt(state);
    const spots = state.player.spots;
    run(state, 1.2);
    expect(state.player.spots).toBe(spots - 1);
  });

  test("a burst and the beam of the burning glass set traps off too", () => {
    const state = laid(["s8 s8 .. .. s8"]);
    const { x, y } = trapAt(state);
    const events: SimEvent[] = [];
    state.specialBursts = [
      { kind: "rocket", x: x + 80, y, size: 1, power: 1 },
      { kind: "rocket", x: 0, y: -400, size: 1, power: 1 },
    ];
    trapHits(state, events);
    expect(phases(state)).toEqual(["snapped", "snapped", "lying"]);
    expect(events).toContainEqual(expect.objectContaining({ type: "trap-chain", number: 2 }));
    state.specialBursts = [];
    const last = trapAt(state, 2);
    state.beam = {
      ...{ x: last.x, fromY: -300, toY: 450, halfWidth: 5, target: null, webCell: null },
      ...{ focus: 0, mirror: false, ticksLeft: 0 },
    } as never;
    trapHits(state, events);
    expect(last.phase).toBe("snapped");
  });
});

describe("the traps that are left", () => {
  test("rattle, and then hop at Seven, the lowest one first", () => {
    const state = laid(["s8", "s8"], { hold: 1.8 });
    const events = run(state, 0.5);
    expect(typesOf(events)).toContain("traps-wake");
    expect(phases(state)).toEqual(["rattling", "rattling"]);
    run(state, MOUSETRAPS.wake.rattle - 0.2);
    expect(phases(state)).toEqual(["rattling", "hopping"]);
    expect(hopPart(trapAt(state, 0))).toBe(1);
    const before = trapAt(state, 1).y;
    run(state, 1);
    expect(trapAt(state, 1).y).toBeLessThan(before);
    expect(trapAt(state, 1).x).toBeGreaterThan(cellPlace({ column: 0, row: 1 }).x);
  });

  test("a stone stops one on its way, and its bait flies to where it hopped", () => {
    const state = laid([".. .. .. .. s8"], { hold: 1.8 });
    run(state, 2.2);
    shootAt(state);
    run(state, 0.2);
    expect(trapAt(state).phase).not.toBe("hopping");
    expect(state.drops[0]?.speedY).toBeLessThan(0);
  });

  test("an open trap bites Seven, and its chain gives no bonus", () => {
    const state = laid(["s8"]);
    const spots = state.player.spots;
    const { x, y } = trapAt(state);
    Object.assign(state.player, { x, y: y - biteOf({ kind: "single" }) + 5 });
    const events = run(state, 0.2);
    expect(state.player.spots).toBe(spots - 1);
    expect(typesOf(events)).not.toContain("trap-full");
    expect(biteOf({ kind: "giant" })).toBeGreaterThan(biteOf({ kind: "single" }));
  });

  test("the next picture comes also if the player does nothing", () => {
    const state = laid(["s8 .. .. .. .. .. .. .. s8"], { hold: 1.8 }, pictureOf(["s6"]));
    state.player.x = 0;
    run(state, 10);
    expect(state.attacks.cricket.picture).toBe(1);
  });

  test("a lid turns until it wakes up, then it is a single trap", () => {
    const state = laid([".. .. l8"], { hold: 4 });
    expect(typesOf(run(state, 1.2))).toContain("lid-turns");
    run(state, 4.2);
    expect(trapAt(state).kind).toBe("single");
  });

  test("after the last picture, the level ends when its crumbs fell", () => {
    const state = laid(["s6"], { rest: 0.2 });
    shootAt(state);
    run(state, 1.6);
    expect(areTrapsThere(state)).toBe(true);
    run(state, MOUSETRAPS.endSeconds + 1.5);
    expect(areTrapsThere(state)).toBe(false);
    expect(state.over).toBe("won");
  });
});

describe("the crickets", () => {
  const thieves = (more: Partial<CricketGroup> = {}): CricketGroup => ({
    ...{ at: 0.1, side: -1, y: 300, count: 1, ...more },
  });
  const cricketsOf = (state: GameState) =>
    state.enemies.filter((enemy): enemy is Cricket => enemy.kind === "cricket");

  test("a hungry one hops to a trap, nibbles and sets it off: no chain of Seven", () => {
    const state = laid(["s6 .. s6"], { during: [thieves({ at: 2 })] });
    const events = run(state, 4);
    expect(typesOf(events)).toContain("cricket-nibbles");
    expect(typesOf(events)).toContain("trap-snap");
    expect(typesOf(events)).not.toContain("trap-chain");
    expect(events).toContainEqual(expect.objectContaining({ type: "enemy-died", kind: "cricket" }));
  });

  test("two of them want two traps, and one whose trap snapped looks for the next one", () => {
    const state = laid(["s8 .. s8 .. .. .. .. .. s8"], { during: [thieves({ count: 2 })] });
    while (!cricketsOf(state).some((one) => one.state === "nibbling")) run(state, 0.1);
    const wanted = cricketsOf(state).map(({ trap }) => trap);
    expect(new Set(wanted).size).toBe(wanted.length);
    for (const trap of trapsOf(state).slice(0, 2)) trap.phase = "spent";
    run(state, 0.6);
    const last = trapAt(state, trapsOf(state).length - 1).id;
    expect(cricketsOf(state).map(({ trap }) => trap)).toContain(last);
  });

  test("one that comes for the crumbs hops at Seven, and the next traps frighten it", () => {
    const after = [thieves({ y: -300 })];
    const state = laid(["s6"], { after, rest: 2 }, pictureOf(["s6 s6"]));
    shootAt(state);
    run(state, 2.2);
    const [cricket] = cricketsOf(state);
    expect(cricket?.hungry).toBe(false);
    expect(Math.cos(cricket?.aim ?? Math.PI)).toBeGreaterThan(0.5);
    state.player.y = 250;
    run(state, 2.4);
    expect(Math.abs(Math.cos(cricket?.aim ?? 0))).toBeCloseTo(1);
    run(state, 3);
    expect(cricketsOf(state)).toEqual([]);
    expect(phases(state)).toEqual(["lying", "lying"]);
  });

  test("a bait knocks one out: it counts in the chain, with grains", () => {
    const state = laid(["s6 .. .. s6"], { during: [thieves({ at: 60 })] });
    run(state, 0.1);
    state.attacks.cricket.thieves = [];
    const { x, y } = cellPlace({ column: 1, row: 0 });
    state.enemies.push({
      ...{ id: 900, kind: "cricket", x: x + 40, y, prevX: x + 40, prevY: y, hitPoints: 76 },
      ...{ state: "resting", stateTicks: -900, delayTicks: 0, gasTicks: 0 },
      ...{ fromX: x, fromY: y, toX: x, toY: y, aim: 0, hungry: true, trap: null },
    });
    shootAt(state);
    const events = run(state, 1);
    expect(events).toContainEqual(expect.objectContaining({ type: "cricket-caught", number: 2 }));
    expect(events).toContainEqual(expect.objectContaining({ type: "trap-chain", number: 3 }));
    expect(state.enemies).toEqual([]);
  });

  test("the pollen of the last chain stays in the budget", () => {
    const state = laid(["s6 s6 s6 jj s6"], {}, pictureOf(["s6"]));
    state.round.budget = MOUSETRAPS.pollen.finale;
    shootAt(state);
    run(state, 0.5);
    // The crumbs of the third trap would take grains of the finale.
    expect(state.loot.filter(({ kind }) => kind === "pollen")).toHaveLength(0);
  });
});

describe("the whole level", () => {
  test("has its wave, with two bulbs", () => {
    const state = createState(1, waveOfHazard("mousetraps"));
    run(state, 0.5);
    expect(state.lamps).toHaveLength(2);
    expect(trapFloorOf(state)).not.toBeNull();
  });
});
