import { describe, expect, it } from "vitest";
import { TALISMAN } from "../content/talismans.ts";
import { PLAYER } from "../content/tuning.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type GameState, type Pollen } from "./state.ts";
import { step } from "./step.ts";
import { wearTalismans } from "./upgrades.ts";

const FIRE: Input = { ...NO_INPUT, fire: true };

/** A game with one ant far away that never spits, and Seven with these talismans in the bottom left corner. */
function game(worn: Parameters<typeof wearTalismans>[1]): GameState {
  const state = createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 1, swayDistance: 0 } });
  const ant = state.enemies[0]!;
  ant.state = "formation";
  ant.x = 700;
  ant.y = 400;
  Object.assign(state.player, { x: -700, y: -400, primary: "seeds", weapon: "seeds" });
  wearTalismans(state.player, worn);
  return state;
}

/** Pollen with this number of grains on Seven: he collects it in the next tick. */
function pollenOn(state: GameState, grains: number): Pollen {
  const { x, y } = state.player;
  return {
    ...{ kind: "pollen", x, y, prevX: x, prevY: y, speedX: 0, speedY: 0 },
    ...{ grains, radius: 9, bounces: 0, restTicks: 0 },
  };
}

/** An enemy shot that stands on Seven. */
function dropOn(state: GameState): GameState["drops"][number] {
  const { x, y } = state.player;
  return { x, y, prevX: x, prevY: y, speedX: 0, speedY: 0, radius: 8 };
}

const worked = (events: SimEvent[], talisman: string) =>
  events.filter((event) => event.type === "talisman-worked" && event.talisman === talisman);

describe("the honeycomb", () => {
  it("gives a spot back for each full count of grains, but not more spots than at the start", () => {
    const { grains } = TALISMAN.honeycomb;
    const state = game(["honeycomb"]);
    state.player.spots = PLAYER.spots - 2;
    state.loot.push(pollenOn(state, grains - 1));
    const first = step(state, NO_INPUT);
    expect(worked(first, "honeycomb")).toEqual([]);
    expect(state.player.spots).toBe(PLAYER.spots - 2);
    // One grain more fills it. Three more counts: one gives a spot, and the last count finds all spots full.
    state.loot.push(pollenOn(state, 1 + grains * 2));
    const events = step(state, NO_INPUT);
    expect(worked(events, "honeycomb")).toHaveLength(2);
    expect(state.player.spots).toBe(PLAYER.spots);
  });

  it("does nothing without the talisman", () => {
    const state = game([]);
    state.player.spots = 1;
    state.loot.push(pollenOn(state, TALISMAN.honeycomb.grains * 3));
    step(state, NO_INPUT);
    expect(state.player.spots).toBe(1);
  });
});

describe("the bee sting", () => {
  it("makes each eighth shot a sting: it hits harder and flies through all enemies", () => {
    const state = game(["sting"]);
    const shots: SimEvent[] = [];
    let sting: GameState["seeds"][number] | undefined;
    for (let tick = 0; tick < 240 && sting === undefined; tick++) {
      const events = step(state, FIRE);
      shots.push(...events);
      if (worked(events, "sting").length > 0) sting = state.seeds.at(-1);
    }
    expect(shots.filter(({ type }) => type === "seed-shot")).toHaveLength(TALISMAN.sting.every);
    const plain = state.seeds[0]!;
    expect(sting).toMatchObject({
      damage: plain.damage * TALISMAN.sting.damage,
      glow: { kind: "fresh" },
    });
    expect(sting!.pierce).toBeGreaterThan(100);
    expect(plain.pierce).toBe(0);
  });

  it("does nothing without the talisman", () => {
    const state = game([]);
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 120; tick++) events.push(...step(state, FIRE));
    expect(worked(events, "sting")).toEqual([]);
    expect(state.seeds.every(({ pierce }) => pierce === 0)).toBe(true);
  });
});

describe("the silk cocoon", () => {
  /** An enemy shot hits Seven: the tick of the hit, and the next one. Then he is safe no more. */
  function hit(state: GameState): SimEvent[] {
    state.drops.push(dropOn(state));
    const events = [...step(state, NO_INPUT), ...step(state, NO_INPUT)];
    state.player.safeTicks = 0;
    return events;
  }

  it("takes the deadly hit one time: Seven keeps one spot, and the next deadly hit ends the game", () => {
    const state = game(["cocoon"]);
    state.player.spots = 1;
    const saved = hit(state);
    expect(worked(saved, "cocoon")).toHaveLength(1);
    expect(state.player.spots).toBe(TALISMAN.cocoon.spots);
    expect(state.over).toBeNull();
    hit(state);
    expect(state.over).toBe("lost");
  });

  it("waits for the deadly hit: a hit before it costs a spot as always", () => {
    const state = game(["cocoon"]);
    state.player.spots = 2;
    expect(worked(hit(state), "cocoon")).toEqual([]);
    expect(state.player).toMatchObject({ spots: 1, cocoon: true });
  });

  it("is ready again in each level", () => {
    const state = game(["cocoon"]);
    state.player.cocoon = false;
    wearTalismans(state.player, ["cocoon"]);
    expect(state.player.cocoon).toBe(true);
    wearTalismans(state.player, []);
    expect(state.player.cocoon).toBe(false);
  });
});
