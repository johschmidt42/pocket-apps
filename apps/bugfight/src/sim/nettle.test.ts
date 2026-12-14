import { expect, it } from "vitest";
import { TALISMAN } from "../content/talismans.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { NO_INPUT } from "./input.ts";
import { stingBack } from "./nettle.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

const { radius, clear } = TALISMAN.nettle;

/** An enemy shot that stands at this place. */
function dropAt(x: number, y: number): GameState["drops"][number] {
  return {
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: 0,
    speedY: 0,
    radius: 8,
  };
}

/** Seven with the nettle (or not) and an enemy shot on him: the tick of the hit, and the next one. */
function hit(state: GameState, talisman = true): SimEvent[] {
  const { player } = state;
  if (talisman) player.talismans = ["nettle"];
  state.drops.push(dropAt(player.x, player.y));
  return [...step(state, NO_INPUT), ...step(state, NO_INPUT)];
}

it("stings back at a hit: the shots around Seven are gone, and the enemies near him are hurt", () => {
  const state = createState();
  const { player } = state;
  const [near, far] = state.enemies.slice(0, 2);
  for (const [ant, away] of [
    [near!, radius - 40],
    [far!, radius + 160],
  ] as const) {
    Object.assign(ant, { state: "hovering", x: player.x + away, y: player.y, hitPoints: 1000 });
  }
  state.enemies = [near!, far!];
  state.drops = [dropAt(player.x + clear - 20, player.y), dropAt(player.x + clear + 60, player.y)];
  player.nettleStings = true;
  const events: SimEvent[] = [];
  stingBack(state, events);
  // One hit, one burst.
  stingBack(state, events);
  expect(events.filter(({ type }) => type === "nettle-burst")).toHaveLength(1);
  expect(near!.hitPoints).toBeLessThan(1000);
  expect(far!.hitPoints).toBe(1000);
  expect(state.drops).toHaveLength(1);
});

it("stings back too when the acorn cap takes the hit, but not without the talisman", () => {
  const plain = hit(createState()).map(({ type }) => type);
  expect(plain).toEqual(expect.arrayContaining(["player-hit", "nettle-burst"]));
  const capped = createState();
  capped.player.acorn = true;
  const types = hit(capped).map(({ type }) => type);
  expect(types).toEqual(expect.arrayContaining(["acorn-broken", "nettle-burst"]));
  expect(hit(createState(), false).some(({ type }) => type === "nettle-burst")).toBe(false);
});

it("can kill a boss: the game is won as after each other hit", () => {
  const state = createState(1, BOSS_WAVES.seedcracker);
  const { player } = state;
  const boss = state.enemies[0]!;
  Object.assign(boss, { state: "hovering", x: player.x, y: player.y + 200, hitPoints: 0.5 });
  player.talismans = ["nettle"];
  player.nettleStings = true;
  const types = step(state, NO_INPUT).map(({ type }) => type);
  expect(types).toContain("enemy-died");
  expect(state.enemies).toEqual([]);
});
