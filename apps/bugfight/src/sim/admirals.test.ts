import { describe, expect, test } from "vitest";
import { ADMIRAL } from "../content/autumn-fliers.ts";
import {
  admiralDamage,
  isAdmiral,
  popAdmiral,
  puffOf,
  pushReelDrop,
  scatterReel,
} from "./admirals.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { hurt } from "./hits.ts";
import { createState, type Admiral, type GameState } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const admiralsOf = (state: GameState): Admiral[] => state.enemies.filter(isAdmiral);
const firstOf = (state: GameState) => admiralsOf(state)[0]!;

/** Admirals with a Seven that nothing hurts. They do not hiccup unless the test wants it. */
function game(count = 4, { hiccups = false, seconds = 4 } = {}): GameState {
  const state = createState(1, { admirals: { count } });
  state.player.immortal = true;
  state.player.y = -400;
  if (!hiccups) state.attacks.admiral.ticks = Infinity;
  runFor(state, seconds);
  return state;
}
/** This admiral does this now, at this place. */
const put = (admiral: Admiral, now: Admiral["state"], x: number, y: number) =>
  Object.assign(admiral, { x, y, prevX: x, prevY: y, state: now, stateTicks: 0, bumpRest: 0 });

describe("the drunk flight", () => {
  test("comes from the top edge, reels in loops, and never flies straight", () => {
    const state = createState(1, { admirals: { count: 5 } });
    expect(admiralsOf(state).every(({ y }) => y > state.field.top)).toBe(true);
    state.attacks.admiral.ticks = Infinity;
    runFor(state, 6);
    expect(admiralsOf(state).every(({ y }) => y < state.field.top)).toBe(true);
    const admiral = firstOf(state);
    const turns = new Set<boolean>();
    runFor(state, 4);
    for (let index = 0; index < 20; index++) {
      const before = admiral.x;
      runFor(state, 0.2);
      turns.add(admiral.x > before);
    }
    expect(turns.size).toBe(2);
  });

  test("the middle of the loop gets a new goal, and stays where it is when it is there", () => {
    const state = game(1);
    const admiral = firstOf(state);
    admiral.goalTicks = 1;
    const { goalX } = admiral;
    runFor(state, 0.1);
    expect(admiral.goalX).not.toBe(goalX);
    Object.assign(admiral, { goalX: admiral.middleX, goalY: admiral.middleY, goalTicks: 99 });
    const { middleX } = admiral;
    runFor(state, 0.1);
    expect(admiral.middleX).toBeCloseTo(middleX);
  });
});

describe("the hiccup", () => {
  test("it blows itself up, burps by turns a braid and a ring, and flies out of its loop", () => {
    const state = game(1, { hiccups: true, seconds: 0 });
    const admiral = firstOf(state);
    const events = runUntil(state, () => admiral.state === "puffing", 6);
    expect(events.map(({ type }) => type)).toContain("admiral-puff");
    expect(puffOf(admiral)).toBeLessThan(0.2);
    runFor(state, ADMIRAL.hiccup.puffSeconds * 0.8);
    expect(puffOf(admiral)).toBeGreaterThan(0.6);
    runUntil(state, () => admiral.state === "thrown", 1);
    const from = admiral.y;
    runUntil(state, () => admiral.state === "reeling", 1);
    // The braid throws it backward: away from Seven.
    expect(admiral.y).toBeGreaterThan(from);
    expect(state.drops.length).toBeGreaterThan(4);
    expect(state.drops.every((drop) => drop.reel !== undefined)).toBe(true);
    state.drops = [];
    runUntil(state, () => admiral.state === "thrown", 3);
    expect(state.drops.length).toBeGreaterThanOrEqual(ADMIRAL.burp.ring);
  });

  test("the drops of a braid swing to the side and come back to their line", () => {
    const state = game(1);
    state.drops = [];
    pushReelDrop(state, { x: 0, y: 200, angle: -Math.PI / 2, speed: 200, side: 1 });
    pushReelDrop(state, { x: 0, y: 200, angle: -Math.PI / 2, speed: 200, side: -1 });
    const [one, other] = state.drops;
    runFor(state, 0.34);
    expect(Math.abs(one!.x - other!.x)).toBeGreaterThan(20);
    runFor(state, 1 / ADMIRAL.reel.perSecond / 2 - 0.34);
    runFor(state, 1 / ADMIRAL.reel.perSecond / 2);
    expect(Math.abs(one!.x)).toBeLessThan(12);
    expect(one!.y).toBeLessThan(120);
  });

  test("no more drops than the field can hold", () => {
    const state = game(1);
    const drop = { x: 0, y: 300, prevX: 0, prevY: 300, speedX: 0, speedY: 0, radius: 8 };
    state.drops = Array.from({ length: ADMIRAL.burp.most }, () => ({ ...drop }));
    scatterReel(state, firstOf(state), 5, 0);
    expect(state.drops).toHaveLength(ADMIRAL.burp.most);
    firstOf(state).rowLeft = 3;
    runFor(state, 0.4);
    expect(firstOf(state).rowLeft).toBe(0);
    expect(state.drops).toHaveLength(ADMIRAL.burp.most);
  });

  test("nobody reels in the field: the hiccup waits", () => {
    const state = game(2);
    for (const admiral of admiralsOf(state)) admiral.state = "spinning";
    state.attacks.admiral.ticks = 1;
    runFor(state, 0.1);
    expect(admiralsOf(state).some(({ state: now }) => now === "puffing")).toBe(false);
  });
});

