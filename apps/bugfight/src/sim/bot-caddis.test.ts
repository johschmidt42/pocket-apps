import { describe, expect, test } from "vitest";
import { CADDIS as BOSS } from "../content/caddis.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { fightCaddis } from "./bot-caddis.ts";
import { caddisOf, fitPiece, houseOf, setHouse } from "./caddis-house.ts";
import { heaveLead, throwDisc, throwStone, flickMarble, bringThing } from "./caddis-things.ts";
import { step } from "./step.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Caddis } from "./state.ts";

/** A fight with Seven at a place. The house hangs over the middle. */
function fight(x: number, y: number, changes: Partial<Caddis> = {}) {
  const state = createState(1, BOSS_WAVES.caddis);
  const boss = caddisOf(state)!;
  fitPiece(boss, 1, "button", 1);
  Object.assign(boss, { state: "crawling", out: 1, attackTicks: 1e6, ...changes });
  setHouse(boss, { x: 0, y: 190 });
  Object.assign(state.player, { x, y, immortal: true });
  step(state, NO_INPUT);
  Object.assign(state.player, { x, y });
  return { state, boss };
}

describe("the bot against the Master Builder", () => {
  test("without it, the bot goes on as it wants; in its cries it does not fire", () => {
    expect(fightCaddis(createState(1, FIRST_WAVE))).toBeUndefined();
    expect(fightCaddis(createState(1, BOSS_WAVES.caddis))).toBeUndefined();
    const { state, boss } = fight(0, -200);
    boss.state = "roaring";
    expect(fightCaddis(state)).toMatchObject({ fire: false });
  });

  test("it flies under the house and fires there", () => {
    expect(fightCaddis(fight(600, -200).state)).toMatchObject({ fire: false });
    expect(fightCaddis(fight(600, -200).state)!.x).toBeLessThan(600);
    expect(fightCaddis(fight(0, -120).state)!.fire).toBe(true);
  });

  test("it leaves the lane of the roll", () => {
    const { state, boss } = fight(0, -120);
    Object.assign(boss, { state: "tucking", attack: "log", leg: 0 });
    boss.path = [
      { x: 0, y: -390 },
      { x: 200, y: 190 },
    ];
    for (let turn = 0; turn < 12; turn++) Object.assign(state.player, fightCaddis(state)!);
    expect(Math.abs(state.player.x - houseOf(boss).x)).toBeGreaterThan(150);
  });

  test("it keeps off the line of a dart, and off the shell that spins", () => {
    const dart = fight(0, -120, { phase: 3 });
    Object.assign(dart.boss, { state: "coiling", attack: "dart", leg: 0, x: 0, y: 200 });
    dart.boss.path = Array.from({ length: 30 }, (_, index) => ({ x: 0, y: 200 - index * 18 }));
    for (let turn = 0; turn < 6; turn++) Object.assign(dart.state.player, fightCaddis(dart.state)!);
    expect(Math.abs(dart.state.player.x)).toBeGreaterThan(60);
    const top = fight(0, -120, { phase: 3 });
    Object.assign(top.boss, { state: "whirling", attack: "top", hat: "shell", x: 0, y: -60 });
    const to = fightCaddis(top.state)!;
    expect(Math.hypot(to.x, to.y + 60)).toBeGreaterThan(60);
  });

  test("it gets out of the way of each thing that can hurt, and not of the loose ones", () => {
    const away = (come: (now: ReturnType<typeof fight>) => void) => {
      const now = fight(0, -120);
      come(now);
      const to = fightCaddis(now.state)!;
      return Math.hypot(to.x, to.y + 120);
    };
    const { state } = fight(0, -120);
    const free = fightCaddis(state)!;
    const still = Math.hypot(free.x, free.y + 120);
    expect(
      away(({ state: now }) => {
        flickMarble(now, { x: 0, y: -60 }, [{ x: 0, y: -400 }]);
      }),
    ).toBeGreaterThan(still);
    expect(
      away(({ state: now }) => {
        throwStone(now, { x: 0, y: 0 }, [{ x: 0, y: -120 }]);
        for (let tick = 0; tick < 40; tick++) step(now, NO_INPUT);
        Object.assign(now.player, { x: 0, y: -120 });
      }),
    ).toBeGreaterThan(30);
    expect(
      away(({ state: now }) => {
        throwDisc(now, "button", { x: 0, y: -90 }, { x: 0, y: -140 }, 1);
      }),
    ).toBeGreaterThan(30);
    expect(
      away(({ state: now }) => {
        heaveLead(now, { x: 0, y: 190 });
        for (let tick = 0; tick < 50; tick++) step(now, NO_INPUT);
        Object.assign(now.player, { x: 0, y: -120 });
        now.drops.push({ x: 0, y: -80, prevX: 0, prevY: -80, speedX: 0, speedY: -200, radius: 12 });
      }),
    ).toBeGreaterThan(30);
    expect(
      away(({ state: now, boss }) => {
        bringThing(now, boss, "glass", 0);
      }),
    ).toBeCloseTo(still);
  });

  test("in its weak moment, it comes nearer", () => {
    const high = (state: Caddis["state"]) => {
      const now = fight(0, -120);
      now.boss.state = state;
      for (const enemy of now.state.enemies)
        if (enemy.kind === "caddispart") enemy.harmless = state === "dizzy";
      for (let turn = 0; turn < 8; turn++) Object.assign(now.state.player, fightCaddis(now.state)!);
      return now.state.player.y;
    };
    expect(high("dizzy")).toBeGreaterThan(high("crawling"));
    expect(BOSS.log.dizzySeconds).toBeGreaterThan(1.5);
  });
});
