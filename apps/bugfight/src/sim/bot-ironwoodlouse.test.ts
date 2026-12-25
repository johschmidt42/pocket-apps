import { describe, expect, it } from "vitest";
import { IRON_WOODLOUSE as BOSS } from "../content/ironwoodlouse.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { createIronPilot } from "./bot-ironwoodlouse.ts";
import { pushDrop } from "./drops.ts";
import { ironAttack, ironPhase } from "./iron-testing.ts";
import { plateCircles } from "./iron-armor.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";
import { NO_INPUT } from "./input.ts";
import { runUntil } from "./testing.ts";

describe("the pilot of the bot against the Iron Woodlouse", () => {
  it("does nothing in other games", () => {
    expect(createIronPilot()(createState(1, FIRST_WAVE))).toBeUndefined();
    expect(createIronPilot()(createState(1, BOSS_WAVES.stagbeetle))).toBeUndefined();
  });

  it("flies out of the way of the ball", () => {
    const { state, boss } = ironAttack(1, "roll");
    runUntil(state, () => boss.state === "rolling");
    // It rolls straight at Seven.
    const { player } = state;
    const far = 230;
    const speed = Math.hypot(boss.speedX, boss.speedY);
    boss.x = player.x - (boss.speedX / speed) * far;
    boss.y = player.y - (boss.speedY / speed) * far;
    const plan = createIronPilot()(state)!;
    expect(Math.hypot(plan.x - player.x, plan.y - player.y)).toBeGreaterThan(50);
  });

  it("leaves the place where a brick falls", () => {
    const { state, boss } = ironPhase(1);
    const { x, y } = state.player;
    boss.bricks = [{ x, y, radius: BOSS.brick.radius, ticks: 0, fallTicks: 40, look: 0.5 }];
    const plan = createIronPilot()(state)!;
    expect(Math.hypot(plan.x - x, plan.y - y)).toBeGreaterThan(50);
  });

  it("flies under the plate that has the most cracks, and it fires there", () => {
    const { state, boss } = ironPhase(1);
    boss.x = 0;
    boss.prevX = 0;
    state.player.x = 0;
    boss.plates[5]!.broken = true;
    const plan = createIronPilot()(state)!;
    expect(plan.x).toBeCloseTo(plateCircles(boss)[5]!.x, -1);
    expect(plan.fire).toBe(true);
  });

  it("takes the drop that helps", () => {
    const { state, boss } = ironPhase(1);
    boss.y = 300;
    state.loot = [];
    pushDrop(state, "shield", 120, -280);
    const plan = createIronPilot()(state)!;
    expect(plan.x).toBe(120);
  });

  it("flies to the middle while the wheel runs around", () => {
    const { state, boss } = ironAttack(5, "wheel");
    runUntil(state, () => boss.state === "wheeling");
    state.player.x = 0;
    state.player.y = -10;
    const plan = createIronPilot()(state)!;
    expect(Math.abs(plan.x)).toBeLessThan(300);
    expect(Math.abs(plan.y)).toBeLessThan(250);
  });

  it("looks for a young one under its mother, and keeps its last choice between two looks", () => {
    const { state, boss } = ironAttack(4, "call");
    runUntil(state, () => state.enemies.some(({ kind }) => kind === "woodlouse"));
    const young = state.enemies.find((enemy) => enemy.kind === "woodlouse")!;
    boss.x = 0;
    boss.y = 250;
    Object.assign(young, { x: 60, y: 0, speedX: 0, speedY: 0 });
    state.enemies = [boss, young];
    // Only the aim counts here: nothing falls or flies at Seven.
    boss.bricks = [];
    state.drops = [];
    state.player.x = 90;
    const pilot = createIronPilot();
    const plan = pilot(state)!;
    // It stands a little beside its middle: the stone sends the young one to its mother.
    expect(plan.x).toBeGreaterThan(60);
    expect(plan.x).toBeLessThan(80);
    state.player.x = -300;
    expect(pilot(state)!.x).toBe(plan.x);
    step(state, NO_INPUT);
  });
});
