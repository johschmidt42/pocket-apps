import { describe, expect, it } from "vitest";
import {
  CAVE_COCOONS,
  COCOON_BROOD,
  FREED_FIREFLY,
  HANGING_COCOON,
  NO_COCOONS,
  type CocoonGuest,
} from "../content/hanging-cocoons.ts";
import { WAVES, type Wave } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { cocoonHits, densestCrowd, fireflyDamage, hitCocoon, isClosed } from "./hanging-cocoons.ts";
import { isCocoonSpiderling } from "./mothers.ts";
import { createState, type GameState, type HangingCocoon } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

/** A wave of whip spiders that never strike, with cocoons that all hold this guest. */
function game(guest: CocoonGuest, wave: Wave = WAVES.whipspiders): GameState {
  const state = createState(4, { ...wave, cocoons: { first: 0, guests: [guest] } });
  state.player.spots = 1000;
  state.attacks.whipspider.ticks = 1e6;
  return state;
}

const types = (events: SimEvent[]) => events.map(({ type }) => type);
const closedOf = (state: GameState): HangingCocoon => state.hangingCocoons.find(isClosed)!;
/** Opens a cocoon, and waits for its guest. */
function open(state: GameState): SimEvent[] {
  const cocoon = closedOf(state);
  const events: SimEvent[] = [];
  hitCocoon(cocoon, HANGING_COCOON.hitPoints, { x: 0, y: 1 }, events);
  return [...events, ...runUntil(state, () => cocoon.phase === "open", 1)];
}

describe("the cocoons of the cave", () => {
  it("hang at the side edges and come with the ground, one after the other", () => {
    const state = game("firefly");
    runFor(state, 0.1);
    expect(state.hangingCocoons.length).toBeGreaterThan(3);
    for (const { x, side } of state.hangingCocoons) {
      expect(Math.sign(x)).toBe(side);
      expect(Math.abs(x)).toBeGreaterThan(FIELD.width / 2 - 160);
    }
    const last = Math.max(...state.hangingCocoons.map(({ id }) => id));
    const { y } = state.hangingCocoons[0]!;
    runFor(state, 12);
    const first = state.hangingCocoons.find(({ id }) => id === 1);
    expect(first?.y ?? -Infinity).toBeLessThan(y);
    expect(Math.max(...state.hangingCocoons.map(({ id }) => id))).toBeGreaterThan(last);
  });

  it("are not there in a wave without them", () => {
    for (const wave of [WAVES.ants, { ...WAVES.ants, cocoons: NO_COCOONS }]) {
      const state = createState(1, wave);
      runFor(state, 0.2);
      expect(state.hangingCocoons).toEqual([]);
    }
  });

  it("swing at a hit, and enough stones open one", () => {
    const state = game("firefly");
    runFor(state, 0.1);
    const cocoon = closedOf(state);
    const stone = (damage: number) => ({
      ...{ x: cocoon.x, y: cocoon.y, prevX: cocoon.x, prevY: cocoon.y - 5 },
      ...{ speedX: 0, speedY: 900, radius: 6, damage },
    });
    state.seeds = [stone(10) as never];
    const events: SimEvent[] = [];
    cocoonHits(state, events);
    expect(types(events)).toEqual(["cocoon-hit"]);
    expect(state.seeds).toEqual([]);
    expect(cocoon).toMatchObject({ hitTicks: 0, pushX: 0, pushY: 1, phase: "closed" });
    state.seeds = [stone(HANGING_COCOON.hitPoints) as never];
    cocoonHits(state, events);
    expect(cocoon.phase).toBe("tearing");
    // A stone flies over an open cocoon.
    state.seeds = [stone(10) as never];
    cocoonHits(state, events);
    expect(state.seeds).toHaveLength(1);
  });

  it("open at once in a burst, in the beam and under a cork, and seeds of the dandelion hit them too", () => {
    const state = game("larva");
    runFor(state, 0.1);
    const list = state.hangingCocoons.filter(isClosed);
    const [one, two, three] = [list[0]!, list[1]!, list[2]!];
    state.specialBursts = [{ x: one.x + 20, y: one.y, size: 1 } as never];
    state.beam = { x: two.x, fromY: two.y - 30, toY: two.y + 30 } as never;
    state.specials = [{ x: three.x, y: three.y, cork: {} } as never];
    cocoonHits(state, []);
    expect([one, two, three].map(({ phase }) => phase)).toEqual(["tearing", "tearing", "tearing"]);
    expect(state.specials).toEqual([]);
    const other = game("larva");
    runFor(other, 0.1);
    const { x, y } = closedOf(other);
    other.fluffs = [{ x, y } as never];
    const events: SimEvent[] = [];
    cocoonHits(other, events);
    expect(other.fluffs).toEqual([]);
    expect(types(events)).toEqual(["cocoon-hit"]);
  });

  it("open under the whip of a whip spider", () => {
    const state = game("larva");
    runUntil(state, () => state.enemies.every(({ state: now }) => now === "feeling"));
    state.attacks.whipspider.ticks = 1;
    const whip = () =>
      state.enemies.find((enemy) => enemy.kind === "whipspider" && enemy.state === "cracking");
    runUntil(state, () => (whip()?.stateTicks ?? 0) > 20);
    const cocoon = closedOf(state);
    const spider = whip()!;
    Object.assign(cocoon, { x: spider.x + 12, y: spider.y - 20 });
    cocoonHits(state, []);
    expect(cocoon.phase).toBe("tearing");
  });
});

