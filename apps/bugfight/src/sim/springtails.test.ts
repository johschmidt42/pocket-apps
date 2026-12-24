import { describe, expect, test } from "vitest";
import { SPRINGTAIL } from "../content/cave-jumpers.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import { springtailBumps } from "./springtail-bumps.ts";
import { heightOfSpringtail, isSpringtailHigh, scareSpringtails } from "./springtails.ts";
import { createState, type GameState, type Springtail } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const tailsOf = (state: GameState): Springtail[] =>
  state.enemies.filter((enemy): enemy is Springtail => enemy.kind === "springtail");
const flying = (state: GameState) => tailsOf(state).filter(({ state: now }) => now === "flying");

/** Crowds with a Seven that nothing hurts. They do not attack unless the test wants it. */
function game(count = 24, { attacks = false, seconds = 4 } = {}): GameState {
  const state = createState(1, { springtails: { count } });
  state.player.immortal = true;
  if (!attacks) state.attacks.springtail.ticks = Infinity;
  runFor(state, seconds);
  return state;
}

/** One springtail in the air at this place. */
function launch(tail: Springtail, x: number, y: number, speedX: number, speedY = 0): void {
  Object.assign(tail, { x, y, prevX: x, prevY: y, speedX, speedY, hopTicks: 80, hops: 0 });
  Object.assign(tail, { state: "flying", stateTicks: 1, bumped: null, wild: false });
}

describe("the crowd", () => {
  test("comes down from the top edge, each one at its place, and strolls on", () => {
    const state = createState(1, { springtails: { count: 24 } });
    expect(tailsOf(state).every(({ y }) => y > state.field.top)).toBe(true);
    state.attacks.springtail.ticks = Infinity;
    runFor(state, 4);
    expect(tailsOf(state).every((tail) => tail.y < state.field.top)).toBe(true);
    const before = { ...state.attacks.springtail.crowds[0]! };
    runFor(state, 9);
    const after = state.attacks.springtail.crowds[0]!;
    expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeGreaterThan(30);
    expect(after.y).toBeGreaterThan(SPRINGTAIL.crowd.area.bottom - 1);
  });

  test("many of them make two crowds in all four colors", () => {
    const state = game(48);
    const [one, other] = state.attacks.springtail.crowds;
    expect(state.attacks.springtail.crowds).toHaveLength(2);
    expect(one).not.toEqual(other);
    expect(new Set(tailsOf(state).map(({ tint }) => tint)).size).toBe(4);
  });
});