describe("the balloon", () => {
  test("a stone lets the air out: it whizzes away from the stone, and then it reels again", () => {
    const state = game(1);
    const admiral = put(firstOf(state), "puffing", 0, 100);
    const events: SimEvent[] = [];
    popAdmiral(admiral, { x: -20, y: 60 }, events);
    expect(events).toEqual([{ type: "admiral-whizz", x: 0, y: 100 }]);
    expect(admiral.speedX).toBeGreaterThan(0);
    expect(admiral.speedY).toBeGreaterThan(0);
    expect(puffOf(admiral)).toBe(1);
    const before = state.drops.length;
    runUntil(state, () => admiral.state === "reeling", 2);
    expect(state.drops.length).toBeLessThanOrEqual(before);
  });

  test("a stone on one that is not blown up only hurts it", () => {
    const state = game(1);
    const admiral = put(firstOf(state), "reeling", 0, 100);
    popAdmiral(admiral, { x: 0, y: 60 }, []);
    expect(admiral.state).toBe("reeling");
    expect(admiralDamage(admiral, 10)).toBe(10);
    admiral.state = "whizzing";
    expect(admiralDamage(admiral, 10)).toBeGreaterThan(10);
    admiral.state = "spinning";
    expect(admiralDamage(admiral, 10)).toBeGreaterThan(10);
  });

  test("it bounces off the edges of the field", () => {
    const state = game(1);
    const admiral = put(firstOf(state), "thrown", FIELD.width / 2 - 20, FIELD.height / 2 - 20);
    Object.assign(admiral, { speedX: 300, speedY: 300 });
    runFor(state, 0.05);
    expect(admiral.speedX).toBeLessThan(0);
    expect(admiral.speedY).toBeLessThan(0);
    put(admiral, "thrown", 0, ADMIRAL.hiccup.lowest - 5);
    runFor(state, 0.05);
    expect(admiral.speedY).toBeGreaterThan(0);
  });
});

describe("the bump", () => {
  test("two of them spin apart and scatter drops, and rest before the next bump", () => {
    const state = game(2);
    const [one, other] = admiralsOf(state);
    put(one!, "spinning", 400, 200);
    put(other!, "reeling", 0, 0);
    state.drops = [];
    // A spinning one bumps into nobody.
    Object.assign(one!, { x: other!.x, y: other!.y });
    runFor(state, 0.02);
    expect(other!.state).toBe("reeling");
    put(one!, "thrown", 0, 100);
    put(other!, "thrown", 20, 100);
    Object.assign(one!, { speedX: 0, speedY: 0 });
    Object.assign(other!, { speedX: 0, speedY: 0 });
    const life = one!.hitPoints;
    const events = runFor(state, 0.02);
    expect(events.map(({ type }) => type)).toContain("admiral-bump");
    expect([one!.state, other!.state]).toEqual(["spinning", "spinning"]);
    expect(state.drops).toHaveLength(2 * ADMIRAL.bump.drops);
    expect(one!.hitPoints).toBe(life);
    runUntil(state, () => one!.state === "reeling", 2);
    expect(one!.bumpRest).toBeGreaterThan(0);
  });

  test("one that whizzes hurts both, and a weak one dies of it", () => {
    const state = game(2);
    const [one, other] = admiralsOf(state);
    put(one!, "whizzing", 0, 100);
    put(other!, "thrown", 20, 100);
    Object.assign(one!, { speedX: 10, speedY: 0 });
    Object.assign(other!, { speedX: 0, speedY: 0, hitPoints: 5 });
    const life = one!.hitPoints;
    runFor(state, 0.02);
    expect(admiralsOf(state)).toHaveLength(1);
    expect(one!.hitPoints).toBeLessThan(life);
  });

  test("a hit of Seven kills it", () => {
    const state = game(1);
    expect(hurt(state, firstOf(state), 9999, [])).toBe(true);
  });
});
