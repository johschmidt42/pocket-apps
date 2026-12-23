import { describe, expect, it } from "vitest";
import { SEEDHEAD } from "../content/seedheads.ts";
import { seedsOf } from "../content/weapons.ts";
import { BOSS_WAVES, WAVES } from "../content/waves.ts";
import { fanCatch, headToShoot } from "./bot-seedheads.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import {
  fanAim,
  firstSeedheads,
  headSeedDamage,
  isRipe,
  moveSeedheads,
  ripenessOf,
  seedheadHits,
} from "./seedheads.ts";
import { createState, type Enemy, type GameState, type Seedhead } from "./state.ts";
import { step } from "./step.ts";

function stateWith(rules = {}): GameState {
  const wave = { ...WAVES.ants, stinkbugs: { count: 1, top: 270 }, seedheads: { first: 0 } };
  const state = createState(1, wave, rules);
  moveSeedheads(state, []);
  // The enemies wait far away: the tests put them into the field.
  for (const enemy of state.enemies) Object.assign(enemy, { state: "hovering", x: 0, y: 9000 });
  return state;
}

function headOf(state: GameState, side: -1 | 1): Seedhead {
  const head = state.seedheads.find((one) => one.side === side && isRipe(one))!;
  Object.assign(head, { y: 0, prevY: 0 });
  state.seedheads = [head];
  return head;
}

function place(state: GameState, index: number, x: number, y: number): Enemy {
  const enemy = state.enemies[index]!;
  Object.assign(enemy, { x, y, prevX: x, prevY: y });
  return enemy;
}

/** A stone at this place, on its way up. */
function stoneAt(state: GameState, x: number, y: number): void {
  const stone = { ...{ x, y, prevX: x, prevY: y - 10, speedX: 0, speedY: 1700 }, radius: 8 };
  state.seeds.push({ ...stone, damage: 10, pierce: 0, hit: [] } as never);
}

function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    moveSeedheads(state, events);
    seedheadHits(state, events);
    state.tick += 1;
  }
  return events;
}

