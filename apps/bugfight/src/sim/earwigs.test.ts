import { describe, expect, test } from "vitest";
import { EARWIG } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { isArmored, stemPlaceOf } from "./earwigs.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { gasHits, seedHits } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Earwig, type GameState } from "./state.ts";
import { step } from "./step.ts";

const earwigsOf = (state: GameState): Earwig[] =>
  state.enemies.filter((enemy): enemy is Earwig => enemy.kind === "earwig");

function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    events.push(...step(state, NO_INPUT));
  }
  return events;
}

/** Runs until `done` is true. Fails after `mostSeconds`. */
function runUntil(state: GameState, done: () => boolean, mostSeconds = 30): void {
  for (let tick = 0; tick < mostSeconds * TICKS_PER_SECOND; tick++) {
    if (done()) return;
    step(state, NO_INPUT);
  }
  throw new Error(`Not done after ${String(mostSeconds)} seconds.`);
}

/** A game with the wave of earwigs. Nothing can hurt Seven. */
function earwigGame(): GameState {
  const state = createState(1, WAVES.earwigs);
  state.player.immortal = true;
  return state;
}

/** A stone that touches this place now. */
function stoneAt(state: GameState, x: number, y: number): void {
  state.seeds.push({ x, y, prevX: x, prevY: y, speedY: 0, radius: 7, damage: 8 });
}

describe("the earwigs", () => {
  test("crawl in from beside the field and sit on stems at both edges, with their heads up", () => {
    const state = earwigGame();
    const [first] = earwigsOf(state);
    expect(Math.abs(first!.x)).toBeGreaterThan(FIELD.width / 2);
    run(state, EARWIG.firstAttackSeconds - 0.1);
    const earwigs = earwigsOf(state);
    expect(earwigs.every((earwig) => earwig.state === "clinging")).toBe(true);
    expect(earwigs.filter((earwig) => earwig.x < 0)).toHaveLength(3);
    expect(earwigs.filter((earwig) => earwig.x > 0)).toHaveLength(3);
    for (const earwig of earwigs) {
      expect(Math.abs(earwig.x)).toBe(FIELD.width / 2 - EARWIG.edgeDistance);
      expect([earwig.aimX, earwig.aimY]).toEqual([0, 1]);
    }
    // Three rows at each edge.
    expect(new Set(earwigs.map((earwig) => earwig.row))).toEqual(new Set([0, 1, 2]));
  });

  test("crawl to the height of Seven, blink, and sweep across the field at that height", () => {
    const state = earwigGame();
    state.player.y = -250;
    runUntil(state, () => earwigsOf(state).some((earwig) => earwig.state === "crawling"));
    const attacker = earwigsOf(state).find((earwig) => earwig.state === "crawling")!;
    // The first attack is at the left edge, by the earwig nearest to the height of Seven: the lowest one.
    expect(attacker.side).toBe(-1);
    expect(attacker.row).toBe(2);
    expect(isArmored(attacker)).toBe(true);

    runUntil(state, () => attacker.state === "snapping", 3);
    expect(attacker.y).toBeCloseTo(-250, 0);
    expect(isArmored(attacker)).toBe(false);
    // Seven moves away: the line of the sweep stays.
    state.player.y = 100;
    runUntil(state, () => attacker.state === "sweeping", 2);
    const xs: number[] = [];
    const ys = new Set<number>();
    runUntil(
      state,
      () => {
        if (attacker.state !== "sweeping") return true;
        xs.push(attacker.x);
        ys.add(Math.round(attacker.y));
        return false;
      },
      4,
    );
    expect(Math.min(...xs)).toBeLessThan(-FIELD.width / 2 + 100);
    expect(Math.max(...xs)).toBeGreaterThan(FIELD.width / 2);
    expect([...ys]).toEqual([-250]);
    // It crawls in again, at its own edge, and sits on its stem.
    expect(attacker.state).toBe("returning");
    expect(attacker.x).toBeLessThan(-FIELD.width / 2);
    runUntil(state, () => attacker.state === "clinging", 2);
    expect(attacker.y).toBeCloseTo(stemPlaceOf(state.wave.earwigs!, attacker, state.tick).y, 0);
  });

  test("attack at the left and the right edge in turn", () => {
    const state = earwigGame();
    const sides: number[] = [];
    runUntil(
      state,
      () => {
        for (const earwig of earwigsOf(state)) {
          if (earwig.state === "crawling" && earwig.stateTicks === 1) sides.push(earwig.side);
        }
        return sides.length >= 4;
      },
      20,
    );
    expect(sides).toEqual([-1, 1, -1, 1]);
  });

  test("let the other edge attack when no earwig sits at one edge", () => {
    const state = earwigGame();
    run(state, EARWIG.firstAttackSeconds - 0.1);
    // Only the earwigs at the right edge are left.
    state.enemies = earwigsOf(state).filter((earwig) => earwig.side === 1);
    run(state, 0.2);
    expect(earwigsOf(state).filter((earwig) => earwig.state === "crawling")).toHaveLength(1);
  });

  test("do not attack after the end of the game", () => {
    const state = earwigGame();
    state.over = "lost";
    run(state, EARWIG.firstAttackSeconds + 1);
    expect(earwigsOf(state).some((earwig) => earwig.state === "crawling")).toBe(false);
  });

  test("take only a part of the force of a stone on their wing covers, and the full gas", () => {
    const state = earwigGame();
    run(state, EARWIG.firstAttackSeconds - 0.1);
    const earwig = earwigsOf(state)[0]!;
    stoneAt(state, earwig.x, earwig.y - 10);
    const events: SimEvent[] = [];
    seedHits(state, events);
    expect(events).toEqual([
      { type: "armor-hit", x: earwig.x, y: earwig.y - 10 },
      { type: "enemy-hit", id: earwig.id },
    ]);
    expect(state.seeds).toHaveLength(0);
    expect(earwig.hitPoints).toBeCloseTo(EARWIG.hitPoints - 8 * EARWIG.armorFactor, 5);
    // About 7 stones of level 1 kill an earwig with closed covers.
    expect(Math.ceil(EARWIG.hitPoints / (8 * EARWIG.armorFactor))).toBe(7);
    earwig.hitPoints = EARWIG.hitPoints;

    state.puffs.push({
      x: earwig.x,
      y: earwig.y,
      prevX: earwig.x,
      prevY: earwig.y,
      speedX: 0,
      speedY: 0,
      age: 0,
      life: 100,
      radius: 20,
      startRadius: 20,
      endRadius: 20,
      damage: 1,
      look: 0,
    });
    gasHits(state, []);
    expect(earwig.hitPoints).toBe(EARWIG.hitPoints - 1);
  });

  test("die from one stone while their fans are open, and the open fans are a larger target", () => {
    const state = earwigGame();
    run(state, EARWIG.firstAttackSeconds - 0.1);
    const earwig = earwigsOf(state)[0]!;
    earwig.state = "snapping";
    // Out of the body, but in the open fans.
    stoneAt(state, earwig.x + EARWIG.radius + 7 + 5, earwig.y);
    const events: SimEvent[] = [];
    seedHits(state, events);
    expect(state.enemies).not.toContain(earwig);
    expect(events).toContainEqual({
      type: "enemy-died",
      id: earwig.id,
      kind: "earwig",
      x: earwig.x,
      y: earwig.y,
    });
  });
});
