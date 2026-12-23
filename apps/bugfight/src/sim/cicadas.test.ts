import { describe, expect, test } from "vitest";
import { CICADA } from "../content/hunters.ts";
import { STALK_ROOT_Y, stalkShift, swellOf } from "./cicadas.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { gapRingHurts } from "./song-rings.ts";
import type { Cicada } from "./state-hunters.ts";
import { createState, type GameState } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const { song, hush, flee, beat } = CICADA;

const cicadasOf = (state: GameState): Cicada[] =>
  state.enemies.filter((enemy): enemy is Cicada => enemy.kind === "cicada");
const ringsOf = (state: GameState) => state.attacks.cicada.rings;

function game(many = 1): GameState {
  const state = createState(1, { cicadas: { count: many, top: 350 } });
  state.player.immortal = true;
  return state;
}

/** All cicadas sit, and the concert has not begun. */
function sitting(many = 1): GameState {
  const state = game(many);
  state.attacks.cicada.ticks = Infinity;
  runUntil(state, () => cicadasOf(state).every((one) => one.state === "sitting"), 8);
  return state;
}

function singing(many = 1): { state: GameState; cicada: Cicada } {
  const state = sitting(many);
  state.attacks.cicada.ticks = 1;
  runUntil(state, () => cicadasOf(state).some((one) => one.state === "singing"), 3);
  return { state, cicada: cicadasOf(state).find((one) => one.state === "singing")! };
}

/** Takes hit points from a cicada, as a stone does. */
function hurt(state: GameState, cicada: Cicada, damage: number): SimEvent[] {
  const events: SimEvent[] = [];
  const before = cicada.hitPoints;
  cicada.hitPoints -= damage;
  simOf("cicada").onHurt!(state, cicada, before, events);
  return events;
}

describe("the stalks", () => {
  test("bring each cicada in from over the top edge", () => {
    const state = game(3);
    state.attacks.cicada.ticks = Infinity;
    const [first] = cicadasOf(state);
    runUntil(state, () => first!.state === "coming", 1);
    expect(first!.y).toBeGreaterThan(STALK_ROOT_Y);
    const [stalk] = state.attacks.cicada.stalks;
    runFor(state, 0.4);
    expect(first!.y).toBeCloseTo(stalk!.y + stalkShift(stalk!.out), -1);
    runUntil(state, () => cicadasOf(state).every((one) => one.state === "sitting"), 8);
    expect(state.attacks.cicada.stalks).toHaveLength(3);
    expect({ x: first!.x, y: first!.y }).toEqual({ x: first!.homeX, y: first!.homeY });
  });

  test("go out of the field when their cicada is dead", () => {
    const state = sitting(2);
    state.enemies.splice(0, 1);
    runFor(state, CICADA.stalkSeconds + 0.1);
    expect(state.attacks.cicada.stalks).toHaveLength(1);
  });
});

