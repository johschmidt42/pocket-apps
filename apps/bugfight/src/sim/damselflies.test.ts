import { describe, expect, test } from "vitest";
import { DAMSELFLY } from "../content/dancers.ts";
import { WAVES } from "../content/waves.ts";
import { dancerZones } from "./bot-dancers.ts";
import {
  damselflyDamage,
  dartLine,
  dartPart,
  dartPoint,
  isWheeling,
  stepAside,
} from "./damselflies.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { createState, type Damselfly, type GameState, type Seed } from "./state.ts";
import { runUntil } from "./testing.ts";

const fliesOf = (state: GameState): Damselfly[] =>
  state.enemies.filter((enemy): enemy is Damselfly => enemy.kind === "damselfly");

function game(seed = 1): GameState {
  const state = createState(seed, WAVES.damselflies);
  state.player.immortal = true;
  return state;
}

/** A game with one damselfly that hangs at (0, 200), and its wheels do not start. */
function alone(): { state: GameState; fly: Damselfly } {
  const state = game();
  state.enemies.splice(1);
  const [fly] = fliesOf(state);
  Object.assign(fly!, { state: "hanging", stateTicks: 0, lastTicks: 99_999, x: 0, y: 200 });
  state.attacks.damselfly.ticks = 99_999;
  return { state, fly: fly! };
}

const stone = (x: number, y: number, more: Partial<Seed> = {}) =>
  ({
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: 0,
    speedY: 1700,
    radius: 6,
    damage: 10,
    kind: "stone",
    pierce: 0,
    hits: [],
    core: null,
    steps: 1,
    blast: false,
    ...more,
  }) as unknown as Seed;

describe("the step aside", () => {
  test("a stone costs one breath, and it lands beside the line of the stone", () => {
    const { state, fly } = alone();
    const events: SimEvent[] = [];
    state.seeds = [stone(-5, 60)];
    stepAside(state, fly, events);
    expect(fly).toMatchObject({ state: "dodging", breath: 1, goalX: DAMSELFLY.dodge.distance });
    expect(events).toMatchObject([{ type: "damselfly-dodge", x: 0, y: 200 }]);
    // On its way, it sees no other stone.
    stepAside(state, fly, events);
    expect(fly.breath).toBe(1);
    state.seeds = [];
    runUntil(state, () => fly.state === "hanging", 1);
    expect(fly.x).toBeCloseTo(DAMSELFLY.dodge.distance, 0);
    // It must rest for a moment: a fast second stone hits it.
    state.seeds = [stone(fly.x, 60)];
    stepAside(state, fly, events);
    expect(fly.state).toBe("hanging");
  });

  test("two stones side by side cost both breaths, then it hangs out of breath and takes double damage", () => {
    const { state, fly } = alone();
    state.seeds = [stone(-9, 60), stone(9, 60)];
    stepAside(state, fly, []);
    state.seeds = [];
    expect(fly.breath).toBe(0);
    runUntil(state, () => fly.state === "winded", 1);
    expect(simOf("damselfly").damage?.(fly, "stone", 10)).toBe(10 * DAMSELFLY.winded.damage);
    state.seeds = [stone(fly.x, 60)];
    stepAside(state, fly, []);
    expect(fly.state).toBe("winded");
    state.seeds = [];
    runUntil(state, () => fly.state === "jerking", DAMSELFLY.winded.seconds + 0.1);
    expect(fly.breath).toBe(DAMSELFLY.breaths);
  });

  test.each([
    { name: "that flies past it", shot: stone(80, 60) },
    { name: "that is behind it", shot: stone(0, 260) },
    { name: "that is far away", shot: stone(0, -200) },
    { name: "that does not move", shot: stone(0, 60, { speedY: 0 }) },
  ])("it does not step aside from a stone $name", ({ shot }) => {
    const { state, fly } = alone();
    state.seeds = [shot];
    stepAside(state, fly, []);
    expect(fly).toMatchObject({ state: "hanging", breath: DAMSELFLY.breaths });
  });

  test("at the side of the field, it steps into the field", () => {
    const { state, fly } = alone();
    fly.x = FIELD.width / 2 - 60;
    state.seeds = [stone(fly.x - 4, 60)];
    stepAside(state, fly, []);
    expect(fly.goalX).toBeLessThan(fly.x);
  });

  test("a hit while it has breath does its plain damage", () => {
    const { fly } = alone();
    expect(damselflyDamage(fly, 10)).toBe(10);
  });
});

