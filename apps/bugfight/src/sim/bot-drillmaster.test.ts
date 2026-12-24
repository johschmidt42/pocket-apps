import { describe, expect, test } from "vitest";
import { DRILL_LOG, DRILLMASTER as BOSS } from "../content/drillmaster.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { fightDrillmaster } from "./bot-drillmaster.ts";
import { openHoles } from "./drillmaster-body.ts";
import { drillLogsOf, rollTrunks, throwCore, trunkX, wakeGrubs } from "./drillmaster-things.ts";
import { newSeam, openHole } from "./drillmaster-wood.ts";
import { pushDrop } from "./dragonfly-body.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { createState, type Drillmaster, type GameState } from "./state.ts";

const PLACE = { x: 0, y: -290 };

/** The fight: he hangs over Seven. */
function fight(changes: Partial<Drillmaster> = {}): { state: GameState; boss: Drillmaster } {
  const state = createState(1, BOSS_WAVES.drillmaster, { again: true });
  const boss = state.enemies.find((enemy): enemy is Drillmaster => enemy.kind === "drillmaster")!;
  Object.assign(boss, { state: "hovering", stateTicks: 0, x: 0, y: 215 }, changes);
  Object.assign(state.player, PLACE);
  return { state, boss };
}

describe("the bot against the Drillmaster", () => {
  test("in other fights and in his cries it does its usual way", () => {
    expect(fightDrillmaster(createState(1, FIRST_WAVE))).toBeUndefined();
    expect(fightDrillmaster(fight({ state: "roaring" }).state)).toBeUndefined();
  });

  test("it stays under him and fires", () => {
    expect(fightDrillmaster(fight().state)).toMatchObject({ ...PLACE, fire: true });
    const far = fight({ x: 400 });
    const want = fightDrillmaster(far.state)!;
    expect(want.x).toBeGreaterThan(300);
    expect(want.fire).toBe(false);
  });

  test("it flies out of the way of a splinter", () => {
    const { state } = fight();
    pushDrop(state, { x: 0, y: -100 }, -Math.PI / 2, 300, 10, "splinter");
    expect(Math.abs(fightDrillmaster(state)!.x)).toBeGreaterThan(20);
  });

  test("while his drill turns, it shoots into an open hole, and leaves the tip alone", () => {
    const { state, boss } = fight({ state: "tunneling", x: -500, y: -100 });
    openHole(boss, { x: 190, y: 225 });
    openHole(boss, { x: 570, y: 220 });
    expect(fightDrillmaster(state)!.x).toBeCloseTo(190);
    state.player.x = 190;
    expect(fightDrillmaster(state)!.fire).toBe(true);
    // A grub sits in it: the other one is free.
    wakeGrubs(state, openHoles(boss), 1, []);
    expect(fightDrillmaster(state)!.x).toBeGreaterThan(400);
    // The tip comes at it.
    Object.assign(boss, { x: 190, y: -190, aimX: 0, aimY: -1 });
    expect(fightDrillmaster(state)).not.toMatchObject({ x: 190, y: PLACE.y });
  });

  test("without a hole it waits under the place where he comes out, or shoots a grub", () => {
    const { state, boss } = fight({ state: "bulging", x: 300, y: 215, exitX: 300, exitY: 215 });
    expect(fightDrillmaster(state)!.x).toBeCloseTo(300);
    boss.state = "aiming";
    Object.assign(boss, { x: 600, y: 300 });
    wakeGrubs(state, [{ x: -300, y: 200 }], 1, []);
    expect(fightDrillmaster(state)!.x).toBeLessThan(-200);
    state.player.x = -300;
    expect(fightDrillmaster(state)!.fire).toBe(true);
  });

  test("it flies into a gap of the curtain", () => {
    const { state } = fight({ state: "sawing", x: 640, side: 1, gaps: [240, -300] });
    expect(fightDrillmaster(state)!.x).toBeCloseTo(240);
  });

  test("it leaves the place of a splinter of a seam, and the way of the tip", () => {
    const { state, boss } = fight({ state: "seaming", stateTicks: ticksOf(BOSS.seam.warnSeconds) });
    const seam = newSeam(state, 1);
    boss.seams = [seam];
    const knot = seam.knots.find((each) => !each.burl && Math.abs(each.x) < 300)!;
    knot.ticks = 2;
    Object.assign(state.player, { x: knot.x, y: knot.y - 30 });
    const want = fightDrillmaster(state)!;
    expect(Math.hypot(want.x - state.player.x, want.y - state.player.y)).toBeGreaterThan(20);
    // After the last splinter, the seam is no danger.
    for (const each of seam.knots) each.ticks = 0;
    seam.cut = 5000;
    Object.assign(boss, { state: "hovering", x: knot.x });
    Object.assign(state.player, { y: PLACE.y });
    expect(fightDrillmaster(state)!.x).toBeCloseTo(knot.x);
  });

  test("it gets out of the ring of his dive only when the mark is fixed", () => {
    const { state, boss } = fight({ state: "aiming", x: PLACE.x, y: PLACE.y, stateTicks: 1 });
    expect(fightDrillmaster(state)!.x).toBeCloseTo(PLACE.x);
    boss.stateTicks = ticksOf(BOSS.dive.aimSeconds - 0.2);
    const want = fightDrillmaster(state)!;
    expect(Math.hypot(want.x - PLACE.x, want.y - PLACE.y)).toBeGreaterThan(80);
    boss.state = "diving";
    expect(fightDrillmaster(state)).not.toMatchObject(PLACE);
    boss.state = "jamming";
    expect(fightDrillmaster(state)).toBeDefined();
  });

  test("it flies through the gap of a row of trunks, and out of the lane of a core", () => {
    const { state } = fight({ state: "breaking", air: 1 });
    const gap = rollTrunks(state, null, []);
    for (const log of drillLogsOf(state)) Object.assign(log, { state: "rolling", y: 100 });
    state.player.x = trunkX(gap) - DRILL_LOG.trunk.half * 0.9;
    expect(fightDrillmaster(state)!.x).toBeCloseTo(trunkX(gap));
    state.enemies = state.enemies.filter((enemy) => enemy.kind !== "drilllog");
    Object.assign(state.player, PLACE);
    throwCore(state, { x: 0, y: 0 }, []);
    const core = drillLogsOf(state)[0]!;
    Object.assign(core, { state: "rolling" });
    expect(Math.abs(fightDrillmaster(state)!.x)).toBeGreaterThan(60);
  });
});
