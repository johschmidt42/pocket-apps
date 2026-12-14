import { describe, expect, test } from "vitest";
import { WASP_QUEEN } from "../content/waspqueen.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { fightWaspQueen } from "./bot-waspqueen.ts";
import { beatCells, bulge, cellAt } from "./comb-cells.ts";
import { layPaper, wallX } from "./paper-walls.ts";
import { createState, type WaspQueen } from "./state.ts";

const WANT = { x: 0, y: -200 };

function fight() {
  const state = createState(1, BOSS_WAVES.waspqueen);
  const boss = state.enemies.find((enemy): enemy is WaspQueen => enemy.kind === "waspqueen")!;
  Object.assign(boss, { x: 0, y: 230, state: "hovering" });
  Object.assign(state.player, WANT);
  return { state, boss };
}

describe("the bot against the wasp queen", () => {
  test("without her it has nothing to do; while she only hovers, it goes where it wants", () => {
    expect(fightWaspQueen(createState(1, FIRST_WAVE), WANT)).toBeUndefined();
    expect(fightWaspQueen(fight().state, WANT)).toEqual({ ...WANT, fire: null });
  });

  test("it leaves the lane of a lunge when the lane is fixed", () => {
    const { state, boss } = fight();
    Object.assign(boss, { state: "lunging", fromX: 0, fromY: 230, toX: 0, toY: -370 });
    expect(Math.abs(fightWaspQueen(state, WANT)!.x)).toBeGreaterThan(WASP_QUEEN.lunge.half + 15);
  });

  test("it goes to a cell that stays free", () => {
    const { state, boss } = fight();
    const beat = beatCells(
      { pattern: "thirds", beat: 0, beats: 4, ticks: 1, start: 0 },
      state.player,
    );
    boss.cells = bulge([], beat, 0.4, false);
    const place = cellAt(fightWaspQueen(state, WANT)!);
    expect(beat.some((cell) => cell.q === place.q && cell.r === place.r)).toBe(false);
  });

  test("it does not shoot at her parry", () => {
    const { state, boss } = fight();
    boss.state = "parrying";
    expect(fightWaspQueen(state, WANT)!.fire).toBe(false);
  });

  test("it flies under a wall and tears a hole, or takes the hole that is there", () => {
    const { state } = fight();
    state.player.y = -120;
    for (let index = 0; index < 11; index++) if (index !== 6) layPaper(state, index, 1, []);
    const place = fightWaspQueen(state, WANT)!;
    expect(place.x).toBeGreaterThan(40);
    layPaper(state, 6, 1, []);
    state.player.x = wallX(6);
    expect(fightWaspQueen(state, WANT)!.fire).toBe(true);
  });

  test("it keeps away from a sting and from her guard", () => {
    const { state } = fight();
    state.enemies.push({
      ...{ kind: "waspguard", id: 99, x: 0, y: 200, prevX: 0, prevY: 200, hitPoints: 10 },
      ...{ state: "aiming", stateTicks: 0, delayTicks: 0, gasTicks: 0, slot: 0, aimX: 0, aimY: -1 },
    } as never);
    expect(Math.abs(fightWaspQueen(state, WANT)!.x)).toBeGreaterThan(40);
  });
});
