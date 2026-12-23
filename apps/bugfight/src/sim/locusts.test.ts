import { describe, expect, test } from "vitest";
import { LOCUST } from "../content/hoppers.ts";
import { riverLength } from "./locust-river.ts";
import { flockOfLocust, heightOfLocust, stonesInRiver } from "./locusts.ts";
import type { Locust } from "./state-hoppers.ts";
import { createState, type GameState } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const locustsOf = (state: GameState): Locust[] =>
  state.enemies.filter((enemy): enemy is Locust => enemy.kind === "locust");
const flying = (state: GameState) => locustsOf(state).filter(({ state: now }) => now === "flying");

/** A flock with a Seven that nothing hurts. No locust lands unless the test wants it. */
function game(count = 40, { landings = false } = {}): GameState {
  const state = createState(1, { locusts: { count } });
  state.player.immortal = true;
  if (!landings) state.attacks.locust.landTicks = Infinity;
  return state;
}

describe("the flock", () => {
  test("its shade comes first, then the river flows in from a side", () => {
    const state = game();
    const events = runUntil(state, () => flying(state).length > 0, 4);
    const types = events.map(({ type }) => type);
    expect(types).toContain("locusts-warn");
    expect(types.indexOf("locusts-come")).toBeGreaterThan(types.indexOf("locusts-warn"));
    expect(state.tick / 120).toBeGreaterThanOrEqual(
      LOCUST.pass.firstSeconds + LOCUST.pass.warnSeconds,
    );
    const [first] = flying(state);
    // It is out of the picture when it starts: nothing pops up.
    expect(Math.abs(first!.x)).toBeGreaterThan(state.field.right);
  });

  test("most of it is in the field at the same time, it moves on without jumps, and it comes back", () => {
    const state = game();
    let most = 0;
    let farthest = 0;
    runUntil(
      state,
      () => {
        most = Math.max(most, flying(state).length);
        for (const locust of flying(state))
          farthest = Math.max(
            farthest,
            Math.hypot(locust.x - locust.prevX, locust.y - locust.prevY),
          );
        return state.attacks.locust.flocks[0]?.passes === 2;
      },
      14,
    );
    expect(most).toBeGreaterThan(25);
    expect(farthest).toBeLessThanOrEqual(LOCUST.river.fastest / 120 + 0.01);
    runUntil(state, () => flying(state).length > 20, 6);
  });

  test("it closes its gaps after a loss", () => {
    const state = game();
    runUntil(state, () => flying(state).length > 30, 8);
    state.enemies = state.enemies.filter((_, index) => index < 6 || index > 20);
    runFor(state, 1.5);
    const behind = locustsOf(state).map((locust) => locust.behind);
    expect(Math.max(...behind)).toBeLessThan(riverLength(40) - 200);
  });

  test("more than one flock has two rivers, one after the other", () => {
    const state = game(60);
    runUntil(
      state,
      () => state.attacks.locust.flocks.filter(({ passes }) => passes > 0).length === 2,
      8,
    );
    const [one, other] = state.attacks.locust.flocks;
    expect(one!.side).toBe(-other!.side);
    expect(flockOfLocust(state, locustsOf(state)[1]!)).toBe(other);
  });

  test("the last ones come back again and again", () => {
    const state = game(2, { landings: true });
    runUntil(state, () => (state.attacks.locust.flocks[0]?.passes ?? 0) > 5, 60);
    expect(locustsOf(state)).toHaveLength(2);
  });
});

describe("a stone in the river", () => {
  test("a blast parts the river, and later the river is whole again", () => {
    const state = game();
    runUntil(state, () => flying(state).length > 25, 8);
    const middle = flying(state)[12]!;
    const at = { x: middle.x, y: middle.y };
    const near = () => flying(state).filter(({ x, y }) => Math.hypot(x - at.x, y - at.y) < 90);
    expect(near().length).toBeGreaterThan(0);
    state.blasts.push(at);
    stonesInRiver(state);
    // The same blast again is still one stone.
    stonesInRiver(state);
    expect(state.attacks.locust.stones).toHaveLength(1);
    runFor(state, 0.4);
    expect(near()).toHaveLength(0);
    runFor(state, 2);
    expect(state.attacks.locust.stones).toHaveLength(0);
  });

  test("the bark doll is a stone while it stands", () => {
    const state = game();
    runFor(state, 0.1);
    state.doll = { x: 40, y: 50, ticks: 0 } as unknown as GameState["doll"];
    stonesInRiver(state);
    expect(state.attacks.locust.stones).toMatchObject([{ x: 40, y: 50 }]);
  });

  test("without locusts, a blast leaves nothing", () => {
    const state = createState(1, {});
    state.blasts.push({ x: 0, y: 0 });
    stonesInRiver(state);
    expect(state.attacks.locust.stones).toHaveLength(0);
  });
});

describe("a landing", () => {
  test("some land over Seven, chew, spit twice, take off, and come back with the river", () => {
    const state = game(40, { landings: true });
    const events = runUntil(
      state,
      () => locustsOf(state).some(({ state: now }) => now === "chewing"),
      8,
    );
    expect(events.map(({ type }) => type)).toContain("locust-land");
    const one = locustsOf(state).find(({ state: now }) => now === "chewing")!;
    expect(one.y).toBeGreaterThan(state.player.y + LOCUST.land.over);
    expect(heightOfLocust(one)).toBe(0);
    const later = runUntil(state, () => one.state === "leaving", 6);
    expect(later.filter(({ type }) => type === "locust-spit").length).toBeGreaterThanOrEqual(
      LOCUST.land.spits,
    );
    expect(state.drops.length).toBeGreaterThan(0);
    runUntil(state, () => one.state === "waiting", 4);
    expect(one.behind).toBe(Infinity);
    runUntil(state, () => one.state === "flying", 20);
    expect(heightOfLocust(one)).toBe(1);
  });

  test("only a few sit on the floor at the same time", () => {
    const state = game(40, { landings: true });
    let most = 0;
    runUntil(
      state,
      () => {
        const down = locustsOf(state).filter(
          ({ state: now }) => now === "landing" || now === "chewing",
        );
        most = Math.max(most, down.length);
        for (const locust of down) expect(heightOfLocust(locust)).toBeLessThanOrEqual(1);
        return state.tick > 120 * 14;
      },
      15,
    );
    expect(most).toBeGreaterThan(1);
    expect(most).toBeLessThanOrEqual(LOCUST.land.most);
  });
});