describe("the wheel and the dart", () => {
  /** Runs to the moment at which the lines of the first wheel show. */
  function atLines() {
    const state = game();
    runUntil(state, () => fliesOf(state).some((fly) => dartPart(fly) !== null), 8);
    return { state, pair: fliesOf(state).filter((fly) => dartPart(fly) !== null) };
  }

  test("two of them dance, then one line goes through the place of Seven and the other one mirrors it", () => {
    const { state, pair } = atLines();
    expect(pair).toHaveLength(2);
    const [one, other] = pair;
    expect(one!.side).toBe(-other!.side);
    expect(one!.wheelX).toBe(other!.wheelX);
    const at = pair.map((fly) => dartPoint(fly, 0.35));
    expect(at[0]!.y).toBeCloseTo(at[1]!.y);
    expect((at[0]!.x + at[1]!.x) / 2).toBeCloseTo(one!.wheelX);
    const near = pair.flatMap((fly) =>
      Array.from({ length: 40 }, (_, step) => {
        const { x, y } = dartPoint(fly, step / 40);
        return Math.hypot(x - state.player.x, y - state.player.y);
      }),
    );
    expect(Math.min(...near)).toBeLessThan(40);
  });

  test("the place between the two lines is safe, and the bot keeps out of the lines", () => {
    const { state, pair } = atLines();
    const middle = { x: pair[0]!.wheelX, y: state.player.y };
    const zones = dancerZones(state);
    expect(zones.length).toBeGreaterThan(20);
    for (const zone of zones)
      expect(Math.hypot(zone.x - middle.x, zone.y - middle.y)).toBeGreaterThan(zone.radius + 14);
  });

  test("the dart has a warning of the full time, then they fly home and turn down to Seven", () => {
    const { state, pair } = atLines();
    const [fly] = pair;
    const start = state.tick;
    runUntil(state, () => fly!.state === "darting", 2);
    expect(state.tick - start).toBeGreaterThanOrEqual(ticksOf(DAMSELFLY.wheel.lockSeconds) - 2);
    expect(dartLine(fly!)).toBe(fly);
    runUntil(state, () => fly!.state === "returning", 4);
    expect(dartLine(fly!)).toBeNull();
    runUntil(state, () => fly!.state === "hanging", 2);
    expect(fly).toMatchObject({ aimX: 0, aimY: -1 });
    expect(Math.abs(fly!.x)).toBeLessThanOrEqual(DAMSELFLY.area.x);
  });

  test("it does not see a stone in the wheel", () => {
    const { state, pair } = atLines();
    const [fly] = pair;
    state.seeds = [stone(fly!.x, fly!.y - 100)];
    stepAside(state, fly!, []);
    expect(fly!.state).toBe("circling");
  });

  test("at most four attack at a time, and the last one dances alone", () => {
    const state = game(3);
    let most = 0;
    runUntil(
      state,
      () => {
        most = Math.max(most, fliesOf(state).filter(isWheeling).length);
        return state.tick > 2400;
      },
      21,
    );
    expect(most).toBe(DAMSELFLY.mostAttacking);
    state.enemies.splice(1);
    runUntil(state, () => fliesOf(state).every((fly) => fly.state === "circling"), 10);
    expect(fliesOf(state)).toHaveLength(1);
  });

  test("no wheel starts after the end of the game", () => {
    const { state } = alone();
    Object.assign(state, { over: "lost" });
    state.attacks.damselfly.ticks = 0;
    runUntil(state, () => state.tick > 200, 3);
    expect(fliesOf(state).some(isWheeling)).toBe(false);
  });
});
