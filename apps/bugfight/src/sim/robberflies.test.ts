import { describe, expect, test } from "vitest";
import { ROBBER_FLY } from "../content/hunters.ts";
import { simOf } from "./enemy-kinds.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { aimOf, leadPoint, lineOfRobberFly, PERCHES, perchOf, watchQuarry } from "./robberflies.ts";
import type { Quarry, RobberFly } from "./state-hunters.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runFor, runUntil } from "./testing.ts";

const { aim, turn } = ROBBER_FLY;

const fliesOf = (state: GameState): RobberFly[] =>
  state.enemies.filter((enemy): enemy is RobberFly => enemy.kind === "robberfly");

function game(many = 1, { aims = true } = {}): GameState {
  const state = createState(1, { robberflies: { count: many, top: 330 } });
  state.player.immortal = true;
  if (!aims) state.attacks.robberfly.ticks = Infinity;
  return state;
}

describe("the places at the edges", () => {
  test("are at both sides and at the top, and the middle of the field is free", () => {
    for (let index = 0; index < PERCHES * 2; index++) {
      const { x, y } = perchOf(index, 330);
      expect(Math.abs(x) > 600 || y > 350).toBe(true);
      expect(Math.abs(x)).toBeLessThan(FIELD.width / 2);
    }
  });

  test("each fly comes in to its own place and hovers there", () => {
    const state = game(14, { aims: false });
    runUntil(state, () => fliesOf(state).every((fly) => fly.state === "hovering"), 12);
    expect(new Set(fliesOf(state).map(({ perch }) => perch)).size).toBe(14);
    const [fly] = fliesOf(state);
    const place = perchOf(fly!.perch, 330);
    runFor(state, 1);
    expect(Math.hypot(fly!.x - place.x, fly!.y - place.y)).toBeLessThan(20);
  });
});

describe("how it reads the flight of Seven", () => {
  /** Seven flies with this speed for half a second. */
  const flown = (speedX: number, seconds = 0.5): Quarry => {
    let quarry: Quarry | null = null;
    for (let tick = 0; tick * TICK_SECONDS <= seconds; tick++)
      quarry = watchQuarry(quarry, { x: speedX * tick * TICK_SECONDS, y: 0 });
    return quarry!;
  };

  test("its line leads him: it goes to the place where he will be", () => {
    const from = { x: 0, y: 400 };
    const quarry = flown(400);
    expect(quarry.speedX).toBeCloseTo(400, -1);
    const point = leadPoint(from, quarry, 0.3);
    const seconds = 0.3 + Math.hypot(point.x, point.y - 400) / ROBBER_FLY.strike.speed;
    expect(Math.abs(point.x - quarry.x - 400 * seconds)).toBeLessThan(12);
    expect(point.y).toBe(0);
  });

  test("a Seven that stands still is the goal himself, and the goal never leaves the field", () => {
    const still = flown(0);
    expect(leadPoint({ x: 0, y: 400 }, still, 0.3)).toEqual({ x: 0, y: 0 });
    const edge = { ...flown(900), x: FIELD.width / 2 - 40 };
    expect(leadPoint({ x: 0, y: 400 }, edge, 0.3).x).toBeLessThan(FIELD.width / 2);
  });

  test("a jump is no flight, and a very fast flight counts only in part", () => {
    expect(watchQuarry(flown(400), { x: -500, y: 90 })).toEqual({
      ...{ x: -500, y: 90 },
      ...{ speedX: 0, speedY: 0 },
    });
    expect(flown(3000).speedX).toBeLessThanOrEqual(ROBBER_FLY.lead.most);
  });
});

describe("the strike", () => {
  test("also ends when the air vortex moved the fly off its line", () => {
    const state = game();
    const [fly] = fliesOf(state);
    runUntil(state, () => fly!.state === "striking", 8);
    fly!.x += 160;
    fly!.y += 90;
    runUntil(state, () => fly!.state === "turning", 2);
    runUntil(state, () => fly!.state === "hovering", 12);
    expect(Math.abs(fly!.x)).toBeLessThan(FIELD.width / 2);
  });

  test("a line that follows, a fixed line, an arrow, and a slow turn", () => {
    const state = game();
    const [fly] = fliesOf(state);
    const events = runUntil(state, () => fly!.state === "aiming", 5);
    expect(events.some(({ type }) => type === "robberfly-aim")).toBe(true);
    expect(lineOfRobberFly(fly!)).toBeNull();
    runFor(state, aim.aimSeconds / 2);
    expect(aimOf(fly!)).toBeCloseTo(0.5, 1);
    expect(Math.hypot(fly!.leadX - state.player.x, fly!.leadY - state.player.y)).toBeLessThan(5);
    runUntil(state, () => fly!.state === "locked", 1);
    expect(aimOf(fly!)).toBe(1);
    // The line is fixed: it does not follow him.
    const { endX, endY } = fly!;
    state.player.x += 200;
    runUntil(state, () => fly!.state === "striking", 1);
    expect(lineOfRobberFly(fly!)).toMatchObject({ aimX: fly!.aimX });
    expect(aimOf(fly!)).toBe(0);
    const struck = runUntil(state, () => fly!.state === "turning", 2);
    expect(struck.some(({ type }) => type === "robberfly-turn")).toBe(true);
    expect(fly!.x).toBeCloseTo(endX);
    expect(fly!.y).toBeCloseTo(endY);
    const sim = simOf("robberfly");
    expect(sim.damage!(fly!, "stone", 10)).toBe(10 * turn.damage);
    expect(sim.harmless!(fly!)).toBe(true);
    runUntil(state, () => fly!.state === "hovering", 5);
    expect(sim.damage!(fly!, "stone", 10)).toBe(10);
  });

  /** One fly strikes at a Seven that flies to the right, and turns back when the line is fixed if `turns`. */
  const struck = (turns: boolean): boolean => {
    const state = game();
    state.player.immortal = false;
    const { spots } = state.player;
    const [fly] = fliesOf(state);
    state.player.x = -300;
    runUntil(state, () => fly!.state === "aiming", 5);
    for (let tick = 0; tick < 260 && fly!.state !== "turning"; tick++) {
      const back = turns && fly!.state !== "aiming";
      state.player.x += (back ? -300 : 300) * TICK_SECONDS;
      step(state, NO_INPUT);
    }
    return state.player.spots < spots;
  };

  test("hits a player who flies straight on, and misses one who changes his direction", () => {
    expect(struck(false)).toBe(true);
    expect(struck(true)).toBe(false);
  });

  test("at most three aim at the same time, also in a large team", () => {
    const state = game(12);
    let most = 0;
    for (let round = 0; round < 80; round++) {
      runFor(state, 0.1);
      const busy = fliesOf(state).filter(({ state: now }) => now === "aiming" || now === "locked");
      most = Math.max(most, busy.length);
    }
    expect(most).toBeGreaterThan(1);
    expect(most).toBeLessThanOrEqual(aim.most);
  });

  test("the bark doll draws the line", () => {
    const state = game();
    const [fly] = fliesOf(state);
    runUntil(state, () => fly!.state === "hovering", 5);
    state.doll = { x: -300, y: -200 } as GameState["doll"];
    const events = simOf("robberfly").startAttacks!;
    state.attacks.robberfly.ticks = 0;
    fly!.stateTicks = 200;
    events(state, [fly!], { count: 1, top: 330 }, []);
    simOf("robberfly").move(state, fly!, { count: 1, top: 330 }, []);
    expect({ x: fly!.leadX, y: fly!.leadY }).toEqual({ x: -300, y: -200 });
  });
});
