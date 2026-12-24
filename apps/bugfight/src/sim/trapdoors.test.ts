import { describe, expect, test } from "vitest";
import { TRAPDOOR } from "../content/cave-jumpers.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import { createState, type GameState, type TrapdoorSpider } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";
import {
  burrowShown,
  isInBurrow,
  lidOpen,
  lineOfTrapdoor,
  threadEnd,
  touchesThread,
  trapdoorDamage,
} from "./trapdoors.ts";

const spidersOf = (state: GameState): TrapdoorSpider[] =>
  state.enemies.filter((enemy): enemy is TrapdoorSpider => enemy.kind === "trapdoor");

/** Spiders with a Seven that nothing hurts, at the bottom. They wait for him unless the test wants it. */
function game(count = 1, { own = false } = {}): GameState {
  const state = createState(1, { trapdoors: { count, top: 350 } });
  state.player.immortal = true;
  state.player.x = 0;
  state.player.y = -400;
  if (!own) state.attacks.trapdoor.ticks = Infinity;
  return state;
}

const isIn = (spider: TrapdoorSpider, now: TrapdoorSpider["state"]) => () => spider.state === now;

/** Seven goes to the end of a trip thread. */
function touch(state: GameState, spider: TrapdoorSpider): void {
  const end = threadEnd(spider, 0);
  Object.assign(state.player, {
    x: spider.burrowX + end.x * 0.9,
    y: spider.burrowY + end.y * 0.9,
  });
}

describe("the burrow", () => {
  test("comes out of the ground in the field, with room to the others, and goes with the ground", () => {
    const state = game(4);
    expect(burrowShown(spidersOf(state)[0]!)).toBe(0);
    const events = runUntil(
      state,
      () => spidersOf(state).every(({ state: now }) => now === "lurking"),
      4,
    );
    expect(events.filter(({ type }) => type === "trapdoor-dig")).toHaveLength(4);
    const spiders = spidersOf(state);
    const rooms = spiders.flatMap((one, index) =>
      spiders
        .slice(index + 1)
        .map((other) => Math.hypot(one.burrowX - other.burrowX, one.burrowY - other.burrowY)),
    );
    expect(Math.min(...rooms)).toBeGreaterThan(TRAPDOOR.burrow.lid * 2);
    const { y } = spiders[0]!;
    runFor(state, 1);
    expect(y - spiders[0]!.y).toBeCloseTo(TRAPDOOR.groundSpeed, 0);
  });

  test("closed, nothing reaches the spider and it hurts nobody", () => {
    const state = game();
    const spider = spidersOf(state)[0]!;
    runUntil(state, isIn(spider, "lurking"), 3);
    expect(isInBurrow(spider)).toBe(true);
    expect(lidOpen(spider)).toBe(0);
    expect(isReachable(spider)).toBe(false);
    expect(simOf("trapdoor").harmless?.(spider)).toBe(true);
  });

  test("a burrow that is too low sinks, and the spider digs a new one higher up", () => {
    const state = game();
    const spider = spidersOf(state)[0]!;
    runUntil(state, isIn(spider, "lurking"), 3);
    spider.burrowY = TRAPDOOR.burrow.lowest - 1;
    runUntil(state, isIn(spider, "sinking"), 1);
    runFor(state, TRAPDOOR.burrow.sinkSeconds * 0.7);
    expect(burrowShown(spider)).toBeLessThan(0.5);
    const events = runUntil(state, isIn(spider, "digging"), 1);
    expect(events.map(({ type }) => type)).toContain("trapdoor-dig");
    expect(spider.burrowY).toBeGreaterThan(TRAPDOOR.burrow.bottom - 1);
  });
});

