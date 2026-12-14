import { describe, expect, test } from "vitest";
import { CELLAR_SPIDER } from "../content/longlegs.ts";
import { WAVES } from "../content/waves.ts";
import { dodgeRope, loopZones } from "./bot-longlegs.ts";
import { heightOfSpider, whirlOff } from "./cellarspiders.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { hurt, seedHits } from "./hits.ts";
import { loopNow, ropeAt, ropeHurts, silkHurts } from "./silk-loops.ts";
import {
  createState,
  type CellarSpider,
  type GameState,
  type Seed,
  type SilkRope,
} from "./state.ts";
import { runUntil } from "./testing.ts";

const { whirl, lasso, rope: ROPE } = CELLAR_SPIDER;

const spidersOf = (state: GameState): CellarSpider[] =>
  state.enemies.filter((enemy): enemy is CellarSpider => enemy.kind === "cellarspider");
const count = (state: GameState, name: CellarSpider["state"]) =>
  spidersOf(state).filter((spider) => spider.state === name).length;
const silkOf = (state: GameState) => state.attacks.cellarspider;

/** A wave of cellar spiders with a Seven that nothing hurts. No silk comes unless the test wants it. */
function game({ silk = false, count: many = 5 } = {}): GameState {
  const state = createState(1, {
    cellarSpiders: { ...WAVES.cellarspiders.cellarSpiders!, count: many },
  });
  state.player.immortal = true;
  if (!silk) silkOf(state).ticks = silkOf(state).ropeTicks = Infinity;
  return state;
}

/** All spiders are down from the vault. */
function hung(options = {}): GameState {
  const state = game(options);
  runUntil(state, () => count(state, "waiting") + count(state, "lowering") === 0, 5);
  return state;
}

const stoneAt = (x: number, y: number): Seed =>
  ({
    ...{ x, y, prevX: x, prevY: y - 8, speedX: 0, speedY: 900, radius: 7, damage: 20 },
    ...{ kind: "stone", coat: null, pierce: 0, hit: [], finale: false },
  }) as unknown as Seed;

/** A stone hits this spider. */
function shoot(state: GameState, spider: CellarSpider): SimEvent[] {
  const events: SimEvent[] = [];
  state.seeds = [stoneAt(spider.x, spider.y)];
  seedHits(state, events);
  return events;
}

describe("the way in", () => {
  test("they come down from the vault one after the other, smaller and smaller", () => {
    const state = game();
    runUntil(state, () => count(state, "lowering") > 0, 2);
    const spider = spidersOf(state).find((one) => one.state === "lowering")!;
    expect(count(state, "waiting")).toBeGreaterThan(0);
    expect(heightOfSpider(spider, 0)).toBe(1);
    expect(heightOfSpider(spider, 60)).toBeLessThan(0.6);
    expect(simOf("cellarspider").harmless?.(spider)).toBe(true);
    runUntil(state, () => spider.state === "hanging", 3);
    expect(heightOfSpider(spider)).toBe(0);
    expect(simOf("cellarspider").harmless?.(spider)).toBe(false);
  });

  test("they walk to other places in their area, and spin a new web there", () => {
    const state = hung();
    const before = spidersOf(state).map(({ webX }) => webX);
    runUntil(state, () => spidersOf(state).every(({ webX }, index) => webX !== before[index]), 15);
    for (const { x, y } of spidersOf(state)) {
      expect(Math.abs(x)).toBeLessThanOrEqual(CELLAR_SPIDER.area.x);
      expect(y).toBeGreaterThanOrEqual(320 - CELLAR_SPIDER.area.down - 1);
    }
  });
});

