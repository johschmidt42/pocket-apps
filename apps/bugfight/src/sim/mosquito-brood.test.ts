import { describe, expect, test } from "vitest";
import {
  EGG_RAFT,
  GIANT_MOSQUITO as BOSS,
  HATCHLING,
  MOSQUITO_DOUBLE,
  WRIGGLER,
} from "../content/giantmosquito.ts";
import { countOf, inPhase, startAttack } from "./giantmosquito-testing.ts";
import { hurt } from "./hits.ts";
import { layRaft, livingDoubles, moveDouble, ripeness, wrigglerUnder } from "./mosquito-brood.ts";
import type { EggRaft, GameState, Hatchling, Wriggler } from "./state.ts";
import { runUntil } from "./testing.ts";

const raftsOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is EggRaft => enemy.kind === "eggraft");
const larvaeOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is Wriggler => enemy.kind === "wriggler");
const youngOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is Hatchling => enemy.kind === "hatchling");

/** A raft on the water. She waits. */
function withRaft(count = 1) {
  const { state, boss } = inPhase(2);
  boss.attackTicks = 100_000;
  for (let index = 0; index < count; index++) layRaft(state, { x: -200 + index * 130, y: 80 }, []);
  return { state, boss };
}

describe("her children", () => {
  test("a raft falls on the water, gets ripe, and its larvae jerk out of it under the water", () => {
    const { state } = withRaft();
    const raft = raftsOf(state)[0]!;
    expect(ripeness(raft)).toBe(0);
    runUntil(state, () => ripeness(raft) > 0.9);
    expect(raft.state).toBe("swimming");
    const events = runUntil(state, () => larvaeOf(state).length > 0);
    expect(countOf(events, "giant-mosquito-hatch")).toBe(1);
    expect(raftsOf(state)).toHaveLength(0);
    const larvae = larvaeOf(state);
    expect(larvae).toHaveLength(EGG_RAFT.larvae);
    expect(wrigglerUnder(larvae[0]!)).toBe(1);
    runUntil(state, () => larvae[0]!.state === "hanging");
    expect(wrigglerUnder(larvae[0]!)).toBe(0);
    expect(Math.hypot(larvae[0]!.x - raft.x, larvae[0]!.y - raft.y)).toBeGreaterThan(60);
  });

  test("a young mosquito comes out of a larva, turns to Seven, blinks, stings and is gone", () => {
    const { state } = withRaft();
    const events = runUntil(state, () => youngOf(state).length === EGG_RAFT.larvae);
    expect(countOf(events, "giant-mosquito-fly")).toBe(EGG_RAFT.larvae);
    const young = youngOf(state)[0]!;
    runUntil(state, () => young.state === "warning");
    const { aimX, aimY } = young;
    state.player.x = 500;
    runUntil(state, () => young.state === "stinging");
    expect([young.aimX, young.aimY]).toEqual([aimX, aimY]);
    expect(Math.hypot(aimX, aimY)).toBeCloseTo(1);
    runUntil(state, () => youngOf(state).length === 0, 8);
    expect(HATCHLING.warnSeconds).toBeGreaterThan(0.3);
  });

  test("there are never too many of them", () => {
    const { state } = withRaft(5);
    runUntil(state, () => raftsOf(state).length === 0);
    expect(larvaeOf(state)).toHaveLength(WRIGGLER.most);
  });
});

describe("her doubles", () => {
  test("a double bursts into midges, and its mark goes out", () => {
    const { state, boss } = inPhase(4);
    startAttack(state, boss, "mirror");
    const events = runUntil(state, () => boss.state === "posing");
    const double = livingDoubles(state)[0]!;
    hurt(state, double, MOSQUITO_DOUBLE.hitPoints * 2, events);
    expect(state.drops.filter(({ look }) => look === "midge")).toHaveLength(MOSQUITO_DOUBLE.midges);
    expect(boss.marks).toHaveLength(BOSS.mirror.count - 1);
    expect(boss.marks.some(({ slot }) => slot === double.place.slot)).toBe(false);
    expect(state.loot).toHaveLength(0);
  });

  test("a double does what she does, and nothing without her", () => {
    const { state, boss } = inPhase(4);
    startAttack(state, boss, "mirror");
    runUntil(state, () => boss.state === "posing");
    const double = livingDoubles(state)[0]!;
    runUntil(state, () => boss.state === "thrusting");
    moveDouble(state, double);
    expect(double.state).toBe("thrusting");
    const { x } = double;
    state.enemies = state.enemies.filter((enemy) => enemy !== boss);
    moveDouble(state, double);
    expect(double.x).toBe(x);
  });
});
