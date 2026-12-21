import { describe, expect, test } from "vitest";
import { ATLAS_MOTH as BOSS } from "../content/atlasmoth.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { cobraHead, cobraPose } from "./atlasmoth-body.ts";
import { fightAtlasMoth, upwindX } from "./bot-atlasmoth.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { createState, type AtlasMoth, type GameState } from "./state.ts";

/** The fight: the moth flies on its line, and Seven is under it. */
function fight(): { state: GameState; boss: AtlasMoth } {
  const state = createState(1, BOSS_WAVES.atlasmoth, { again: true });
  const boss = state.enemies.find((enemy): enemy is AtlasMoth => enemy.kind === "atlasmoth")!;
  Object.assign(boss, { state: "hovering", stateTicks: 0, x: 0, y: 190, up: 1 });
  Object.assign(state.player, { x: 0, y: -300 });
  return { state, boss };
}

const far = (one: { x: number; y: number }, other: { x: number; y: number }) =>
  Math.hypot(one.x - other.x, one.y - other.y);

describe("the bot against the Atlas Moth", () => {
  test("with no attack, it flies under the body as usual", () => {
    const { state } = fight();
    expect(fightAtlasMoth(state, { x: 0, y: -300 })).toBeUndefined();
  });

  test("it gets out of the mark of a snake head when the aim is fixed, not before", () => {
    const { state, boss } = fight();
    Object.assign(boss, { state: "rearing", side: 1, markX: 0, markY: -300, stateTicks: 1 });
    expect(fightAtlasMoth(state, { x: 0, y: -300 })).toBeUndefined();
    boss.stateTicks = ticksOf(BOSS.phases[1].rearSeconds - 0.05);
    const away = fightAtlasMoth(state, { x: 0, y: -300 })!;
    expect(far(away, { x: 0, y: -300 })).toBeGreaterThan(BOSS.cobra.headRadius);
    // While the head is out, it keeps away from the head.
    Object.assign(boss, { state: "striking", stateTicks: 1, turn: -0.6 });
    const head = cobraHead(boss, cobraPose(boss)!);
    Object.assign(state.player, head);
    const fromHead = fightAtlasMoth(state, head)!;
    expect(far(fromHead, head)).toBeGreaterThan(BOSS.cobra.headRadius);
  });

  test("it gets out of the shadow of the threat display, and off the line of the dive", () => {
    const { state, boss } = fight();
    Object.assign(boss, { state: "falling", markX: 0, markY: -300 });
    const fromShadow = fightAtlasMoth(state, { x: 0, y: -300 })!;
    expect(far(fromShadow, { x: 0, y: -300 })).toBeGreaterThan(BOSS.display.slamRadius);
    Object.assign(boss, { state: "aiming", stateTicks: ticksOf(BOSS.spiral.aimSeconds - 0.05) });
    Object.assign(boss, { x: 400, y: 0, markX: 0, markY: -300 });
    const fromDive = fightAtlasMoth(state, { x: 0, y: -300 })!;
    expect(far(fromDive, { x: 0, y: -300 })).toBeGreaterThan(BOSS.radius);
    Object.assign(boss, { state: "diving", toX: -100, toY: -380 });
    expect(fightAtlasMoth(state, { x: 0, y: -300 })).toBeDefined();
  });

  test("in the wind, it fires from the side of the wind", () => {
    const { state, boss } = fight();
    boss.wind = 1;
    expect(upwindX(state, boss)).toBeLessThan(boss.x - 50);
    const want = fightAtlasMoth(state, { x: 0, y: -300 })!;
    expect(want.x).toBeCloseTo(upwindX(state, boss));
    boss.wind = -1;
    expect(upwindX(state, boss)).toBeGreaterThan(boss.x + 50);
  });

  test("it keeps out of many clouds of scales near it", () => {
    const { state } = fight();
    for (const x of [-20, 20])
      state.drops.push({
        ...{ x, y: -260, prevX: x, prevY: -250, speedX: 0, speedY: -100 },
        ...{ radius: BOSS.scales.radius, look: "scale" },
      });
    const want = fightAtlasMoth(state, { x: 0, y: -300 })!;
    expect(far(want, { x: 0, y: -300 })).toBeGreaterThan(40);
  });

  test("clouds near it that fly away do not move it", () => {
    const { state, boss } = fight();
    for (const x of [-120, 120])
      state.drops.push({
        ...{ x, y: -300, prevX: x, prevY: -300, speedX: Math.sign(x) * 300, speedY: 0 },
        ...{ radius: BOSS.scales.radius, look: "scale" },
      });
    expect(fightAtlasMoth(state, { x: 0, y: -300 })).toBeUndefined();
    boss.wind = 0.5;
    expect(fightAtlasMoth(state, { x: 0, y: -300 })?.x).toBeCloseTo(upwindX(state, boss));
  });

  test("with no moth, it does nothing", () => {
    const state = createState(1, BOSS_WAVES.roachking);
    expect(fightAtlasMoth(state, { x: 0, y: -300 })).toBeUndefined();
  });
});