describe("a freed firefly", () => {
  it("says thanks with a loop, flies into the crowd, and bursts: only the enemies are hurt", () => {
    const state = game("firefly", WAVES.whipspiders);
    runUntil(state, () => state.enemies.every(({ state: now }) => now === "feeling"));
    const before = state.enemies.reduce((sum, { hitPoints }) => sum + hitPoints, 0);
    const { spots } = state.player;
    expect(types(open(state))).toEqual(expect.arrayContaining(["cocoon-tear", "cocoon-open"]));
    expect(state.freedFireflies[0]!.phase).toBe("thanks");
    const events = runUntil(state, () => state.freedFireflies.length === 0, 5);
    expect(types(events)).toContain("firefly-burst");
    expect(state.enemies.reduce((sum, { hitPoints }) => sum + hitPoints, 0)).toBeLessThan(before);
    expect(state.player.spots).toBe(spots);
  });

  it("flies into the densest crowd", () => {
    const state = game("firefly");
    runUntil(state, () => state.enemies.every(({ state: now }) => now === "feeling"));
    state.enemies.forEach((enemy, index) =>
      Object.assign(enemy, index === 0 ? { x: -800, y: 300 } : { x: 500 + index * 20, y: 300 }),
    );
    expect(densestCrowd(state, { x: -800, y: 300 })!.x).toBeGreaterThan(400);
    state.enemies = [];
    expect(densestCrowd(state, { x: 0, y: 0 })).toBeNull();
  });

  it("waits around Seven while no enemy is in the field, and flies home after some seconds", () => {
    const state = game("firefly");
    runFor(state, 0.1);
    for (const enemy of state.enemies) enemy.delayTicks = 1e6;
    open(state);
    const fly = state.freedFireflies[0]!;
    runUntil(state, () => fly.phase === "waiting", 3);
    runFor(state, 3);
    const far = Math.hypot(fly.x - state.player.x, fly.y - state.player.y);
    expect(far).toBeLessThan(FREED_FIREFLY.orbit * 2);
    runUntil(state, () => fly.phase === "leaving", 12);
    runUntil(state, () => state.freedFireflies.length === 0, 6);
  });

  it("stops its wait when an enemy comes", () => {
    const state = game("firefly");
    runFor(state, 0.1);
    for (const enemy of state.enemies) enemy.delayTicks = 1e6;
    open(state);
    const fly = state.freedFireflies[0]!;
    runUntil(state, () => fly.phase === "waiting", 3);
    for (const enemy of state.enemies) enemy.delayTicks = 0;
    runUntil(state, () => fly.phase === "seeking", 6);
    expect(fly.phase).toBe("seeking");
  });

  it("hurts a boss only a little", () => {
    const state = createState(1, WAVES.ants);
    const ant = state.enemies[0]!;
    const boss = { ...ant, kind: "stagbeetle" } as never;
    expect(fireflyDamage(state, boss)).toBeLessThan(fireflyDamage(state, ant));
  });
});

describe("the other guests", () => {
  it("spiderlings hunt Seven for some seconds, then they flee, and they drop no pollen", () => {
    const state = game("spiderlings");
    runFor(state, 0.1);
    open(state);
    const loose = () => state.enemies.filter(isCocoonSpiderling);
    expect(loose()).toHaveLength(COCOON_BROOD.count);
    const far = () =>
      Math.min(...loose().map(({ x, y }) => Math.hypot(x - state.player.x, y - state.player.y)));
    const start = far();
    Object.assign(state.player, { x: 0, y: -140 });
    runFor(state, 2.5);
    expect(far()).toBeLessThan(start);
    runUntil(state, () => loose().length === 0, COCOON_BROOD.huntSeconds + 8);
  });

  it("spiderlings do not hold the end of a wave", () => {
    const state = game("spiderlings");
    runFor(state, 0.1);
    open(state);
    state.enemies = state.enemies.filter(isCocoonSpiderling);
    runUntil(state, () => state.over !== null, 4);
    expect(state.over).toBe("won");
  });

  it("a larva leaves some pollen and crawls home", () => {
    const state = game("larva");
    runFor(state, 0.1);
    open(state);
    expect(state.freedLarvae).toHaveLength(1);
    expect(state.loot.some(({ kind }) => kind === "pollen")).toBe(true);
    runUntil(state, () => state.freedLarvae.length === 0, 4);
  });

  it("the pollen of a larva is a part of the fixed sum of a level", () => {
    const wave: Wave = { ...WAVES.whipspiders, cocoons: { first: 0, guests: ["larva"] } };
    const state = createState(4, wave, { budget: 3, next: [] });
    state.player.spots = 1000;
    runFor(state, 0.1);
    open(state);
    expect(state.dropped).toBeLessThanOrEqual(3);
    open(state);
    expect(state.dropped).toBeLessThanOrEqual(3);
  });

  it("nothing comes out after the end of a game", () => {
    const state = game("firefly");
    runFor(state, 0.1);
    state.over = "lost";
    hitCocoon(closedOf(state), 999, { x: 0, y: 0 }, []);
    runFor(state, 0.5);
    expect(state.freedFireflies).toEqual([]);
  });

  it("each form of the cave has cocoons of more than one kind", () => {
    for (const plan of Object.values(CAVE_COCOONS)) expect(new Set(plan.guests).size).toBe(3);
  });
});
