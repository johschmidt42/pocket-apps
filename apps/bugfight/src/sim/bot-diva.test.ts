import { describe, expect, test } from "vitest";
import { DIVA as BOSS, DIVA_CHOIR } from "../content/diva.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { fightDiva } from "./bot-diva.ts";
import { blossomAt, drumCircle } from "./diva-body.ts";
import { callChoir, choirOf } from "./diva-choir.ts";
import { inShadow, newRing, petalAngle, shieldAngle } from "./diva-song.ts";
import { pushDrop } from "./dragonfly-body.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { createState, type Diva, type GameState } from "./state.ts";

const PLACE = { x: 0, y: -285 };

/** The fight: she sits on the middle blossom, and Seven is under her. */
function fight(changes: Partial<Diva> = {}): { state: GameState; boss: Diva } {
  const state = createState(1, BOSS_WAVES.diva, { again: true });
  const boss = state.enemies.find((enemy): enemy is Diva => enemy.kind === "diva")!;
  Object.assign(boss, { state: "resting", stateTicks: 0, blossom: 1, ...blossomAt(1) }, changes);
  Object.assign(state.player, PLACE);
  return { state, boss };
}

const far = (one: { x: number; y: number }, other: { x: number; y: number }) =>
  Math.hypot(one.x - other.x, one.y - other.y);

describe("the bot against the Diva", () => {
  test("it flies under her body and fires, and under a drum while she sings", () => {
    const { state, boss } = fight();
    expect(fightDiva(state, PLACE)).toMatchObject({ ...PLACE, fire: true });
    Object.assign(boss, { state: "singing", stateTicks: 1 });
    expect(fightDiva(state, PLACE)?.x).toBeCloseTo(drumCircle(boss, 1).x);
    // A broken drum is no target.
    boss.drums.right.hitPoints = 0;
    expect(fightDiva(state, PLACE)?.x).toBeCloseTo(drumCircle(boss, -1).x);
    state.player.x = 500;
    expect(fightDiva(state, PLACE)?.fire).toBe(false);
  });

  test("it gets into the gap of a ring", () => {
    const { state, boss } = fight();
    const ring = { ...newRing(boss, 0), radius: 390 };
    ring.gaps = [{ angle: petalAngle(1), half: BOSS.song.gap }];
    boss.rings = [ring];
    expect(fightDiva(state, PLACE)?.x).toBeGreaterThan(50);
  });

  test("it gets into the shadow of the petal before the high note", () => {
    const { state, boss } = fight({ state: "breathing", shield: petalAngle(-1), drift: 1 });
    boss.stateTicks = ticksOf(BOSS.phases[1].breathSeconds - 0.6);
    const want = fightDiva(state, PLACE)!;
    expect(inShadow(boss, want, shieldAngle(boss, 0))).toBe(true);
    boss.stateTicks = 1;
    expect(fightDiva(state, PLACE)).toMatchObject(PLACE);
  });

  test("it gets off the way of a flight and of a dive, when her aim is fixed", () => {
    const way = { fromX: 0, fromY: 190, toX: 480, toY: 135, bendX: 0, bendY: -760 };
    const { state, boss } = fight({ ...way, state: "aiming", stateTicks: 1 });
    expect(fightDiva(state, PLACE)).toMatchObject(PLACE);
    boss.stateTicks = ticksOf(BOSS.tour.aimSeconds - 0.05);
    expect(far(fightDiva(state, PLACE)!, PLACE)).toBeGreaterThan(45);
    for (const now of ["diving", "lifting", "flying"] as const) {
      Object.assign(boss, { state: now, stateTicks: ticksOf(0.1) });
      expect(far(fightDiva(state, PLACE)!, PLACE)).toBeGreaterThan(45);
    }
  });

  test("it gets away from drops and from the rings of the chorus", () => {
    const { state } = fight();
    pushDrop(state, { x: 0, y: -200 }, -Math.PI / 2, 190, 10);
    expect(far(fightDiva(state, PLACE)!, PLACE)).toBeGreaterThan(20);
    state.drops = [];
    callChoir(state);
    const [shell] = choirOf(state);
    Object.assign(shell!, { x: 60, y: PLACE.y, state: "sitting", ring: DIVA_CHOIR.radius });
    expect(far(fightDiva(state, PLACE)!, shell!)).toBeGreaterThan(60);
  });

  test("with no Diva, or while nothing hurts her, it flies as usual", () => {
    expect(fightDiva(createState(1, BOSS_WAVES.roachking), PLACE)).toBeUndefined();
    expect(fightDiva(fight({ state: "roaring" }).state, PLACE)).toBeUndefined();
  });
});