describe("the popcorn", () => {
  test("by its own time, the nearest one crouches, flips at Seven, and scares some others", () => {
    const state = game(24, { attacks: true, seconds: 0 });
    const events = runUntil(state, () => flying(state).length > 2, 8);
    const types = events.map(({ type }) => type);
    expect(types.indexOf("springtail-crouch")).toBeGreaterThan(-1);
    expect(types.indexOf("springtail-flip")).toBeGreaterThan(types.indexOf("springtail-crouch"));
    expect(flying(state).some(({ at }) => at)).toBe(true);
    expect(flying(state).every(({ wild }) => !wild)).toBe(true);
  });

  test("a hit starts a wild chain, and the crowd comes to rest again", () => {
    const state = game();
    const tail = tailsOf(state)[0]!;
    const events: SimEvent[] = [];
    hurt(state, tail, 1, events);
    expect(tail.state).toBe("crouching");
    let most = 0;
    runUntil(
      state,
      () => {
        most = Math.max(most, flying(state).length);
        return state.tick % 600 === 0;
      },
      6,
    );
    expect(most).toBeGreaterThan(5);
    runUntil(state, () => tailsOf(state).every(({ state: now }) => now === "walking"), 8);
  });

  test("a chain ends after its last step, and a scared one far away stays calm", () => {
    const state = game();
    const tail = tailsOf(state)[0]!;
    scareSpringtails(state, tail, true, SPRINGTAIL.chain.wild + 1);
    scareSpringtails(state, tail, false, SPRINGTAIL.chain.own + 1);
    scareSpringtails(state, { x: tail.x, y: -400 }, true, 0);
    expect(tailsOf(state).every(({ state: now }) => now === "walking")).toBe(true);
  });

  test("each landing scatters a few drops, but not into a full field", () => {
    const state = game(1);
    const tail = tailsOf(state)[0]!;
    launch(tail, 0, 200, 0);
    tail.hops = 1;
    const events = runUntil(state, () => state.drops.length > 0, 1);
    expect(state.drops).toHaveLength(SPRINGTAIL.scatter.drops);
    expect(events.map(({ type }) => type)).toContain("springtail-land");
    expect(tail.state).toBe("flying");
    const full = Array.from({ length: SPRINGTAIL.scatter.most }, () => ({ ...state.drops[0]! }));
    for (const drop of full) Object.assign(drop, { x: 700, y: 440, speedX: 0, speedY: 0 });
    state.drops = full;
    runUntil(state, () => tail.state === "dizzy", 2);
    expect(state.drops).toHaveLength(SPRINGTAIL.scatter.most);
    // A second hit does not scare it: it lies on its back.
    hurt(state, tail, 1, []);
    expect(tail.state).toBe("dizzy");
  });

  test("bounces off the edges of the field", () => {
    const state = game(1);
    const tail = tailsOf(state)[0]!;
    launch(tail, 770, 0, 700, 0);
    runFor(state, 0.1);
    expect(tail.speedX).toBeLessThan(0);
    launch(tail, 0, 420, 0, 700);
    runFor(state, 0.1);
    expect(tail.speedY).toBeLessThan(0);
  });

  test("high in its hop, it is over Seven: its body does not hurt", () => {
    const state = game(1);
    const tail = tailsOf(state)[0]!;
    expect(heightOfSpringtail(tail)).toBe(0);
    launch(tail, 0, 0, 0);
    expect(isSpringtailHigh(tail)).toBe(false);
    tail.stateTicks = 40;
    expect(isSpringtailHigh(tail)).toBe(true);
  });
});

describe("the bumps in the air", () => {
  test("two that touch bounce off each other once, and it costs nothing", () => {
    const state = game(2);
    const [one, other] = tailsOf(state);
    launch(one!, -10, 0, 300);
    launch(other!, 10, 0, -300);
    const events: SimEvent[] = [];
    springtailBumps(state, events);
    springtailBumps(state, events);
    expect(events).toEqual([{ type: "springtail-bump", x: 0, y: 0 }]);
    expect(one!.speedX).toBeLessThan(0);
    expect(other!.speedX).toBeGreaterThan(0);
    expect(one!.hitPoints).toBe(SPRINGTAIL.hitPoints);
  });

  test("in the chain of the player, a bump hurts both", () => {
    const state = game(2);
    const [one, other] = tailsOf(state);
    launch(one!, -10, 0, 300);
    launch(other!, 10, 0, -300);
    one!.wild = true;
    other!.hitPoints = 5;
    springtailBumps(state, []);
    expect(one!.hitPoints).toBe(SPRINGTAIL.hitPoints - SPRINGTAIL.bump.damage);
    expect(state.enemies).toEqual([one]);
  });

  test("a wild one hurts another enemy, a calm one does not", () => {
    const state = createState(1, {
      springtails: { count: 1 },
      cavecrickets: { count: 1, top: 200 },
    });
    const tail = tailsOf(state)[0]!;
    const cricket = state.enemies.find((enemy) => enemy.kind === "cavecricket")!;
    Object.assign(cricket, { state: "feeling", x: 30, y: 0 });
    launch(tail, 0, 0, 300);
    const before = cricket.hitPoints;
    springtailBumps(state, []);
    expect(cricket.hitPoints).toBe(before);
    tail.wild = true;
    springtailBumps(state, []);
    springtailBumps(state, []);
    expect(cricket.hitPoints).toBe(before - SPRINGTAIL.bump.others);
    expect(tail.speedX).toBeLessThan(0);
    launch(tail, -300, 0, 300);
    tail.wild = true;
    springtailBumps(state, []);
    expect(tail.speedX).toBe(300);
  });
});
