import { describe, expect, test } from "vitest";
import { PEACOCK } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import { createState, type Caterpillar, type GameState, type Peacock } from "./state.ts";
import { runUntil } from "./testing.ts";

const GROUP = WAVES.peacocks.peacocks!;

const peacocksOf = (state: GameState): Peacock[] =>
  state.enemies.filter((enemy): enemy is Peacock => enemy.kind === "peacock");

/** A game with the peacock caterpillars, after the first one is in the field. Nothing can hurt Seven. */
function peacockGame(): { state: GameState; first: Peacock } {
  const state = createState(1, WAVES.peacocks);
  state.player.immortal = true;
  // Seven is far from the first caterpillar: it does not light its fuse.
  state.player.x = 700;
  const first = peacocksOf(state)[0]!;
  runUntil(state, () => first.state === "falling" && first.y < 300);
  return { state, first };
}

/** The speeds of the drops. */
const speeds = (state: GameState) =>
  state.drops.map((drop) => Math.round(Math.hypot(drop.speedX, drop.speedY)));

describe("the caterpillars of the peacock butterfly", () => {
  test("wait over the field and drift down one after the other, tougher than the caterpillar", () => {
    const state = createState(1, WAVES.peacocks);
    expect(peacocksOf(state)).toHaveLength(GROUP.count);
    expect(peacocksOf(state).every((peacock) => peacock.hitPoints === PEACOCK.hitPoints)).toBe(
      true,
    );
    const { first } = peacockGame();
    expect(first.state).toBe("falling");
  });

  test("a weapon kills one: it shoots two rings of spines, and one fast spine flies at Seven", () => {
    const { state, first } = peacockGame();
    const events: SimEvent[] = [];
    expect(hurt(state, first, 1, events)).toBe(false);
    expect(hurt(state, first, PEACOCK.hitPoints, events)).toBe(true);
    expect(state.drops).toHaveLength(PEACOCK.spines * 2);
    expect(speeds(state).filter((speed) => speed === PEACOCK.fastSpeed)).toHaveLength(
      PEACOCK.spines,
    );
    expect(speeds(state).filter((speed) => speed === PEACOCK.slowSpeed)).toHaveLength(
      PEACOCK.spines,
    );
    const toSeven = Math.atan2(state.player.y - first.y, state.player.x - first.x);
    const aimed = state.drops.filter(
      (drop) =>
        Math.abs(Math.atan2(drop.speedY, drop.speedX) - toSeven) < 1e-6 &&
        Math.round(Math.hypot(drop.speedX, drop.speedY)) === PEACOCK.fastSpeed,
    );
    expect(aimed).toHaveLength(1);
  });

  test("near Seven, it swells and bursts into its spines, without loot", () => {
    const { state, first } = peacockGame();
    state.player.x = first.x;
    state.player.y = first.y - 150;
    runUntil(state, () => first.state === "fusing", 1);
    runUntil(state, () => !peacocksOf(state).includes(first), 2);
    expect(state.drops.length).toBeGreaterThanOrEqual(PEACOCK.spines * 2);
    expect(state.loot).toHaveLength(0);
  });

  test("the burst of a caterpillar lights its fuse", () => {
    const state = createState(1, { caterpillars: { count: 1 }, peacocks: { count: 1 } });
    state.player.immortal = true;
    state.player.x = 700;
    const caterpillar = state.enemies.find(
      (enemy): enemy is Caterpillar => enemy.kind === "caterpillar",
    )!;
    const peacock = peacocksOf(state)[0]!;
    runUntil(state, () => caterpillar.state === "falling" && peacock.state === "falling");
    // Both hold still in their fuse, near each other. The fuse of the caterpillar is over now.
    caterpillar.state = "fusing";
    caterpillar.stateTicks = caterpillar.fuseTicks;
    peacock.state = "fusing";
    peacock.stateTicks = 0;
    peacock.x = caterpillar.x + 50;
    peacock.y = caterpillar.y;
    // Its own fuse would take 1 second: the burst lights a short fuse.
    runUntil(state, () => !state.enemies.includes(peacock), 0.3);
    expect(state.drops.length).toBeGreaterThanOrEqual(PEACOCK.spines * 2);
  });

  test("shoot no spines after the end of the game", () => {
    const { state, first } = peacockGame();
    state.over = "won";
    hurt(state, first, PEACOCK.hitPoints, []);
    expect(state.drops).toHaveLength(0);
  });
});
