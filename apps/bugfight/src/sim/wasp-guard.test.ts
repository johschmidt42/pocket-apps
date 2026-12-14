import { describe, expect, test } from "vitest";
import { WASP_GUARD } from "../content/waspqueen.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { createState, type GuardFormation, type WaspQueen } from "./state.ts";
import { runUntil } from "./testing.ts";
import { callGuard, guardLine, livingGuards, placeOf } from "./wasp-guard.ts";

/** The guard flies around the queen, who hovers for a long time. */
function fight() {
  const state = createState(1, BOSS_WAVES.waspqueen);
  state.player.immortal = true;
  const boss = state.enemies.find((enemy): enemy is WaspQueen => enemy.kind === "waspqueen")!;
  runUntil(state, () => boss.state === "hovering");
  boss.attackTicks = 100000;
  callGuard(state, 0.2);
  runUntil(state, () => livingGuards(state).every((guard) => guard.state === "flying"), 4);
  return { state, boss, guards: livingGuards(state) };
}

function form(boss: WaspQueen, formation: GuardFormation) {
  boss.formation = formation;
  boss.formationTicks = 0;
}

const thrustsOf = (events: readonly SimEvent[]) =>
  events.filter((event) => event.type === "wasp-queen-thrust").length;

describe("the guard of the wasp queen", () => {
  test("it hatches out of its cells, and only the missing wasps come again", () => {
    const { state, guards } = fight();
    expect(guards).toHaveLength(WASP_GUARD.count);
    state.enemies = state.enemies.filter((enemy) => enemy.id !== guards[3]!.id);
    callGuard(state, 1);
    const slots = livingGuards(state).map((guard) => guard.slot);
    expect(slots.toSorted((one, other) => one - other)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  test("the ring turns around her and looks away from her", () => {
    const { state, boss, guards } = fight();
    const until = state.tick + 200;
    runUntil(state, () => state.tick > until, 3);
    for (const guard of guards) {
      const out = { x: guard.x - boss.x, y: guard.y - boss.y };
      const far = Math.hypot(out.x, out.y);
      expect(Math.abs(far - WASP_GUARD.ring)).toBeLessThan(45);
      expect((out.x * guard.aimX + out.y * guard.aimY) / far).toBeGreaterThan(0.8);
    }
  });

  test("the fan shoots one sting from each wasp at each call", () => {
    const { state, boss } = fight();
    form(boss, "fan");
    const events = runUntil(state, () => boss.formationTicks > 2.4 * 120, 4);
    expect(thrustsOf(events)).toBe(WASP_GUARD.count * WASP_GUARD.fanShots);
  });

  test("the phalanx lines up, shows its lanes, thrusts down and comes back from the top", () => {
    const { state, boss, guards } = fight();
    form(boss, "phalanx");
    expect(guardLine(guards[0]!)).toBeNull();
    runUntil(state, () => guards.every((guard) => guard.state === "aiming"), 3);
    expect(new Set(guards.map((guard) => guard.y))).toEqual(new Set([WASP_GUARD.phalanxY]));
    expect(guardLine(guards[0]!)).toMatchObject({ aimX: 0, aimY: -1 });
    runUntil(state, () => guards.every((guard) => guard.state === "thrusting"), 2);
    runUntil(state, () => guards.every((guard) => guard.state === "flying"), 3);
    expect(guards[0]!.y).toBeGreaterThan(FIELD.height / 2 - 80);
  });

  test("a gap between two lanes is wide enough for Seven", () => {
    const { boss } = fight();
    form(boss, "phalanx");
    const gap = placeOf(boss, 1).place.x - placeOf(boss, 0).place.x;
    expect(gap - 2 * WASP_GUARD.radius).toBeGreaterThan(90);
  });

  test("while she fences, the guard waits at the sides of the top edge", () => {
    const { boss } = fight();
    form(boss, "parade");
    for (let slot = 0; slot < WASP_GUARD.count; slot++) {
      const { place } = placeOf(boss, slot);
      expect(Math.abs(place.x)).toBeGreaterThan(480);
      expect(place.y).toBeGreaterThan(350);
    }
  });
});
