import { describe, expect, it } from "vitest";
import { WHIP_SPIDER } from "../content/spinners.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { createState, type GameState, type WhipSpider } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";
import {
  arcOf,
  bowOf,
  crackPart,
  distanceToBow,
  hotWhip,
  onBow,
  whipSpiderDamage,
} from "./whipspiders.ts";

/** A game with whip spiders in which Seven never dies. */
function game(count = 1, at = { x: 0, y: -140 }): GameState {
  const state = createState(3, { whipspiders: { count, top: 385 } });
  Object.assign(state.player, at);
  state.player.spots = 1000;
  return state;
}

const spidersOf = (state: GameState): WhipSpider[] =>
  state.enemies.filter((enemy) => enemy.kind === "whipspider");
const first = (state: GameState): WhipSpider => spidersOf(state)[0]!;
const types = (events: SimEvent[]) => events.map(({ type }) => type);

describe("the whip spider", () => {
  it("comes down on its slab one after the other, and swings slowly at its place", () => {
    const state = game(3);
    runFor(state, 0.4);
    expect(spidersOf(state).map(({ state: now }) => now)).toContain("waiting");
    runUntil(state, () => first(state).state === "feeling");
    const { homeX, homeY } = first(state);
    for (let look = 0; look < 6; look++) {
      runFor(state, 0.1);
      expect(Math.abs(first(state).x - homeX)).toBeLessThanOrEqual(WHIP_SPIDER.swing.side);
    }
    expect(first(state).y).toBeLessThanOrEqual(homeY + WHIP_SPIDER.swing.up);
  });

  it("warns with an arc, comes down to Seven, and then cracks: the whip hurts him", () => {
    const state = game();
    state.attacks.whipspider.ticks = 1e6;
    runUntil(state, () => first(state).state === "feeling");
    expect(arcOf(first(state))).toBeNull();
    expect(hotWhip(first(state))).toBeNull();
    state.attacks.whipspider.ticks = 1;
    const coil = runUntil(state, () => first(state).state === "coiling");
    expect(types(coil)).toContain("whip-coil");
    runFor(state, WHIP_SPIDER.coil.seconds * 0.8);
    expect(arcOf(first(state))!.warn).toBeGreaterThan(0.7);
    const { spots } = state.player;
    const crack = runUntil(state, () => first(state).state === "limp");
    expect(types(crack)).toContain("whip-crack");
    expect(first(state).down).toBe(1);
    expect(state.player.spots).toBeLessThan(spots);
  });

  it("aims at the place of Seven until the middle of the warning: a player who flies out is safe", () => {
    const state = game();
    runUntil(state, () => first(state).state === "coiling");
    runFor(state, WHIP_SPIDER.coil.seconds * WHIP_SPIDER.coil.aimPart + 0.05);
    const { arc } = first(state);
    Object.assign(state.player, { x: 800, y: -480 });
    const { spots } = state.player;
    runUntil(state, () => first(state).state === "limp");
    expect(first(state).arc).toBe(arc);
    expect(state.player.spots).toBe(spots);
  });

  it("throws a row of drops with the tip of its whip, away from the spider", () => {
    const state = game(1, { x: 800, y: -480 });
    runUntil(state, () => first(state).state === "cracking");
    state.drops = [];
    runUntil(state, () => first(state).state === "limp");
    const spider = first(state);
    expect(spider.thrown).toBe(WHIP_SPIDER.crack.drops);
    expect(state.drops.length).toBeGreaterThanOrEqual(WHIP_SPIDER.crack.drops - 2);
    for (const drop of state.drops) {
      const out = (drop.x - spider.x) * drop.speedX + (drop.y - spider.y) * drop.speedY;
      expect(out).toBeGreaterThan(0);
    }
  });

  it("takes more damage while its leg lies limp, and its slab goes up again", () => {
    const state = game();
    runUntil(state, () => first(state).state === "limp");
    expect(whipSpiderDamage(first(state), 10)).toBeCloseTo(10 * WHIP_SPIDER.limp.damage);
    runUntil(state, () => first(state).state === "feeling");
    expect(whipSpiderDamage(first(state), 10)).toBe(10);
    runUntil(state, () => first(state).down === 0);
  });

  it("strikes next with the spider whose leg touched Seven", () => {
    const state = game(3);
    state.attacks.whipspider.ticks = 1e6;
    runUntil(state, () => spidersOf(state).every(({ state: now }) => now === "feeling"));
    const far = spidersOf(state)[2]!;
    const near = spidersOf(state)[0]!;
    // Seven is next to the first spider, but the leg of the third one is at him.
    Object.assign(state.player, bowOf(far, 1).tip);
    const events = runUntil(state, () => far.state === "coiling", 1);
    expect(types(events)).toContain("whip-touch");
    expect(near.state).toBe("feeling");
  });

  it("strikes with at most two spiders at the same time", () => {
    const state = game(6);
    for (let look = 0; look < 80; look++) {
      runFor(state, 0.1);
      const busy = spidersOf(state).filter(
        ({ state: now }) => now === "coiling" || now === "cracking",
      );
      expect(busy.length).toBeLessThanOrEqual(WHIP_SPIDER.strike.most);
    }
  });

  it("does not hurt in the first part of the crack, while the leg snaps out", () => {
    const state = game();
    runUntil(state, () => first(state).state === "cracking");
    expect(crackPart(first(state))).toBeLessThan(0.1);
    expect(hotWhip(first(state))).toBeNull();
    runFor(state, WHIP_SPIDER.crack.seconds / 2);
    expect(hotWhip(first(state))).not.toBeNull();
    expect(TICK_SECONDS).toBeGreaterThan(0);
  });
});

describe("a leg as a bow", () => {
  const bow = { root: { x: 0, y: 0 }, bend: { x: 100, y: 0 }, tip: { x: 100, y: 100 } };

  it("goes from its root to its tip", () => {
    expect(onBow(bow, 0)).toEqual(bow.root);
    expect(onBow(bow, 1)).toEqual(bow.tip);
    expect(onBow(bow, 0.5)).toEqual({ x: 75, y: 25 });
  });

  it("knows the distance to a place", () => {
    expect(distanceToBow(bow, { x: 75, y: 25 })).toBeLessThan(1);
    expect(distanceToBow(bow, { x: -30, y: -40 })).toBeCloseTo(50);
  });
});