const count = (events: SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

describe("the ripe heads", () => {
  it("are only there in a wave with a plan", () => {
    expect(firstSeedheads(undefined)).toEqual([]);
    expect(firstSeedheads({ first: null })).toEqual([]);
    const state = stateWith();
    expect(state.seedheads.length).toBeGreaterThanOrEqual(3);
    state.wave = WAVES.ants;
    run(state, 0.1);
    expect(state.seedheads).toEqual([]);
  });

  it("come with the plants of the field, one after the other", () => {
    const state = stateWith();
    const [first] = state.seedheads;
    const y = first!.y;
    run(state, 1);
    expect(state.seedheads[0]!.y).toBeCloseTo(y - SEEDHEAD.groundSpeed, 3);
    run(state, 30);
    expect(state.seedheads[0]!.id).toBeGreaterThan(first!.id);
    expect(state.seedheads.length).toBeGreaterThanOrEqual(3);
    expect(state.seedheads.length).toBeLessThanOrEqual(5);
  });

  it("a dandelion that lost its seeds stays bare", () => {
    const state = stateWith();
    const head = headOf(state, -1);
    head.look = "dandelion";
    stoneAt(state, head.x + 10, head.y - 30);
    run(state, 0.2);
    expect(head.phase).toBe("empty");
    head.y = 300;
    expect(count(run(state, SEEDHEAD.ripenSeconds + 1), "seedhead-ripe")).toBe(0);
    expect(head.phase).toBe("empty");
    expect(ripenessOf(head)).toBe(0);
    expect(isRipe(head)).toBe(false);
  });

  it("nod when a stone hits them, throw their seeds, are empty, and get ripe again", () => {
    const state = stateWith();
    const head = headOf(state, -1);
    stoneAt(state, head.x + 10, head.y - 30);
    const events = run(state, 0.2);
    expect(count(events, "seedhead-shake")).toBe(1);
    expect(count(events, "seedhead-throw")).toBe(1);
    expect(state.seeds).toHaveLength(0);
    expect(state.headSeeds).toHaveLength(SEEDHEAD.seeds);
    // All seeds fly into the field, away from the left edge.
    for (const seed of state.headSeeds) expect(seed.speedX).toBeGreaterThan(0);
    expect(head.phase).toBe("empty");
    expect(ripenessOf(head)).toBeLessThan(0.1);
    // A stone flies over an empty head.
    stoneAt(state, head.x, head.y);
    expect(count(run(state, 0.05), "seedhead-shake")).toBe(0);
    expect(state.seeds).toHaveLength(1);
    state.seeds = [];
    // It stays in the field in this test.
    const later = run(state, SEEDHEAD.ripenSeconds / 2);
    head.y = 0;
    later.push(...run(state, SEEDHEAD.ripenSeconds / 2));
    expect(count(later, "seedhead-ripe")).toBe(1);
    expect(isRipe(head)).toBe(true);
    expect(ripenessOf(head)).toBe(1);
    expect(state.headSeeds).toHaveLength(0);
  });

  it("throw their seeds a little to the nearest crowd, on both sides", () => {
    for (const side of [-1, 1] as const) {
      const state = stateWith();
      const head = headOf(state, side);
      const inward = (angle: number) => Math.cos(angle) * -side;
      expect(inward(fanAim(state, head))).toBeGreaterThan(0.9);
      place(state, 0, 0, -400);
      expect(Math.sin(fanAim(state, head))).toBeLessThan(0);
      place(state, 0, head.x, 400);
      const steep = fanAim(state, head);
      expect(Math.sin(steep)).toBeCloseTo(Math.sin(SEEDHEAD.lean), 5);
      expect(inward(steep)).toBeGreaterThan(0);
    }
  });

  it("hurt the enemies in the fan as the player does, and never Seven", () => {
    const state = stateWith({ tougher: { stinkbug: 50 } });
    const head = headOf(state, -1);
    const ant = place(state, 0, head.x + 220, 0);
    const tough = state.enemies.find(({ kind }) => kind === "stinkbug")!;
    Object.assign(tough, { x: head.x + 420, y: 0 });
    Object.assign(state.player, { x: head.x + 120, y: 0 });
    stoneAt(state, head.x, head.y);
    const events = run(state, 1);
    expect(count(events, "seedhead-hit")).toBeGreaterThanOrEqual(2);
    expect(state.enemies).not.toContain(ant);
    expect(state.enemies).toContain(tough);
    expect(events.find((event) => event.type === "enemy-died")).toMatchObject({ id: ant.id });
    expect(count(events, "player-hit")).toBe(0);
  });

  it("take only a small part of the hit points of a boss", () => {
    const state = createState(1, BOSS_WAVES.antqueen);
    const boss = state.enemies.find(({ kind }) => kind === "antqueen")!;
    const plain = seedsOf(state.player.level).damage * SEEDHEAD.damage;
    expect(headSeedDamage(state, boss)).toBeLessThanOrEqual(plain * SEEDHEAD.bossPart + 1e-9);
  });

  it("also shake from the fluffs, the corks, a burst of a special weapon and the burning glass", () => {
    const shakes = (prepare: (state: GameState, head: Seedhead) => void) => {
      const state = stateWith();
      const head = headOf(state, 1);
      prepare(state, head);
      const events: SimEvent[] = [];
      seedheadHits(state, events);
      return count(events, "seedhead-shake");
    };
    expect(
      shakes((state, { x, y }) => {
        state.fluffs.push({ x, y } as never);
      }),
    ).toBe(1);
    expect(
      shakes((state, { x, y }) => {
        state.specials.push({ x, y, cork: { bounces: 1 } } as never);
      }),
    ).toBe(1);
    expect(
      shakes((state, { x, y }) => {
        state.specials.push({ x, y } as never);
        state.specialBursts.push({ x: x - 900, y, size: 1 } as never);
      }),
    ).toBe(0);
    expect(
      shakes((state, { x, y }) => {
        state.specialBursts.push({ x: x - 100, y, size: 1 } as never);
      }),
    ).toBe(1);
    expect(
      shakes((state, { x }) => {
        state.beam = { x, fromY: -300, toY: 300 } as never;
      }),
    ).toBe(1);
  });

  it("work in the full game", () => {
    const state = stateWith();
    const head = headOf(state, -1);
    stoneAt(state, head.x, head.y - 40);
    const events = Array.from({ length: 30 }, () => step(state, NO_INPUT)).flat();
    expect(count(events, "seedhead-throw")).toBe(1);
  });
});

describe("the bot and the ripe heads", () => {
  it("shoots the head whose fan would hit the most enemies, and only a ripe one over it", () => {
    const state = stateWith();
    const head = headOf(state, -1);
    Object.assign(state.player, { x: head.x + 200, y: -300 });
    expect(headToShoot(state, 1)).toBeNull();
    for (let index = 0; index < 4; index++) place(state, index, head.x + 200 + index * 60, 20);
    // A far enemy, and one that is not in its angle.
    place(state, 4, head.x + 1400, 0);
    place(state, 5, head.x, -420);
    expect(fanCatch(state, head)).toBe(4);
    expect(headToShoot(state, 4)).toEqual({ x: head.x, y: head.y });
    expect(headToShoot(state, 5)).toBeNull();
    state.player.y = 0;
    expect(headToShoot(state, 1)).toBeNull();
    state.player.y = -300;
    state.player.x = 700;
    expect(headToShoot(state, 1)).toBeNull();
    state.player.x = head.x;
    head.phase = "empty";
    expect(headToShoot(state, 1)).toBeNull();
  });
});
