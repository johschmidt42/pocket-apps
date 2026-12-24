import { describe, expect, test } from "vitest";
import { FOG_CROW as BOSS } from "../content/fogcrow.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { fightFogCrow } from "./bot-fogcrow.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { throwThing, crowThingsOf } from "./fogcrow-things.ts";
import { distanceToLine } from "./geometry.ts";
import { createState, type FogCrow, type GameState } from "./state.ts";

const USUAL = { x: 0, y: -300 };

/** The fight: she sits at the top edge, and Seven is under her. No thing lies around. */
function fight(changes: Partial<FogCrow> = {}): { state: GameState; boss: FogCrow } {
  const state = createState(1, BOSS_WAVES.fogcrow, { again: true });
  state.enemies = state.enemies.filter(({ kind }) => kind !== "crowthing");
  const boss = state.enemies.find((enemy): enemy is FogCrow => enemy.kind === "fogcrow")!;
  Object.assign(boss, { state: "watching", stateTicks: 0, x: 0, y: 430, air: 0 }, changes);
  Object.assign(state.player, { x: 0, y: -100 });
  return { state, boss };
}

const far = (one: { x: number; y: number }, other: { x: number; y: number }) =>
  Math.hypot(one.x - other.x, one.y - other.y);

describe("the bot against the Fog Crow", () => {
  test("it flies under her head and fires", () => {
    const { state } = fight();
    const want = fightFogCrow(state, USUAL)!;
    expect(want.fire).toBe(true);
    expect(Math.abs(want.x)).toBeLessThan(30);
  });

  test("without her, and before her start, it does nothing", () => {
    expect(fightFogCrow(createState(1, BOSS_WAVES.roachking), USUAL)).toBeUndefined();
    expect(fightFogCrow(fight({ state: "waiting" }).state, USUAL)).toBeUndefined();
  });

  test("it gets out of the mark of her beak when the mark is fixed, not before", () => {
    const mark = { x: 0, y: -100 };
    const early = fight({ state: "aiming", markX: 0, markY: -100, stateTicks: 1 });
    expect(Math.abs(fightFogCrow(early.state, USUAL)!.x)).toBeLessThan(30);
    const late = ticksOf(BOSS.phases[1].aimSeconds - 0.05);
    for (const changes of [
      { state: "aiming", stateTicks: late },
      { state: "pecking", stateTicks: 5 },
    ] as const) {
      const { state } = fight({ ...changes, markX: 0, markY: -100 });
      expect(far(fightFogCrow(state, USUAL)!, mark)).toBeGreaterThan(BOSS.peck.radius);
    }
  });

  test("it gets out of her shade before she falls, and does not fire at a shade", () => {
    for (const changes of [
      { state: "gliding", stateTicks: ticksOf(BOSS.shade.glideSeconds - 0.1) },
      { state: "falling", stateTicks: 2 },
    ] as const) {
      const { state } = fight({ ...changes, air: 1, markX: 0, markY: -100 });
      const want = fightFogCrow(state, USUAL)!;
      expect(want.fire).toBe(false);
      expect(far(want, { x: 0, y: -100 })).toBeGreaterThan(BOSS.shade.thudRadius);
    }
    const { state } = fight({ state: "hopping", toX: 0, toY: -100 });
    expect(far(fightFogCrow(state, USUAL)!, { x: 0, y: -100 })).toBeGreaterThan(BOSS.radius);
  });

  test("it gets out of a lane of her flock", () => {
    const lane = { x: -1150, y: -100, aimX: 1, aimY: 0 };
    const { state } = fight({
      flock: [
        { ...lane, ticks: 0 },
        { ...lane, ticks: 60 },
      ],
    });
    const want = fightFogCrow(state, USUAL)!;
    const line = { from: lane, to: { x: 1150, y: -100 } };
    expect(distanceToLine(line, want)).toBeGreaterThan(BOSS.flock.radius);
  });

  test("it goes to the gap in a row of feathers", () => {
    const { state } = fight({ state: "beating" });
    for (let x = -800; x <= 800; x += 96) {
      if (Math.abs(x - 200) < 105) continue;
      state.drops.push({
        ...{ x, y: 60, prevX: x, prevY: 60, speedX: 0, speedY: -330 },
        ...{ radius: 17, look: "crowblade" },
      });
    }
    expect(fightFogCrow(state, USUAL)!.x).toBeGreaterThan(60);
  });

  test("it shoots a thing that lies around, keeps away from one that flies, and then goes for her neck", () => {
    const { state, boss } = fight();
    throwThing(state, "cap", { x: 300, y: 100 }, { x: 300, y: 0 }, 1);
    throwThing(state, "coin", { x: -300, y: 100 }, { x: -300, y: 0 }, 1);
    const [cap, coin] = crowThingsOf(state);
    for (const thing of [cap!, coin!])
      Object.assign(thing, { state: "lying", speedX: 0, speedY: 0 });
    cap!.shoved = 100;
    expect(fightFogCrow(state, USUAL)!.x).toBeGreaterThan(40);
    Object.assign(coin!, { x: 0, y: 0, state: "sliding", speedX: 0, speedY: -700 });
    expect(Math.abs(fightFogCrow(state, USUAL)!.x)).toBeGreaterThan(40);
    state.enemies = [boss];
    boss.state = "craving";
    expect(fightFogCrow(state, USUAL)!.fire).toBe(true);
  });
});
