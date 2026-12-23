import { describe, expect, test } from "vitest";
import { AIR_VORTEX } from "../content/weapons.ts";
import { BOSS_WAVES, FIRST_ANTS, WAVES } from "../content/waves.ts";
import { moveVortices, openVortex, VORTEX_TICKS } from "./air-vortex.ts";
import type { SimEvent } from "./events.ts";
import { createState, type GameState } from "./state.ts";

const EYE = { x: 0, y: 200 };

/** A game with one ant beside the eye of a new vortex. */
function withVortex(): GameState {
  const state = createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 1, swayDistance: 0 } });
  Object.assign(state.enemies[0]!, {
    state: "formation",
    x: EYE.x + 150,
    y: EYE.y,
    hitPoints: 1000,
  });
  openVortex(state, { kind: "vortex", ...EYE, size: 1, power: 1 });
  return state;
}

function run(state: GameState, ticks: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < ticks; tick++) moveVortices(state, events);
  return events;
}

describe("the air vortex", () => {
  test("holds an enemy on a circle, bites it each half second, and closes after 4 seconds", () => {
    const state = withVortex();
    const ant = state.enemies[0]!;
    const events = run(state, VORTEX_TICKS - 1);
    expect(Math.hypot(ant.x - EYE.x, ant.y - EYE.y)).toBeCloseTo(AIR_VORTEX.orbit, 0);
    expect(state.cocoons).toMatchObject([{ id: ant.id, held: true }]);
    expect(1000 - ant.hitPoints).toBeCloseTo(7 * AIR_VORTEX.biteDamage);
    expect(events.some(({ type }) => type === "vortex-closed")).toBe(false);
    expect(run(state, 1).map(({ type }) => type)).toEqual(["vortex-closed"]);
    expect(state.vortices).toEqual([]);
  });

  test("kills a weak enemy, and lets one far away alone", () => {
    const state = withVortex();
    const ant = state.enemies[0]!;
    const far = { ...ant, id: 900, x: EYE.x + 600 };
    ant.hitPoints = 1;
    state.enemies.push(far);
    run(state, VORTEX_TICKS / 2);
    expect(state.enemies).toEqual([far]);
    expect(far.hitPoints).toBe(1000);
  });

  test("hurts a cicada on its stalk, but does not pull it away", () => {
    const state = createState(1, WAVES.cicadas);
    const cicada = state.enemies[0]!;
    Object.assign(cicada, { state: "sitting", x: EYE.x + 150, y: EYE.y });
    const before = cicada.hitPoints;
    openVortex(state, { kind: "vortex", ...EYE, size: 1, power: 1 });
    run(state, VORTEX_TICKS / 2);
    expect(cicada).toMatchObject({ x: EYE.x + 150, y: EYE.y });
    expect(cicada.hitPoints).toBeLessThan(before);
    expect(state.cocoons).toEqual([]);
  });

  test("pulls the enemy shots into its eye, but not honey and not a shot far away", () => {
    const state = withVortex();
    const drop = { x: 120, y: EYE.y, prevX: 120, prevY: EYE.y, speedX: 0, speedY: 0, radius: 8 };
    state.drops = [drop, { ...drop, look: "honey" }, { ...drop, x: 700 }, { ...drop, x: 5 }];
    run(state, 1);
    expect(state.drops.map(({ x, speedX }) => [x, Math.sign(speedX)])).toEqual([
      [120, -1],
      [120, 0],
      [700, 0],
    ]);
  });

  test("a boss near the eye takes the bites, but it does not circle", () => {
    const state = createState(1, BOSS_WAVES.seedcracker);
    const boss = state.enemies[0]!;
    Object.assign(boss, { ...EYE, state: "hovering" });
    const before = { x: boss.x, hitPoints: boss.hitPoints };
    openVortex(state, { kind: "vortex", ...EYE, size: 1, power: 1 });
    run(state, VORTEX_TICKS - 1);
    expect(boss.x).toBe(before.x);
    expect(boss.hitPoints).toBeLessThan(before.hitPoints);
    expect(state.cocoons).toEqual([]);
  });
});
