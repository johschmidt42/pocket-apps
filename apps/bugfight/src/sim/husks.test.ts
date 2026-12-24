import { describe, expect, it } from "vitest";
import { CHESTNUT, HUSK } from "../content/husks.ts";
import { WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import {
  chestnutDamage,
  crackHusk,
  firstHusks,
  huskHits,
  isAwakeNut,
  isClosedHusk,
  moveHusks,
  pushNut,
} from "./husks.ts";
import { createState, type Enemy, type GameState, type Husk } from "./state.ts";

const LAST = HUSK.cracks.at(-1)!;

function stateWith(): GameState {
  const state = createState(1, { ...WAVES.ants, husks: { first: 0 } });
  moveHusks(state, []);
  // The enemies wait far away: the tests put them into the field.
  for (const enemy of state.enemies) Object.assign(enemy, { state: "hovering", x: 0, y: 9000 });
  return state;
}

/** The only husk of the field, at the middle height. */
function huskOf(state: GameState, side: -1 | 1, nuts = 1): Husk {
  const husk = state.husks.find((one) => one.side === side)!;
  Object.assign(husk, { y: 0, prevY: 0, nuts });
  state.husks = [husk];
  return husk;
}

function place(state: GameState, index: number, x: number, y: number): Enemy {
  const enemy = state.enemies[index]!;
  Object.assign(enemy, { x, y, prevX: x, prevY: y });
  return enemy;
}

function stoneAt(state: GameState, x: number, y: number): void {
  const stone = { ...{ x, y, prevX: x, prevY: y - 10, speedX: 0, speedY: 1700 }, radius: 8 };
  state.seeds.push({ ...stone, damage: 10, pierce: 0, hit: [] } as never);
}

function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    moveHusks(state, events);
    huskHits(state, events);
    state.tick += 1;
  }
  return events;
}

