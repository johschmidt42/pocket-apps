import { describe, expect, test } from "vitest";
import { WHITEFLY } from "../content/pests.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import { createState, type GameState, type Whitefly } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";
import {
  cloudOf,
  cloudsOfGroup,
  lineOfWhitefly,
  placeInCloud,
  whiteflyDamage,
} from "./whiteflies.ts";

const { split, sink, honeydew } = WHITEFLY;

const fliesOf = (state: GameState): Whitefly[] =>
  state.enemies.filter((enemy): enemy is Whitefly => enemy.kind === "whitefly");
const cloudsOf = (state: GameState) => state.attacks.whitefly.clouds;

/** A wave of whiteflies with a Seven that nothing hurts, and no sinks unless the test wants them. */
function game(many = 12, { sinks = false } = {}): GameState {
  const state = createState(1, { whiteflies: { count: many, top: 330 } });
  state.player.immortal = true;
  if (!sinks) state.attacks.whitefly.sinkTicks = Infinity;
  return state;
}

/** The game after all clouds came in. */
function inField(many = 12, options = {}): GameState {
  const state = game(many, options);
  runUntil(state, () => fliesOf(state).every((fly) => fly.state === "flying" && fly.y < 400), 6);
  return state;
}

/** Kills this fly as a stone would. */
function kill(state: GameState, fly: Whitefly): SimEvent[] {
  const events: SimEvent[] = [];
  if (hurt(state, fly, whiteflyDamage(fly, "stone", 1), events))
    state.enemies = state.enemies.filter((enemy) => enemy !== fly);
  return events;
}

describe("the clouds", () => {
  test("a group comes in clouds of at most 12, one after the other", () => {
    expect(cloudsOfGroup({ count: 24, top: 330 })).toBe(2);
    expect(cloudsOfGroup({ count: 13, top: 330 })).toBe(2);
    expect(cloudsOfGroup({ count: 5, top: 330 })).toBe(1);
    const state = game(24);
    runFor(state, 0.5);
    expect(cloudsOf(state)).toHaveLength(2);
    expect(fliesOf(state).filter((fly) => fly.state === "flying").length).toBe(12);
    runFor(state, WHITEFLY.entryGapSeconds);
    expect(fliesOf(state).every((fly) => fly.state === "flying")).toBe(true);
  });

  test("the flies of a cloud stay close together and drift with it", () => {
    const state = inField();
    const [cloud] = cloudsOf(state);
    const start = { x: cloud!.x, y: cloud!.y };
    runFor(state, 2);
    expect(Math.hypot(cloud!.x - start.x, cloud!.y - start.y)).toBeGreaterThan(20);
    for (const fly of fliesOf(state))
      expect(Math.hypot(fly.x - cloud!.x, fly.y - cloud!.y)).toBeLessThan(110);
  });

  test("each cloud drops slow, sticky honeydew: it falls straight down", () => {
    const state = inField();
    state.drops = [];
    const events = runUntil(state, () => state.drops.length > 0, 3);
    expect(events.some((event) => event.type === "honeydew-drop")).toBe(true);
    const [drop] = state.drops;
    expect(drop!.speedX).toBe(0);
    expect(drop!.speedY).toBe(-honeydew.speed);
  });
});