describe("the song", () => {
  test("swells first, then its rings come one after the other, and the gap turns", () => {
    const state = sitting();
    const [cicada] = cicadasOf(state);
    expect(swellOf(cicada!)).toBe(0);
    state.attacks.cicada.ticks = 1;
    const events = runFor(state, song.swellSeconds / 2);
    expect(events.some(({ type }) => type === "cicada-swell")).toBe(true);
    expect(swellOf(cicada!)).toBeCloseTo(0.5, 1);
    expect(ringsOf(state)).toHaveLength(0);
    runUntil(state, () => cicada!.state === "singing", 1);
    expect(swellOf(cicada!)).toBe(1);
    runUntil(state, () => cicada!.state === "sitting", 3);
    expect(ringsOf(state)).toHaveLength(song.rings);
    const gaps = ringsOf(state).map(({ gap }) => gap);
    expect(new Set(gaps).size).toBe(song.rings);
    for (const gap of gaps)
      expect(Math.abs(gap + Math.PI / 2)).toBeLessThanOrEqual(song.most + 0.001);
  });

  test("the cicadas sing in turns", () => {
    const state = sitting(3);
    state.attacks.cicada.ticks = 1;
    const singers: number[] = [];
    for (let round = 0; round < 3; round++) {
      runUntil(state, () => cicadasOf(state).some((one) => one.state === "swelling"), 4);
      singers.push(cicadasOf(state).find((one) => one.state === "swelling")!.slot);
      runUntil(state, () => cicadasOf(state).every((one) => one.state !== "swelling"), 2);
    }
    expect(singers).toEqual([0, 1, 2]);
  });

  test("with one cicada, there is silence between two songs", () => {
    const { state, cicada } = singing();
    runUntil(state, () => cicada.state === "sitting", 3);
    const waits = state.attacks.cicada.ticks / 120;
    expect(waits).toBeGreaterThan(0.5);
    expect(waits).toBeLessThan(beat.fewSeconds);
  });

  test("waits a moment when no cicada is ready", () => {
    const state = sitting();
    cicadasOf(state)[0]!.state = "hushed";
    state.attacks.cicada.ticks = 1;
    runFor(state, 0.05);
    expect(state.attacks.cicada.ticks).toBeGreaterThan(0);
    expect(cicadasOf(state)[0]!.state).toBe("hushed");
  });

  test("the line of a ring costs a spot, and the gap does not", () => {
    const after = (aside: number): number => {
      const { state } = singing();
      runUntil(state, () => ringsOf(state).length === 1, 1);
      const [ring] = ringsOf(state);
      state.player.immortal = false;
      state.attacks.cicada.rings = [ring!];
      cicadasOf(state)[0]!.sung = song.rings;
      state.attacks.cicada.ticks = Infinity;
      const { spots } = state.player;
      const angle = ring!.gap + aside;
      state.player.x = ring!.x + Math.cos(angle) * 300;
      state.player.y = ring!.y + Math.sin(angle) * 300;
      runFor(state, 1.6);
      return spots - state.player.spots;
    };
    expect(after(0)).toBe(0);
    expect(after(CICADA.ring.gap * 2)).toBe(1);
  });
});

describe("hits on a cicada", () => {
  test("in its song, enough of them stop it: its rings break, and it is silent for some seconds", () => {
    const { state, cicada } = singing(2);
    runUntil(state, () => ringsOf(state).length > 0, 1);
    expect(hurt(state, cicada, hush.damage - 10)).toEqual([]);
    expect(cicada.state).toBe("singing");
    const events = hurt(state, cicada, 20);
    expect(events.map(({ type }) => type)).toEqual(["cicada-hush"]);
    expect(ringsOf(state).some(gapRingHurts)).toBe(false);
    runFor(state, hush.seconds - 0.3);
    expect(cicada.state).toBe("hushed");
    runUntil(state, () => cicada.state !== "hushed", 1);
  });

  test("out of its song, they stop nothing", () => {
    const state = sitting();
    expect(hurt(state, cicadasOf(state)[0]!, 300)).toEqual([]);
    expect(cicadasOf(state)[0]!.state).toBe("sitting");
  });

  test("at half of its hit points, it squirts at Seven and flies to a new stalk, one time", () => {
    const state = sitting(2);
    const [cicada] = cicadasOf(state);
    const { homeX } = cicada!;
    cicada!.hitPoints = CICADA.hitPoints * flee.at - 1;
    const events = runFor(state, 0.02);
    expect(events.some(({ type }) => type === "cicada-flee")).toBe(true);
    expect(state.drops).toHaveLength(flee.drops);
    expect(cicada!.state).toBe("fleeing");
    runUntil(state, () => cicada!.state === "sitting", flee.seconds + 0.2);
    expect(cicada!.homeX).not.toBe(homeX);
    expect(cicada!.x).toBeCloseTo(cicada!.homeX);
    runFor(state, 1);
    expect(cicada!.state).toBe("sitting");
  });

  test("its death breaks its rings", () => {
    const { state, cicada } = singing();
    runUntil(state, () => ringsOf(state).length > 0, 1);
    simOf("cicada").onDeath!(state, cicada);
    expect(ringsOf(state).some(gapRingHurts)).toBe(false);
  });
});
