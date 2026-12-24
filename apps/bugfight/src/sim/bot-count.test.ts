import { describe, expect, it } from "vitest";
import { THE_COUNT } from "../content/count.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { fightCount, underMoth } from "./bot-count.ts";
import { countOf } from "./count-body.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Count } from "./state.ts";
import { step } from "./step.ts";

const USUAL = { x: 0, y: -250 };

/** The place that the bot wants when the Count is in this state. Seven is at the usual place. */
function want(changes: Partial<Count>) {
  const state = createState(1, BOSS_WAVES.count);
  const boss = countOf(state)!;
  Object.assign(boss, { x: 0, y: 195, up: 1, state: "hovering", mothTicks: 9999 }, changes);
  Object.assign(state.player, USUAL);
  return { state, boss, place: fightCount(state, USUAL) };
}

const farFrom = (place: { x: number; y: number } | undefined, x: number, y: number) =>
  Math.hypot((place?.x ?? USUAL.x) - x, (place?.y ?? USUAL.y) - y);

describe("the bot in the fight with the Count", () => {
  it("has no wish without him, or while nothing is dangerous", () => {
    expect(fightCount(createState(1, FIRST_WAVE), USUAL)).toBeUndefined();
    expect(want({}).place).toBeUndefined();
  });

  it("leaves the place of an echo and the place under the roof", () => {
    const mark = { markX: 0, markY: -250, stateTicks: 20 };
    expect(farFrom(want({ state: "pointing", ...mark }).place, 0, -250)).toBeGreaterThan(90);
    expect(farFrom(want({ state: "loosening", ...mark }).place, 0, -250)).toBeGreaterThan(90);
    // It needs a moment to see the mark.
    expect(want({ state: "pointing", ...mark, stateTicks: 0 }).place).toBeUndefined();
  });

  it("leaves the lines of his strikes and of his lunges", () => {
    const line = { toX: 0, toY: -330, fromX: 0, fromY: 195 };
    expect(want({ state: "striking", ...line }).place).toBeDefined();
    expect(want({ state: "lunging", ...line }).place).toBeDefined();
    const aim = { markX: 0, markY: -250, phase: 2, fired: 1 } as const;
    expect(want({ state: "tracking", ...aim, stateTicks: 1 }).place).toBeUndefined();
    expect(want({ state: "tracking", ...aim, stateTicks: 40 }).place).toBeDefined();
  });

  it("leaves the curve of his shadow", () => {
    const swoop = { markX: 0, markY: -250, side: 1 } as const;
    expect(want({ state: "shadowing", ...swoop, stateTicks: 1 }).place).toBeUndefined();
    expect(want({ state: "shadowing", ...swoop, stateTicks: 30 }).place).toBeDefined();
    expect(want({ state: "swooping", ...swoop, stateTicks: 5 }).place).toBeDefined();
  });

  it("leaves the lanes of the colony, and keeps off him when he is low", () => {
    const lane = { at: -250, side: 1, ticks: 9, sent: false } as const;
    const across = want({ lanes: [{ ...lane, axis: "across" }] }).place;
    expect(Math.abs((across?.y ?? -250) + 250)).toBeGreaterThan(90);
    const down = want({ lanes: [{ ...lane, axis: "down", at: 0 }] }).place;
    expect(Math.abs(down?.x ?? 0)).toBeGreaterThan(90);
    expect(want({ x: 0, y: -160 }).place).toBeDefined();
  });

  it("keeps out of the way of the small bats and of many drops", () => {
    const { state, boss } = want({ phase: 2, attackTicks: 1, attacks: 0 });
    for (let tick = 0; tick < ticksOf(3); tick++) {
      step(state, NO_INPUT);
      state.player.spots = 9;
    }
    expect(boss.kind).toBe("count");
    const bat = state.enemies.find((enemy) => enemy.kind === "countbat")!;
    expect(bat).toBeDefined();
    const at = { x: bat.x - 60, y: bat.y };
    Object.assign(state.player, at);
    expect(fightCount(state, at)).toBeDefined();
    const drops = want({});
    drops.state.drops = [0, 30, 60].map((x) => ({
      ...{ x, y: -230, prevX: x, prevY: -230, speedX: 0, speedY: -100, radius: 13 },
      ...state.drops[0],
      x,
      y: -230,
    }));
    expect(fightCount(drops.state, USUAL)).toBeDefined();
  });

  it("flies under a moth while he is wrapped in his cape, if no dust hangs in the air", () => {
    const { state, boss } = want({ state: "closed", mothTicks: 1 });
    step(state, NO_INPUT);
    const moth = state.enemies.find((enemy) => enemy.kind === "countmoth")!;
    moth.x = 150;
    boss.state = "closed";
    expect(Math.abs((underMoth(state, boss, USUAL)?.x ?? 0) - 150)).toBeLessThan(60);
    expect(fightCount(state, USUAL)).toBeDefined();
    boss.dust = [{ x: 0, y: 0, ticks: 100 }];
    expect(underMoth(state, boss, USUAL)).toBeNull();
    expect(THE_COUNT.dust.dustSeconds).toBeGreaterThan(3);
  });
});
