import { describe, expect, test } from "vitest";
import { HARVESTMAN } from "../content/harvestman.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { fightHarvestman } from "./bot-harvestman.ts";
import { startStep, startSweep } from "./harvestman-legs.ts";
import { createState, type Harvestman } from "./state.ts";

/** A fight with Seven at a place; the body hangs at its place, its feet are far away. */
function fight(x: number, y: number) {
  const state = createState(1, BOSS_WAVES.harvestman);
  const boss = state.enemies.find((enemy): enemy is Harvestman => enemy.kind === "harvestman")!;
  Object.assign(boss, { x: 0, y: 205, height: 340, state: "stamping" });
  Object.assign(state.player, { x, y });
  return { state, boss };
}

/** The place that the bot wants, and its distance from Seven and from a point. */
const wants = (now: ReturnType<typeof fight>) => fightHarvestman(now.state)!;

describe("the bot against the harvestman", () => {
  test("without it, and while nothing hurts it, the bot goes on as it wants", () => {
    expect(fightHarvestman(createState(1, FIRST_WAVE))).toBeUndefined();
    const { state, boss } = fight(0, -200);
    boss.state = "roaring";
    expect(fightHarvestman(state)).toBeUndefined();
  });

  test("it flies under the body", () => {
    expect(wants(fight(300, -200)).x).toBeLessThan(300);
    expect(wants(fight(-300, -200)).x).toBeGreaterThan(-300);
  });

  test("it leaves the fixed mark of a foot, and waits while a mark still follows it", () => {
    const now = fight(0, -125);
    const { reach } = HARVESTMAN.stamp;
    const [leg] = now.boss.legs;
    startStep(leg!, { x: 0, y: -125 }, { warnSeconds: 1, followSeconds: 0.7, reach });
    expect(Math.hypot(wants(now).x, wants(now).y + 125)).toBeLessThan(10);
    leg!.step!.ticks = leg!.step!.followTicks + 1;
    expect(Math.hypot(wants(now).x, wants(now).y + 125)).toBeGreaterThan(reach);
  });

  test("it gets out of the mark of the plunge, and keeps off the body that sits low", () => {
    const now = fight(0, -165);
    Object.assign(now.boss, { y: -165, state: "plunging" });
    expect(Math.hypot(wants(now).x, wants(now).y + 165)).toBeGreaterThan(HARVESTMAN.plunge.reach);
    now.boss.state = "sitting";
    expect(Math.hypot(wants(now).x, wants(now).y + 165)).toBeGreaterThan(HARVESTMAN.radius);
  });

  test("it flies out of the band of a sweep, until the leg is past it", () => {
    for (const side of [1, -1] as const) {
      const now = fight(0, -190);
      startSweep(now.state, now.boss, side);
      const { inner, outer } = now.boss.sweeps[0]!;
      const far = Math.hypot(wants(now).x, wants(now).y - 205);
      expect(far < inner || far > outer).toBe(true);
      now.boss.sweeps[0]!.ticks = 10_000;
      expect(Math.hypot(wants(now).x, wants(now).y + 190)).toBeLessThan(60);
    }
  });

  test("it dodges a drop and a lost leg, and stays in the field", () => {
    const now = fight(0, -125);
    now.state.drops.push({
      x: 0,
      y: -60,
      prevX: 0,
      prevY: -60,
      speedX: 0,
      speedY: -235,
      radius: 10,
    });
    expect(Math.hypot(wants(now).x, wants(now).y + 125)).toBeGreaterThan(40);
    now.state.drops = [];
    const at = { x: 0, y: -125, angle: 0 };
    now.boss.legs[0]!.lost = {
      ...at,
      fromX: 0,
      fromY: -125,
      fromAngle: 0,
      toX: 0,
      toY: -125,
      toAngle: 0,
      ticks: 120,
    };
    expect(Math.abs(wants(now).y + 125)).toBeGreaterThan(30);
    const corner = fight(755, -405);
    expect(Math.abs(wants(corner).x)).toBeLessThanOrEqual(760);
  });
});
