import { describe, expect, it } from "vitest";
import { COMPANION } from "../content/gifts.ts";
import { seedsOf } from "../content/weapons.ts";
import { createCompanion, moveCompanion } from "./companion.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { createState, type Enemy, type GameState } from "./state.ts";
import { NO_INPUT } from "./input.ts";
import { step } from "./step.ts";

/** A game with the firefly beside Seven, and with these enemies at these places. */
function game(places: readonly { x: number; y: number }[] = []): GameState {
  const state = createState();
  Object.assign(state.player, { x: 0, y: -200 });
  state.player.companion = createCompanion(state.player);
  const [first] = state.enemies;
  state.enemies = places.map(
    (place, index): Enemy =>
      ({
        ...structuredClone(first!),
        ...place,
        id: 900 + index,
        state: "formation",
      }) as Enemy,
  );
  return state;
}

function fly(state: GameState, ticks: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < ticks; tick++) {
    moveCompanion(state, events);
    state.tick += 1;
  }
  return events;
}

const FULL = ticksOf(COMPANION.seconds);

describe("the little firefly", () => {
  it("is not there without the gift", () => {
    const state = createState();
    expect(fly(state, 5)).toEqual([]);
    expect(state.player.companion).toBeNull();
    expect(state.seeds).toEqual([]);
  });

  it("follows Seven softly, and stays beside him", () => {
    const state = game();
    state.player.x = 300;
    fly(state, 1);
    const { companion } = state.player;
    expect(companion!.x).toBeLessThan(0);
    fly(state, 240);
    expect(Math.abs(companion!.x - (300 - COMPANION.beside))).toBeLessThan(25);
    expect(companion!.y).toBeLessThan(state.player.y);
  });

  it("changes to his right side at the left edge of the field", () => {
    const state = game();
    state.player.x = state.field.left + 40;
    fly(state, 240);
    expect(state.player.companion!.x).toBeGreaterThan(state.player.x);
  });

  it("shoots a weak small stone at the nearest enemy, about once a second", () => {
    const state = game([
      { x: 400, y: 200 },
      { x: -100, y: 100 },
    ]);
    const events = fly(state, FULL);
    expect(events).toEqual([expect.objectContaining({ type: "companion-shot" })]);
    const [stone] = state.seeds;
    expect(stone).toMatchObject({ kind: "stone", side: true, glow: { kind: "friend" } });
    expect(stone!.damage).toBe(seedsOf(state.player.level).damage * COMPANION.damage);
    // To the enemy at the left, a little to the left of straight up.
    expect(stone!.speedX).toBeLessThan(0);
    expect(stone!.speedY).toBeGreaterThan(Math.abs(stone!.speedX));
    expect(fly(state, FULL)).toHaveLength(1);
  });

  it("waits with a full light while no enemy is in its reach", () => {
    const state = game([{ x: 700, y: 440 }]);
    expect(fly(state, FULL * 3)).toEqual([]);
    state.enemies[0]!.x = 0;
    state.enemies[0]!.y = 100;
    expect(fly(state, 1)).toHaveLength(1);
  });

  it("does not shoot at an enemy that waits out of the field, or after the death of Seven", () => {
    const hidden = game([{ x: 0, y: 100 }]);
    hidden.enemies[0]!.state = "waiting";
    expect(fly(hidden, FULL * 2)).toEqual([]);
    const lost = game([{ x: 0, y: 100 }]);
    lost.over = "lost";
    expect(fly(lost, FULL * 2)).toEqual([]);
  });

  it("hurts an enemy in the game: its shot is a stone as the ones of Seven", () => {
    const state = createState();
    state.player.immortal = true;
    state.player.companion = createCompanion(state.player);
    const hits: SimEvent["type"][] = ["enemy-hit", "enemy-died"];
    let hit = false;
    for (let tick = 0; tick < 120 * 20 && !hit; tick++) {
      hit = step(state, NO_INPUT).some(({ type }) => hits.includes(type));
    }
    expect(hit).toBe(true);
  });
});