describe("the whirl", () => {
  test("a stone hurts it and makes it whirl, then it is dizzy, then it hangs again", () => {
    const state = hung();
    const spider = spidersOf(state)[2]!;
    const events = shoot(state, spider);
    expect(events.map(({ type }) => type)).toContain("whirl-start");
    expect(spider.hitPoints).toBeLessThan(CELLAR_SPIDER.hitPoints);
    expect(spider.state).toBe("whirling");
    expect(simOf("cellarspider").botIgnores?.(spider)).toBe(true);
    runUntil(state, () => spider.state === "dizzy", whirl.seconds + 0.1);
    runUntil(state, () => spider.state === "hanging", whirl.dizzySeconds + 0.1);
  });

  test("a stone flies off the whirl to its side and does no harm, then it can hit another one", () => {
    const state = hung();
    const spider = spidersOf(state)[2]!;
    shoot(state, spider);
    const left = spider.hitPoints;
    for (const side of [-1, 0, 1]) {
      const events: SimEvent[] = [];
      state.seeds = [stoneAt(spider.x + side * 20, spider.y - 30)];
      seedHits(state, events);
      const [seed] = state.seeds;
      expect(events.map(({ type }) => type)).toEqual(["whirl-ping"]);
      expect(seed?.speedX).not.toBe(0);
      expect(Math.abs(seed?.speedX ?? 0)).toBeGreaterThan(Math.abs(seed?.speedY ?? 0));
      // It flies off only one time.
      whirlOff(state, events);
      expect(events).toHaveLength(1);
    }
    expect(spider.hitPoints).toBe(left);
  });

  test("a burst hurts it in the whirl, a seed of the dandelion does not, and a dizzy one takes more", () => {
    const spider = { state: "whirling" } as CellarSpider;
    const damage = simOf("cellarspider").damage!;
    expect(damage(spider, "blast", 10)).toBe(10);
    expect(damage(spider, "fluff", 10)).toBe(0);
    spider.state = "dizzy";
    expect(damage(spider, "stone", 10)).toBe(10 * whirl.dizzyDamage);
    spider.state = "hanging";
    expect(damage(spider, "stone", 10)).toBe(10);
  });

  test("only some of them whirl at the same time, and a burst or a fire makes none whirl", () => {
    const state = hung();
    hurt(state, spidersOf(state)[0]!, 10, []);
    expect(count(state, "whirling")).toBe(0);
    for (const spider of spidersOf(state)) shoot(state, spider);
    expect(count(state, "whirling")).toBe(whirl.most);
  });

  test("with resin on it, its whirl is shorter, and it is not dizzy for longer", () => {
    const state = hung();
    const spider = spidersOf(state)[1]!;
    shoot(state, spider);
    state.sticky.push({ id: spider.id, ticks: ticksOf(20) } as GameState["sticky"][number]);
    runUntil(state, () => spider.state === "dizzy", whirl.seconds * 0.6);
    const { tick } = state;
    runUntil(state, () => spider.state === "hanging", 5);
    expect(state.tick - tick).toBeLessThanOrEqual(ticksOf(whirl.dizzySeconds) + 2);
  });
});

describe("the lasso", () => {
  test("two of them throw: one loop to Seven, one beside him, and both close and come back", () => {
    const state = hung({ silk: true });
    silkOf(state).ropeTicks = Infinity;
    runUntil(state, () => silkOf(state).loops.length === 2, 5);
    const [first, second] = silkOf(state).loops;
    expect(Math.hypot(first!.x - state.player.x, first!.y - state.player.y)).toBeLessThan(1);
    expect(Math.hypot(first!.x - second!.x, first!.y - second!.y)).toBeCloseTo(lasso.beside);
    expect(loopZones(state)).toHaveLength(2);
    const events = runUntil(state, () => silkOf(state).loops.length === 0, 3);
    const seen = new Set(events.map(({ type }) => type));
    expect(seen).toContain("loop-land");
    expect(seen).toContain("loop-shut");
  });

  test("the second loop goes to the place where Seven flies to", () => {
    const state = hung();
    silkOf(state).ticks = 1;
    runUntil(state, () => count(state, "winding") === 2, 1);
    runUntil(
      state,
      () => {
        state.player.x += 3;
        return silkOf(state).loops.length === 2;
      },
      1,
    );
    const [first, second] = silkOf(state).loops;
    expect(second!.x - first!.x).toBeGreaterThan(lasso.beside * 0.8);
  });

  test("it hurts only while it closes, where its ring is", () => {
    const state = hung();
    const { player } = state;
    const open = ticksOf(lasso.flightSeconds) + 5;
    const closing = ticksOf(lasso.flightSeconds + lasso.openSeconds) + 20;
    const loop = { owner: 1, fromX: 0, fromY: 300, x: player.x, y: player.y, bend: 0 };
    silkOf(state).loops = [{ ...loop, ticks: open, slackTicks: null }];
    expect(loopNow(silkOf(state).loops[0]!).phase).toBe("open");
    player.x += lasso.radius;
    expect(silkHurts(state)).toBe(false);
    silkOf(state).loops = [{ ...loop, ticks: closing, slackTicks: null }];
    const { radius, phase } = loopNow(silkOf(state).loops[0]!);
    expect(phase).toBe("closing");
    player.x = loop.x + radius;
    expect(silkHurts(state)).toBe(true);
    player.x = loop.x + radius + 60;
    expect(silkHurts(state)).toBe(false);
    silkOf(state).loops = [{ ...loop, ticks: closing, slackTicks: 3 }];
    player.x = loop.x + radius;
    expect(silkHurts(state)).toBe(false);
  });

  test("a hit on the thrower lets its loop go slack", () => {
    const state = hung({ silk: true, count: 1 });
    runUntil(state, () => silkOf(state).loops.length === 1, 5);
    shoot(state, spidersOf(state)[0]!);
    runUntil(state, () => silkOf(state).loops[0]?.slackTicks === 2, 1);
    const events = runUntil(state, () => silkOf(state).loops.length === 0, 1);
    expect(events.some(({ type }) => type === "loop-shut")).toBe(false);
  });
});

