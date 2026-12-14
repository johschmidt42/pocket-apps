import { describe, expect, test } from "vitest";
import { DRAGONFLY } from "../content/dragonfly.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { fightDragonfly } from "./bot-dragonfly.ts";
import { createState, type Dragonfly } from "./state.ts";

/** A fight with the boss over Seven, in this state. It looks straight down. */
function fight(changes: Partial<Dragonfly>) {
  const state = createState(1, BOSS_WAVES.dragonfly);
  const boss = state.enemies.find((enemy): enemy is Dragonfly => enemy.kind === "dragonfly")!;
  Object.assign(boss, { x: 0, y: 230, aimX: 0, aimY: -1, deep: 0 }, changes);
  Object.assign(state.player, { x: 10, y: -200 });
  return { state, want: { x: 0, y: -200 } };
}

describe("the bot against the Emperor Dragonfly", () => {
  test("without it, and while no attack comes, the bot goes on as it wants", () => {
    const place = { x: 0, y: 0 };
    expect(fightDragonfly(createState(1, FIRST_WAVE), place)).toBeUndefined();
    const { state, want } = fight({ state: "floating" });
    expect(fightDragonfly(state, want)).toBeUndefined();
  });

  test("it gets off the line of the mask, but it needs a moment to see that the line is fixed", () => {
    const aiming = fight({ state: "masking", stateTicks: 70, armReach: 600 });
    expect(fightDragonfly(aiming.state, aiming.want)).toBeUndefined();
    const { state, want } = fight({ state: "shooting", armReach: 600 });
    expect(Math.abs(fightDragonfly(state, want)!.x)).toBeGreaterThan(80);
    // A place beside the line is safe.
    expect(fightDragonfly(state, { x: 10, y: -200 })).toBeDefined();
    state.player.x = 400;
    expect(fightDragonfly(state, { x: 420, y: -200 })).toBeUndefined();
  });

  test("it gets out of the boiling water, and off the line of the hunt", () => {
    const boil = fight({ state: "boiling", x: 0, y: -200 });
    const out = fightDragonfly(boil.state, boil.want)!;
    expect(Math.hypot(out.x, out.y + 200)).toBeGreaterThan(DRAGONFLY.surge.reach);
    const changes = { state: "locked", markX: 0, markY: -200, toX: 0, toY: -350 } as const;
    const early = fight({ ...changes, stateTicks: 5 });
    expect(fightDragonfly(early.state, early.want)).toBeUndefined();
    const late = fight({ ...changes, stateTicks: 30 });
    expect(Math.abs(fightDragonfly(late.state, late.want)!.x)).toBeGreaterThan(80);
  });

  test("it looks for a way through many drops, and stays in the field", () => {
    const { state, want } = fight({ state: "hovering" });
    for (const x of [-30, 10, 50])
      state.drops.push({
        ...{ x, y: -150, prevX: x, prevY: -150 },
        ...{ speedX: 0, speedY: -300, radius: 12 },
      });
    const place = fightDragonfly(state, want)!;
    expect(Math.hypot(place.x - want.x, place.y - want.y)).toBeGreaterThan(40);
    const corner = fight({ state: "boiling", x: 760, y: -400 });
    Object.assign(corner.state.player, { x: 750, y: -400 });
    const safe = fightDragonfly(corner.state, { x: 750, y: -400 })!;
    expect(safe.x).toBeLessThanOrEqual(760);
    expect(safe.y).toBeGreaterThanOrEqual(-410);
  });
});
