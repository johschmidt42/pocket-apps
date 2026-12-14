import { describe, expect, it } from "vitest";
import { TALISMAN } from "../content/talismans.ts";
import { WAVES } from "../content/waves.ts";
import { seedsOf } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { circleMaple, placeOfMaple } from "./maple.ts";
import { createState, type GameState } from "./state.ts";

const { orbit, seconds, restSeconds, damage } = TALISMAN.maple;

/** Seven with the maple seed, and one ant in the field, far away. */
function withMaple(): GameState {
  const state = createState();
  state.player.maple = { angle: 0, restTicks: 0 };
  const ant = state.enemies[0]!;
  ant.state = "hovering";
  ant.x = -700;
  ant.y = 300;
  state.enemies = [ant];
  return state;
}

function circle(state: GameState, ticks = 1): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < ticks; tick++) circleMaple(state, events);
  return events;
}

describe("the maple seed", () => {
  it("flies in circles around Seven", () => {
    const state = withMaple();
    const { player } = state;
    const start = placeOfMaple(player, player.maple!);
    expect(start).toEqual({ x: player.x + orbit, y: player.y });
    circle(state, Math.round((seconds * TICKS_PER_SECOND) / 2));
    const half = placeOfMaple(player, player.maple!);
    expect(half.x).toBeLessThan(player.x - orbit * 0.95);
  });

  it("catches one enemy shot, rests, and comes back", () => {
    const state = withMaple();
    const { player } = state;
    const drop = {
      x: player.x + orbit,
      y: player.y,
      prevX: 0,
      prevY: 0,
      speedX: 0,
      speedY: 0,
      radius: 8,
    };
    state.drops = [drop, { ...drop }] as GameState["drops"];
    expect(circle(state)).toEqual([expect.objectContaining({ type: "maple-strike" })]);
    expect(state.drops).toHaveLength(1);
    const rest = Math.round(restSeconds * TICKS_PER_SECOND);
    expect(player.maple!.restTicks).toBe(rest);
    expect(circle(state, rest)).toEqual([]);
    expect(player.maple!.restTicks).toBe(0);
  });

  it("hits an enemy with the force of some stones, and can kill it", () => {
    const state = withMaple();
    const ant = state.enemies[0]!;
    ant.x = state.player.x + orbit;
    ant.y = state.player.y;
    ant.hitPoints = 1000;
    circle(state);
    expect(1000 - ant.hitPoints).toBeCloseTo(seedsOf(state.player.level).damage * damage);
    state.player.maple = { angle: 0, restTicks: 0 };
    ant.hitPoints = 1;
    expect(circle(state).map(({ type }) => type)).toEqual(["enemy-died", "maple-strike"]);
    expect(state.enemies).toEqual([]);
  });

  it("hits a cuckoo wasp in its flight, but not one that is a hard ball", () => {
    const state = withMaple();
    const wasp = createState(1, WAVES.cuckoowasps).enemies.find(
      ({ kind }) => kind === "cuckoowasp",
    );
    if (wasp?.kind !== "cuckoowasp") throw new Error("No cuckoo wasp.");
    wasp.x = state.player.x + orbit;
    wasp.y = state.player.y;
    state.enemies = [wasp];
    wasp.state = "balled";
    expect(circle(state)).toEqual([]);
    state.player.maple = { angle: 0, restTicks: 0 };
    wasp.state = "gliding";
    expect(circle(state).map(({ type }) => type)).toContain("maple-strike");
  });

  it("does nothing without the talisman, and after the last spot of Seven", () => {
    const state = withMaple();
    state.over = "lost";
    circle(state, 5);
    expect(state.player.maple).toEqual({ angle: 0, restTicks: 0 });
    state.over = null;
    state.player.maple = null;
    expect(circle(state)).toEqual([]);
  });
});
