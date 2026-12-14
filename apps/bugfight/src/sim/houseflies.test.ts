import { describe, expect, test } from "vitest";
import { HOUSEFLY } from "../content/flies.ts";
import { WAVES } from "../content/waves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { lineOf } from "./enemy-kinds.ts";
import { FIELD } from "./field.ts";
import { isCharging, isLeaving } from "./houseflies.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState, type Housefly, type Seed } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const GROUP = { count: 1, top: 340 };

const fliesOf = (state: GameState): Housefly[] =>
  state.enemies.filter((enemy): enemy is Housefly => enemy.kind === "housefly");

/** A game with one house fly that hangs in the air over Seven and does not attack. */
function hanging(x = 0): { state: GameState; fly: Housefly } {
  const state = createState(1, { houseflies: GROUP });
  state.attacks.housefly.ticks = Infinity;
  const [fly] = fliesOf(state);
  Object.assign(fly!, { state: "hanging", stateTicks: 0, lastTicks: 9999, x, y: 100, dashes: 3 });
  return { state, fly: fly! };
}

/** A stone under the fly. */
function stone(fly: Housefly, dx = 0): Seed {
  const place = { x: fly.x + dx, y: fly.y - 200 };
  return {
    ...place,
    prevX: place.x,
    prevY: place.y,
    speedX: 0,
    speedY: 1700,
    radius: 7,
    damage: 8,
    kind: "stone",
    pierce: 0,
    hit: [],
    finale: false,
  };
}

describe("the house flies", () => {
  test("come in from both sides, dash, land and rub their front legs", () => {
    const state = createState(1, WAVES.houseflies);
    state.player.immortal = true;
    state.attacks.housefly.ticks = Infinity;
    const flies = fliesOf(state);
    expect(flies).toHaveLength(8);
    expect(flies.filter((fly) => fly.x < -FIELD.width / 2)).toHaveLength(4);
    for (const { id } of flies) {
      runUntil(state, () => fliesOf(state).some((fly) => fly.id === id && fly.state === "rubbing"));
    }
  });

  test("jump aside from a stone, then hang without breath: the next stone hits", () => {
    const { state, fly } = hanging();
    state.seeds.push(stone(fly));
    const events = step(state, NO_INPUT);
    expect(events).toContainEqual({ type: "fly-jump", x: 0, y: 100 });
    runUntil(state, () => fly.state === "winded", 1);
    expect(Math.abs(fly.x)).toBeCloseTo(HOUSEFLY.jump.distance);
    expect(fly.hitPoints).toBe(HOUSEFLY.hitPoints);
    state.seeds = [stone(fly)];
    runUntil(state, () => state.seeds.length === 0, 1);
    expect(fly.hitPoints).toBeLessThan(HOUSEFLY.hitPoints);
    expect(fly.state).toBe("winded");
    // With its breath back, it dashes on and can jump again.
    runUntil(state, () => fly.state === "flying", HOUSEFLY.windedSeconds + 0.1);
  });

  test("jump into the field at its edge, and not from a stone that passes them or hangs still", () => {
    const edge = hanging(FIELD.width / 2 - 60);
    edge.state.seeds.push(stone(edge.fly, -5));
    runUntil(edge.state, () => edge.fly.state === "winded", 1);
    expect(edge.fly.x).toBeLessThan(FIELD.width / 2 - 60);
    const { state, fly } = hanging();
    state.seeds.push(stone(fly, 80), { ...stone(fly), speedY: 0 });
    step(state, NO_INPUT);
    expect(fly.state).toBe("hanging");
  });

  test.each(["rubbing", "warning"] as const)("do not see a stone while they are %s", (pose) => {
    const { state, fly } = hanging();
    fly.state = pose;
    state.seeds.push(stone(fly));
    runUntil(state, () => state.seeds.length === 0, 1);
    expect(fly.hitPoints).toBeLessThan(HOUSEFLY.hitPoints);
  });

  test("warn, dash through the place of Seven, leave to the side, and land", () => {
    const { state, fly } = hanging();
    state.player.immortal = true;
    state.attacks.housefly.ticks = 1;
    step(state, NO_INPUT);
    expect(fly.state).toBe("warning");
    expect(lineOf(fly)).toBe(fly);
    expect(isCharging(fly)).toBe(true);
    state.attacks.housefly.ticks = Infinity;
    let nearest = Infinity;
    runUntil(
      state,
      () => {
        nearest = Math.min(nearest, Math.hypot(fly.x - state.player.x, fly.y - state.player.y));
        return fly.state === "leaving";
      },
      3,
    );
    expect(nearest).toBeLessThan(12);
    expect(fly.y).toBeLessThan(state.player.y);
    expect(isLeaving(fly)).toBe(true);
    runUntil(state, () => fly.state === "landing", 3);
    expect(Math.abs(fly.x - state.player.x)).toBeGreaterThan(200);
    expect(fly.y).toBeGreaterThan(0);
  });

  test("leave into the field when Seven is at the edge", () => {
    const { state, fly } = hanging(FIELD.width / 2 - 100);
    state.player.immortal = true;
    Object.assign(fly, { state: "charging", goalX: FIELD.width / 2 - 100, goalY: -400 });
    runUntil(state, () => fly.state === "leaving", 2);
    expect(fly.goalX).toBeLessThan(fly.x);
  });

  test("attack at most two at a time, and not while they sit", () => {
    const state = createState(1, WAVES.houseflies);
    state.player.immortal = true;
    let most = 0;
    for (let tick = 0; tick < ticksOf(12); tick++) {
      step(state, NO_INPUT);
      most = Math.max(most, fliesOf(state).filter(isCharging).length);
    }
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(HOUSEFLY.mostAttacking);
    const { state: calm, fly } = hanging();
    fly.state = "rubbing";
    calm.attacks.housefly.ticks = 1;
    step(calm, NO_INPUT);
    expect(fly.state).toBe("rubbing");
    expect(calm.attacks.housefly.ticks).toBeGreaterThan(1);
    calm.over = "lost";
    calm.attacks.housefly.ticks = 1;
    step(calm, NO_INPUT);
    expect(calm.attacks.housefly.ticks).toBe(1);
  });
});