describe("the trip threads", () => {
  test("a point touches the lid and the threads, not the room between them", () => {
    const state = game();
    const spider = spidersOf(state)[0]!;
    runUntil(state, isIn(spider, "lurking"), 3);
    const at = (x: number, y: number) => ({ x: spider.burrowX + x, y: spider.burrowY + y });
    expect(touchesThread(spider, at(0, 10))).toBe(true);
    expect(touchesThread(spider, at(400, 0))).toBe(false);
    const ends = [0, 1].map((index) => threadEnd(spider, index));
    expect(touchesThread(spider, at(ends[0]!.x, ends[0]!.y))).toBe(true);
    const middle = (Math.atan2(ends[0]!.y, ends[0]!.x) + Math.atan2(ends[1]!.y, ends[1]!.x)) / 2;
    expect(touchesThread(spider, at(Math.cos(middle) * 200, Math.sin(middle) * 200))).toBe(false);
  });

  test("a touch lures it out: it leaps far, misses, is weak in the open, and goes back", () => {
    const state = game();
    const spider = spidersOf(state)[0]!;
    runUntil(state, isIn(spider, "lurking"), 3);
    touch(state, spider);
    const events = runUntil(state, isIn(spider, "trembling"), 1);
    expect(events.map(({ type }) => type)).toContain("trapdoor-trip");
    expect(lineOfTrapdoor(spider)).toBe(spider);
    // The clever player is away before it comes.
    runFor(state, TRAPDOOR.tremble.seconds * 0.8);
    Object.assign(state.player, { x: 0, y: -400 });
    const more = runUntil(state, isIn(spider, "dazed"), 2);
    expect(more.map(({ type }) => type)).toEqual(
      expect.arrayContaining(["trapdoor-open", "trapdoor-snap"]),
    );
    expect(state.drops).toHaveLength(0);
    expect(Math.hypot(spider.x - spider.burrowX, spider.y - spider.burrowY)).toBeGreaterThan(100);
    expect(isReachable(spider)).toBe(true);
    expect(simOf("trapdoor").harmless?.(spider)).toBe(true);
    expect(lineOfTrapdoor(spider)).toBeNull();
    expect(trapdoorDamage(spider, 10)).toBe(10 * TRAPDOOR.weak.dazed);
    const back = runUntil(state, isIn(spider, "closing"), 5);
    expect(back.map(({ type }) => type)).toContain("trapdoor-close");
    runUntil(state, isIn(spider, "lurking"), 1);
    expect(spider.restTicks).toBeGreaterThan(0);
  });
});

describe("its own time", () => {
  test("it comes out a little, shoots a burst, waits, and goes back", () => {
    const state = game(1, { own: true });
    const spider = spidersOf(state)[0]!;
    const events = runUntil(state, isIn(spider, "shooting"), 6);
    expect(events.map(({ type }) => type)).toContain("trapdoor-tremble");
    expect(lineOfTrapdoor(spider)).toBeNull();
    const shots = runUntil(state, () => spider.volleys === TRAPDOOR.burst.volleys, 2);
    expect(shots.filter(({ type }) => type === "trapdoor-shoot")).toHaveLength(3);
    expect(state.drops).toHaveLength(8);
    expect(state.drops.every(({ speedY }) => speedY < 0)).toBe(true);
    expect(trapdoorDamage(spider, 10)).toBe(10 * TRAPDOOR.weak.open);
    runUntil(state, isIn(spider, "retreating"), 2);
    expect(lidOpen(spider)).toBe(1);
    runUntil(state, isIn(spider, "lurking"), 3);
    // It never stays closed for long: the wave does not stay open.
    runUntil(state, isIn(spider, "trembling"), 3);
  });

  test("not all of them are out at the same time", () => {
    const state = game(6, { own: true });
    let most = 0;
    runUntil(
      state,
      () => {
        most = Math.max(most, spidersOf(state).filter((spider) => !isInBurrow(spider)).length);
        return state.tick > 1500;
      },
      14,
    );
    expect(most).toBeGreaterThan(1);
    expect(most).toBeLessThanOrEqual(TRAPDOOR.own.most);
  });
});
