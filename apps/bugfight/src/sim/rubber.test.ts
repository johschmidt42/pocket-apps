import { describe, expect, it } from "vitest";
import { TALISMAN } from "../content/talismans.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { FIELD } from "./field.ts";
import type { SimEvent } from "./events.ts";
import { NO_INPUT } from "./input.ts";
import { random } from "./random.ts";
import { bounceWayOf } from "./rubber.ts";
import { moveSeeds } from "./seeds.ts";
import { createState, type GameState, type Seed } from "./state.ts";
import { step } from "./step.ts";

const TOP = FIELD.height / 2;
const SIDE = FIELD.width / 2;

/** A stone that flies over the edge in the next tick. */
const stone = (changes: Partial<Seed>): Seed => ({
  ...{ x: 0, y: TOP - 2, prevX: 0, prevY: TOP - 20, speedX: 0, speedY: 1200 },
  ...{ radius: 5, damage: 10, kind: "stone", pierce: 0, finale: false, hit: [], ...changes },
});

/** A seed of the random numbers whose next number gives this way back. */
function seedFor(way: -1 | 0 | 1): number {
  for (let seed = 1; ; seed++) if (bounceWayOf(random({ seed })) === way) return seed;
}

/** A game with the rubber ring and one ant far away from the way of the stones. The next bounce goes straight back. */
function game(talismans: GameState["player"]["talismans"] = ["rubber"]): GameState {
  const state = createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 1, swayDistance: 0 } });
  const ant = state.enemies[0]!;
  ant.state = "formation";
  ant.x = 700;
  ant.y = 400;
  Object.assign(state.player, { talismans });
  state.seed = seedFor(0);
  return state;
}

/** Moves one stone for one tick. It is a third miss, so the ring sends it back. */
function moved(changes: Partial<Seed>, state = game()) {
  state.player.ringMisses = TALISMAN.rubber.every - 1;
  const events: SimEvent[] = [];
  state.seeds = [stone(changes)];
  moveSeeds(state, events);
  return { seed: state.seeds[0], bounced: events.map(({ type }) => type) };
}

describe("the rubber ring", () => {
  it("sends a stone that hit nothing back from the top, one time, with half of its damage", () => {
    const state = game();
    const { seed, bounced } = moved({}, state);
    expect(bounced).toEqual(["rubber-bounce"]);
    expect(seed).toMatchObject({ y: TOP, back: true, damage: 10 * TALISMAN.rubber.damage });
    expect(seed!.speedY).toBeCloseTo(-1200);
    // It flies down through the whole field and is gone then: there is no second bounce.
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 90; tick++) events.push(...step(state, NO_INPUT));
    expect(events.some(({ type }) => type === "rubber-bounce")).toBe(false);
    expect(state.seeds).toEqual([]);
  });

  it("sends only every third stone back; the others fly out of the field", () => {
    const state = game();
    const bounced = Array.from({ length: 6 }, () => {
      const events: SimEvent[] = [];
      state.seeds = [stone({})];
      // A few ticks: a stone is still there for a moment behind the edge, and counts only once.
      for (let tick = 0; tick < 6; tick++) moveSeeds(state, events);
      return events.length;
    });
    expect(bounced).toEqual([0, 0, 1, 0, 0, 1]);
    expect(state.player.ringMisses).toBe(6);
  });

  it("sends it back from the sides too", () => {
    const state = game();
    state.enemies = [];
    const right = moved({ x: SIDE - 2, y: 0, speedX: 600, speedY: 900 }, state);
    expect(right.seed!.speedX).toBeCloseTo(-600);
    expect(right.seed!.speedY).toBeCloseTo(900);
    state.seed = seedFor(0);
    const left = moved({ x: 2 - SIDE, y: 0, speedX: -600, speedY: 900 }, state);
    expect(left.seed!.speedX).toBeCloseTo(600);
  });

  it("turns a little to the nearest enemy near its way back, and not more", () => {
    const state = game();
    const ant = state.enemies[0]!;
    ant.x = 100;
    ant.y = TOP - 500;
    const near = moved({}, state).seed!;
    expect(Math.atan2(near.speedX, -near.speedY)).toBeCloseTo(Math.atan2(100, 500), 2);
    expect(Math.hypot(near.speedX, near.speedY)).toBeCloseTo(1200);
    ant.x = 700;
    state.seed = seedFor(0);
    expect(moved({}, state).seed!.speedX).toBeCloseTo(0);
  });

  it("sends a stone back to the left or to the right of a mirror bounce, by chance", () => {
    const state = game();
    state.enemies = [];
    const { side } = TALISMAN.rubber;
    for (const way of [-1, 1] as const) {
      state.seed = seedFor(way);
      const back = moved({}, state).seed!;
      // From straight up, the mirror sends it straight down: the turn is from there.
      expect(Math.atan2(back.speedX, back.speedY)).toBeCloseTo(
        Math.PI + way * side - 2 * Math.PI * (way > 0 ? 1 : 0),
        5,
      );
      expect(Math.hypot(back.speedX, back.speedY)).toBeCloseTo(1200);
    }
    expect([0, 0.34, 0.67, 0.999].map(bounceWayOf)).toEqual([-1, 0, 1, 1]);
  });

  it("never turns a stone back into the edge that it hit", () => {
    const state = game();
    state.enemies = [];
    // Nearly straight up at the right side: a turn to the right of the mirror would point into the side again.
    const steep = { x: SIDE - 2, y: 0, speedX: Math.sin(0.3) * 1200, speedY: Math.cos(0.3) * 1200 };
    for (const way of [-1, 0, 1] as const) {
      state.seed = seedFor(way);
      const back = moved(steep, state).seed!;
      expect(back.speedX).toBeLessThan(0);
      expect(Math.hypot(back.speedX, back.speedY)).toBeCloseTo(1200);
    }
    // Flat at the top: a turn must not point up into the top again.
    const flat = { x: 0, y: TOP - 2, speedX: Math.sin(1.3) * 1200, speedY: Math.cos(1.3) * 1200 };
    for (const way of [-1, 0, 1] as const) {
      state.seed = seedFor(way);
      expect(moved(flat, state).seed!.speedY).toBeLessThan(0);
    }
  });

  it.each([
    ["without the ring", {}, game([])],
    ["after a hit", { hit: [7] }, game()],
    ["after its bounce", { back: true }, game()],
    ["as a splinter", { kind: "splinter" }, game()],
  ] as const)("lets a stone go %s", (_, changes, state) => {
    expect(
      moved({ ...changes, hit: [...("hit" in changes ? changes.hit : [])] }, state).bounced,
    ).toEqual([]);
  });

  it("takes a stone of the fan too", () => {
    expect(moved({ side: true }).seed).toMatchObject({ side: true, back: true });
  });
});
