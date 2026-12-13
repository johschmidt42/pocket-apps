import { describe, expect, test } from "vitest";
import { CENTIPEDE } from "../content/centipede.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { fightCentipede } from "./bot-centipede.ts";
import { trackOf } from "./centipede-ways.ts";
import { createState, type Centipede } from "./state.ts";

/** A fight with Seven at a place; its head is at its place, its way is straight down to the bottom. */
function fight(x: number, y: number) {
  const state = createState(1, BOSS_WAVES.centipede);
  const boss = state.enemies.find((enemy): enemy is Centipede => enemy.kind === "centipede")!;
  const track = trackOf([
    { x: 0, y: 700, up: 1 },
    { x: 0, y: 165, up: 1 },
  ]);
  Object.assign(boss, { x: 0, y: 165, track, crawled: 535, state: "crawling" });
  Object.assign(state.player, { x, y });
  return { state, boss };
}

describe("the bot against the giant centipede", () => {
  test("without it, and while nothing hurts it, the bot goes on as it wants", () => {
    expect(fightCentipede(createState(1, FIRST_WAVE))).toBeUndefined();
    const { state, boss } = fight(0, -200);
    boss.state = "roaring";
    expect(fightCentipede(state)).toBeUndefined();
  });

  test("it leaves the ring through the gap, and out of the ring it goes on", () => {
    const { state, boss } = fight(0, -200);
    Object.assign(boss, {
      state: "closing",
      markX: 0,
      markY: -200,
      ring: { radius: 140, turn: 1, angle: 2, gap: 0 },
    });
    const out = fightCentipede(state)!;
    expect(out.x).toBeGreaterThan(200);
    expect(out.y).toBeCloseTo(-200);
    state.player.x = 500;
    expect(fightCentipede(state)!.x).toBeLessThan(500);
  });

  test("it gets away from the mark of the burst, and off the way in front of the head", () => {
    const { state, boss } = fight(0, -200);
    Object.assign(boss, { state: "lurking", up: 0, markX: 0, markY: -200 });
    const place = fightCentipede(state)!;
    expect(Math.hypot(place.x, place.y + 200)).toBeGreaterThan(CENTIPEDE.dive.reach);
    const run = fight(0, -200);
    run.boss.track = trackOf([
      { x: 0, y: 165, up: 1 },
      { x: 0, y: -450, up: 1 },
    ]);
    Object.assign(run.boss, { crawled: 0, state: "tensing" });
    expect(Math.abs(fightCentipede(run.state)!.x)).toBeGreaterThan(60);
  });

  test("it dodges a drop of venom, and stays in the field", () => {
    const { state } = fight(0, -170);
    const calm = fightCentipede(state)!;
    const drop = { x: calm.x, y: calm.y + 40, speedX: 0, speedY: -300, radius: 10 };
    state.drops.push({ ...drop, prevX: drop.x, prevY: drop.y });
    Object.assign(state.player, calm);
    const place = fightCentipede(state)!;
    expect(Math.hypot(place.x - calm.x, place.y - calm.y)).toBeGreaterThan(40);
    const corner = fight(755, -405);
    expect(Math.abs(fightCentipede(corner.state)!.x)).toBeLessThanOrEqual(760);
  });
});