describe("a stone in the cloud", () => {
  test("kills one fly at once", () => {
    const state = inField();
    const [fly] = fliesOf(state);
    expect(whiteflyDamage(fly!, "stone", 3)).toBe(WHITEFLY.hitPoints);
    expect(whiteflyDamage(fly!, "stone", 99)).toBe(99);
    expect(whiteflyDamage(fly!, "blast", 3)).toBe(3);
    kill(state, fly!);
    expect(fly!.hitPoints).toBeLessThanOrEqual(0);
    expect(fliesOf(state)).not.toContain(fly);
  });

  test("splits the cloud: the two halves flee to the sides, and later they join again", () => {
    const state = inField();
    const [cloud] = cloudsOf(state);
    const events = kill(state, fliesOf(state)[0]!);
    expect(events.some((event) => event.type === "whitefly-split")).toBe(true);
    expect(cloudsOf(state)).toHaveLength(2);
    const [right, left] = cloudsOf(state);
    expect(right!.id).toBe(cloud!.id);
    expect(right!.state).toBe("fleeing");
    expect(left!.state).toBe("fleeing");
    const middle = right!.x;
    runFor(state, split.seconds);
    expect(right!.x).toBeGreaterThan(middle + 100);
    expect(left!.x).toBeLessThan(middle - 100);
    const joined = runUntil(state, () => cloudsOf(state).length === 1, split.rejoinSeconds + 8);
    expect(joined.some((event) => event.type === "whitefly-join")).toBe(true);
    const only = cloudsOf(state)[0]!;
    expect(
      fliesOf(state)
        .filter((fly) => fly.hitPoints > 0)
        .every((fly) => fly.cloud === only.id),
    ).toBe(true);
  });

  test("a small cloud does not split any more", () => {
    const state = inField(3);
    const events = kill(state, fliesOf(state)[0]!);
    expect(events.some((event) => event.type === "whitefly-split")).toBe(false);
    expect(cloudsOf(state)).toHaveLength(1);
  });

  test("a hit that does not kill does not split", () => {
    const state = inField();
    const fly = fliesOf(state)[0]!;
    const events: SimEvent[] = [];
    hurt(state, fly, 1, events);
    expect(cloudsOf(state)).toHaveLength(1);
  });
});

describe("the sink", () => {
  test("a cloud packs itself tight, sinks onto the place of Seven, and rises back", () => {
    const state = inField(12, { sinks: true });
    const [cloud] = cloudsOf(state);
    runUntil(state, () => cloud!.state === "gathering", sink.firstSeconds + 1);
    const fly = fliesOf(state)[0]!;
    runFor(state, 0.05);
    expect(fly.sinking).toBe(true);
    expect(lineOfWhitefly(fly)).toMatchObject({ aimX: 0, aimY: -1 });
    const events = runUntil(state, () => cloud!.state === "sinking", 1);
    expect(events.some((event) => event.type === "whitefly-sink")).toBe(true);
    const home = cloud!.homeY;
    expect(cloud!.goalX).toBeCloseTo(state.player.x);
    runFor(state, sink.sinkSeconds);
    expect(cloud!.y).toBeLessThan(home - 200);
    expect(Math.hypot(cloud!.x - cloud!.goalX, cloud!.y - cloud!.goalY)).toBeLessThan(30);
    runUntil(state, () => cloud!.state === "drifting", 3);
    expect(cloud!.y).toBeCloseTo(home, 0);
    expect(cloud!.tight).toBe(0);
    expect(lineOfWhitefly(fly)).toBeNull();
  });

  test("it never sinks lower than the lowest point", () => {
    const state = inField(12, { sinks: true });
    state.player.y = -440;
    const [cloud] = cloudsOf(state);
    runUntil(state, () => cloud!.state === "sinking", sink.firstSeconds + 2);
    expect(cloud!.goalY).toBe(sink.lowest);
  });

  test("a tight cloud is smaller", () => {
    const state = inField();
    const [cloud] = cloudsOf(state);
    const fly = fliesOf(state).at(-1)!;
    const loose = placeInCloud(fly, { ...cloud!, tight: 0 }, 1);
    const tight = placeInCloud(fly, { ...cloud!, tight: 1 }, 1);
    const far = (place: { x: number; y: number }) =>
      Math.hypot(place.x - cloud!.x, place.y - cloud!.y);
    expect(far(tight)).toBeLessThan(far(loose));
  });
});

describe("the end of a wave", () => {
  test("the last fly goes, and with it its cloud", () => {
    const state = inField(2);
    for (const fly of fliesOf(state)) kill(state, fly);
    runFor(state, 0.1);
    expect(fliesOf(state)).toHaveLength(0);
    expect(cloudOf(state, 1)).toBeUndefined();
  });

  test("the whiteflies use their own weapon against them in the bot", () => {
    const state = inField(2);
    expect(simOf("whitefly").botWeapon(fliesOf(state)[0]!)).toBe("own");
  });
});
