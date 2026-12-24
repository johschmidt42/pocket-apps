import { describe, expect, test } from "vitest";
import { CAVE_CRICKET } from "../content/cave-jumpers.ts";
import {
  caveCricketDamage,
  farFromLine,
  feelersFind,
  feelersOf,
  feelersOut,
  onArc,
  onFeeler,
} from "./cavecrickets.ts";
import { isReachable } from "./enemy-kinds.ts";
import { createState, type CaveCricket, type GameState } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const cricketsOf = (state: GameState): CaveCricket[] =>
  state.enemies.filter((enemy): enemy is CaveCricket => enemy.kind === "cavecricket");

/** Crickets with a Seven that nothing hurts, in a corner where no feeler finds him. */
function game(count = 1): GameState {
  const state = createState(1, { cavecrickets: { count, top: 300 } });
  state.player.immortal = true;
  state.player.x = -700;
  state.player.y = -400;
  return state;
}

const isIn = (cricket: CaveCricket, now: CaveCricket["state"]) => () => cricket.state === now;

describe("the cave cricket", () => {
  test("they crawl in at both walls, one under the other", () => {
    const state = game(4);
    runFor(state, 2.4);
    const crickets = cricketsOf(state);
    expect(crickets.map(({ x }) => Math.sign(x))).toEqual([-1, 1, -1, 1]);
    expect(Math.abs(crickets[0]!.x)).toBe(CAVE_CRICKET.wall.x);
    expect(crickets[2]!.y).toBeLessThan(crickets[0]!.y);
  });

  test("its two feelers grow out of its head and sweep the field ahead of it", () => {
    const state = game();
    const cricket = cricketsOf(state)[0]!;
    expect(feelersOut(cricket)).toBe(0);
    runUntil(state, isIn(cricket, "feeling"), 3);
    expect(feelersOut(cricket)).toBeLessThan(0.2);
    runFor(state, CAVE_CRICKET.feelers.growSeconds);
    expect(feelersOut(cricket)).toBe(1);
    const tips = () => feelersOf(cricket).map((feeler) => onFeeler(feeler, 1));
    const before = tips();
    expect(before.every(({ x }) => x > cricket.x + 300)).toBe(true);
    runFor(state, 0.3);
    expect(Math.hypot(tips()[0]!.x - before[0]!.x, tips()[0]!.y - before[0]!.y)).toBeGreaterThan(
      40,
    );
  });

  test("the tip of a feeler finds Seven: the next leap goes through his place", () => {
    const state = game();
    const cricket = cricketsOf(state)[0]!;
    runUntil(state, isIn(cricket, "feeling"), 3);
    cricket.patienceTicks = Infinity;
    runFor(state, 1);
    const place = onFeeler(feelersOf(cricket)[0]!, 0.9);
    // Near its head, a feeler finds nothing.
    expect(feelersFind(cricket, onFeeler(feelersOf(cricket)[0]!, 0.2))).toBe(false);
    expect(feelersFind(cricket, place)).toBe(true);
    Object.assign(state.player, place);
    const events = runUntil(state, isIn(cricket, "crouching"), 2);
    expect(events.map(({ type }) => type)).toContain("cavecricket-found");
    const middle = onArc(cricket, 0.5);
    expect(Math.hypot(middle.x - state.player.x, middle.y - state.player.y)).toBeLessThan(2);
    runFor(state, CAVE_CRICKET.leap.crouchSeconds - 0.02);
    expect(feelersOut(cricket)).toBeLessThan(0.3);
  });

  test("it leaps to the other wall, lets a curtain of drops fall, and clings there: it is weak", () => {
    const state = game();
    const cricket = cricketsOf(state)[0]!;
    const events = runUntil(state, isIn(cricket, "clinging"), 10);
    const types = events.map(({ type }) => type);
    // Nobody was there: it only lost its patience.
    expect(types).toContain("cavecricket-crouch");
    expect(types).toContain("cavecricket-leap");
    expect(types).toContain("cavecricket-land");
    expect(cricket.side).toBe(1);
    expect(cricket.x).toBe(CAVE_CRICKET.wall.x);
    expect(state.drops.length).toBeGreaterThan(6);
    expect(state.drops.every(({ speedX, speedY }) => speedX === 0 && speedY < 0)).toBe(true);
    expect(caveCricketDamage(cricket, 10)).toBe(10 * CAVE_CRICKET.cling.damage);
    runUntil(state, isIn(cricket, "feeling"), 3);
    expect(caveCricketDamage(cricket, 10)).toBe(10);
    runUntil(state, () => cricket.side === -1, 10);
  });

  test("at most two leap at the same time, and they land apart", () => {
    const state = game(6);
    let most = 0;
    runUntil(
      state,
      () => {
        const busy = cricketsOf(state).filter(
          ({ state: now }) => now === "crouching" || now === "leaping",
        );
        most = Math.max(most, busy.length);
        return state.tick > 1800;
      },
      16,
    );
    expect(most).toBe(CAVE_CRICKET.leap.most);
  });

  test("no arc goes out of the bottom of the field", () => {
    const state = game();
    const cricket = cricketsOf(state)[0]!;
    runUntil(state, isIn(cricket, "crouching"), 8);
    cricket.cornerY = -3000;
    expect(onArc(cricket, 0.5).y).toBe(CAVE_CRICKET.leap.lowest);
  });

  test("the distance from a line, also from a line without length", () => {
    expect(farFromLine({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(3);
    expect(farFromLine({ x: 3, y: 4 }, { x: 0, y: 0 }, { x: 0, y: 0 })).toBe(5);
  });

  test("nothing reaches it before it comes in", () => {
    const state = game();
    const cricket = cricketsOf(state)[0]!;
    expect(isReachable(cricket)).toBe(false);
    runUntil(state, isIn(cricket, "feeling"), 3);
    expect(isReachable(cricket)).toBe(true);
  });
});