describe("the skipping rope", () => {
  const swinging = () => {
    const state = hung({ silk: true });
    silkOf(state).ticks = 1e6;
    silkOf(state).ropeTicks = 1;
    runUntil(state, () => silkOf(state).rope?.phase === "swinging", 6);
    return state;
  };

  test("two of them stretch it at the sides, swing it down the field, and let it fall", () => {
    const state = swinging();
    expect(count(state, "roping")).toBe(2);
    const events = runUntil(state, () => silkOf(state).rope === null, 12);
    expect(events.filter(({ type }) => type === "rope-slap").length).toBeGreaterThan(2);
    expect(events.some(({ type }) => type === "rope-torn")).toBe(false);
    // Both go back to the others.
    runUntil(state, () => count(state, "roping") === 0, 2);
  });

  test("it hurts near the floor, and passes over Seven high up", () => {
    const rope: SilkRope = { left: 1, right: 2, phase: "swinging", ticks: 999, turn: 0, y: 0 };
    const low = ropeAt(rope, 0.5);
    const high = ropeAt({ ...rope, turn: Math.PI }, 0.5);
    expect(low).toMatchObject({ x: 0, high: 0 });
    expect(ropeHurts(rope, low)).toBe(true);
    expect(high.high).toBeCloseTo(ROPE.high);
    expect(ropeHurts(rope, high)).toBe(false);
    const state = hung();
    silkOf(state).rope = rope;
    Object.assign(state.player, { x: 0, y: 5 });
    expect(silkHurts(state)).toBe(true);
    rope.turn = Math.PI;
    expect(silkHurts(state)).toBe(false);
    rope.turn = 0;
    state.player.x = ROPE.post.x + 40;
    expect(silkHurts(state)).toBe(false);
  });

  test("a stone on one of the two tears it", () => {
    const state = swinging();
    for (const spider of spidersOf(state).filter((one) => one.state !== "roping"))
      shoot(state, spider);
    const events = shoot(
      state,
      spidersOf(state).find((one) => one.state === "roping")!,
    );
    expect(events.some(({ type }) => type === "whirl-start")).toBe(true);
    const later = runUntil(state, () => silkOf(state).rope === null, 1);
    expect(later.some(({ type }) => type === "rope-torn")).toBe(true);
  });

  test("a stone on the way to the post: the rope does not come at all", () => {
    const state = hung({ silk: true });
    silkOf(state).ropeTicks = 1;
    runUntil(state, () => silkOf(state).rope?.phase === "walking", 5);
    const id = silkOf(state).rope!.left;
    shoot(
      state,
      spidersOf(state).find((one) => one.id === id)!,
    );
    const events = runUntil(state, () => silkOf(state).rope === null, 0.1);
    expect(events.some(({ type }) => type === "rope-torn")).toBe(false);
  });

  test("the bot waits under it, and slips through while it is high", () => {
    const state = hung();
    const rope: SilkRope = { left: 1, right: 2, phase: "swinging", ticks: 999, turn: 0.1, y: -200 };
    const want = { x: 100, y: -300 };
    expect(dodgeRope(state, want)).toBeUndefined();
    silkOf(state).rope = rope;
    state.player.y = -350;
    expect(dodgeRope(state, want)?.y).toBeLessThan(-300);
    rope.turn = Math.PI / 2;
    expect(dodgeRope(state, want)?.y).toBeGreaterThan(-100);
    state.player.y = 0;
    expect(dodgeRope(state, want)).toEqual({ x: 100, y: -72 });
    rope.y = 400;
    expect(dodgeRope(state, want)).toBeUndefined();
  });
});