const count = (events: SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

/** Opens the husk of the state. Returns its events until the chestnut is out. */
function open(state: GameState, husk: Husk): SimEvent[] {
  const events: SimEvent[] = [];
  crackHusk(husk, { x: 0, y: 1 }, LAST, events);
  return [...events, ...run(state, HUSK.openSeconds + 0.02)];
}

describe("the chestnut husks", () => {
  it("are only there in a wave with a plan", () => {
    expect(firstHusks(undefined)).toEqual([]);
    expect(firstHusks({ first: null })).toEqual([]);
    const state = stateWith();
    expect(state.husks.length).toBeGreaterThanOrEqual(3);
    state.wave = WAVES.ants;
    run(state, 0.1);
    expect(state.husks).toEqual([]);
  });

  it("come with the ground, one after the other", () => {
    const state = stateWith();
    const { id, y } = state.husks[0]!;
    run(state, 1);
    expect(state.husks[0]!.y).toBeCloseTo(y - HUSK.groundSpeed, 3);
    run(state, 40);
    expect(state.husks[0]!.id).toBeGreaterThan(id);
    expect(state.husks.length).toBeGreaterThanOrEqual(3);
  });

  it("crack in clear steps, and the last stone opens them", () => {
    const state = stateWith();
    const husk = huskOf(state, -1);
    const events: SimEvent[] = [];
    for (let stone = 1; stone <= LAST; stone++) {
      stoneAt(state, husk.x + 10, husk.y - 20);
      events.push(...run(state, 1 / TICKS_PER_SECOND));
    }
    expect(state.seeds).toEqual([]);
    expect(count(events, "husk-hit")).toBe(LAST);
    expect(events.filter((event) => event.type === "husk-crack")).toMatchObject([
      { step: 1 },
      { step: 2 },
      { step: 3 },
    ]);
    expect(isClosedHusk(husk)).toBe(false);
    expect(count(run(state, HUSK.openSeconds + 0.02), "husk-open")).toBe(1);
    expect(husk.phase).toBe("open");
    // A stone flies over the open husk.
    stoneAt(state, husk.x, husk.y);
    state.huskNuts = [];
    run(state, 0.01);
    expect(state.seeds).toHaveLength(1);
  });

  it("a stone does not reach a husk out of the field", () => {
    const state = stateWith();
    const husk = huskOf(state, 1);
    husk.y = 470;
    stoneAt(state, husk.x, husk.y);
    expect(run(state, 0.01)).toEqual([]);
  });

  it("a burst of a special weapon opens a husk at once, and the burning glass opens it slowly", () => {
    const state = stateWith();
    const husk = huskOf(state, -1);
    state.specialBursts = [{ x: husk.x + 90, y: husk.y, size: 1 } as never];
    run(state, 0.01);
    expect(husk.phase).toBe("opening");
    const other = stateWith();
    const burnt = huskOf(other, 1);
    other.beam = { x: burnt.x, fromY: -300, toY: 300 } as never;
    run(other, 0.3);
    expect(burnt.stones).toBeGreaterThan(0);
    expect(burnt.phase).toBe("closed");
    run(other, 2.5);
    expect(burnt.phase).toBe("open");
  });

  it("the seeds of a dandelion and a champagne cork crack them too", () => {
    const state = stateWith();
    const { x, y } = huskOf(state, 1);
    state.fluffs = [{ x, y } as never];
    state.specials = [{ x, y, cork: {} } as never, { x, y } as never];
    run(state, 0.01);
    expect(state.fluffs).toEqual([]);
    expect(state.specials).toHaveLength(1);
    expect(state.husks[0]!.stones).toBe(2);
  });
});

describe("the chestnut", () => {
  it("shoots at the nearest enemy. The first one of a level is a chestnut man", () => {
    const state = stateWith();
    const husk = huskOf(state, -1, 2);
    place(state, 0, 300, 100);
    const events = open(state, husk);
    expect(events.filter((event) => event.type === "husk-open")).toMatchObject([
      { man: true },
      { man: false },
    ]);
    expect(state.huskNuts.map(({ man }) => man)).toEqual([true, false]);
    expect(state.huskNuts.every(({ speedX }) => speedX > 400)).toBe(true);
  });

  it("without an enemy, it flies up into the field and bounces off the edges", () => {
    const state = stateWith();
    const events = open(state, huskOf(state, 1));
    const [nut] = state.huskNuts;
    expect(nut!.speedX).toBeLessThan(0);
    expect(nut!.speedY).toBeGreaterThan(0);
    events.push(...run(state, 12));
    expect(count(events, "chestnut-bounce")).toBeGreaterThan(3);
    // Then it is tired, and it rolls out at the bottom.
    expect(count(events, "chestnut-out")).toBe(1);
    expect(state.huskNuts).toEqual([]);
  });

  it("bounces from enemy to enemy, with a strong knock at each one", () => {
    const state = stateWith();
    const near = place(state, 0, -300, 0);
    const far = place(state, 1, 0, 60);
    for (const enemy of [near, far]) enemy.hitPoints = 5000;
    open(state, huskOf(state, -1));
    const events = run(state, 1.6);
    const knocks = events.filter((event) => event.type === "chestnut-knock");
    expect(knocks.length).toBeGreaterThan(1);
    expect(knocks[1]).toMatchObject({ hits: 2, man: true });
    expect(5000 - near.hitPoints).toBeGreaterThanOrEqual(chestnutDamage(state, near));
    expect(far.hitPoints).toBeLessThan(5000);
  });

  it("kills a weak enemy", () => {
    const state = stateWith();
    const weak = place(state, 0, -300, 0);
    weak.hitPoints = 1;
    open(state, huskOf(state, -1));
    expect(count(run(state, 0.8), "enemy-died")).toBe(1);
    expect(state.enemies).not.toContain(weak);
  });

  it("hurts a boss only a little", () => {
    const state = createState(1, WAVES.ants);
    const boss = { ...state.enemies[0]!, kind: "seedcracker" } as Enemy;
    expect(chestnutDamage(state, boss)).toBeLessThan(chestnutDamage(state, state.enemies[0]!) / 2);
  });

  it("a stone gives it a new push and wakes a tired one", () => {
    const state = stateWith();
    open(state, huskOf(state, -1));
    const nut = state.huskNuts[0]!;
    Object.assign(nut, { x: 0, y: 0, speedX: 0, speedY: -300, bounces: 0 });
    expect(isAwakeNut(nut)).toBe(false);
    stoneAt(state, 8, -20);
    const events = run(state, 0.01);
    expect(count(events, "chestnut-push")).toBe(1);
    expect(nut.speedY).toBeGreaterThan(300);
    // Away from the stone.
    expect(nut.speedX).toBeLessThan(0);
    expect(nut.bounces).toBe(CHESTNUT.more);
    for (let stone = 0; stone < 20; stone++) pushNut(nut, { x: nut.x, y: nut.y - 20 }, events);
    expect(Math.hypot(nut.speedX, nut.speedY)).toBeLessThanOrEqual(CHESTNUT.most + 1);
    expect(nut.bounces).toBe(CHESTNUT.bounces);
  });

  it("does not hurt while it is tired", () => {
    const state = stateWith();
    open(state, huskOf(state, -1));
    const enemy = place(state, 0, 0, 0);
    Object.assign(state.huskNuts[0]!, { x: 0, y: 0, speedX: 0, speedY: 0, bounces: 0 });
    expect(count(run(state, 0.1), "chestnut-knock")).toBe(0);
    expect(enemy.y).toBe(0);
  });
});
