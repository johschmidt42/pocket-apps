import { describe, expect, test } from "vitest";
import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { fightDeathwatch } from "./bot-deathwatch.ts";
import { newBarrel } from "./deathwatch-barrel.ts";
import { hourOf, newClock, toGap } from "./deathwatch-clock.ts";
import { hangPendulum, shootCork } from "./deathwatch-things.ts";
import { deathwatchOf } from "./deathwatch.ts";
import { createState, type Deathwatch } from "./state.ts";

/** A fight with Seven at a place. */
function fight(x: number, y: number, changes: Partial<Deathwatch> = {}) {
  const state = createState(1, BOSS_WAVES.deathwatch, { again: true });
  const boss = deathwatchOf(state)!;
  boss.barrel = { ...newBarrel(BOSS.barrel.y), turn: 0 };
  Object.assign(boss, { state: "inside", stateTicks: 1, attackTicks: 1e6, ...changes });
  Object.assign(state.player, { x, y });
  return { state, boss };
}

const ON_CLOCK = { barrel: null, phase: 2, x: BOSS.clock.x, y: BOSS.clock.y } as const;
const IN_FLIGHT = { barrel: null, phase: 3, x: 0, y: 185 } as const;

describe("the bot against the Deathwatch", () => {
  test("without it, the bot goes on as it wants", () => {
    expect(fightDeathwatch(createState(1, FIRST_WAVE))).toBeUndefined();
    expect(fightDeathwatch(createState(1, BOSS_WAVES.deathwatch))).toBeUndefined();
  });

  test("it flies under the barrel, under the place of the knocks, and fires there", () => {
    const far = fightDeathwatch(fight(500, -200).state)!;
    expect(far.fire).toBe(false);
    expect(far.x).toBeLessThan(500);
    expect(fightDeathwatch(fight(0, -200).state)!.fire).toBe(true);
    const left = fight(0, -200, { state: "knocking", place: 0 });
    expect(fightDeathwatch(left.state)!.x).toBeLessThan(0);
    const listens = fight(0, -200, { state: "listening" });
    expect(fightDeathwatch(listens.state)!.x).toBeLessThan(0);
  });

  test("it leaves the way of the cork and of the splinters", () => {
    const { state, boss } = fight(0, -150);
    shootCork(state, boss.barrel!);
    expect(Math.abs(fightDeathwatch(state)!.x)).toBeGreaterThan(30);
    const splinter = fight(0, -200);
    const at = { x: 0, y: -100, prevX: 0, prevY: -100, speedX: 0, speedY: -300 };
    splinter.state.drops.push({ ...at, radius: 12, look: "splinter" });
    const to = fightDeathwatch(splinter.state)!;
    expect(Math.hypot(to.x, to.y + 200)).toBeGreaterThan(30);
  });

  test("it keeps away from the long hand: at the lower edge, or at another hour", () => {
    const clock = newClock();
    const away = fight(0, -300, { ...ON_CLOCK, state: "ticking", clock: { ...clock, long: 1 } });
    expect(fightDeathwatch(away.state)).toBeDefined();
    const near = { ...clock, long: 6, longFrom: 6 };
    const { state } = fight(0, -400, { ...ON_CLOCK, state: "ticking", clock: near });
    expect(fightDeathwatch(state)!.y).toBeLessThan(-395);
    const right = { ...clock, long: 4, longFrom: 4, next: [] };
    const other = fight(0, -340, { ...ON_CLOCK, state: "ticking", clock: right });
    expect(fightDeathwatch(other.state)!.x).toBeLessThan(10);
  });

  test("it flies into the gap of the ring that comes next", () => {
    const clock = { ...newClock(), long: 0, short: 3, strikes: 2, gap: 7 };
    const { state, boss } = fight(0, -340, { ...ON_CLOCK, state: "striking", clock });
    for (let turn = 0; turn < 6; turn++) Object.assign(state.player, fightDeathwatch(state)!);
    expect(Math.abs(toGap(7, hourOf(state.player)))).toBeLessThan(0.6);
    boss.rings = [{ radius: 200, prevRadius: 197, gap: 5 }];
    for (let turn = 0; turn < 6; turn++) Object.assign(state.player, fightDeathwatch(state)!);
    expect(Math.abs(toGap(5, hourOf(state.player)))).toBeLessThan(0.6);
    Object.assign(boss, { rings: [], clock: { ...clock, strikes: 0 } });
    expect(fightDeathwatch(state)).toBeDefined();
  });

  test("it leaves the way of the ram, at the edge to the middle", () => {
    const ram = { state: "humming", toX: 10, toY: -330 } as const;
    const { state } = fight(10, -200, { ...IN_FLIGHT, ...ram });
    for (let turn = 0; turn < 6; turn++) Object.assign(state.player, fightDeathwatch(state)!);
    expect(Math.abs(state.player.x)).toBeGreaterThan(BOSS.radius + 20);
    const edge = fight(700, 100, { ...IN_FLIGHT, ...ram, toX: 690, toY: 110 });
    for (let turn = 0; turn < 8; turn++)
      Object.assign(edge.state.player, fightDeathwatch(edge.state)!);
    const { x, y } = edge.state.player;
    expect(Math.hypot(x - 700, y - 100)).toBeGreaterThan(50);
    // Beside the way, it stays.
    const free = fight(300, -200, { ...IN_FLIGHT, ...ram });
    expect(fightDeathwatch(free.state)!.x).toBeGreaterThan(250);
  });

  test("it keeps off the pendulum, and does not wake the beetle", () => {
    const { state, boss } = fight(0, -150, { ...IN_FLIGHT, state: "feigning" });
    hangPendulum(state);
    expect(fightDeathwatch(state)!.fire).toBe(false);
    boss.state = "exposed";
    expect(fightDeathwatch(state)!.fire).toBe(true);
  });
});
