import { expect, it } from "vitest";
import { TALISMAN } from "../content/talismans.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { playerHits } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { isLotusReady } from "./lotus.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

/** A game without enemies in which Seven has the leaf. */
function withLeaf(): GameState {
  const state = createState();
  state.enemies = state.enemies.slice(0, 1);
  state.player.talismans = ["lotus"];
  state.player.lotus = { restTicks: 0 };
  return state;
}

/** An enemy shot touches Seven in the next tick. Returns the events. */
function shootAt(state: GameState) {
  const { x, y } = state.player;
  state.drops.push({ x, y, prevX: x, prevY: y, speedX: 0, speedY: 0, radius: 8 });
  return step(state, NO_INPUT).map(({ type }) => type);
}

it("lets a shot roll off, and the next one hits him until the leaf is dry", () => {
  const state = withLeaf();
  const { player } = state;
  const spots = player.spots;
  expect(isLotusReady(player)).toBe(true);
  expect(shootAt(state)).toContain("lotus-pearl");
  expect(state.drops).toHaveLength(0);
  expect(player.spots).toBe(spots);
  expect(isLotusReady(player)).toBe(false);
  // Another shot of the same volley rolls off too, without a pearl of its own.
  expect(shootAt(state)).not.toContain("player-hit");
  player.lotus = { restTicks: 5 };
  expect(shootAt(state)).toContain("player-hit");
  for (let tick = 0; tick < 5; tick++) step(state, NO_INPUT);
  expect(isLotusReady(player)).toBe(true);
  player.safeTicks = 0;
  expect(shootAt(state)).toContain("lotus-pearl");
  expect(player.lotus.restTicks).toBe(TALISMAN.lotus.restSeconds * TICKS_PER_SECOND);
});

it("goes before the acorn cap: the cap stays for the next hit", () => {
  const state = withLeaf();
  state.player.acorn = true;
  expect(shootAt(state)).not.toContain("acorn-broken");
  expect(state.player.acorn).toBe(true);
  state.player.lotus = { restTicks: 100 };
  expect(shootAt(state)).toContain("acorn-broken");
});

it("does not help against the body of an enemy, and does nothing without the talisman", () => {
  const state = withLeaf();
  const { player } = state;
  Object.assign(state.enemies[0]!, { state: "hovering", x: player.x, y: player.y });
  const events: SimEvent[] = [];
  playerHits(state, events);
  expect(events.map(({ type }) => type)).toContain("player-hit");
  expect(isLotusReady(player)).toBe(true);
  expect(shootAt(createState())).toContain("player-hit");
});
