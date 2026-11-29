import { describe, expect, test } from "vitest";
import { ANT, CATERPILLAR, MOSQUITO } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { blastHits, playerHits } from "./hits.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Caterpillar, type Enemy, type GameState } from "./state.ts";
import { step } from "./step.ts";

const caterpillarsOf = (state: GameState): Caterpillar[] =>
  state.enemies.filter((enemy): enemy is Caterpillar => enemy.kind === "caterpillar");

function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    events.push(...step(state, NO_INPUT));
  }
  return events;
}

/** Runs until `done` is true. Fails after `mostSeconds`. Returns the events. */
function runUntil(state: GameState, done: () => boolean, mostSeconds = 30): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < mostSeconds * TICKS_PER_SECOND; tick++) {
    if (done()) return events;
    events.push(...step(state, NO_INPUT));
  }
  throw new Error(`Not done after ${String(mostSeconds)} seconds.`);
}

/** A game with the wave of caterpillars. Seven waits at the far left, out of the way. Nothing hurts him. */
function caterpillarGame(): GameState {
  const state = createState(1, WAVES.caterpillars);
  state.player.immortal = true;
  state.player.x = -FIELD.width / 2 + 40;
  return state;
}

/** A game with one caterpillar that already falls at this place. Seven is far away at the left. */
function oneCaterpillarAt(x: number, y: number): { state: GameState; caterpillar: Caterpillar } {
  const state = caterpillarGame();
  const caterpillar = caterpillarsOf(state)[0]!;
  state.enemies = [caterpillar];
  caterpillar.state = "falling";
  caterpillar.startX = x;
  caterpillar.x = x;
  caterpillar.y = y;
  // The time on its way down that gives this height.
  caterpillar.stateTicks = Math.round(
    ((FIELD.height / 2 + 80 - y) / CATERPILLAR.fallSpeed) * TICKS_PER_SECOND,
  );
  return { state, caterpillar };
}

/** An enemy of another kind at a place, with all its hit points. */
function otherAt(state: GameState, kind: "ant" | "mosquito", x: number, y: number): Enemy {
  const source = createState(1, kind === "ant" ? WAVES.ants : WAVES.mosquitoes).enemies[0]!;
  const enemy = { ...source, id: 900 + state.enemies.length, x, y, prevX: x, prevY: y };
  // The enemy stays at its place: it waits for a long time in a state that does not move it.
  if (enemy.kind === "ant") enemy.state = "spitting";
  else enemy.state = "warning";
  state.enemies.push(enemy);
  return enemy;
}

describe("the caterpillars", () => {
  test("come one after the other from the top edge, at places far apart, and swing while they drift down", () => {
    const state = caterpillarGame();
    run(state, CATERPILLAR.firstSeconds + 0.1);
    const falling = caterpillarsOf(state).filter((one) => one.state === "falling");
    expect(falling).toHaveLength(1);
    run(state, CATERPILLAR.everySeconds);
    const two = caterpillarsOf(state).filter((one) => one.state === "falling");
    expect(two).toHaveLength(2);
    expect(Math.abs(two[0]!.startX - two[1]!.startX)).toBeGreaterThan(200);

    const first = two[0]!;
    const xs: number[] = [];
    const startY = first.y;
    for (let tick = 0; tick < CATERPILLAR.swaySeconds * TICKS_PER_SECOND; tick++) {
      step(state, NO_INPUT);
      xs.push(first.x);
    }
    expect(startY - first.y).toBeCloseTo(CATERPILLAR.fallSpeed * CATERPILLAR.swaySeconds, -1);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(CATERPILLAR.swayDistance);
    // All places are in the field.
    for (const one of caterpillarsOf(state)) {
      expect(Math.abs(one.startX) + CATERPILLAR.swayDistance).toBeLessThan(FIELD.width / 2);
    }
  });

  test("start their fuse when Seven is near, hold still, and burst after the fuse", () => {
    const { state, caterpillar } = oneCaterpillarAt(0, 100);
    state.player.x = 0;
    state.player.y = 100 - CATERPILLAR.triggerDistance + 20;
    step(state, NO_INPUT);
    expect(caterpillar.state).toBe("fusing");
    const place = { x: caterpillar.x, y: caterpillar.y };

    run(state, CATERPILLAR.fuseSeconds / 2);
    expect(caterpillar.x).toBe(place.x);
    expect(caterpillar.y).toBe(place.y);
    expect(state.enemies).toContain(caterpillar);

    // Seven goes away: the fuse burns on.
    state.player.x = -FIELD.width / 2 + 40;
    const events = run(state, CATERPILLAR.fuseSeconds / 2 + 0.05);
    expect(state.enemies).not.toContain(caterpillar);
    expect(events).toContainEqual({ type: "blast", x: place.x, y: place.y });
    expect(events).toContainEqual({
      type: "enemy-died",
      id: caterpillar.id,
      kind: "caterpillar",
      x: place.x,
      y: place.y,
    });
    // No weapon killed it: it drops nothing.
    expect(state.loot).toHaveLength(0);
    // The last enemy is gone.
    expect(state.over).toBe("won");
  });

  test("start their fuse low in the field, also far from Seven", () => {
    const low = -FIELD.height / 2 + CATERPILLAR.triggerHeight;
    const { state, caterpillar } = oneCaterpillarAt(300, low + 10);
    runUntil(state, () => caterpillar.state === "fusing", 1);
    expect(caterpillar.y).toBeLessThan(low);
  });

  test("burst at once when a weapon hits them, and drop their loot", () => {
    const { state, caterpillar } = oneCaterpillarAt(0, 200);
    // A long fuse: the caterpillar holds still.
    caterpillar.state = "fusing";
    caterpillar.fuseTicks = 1000;
    state.seeds.push({ x: 0, y: 190, prevX: 0, prevY: 190, speedY: 0, radius: 7, damage: 8 });
    const events = run(state, TICK_SECONDS);
    expect(state.enemies).not.toContain(caterpillar);
    expect(events.filter((event) => event.type === "blast")).toHaveLength(1);
    expect(events.some((event) => event.type === "enemy-died")).toBe(true);
  });

  test("kill ants and mosquitoes in their burst, and light other caterpillars for a chain", () => {
    const { state, caterpillar } = oneCaterpillarAt(0, 200);
    const nearAnt = otherAt(state, "ant", 60, 200);
    const nearMosquito = otherAt(state, "mosquito", -60, 230);
    const farAnt = otherAt(state, "ant", 400, 200);
    const second = { ...caterpillar, id: 950, x: 0, y: 300, startX: 0 };
    const third = { ...caterpillar, id: 951, x: 0, y: 400, startX: 0 };
    state.enemies.push(second, third);
    caterpillar.state = "fusing";
    caterpillar.stateTicks = caterpillar.fuseTicks;

    const events: SimEvent[] = [];
    blastHits(state, events);
    expect(state.enemies).not.toContain(caterpillar);
    expect(state.enemies).not.toContain(nearAnt);
    expect(state.enemies).not.toContain(nearMosquito);
    expect(state.enemies).toContain(farAnt);
    expect(events.filter((event) => event.type === "blast")).toHaveLength(1);
    expect(events.filter((event) => event.type === "enemy-died")).toHaveLength(3);
    // The second caterpillar burns a short fuse. The third is too far away.
    expect(second.state).toBe("fusing");
    expect(second.fuseTicks).toBe(Math.round(CATERPILLAR.chainSeconds * TICKS_PER_SECOND));
    expect(third.state).toBe("falling");

    // Then the second one bursts, and its burst lights the third one.
    second.stateTicks = second.fuseTicks;
    state.blasts = [];
    const chain: SimEvent[] = [];
    blastHits(state, chain);
    expect(chain.filter((event) => event.type === "blast")).toHaveLength(1);
    expect(third.state).toBe("fusing");
  });

  test("keep a shorter fuse when a burst reaches them", () => {
    const { state, caterpillar } = oneCaterpillarAt(0, 200);
    const second = {
      ...caterpillar,
      id: 950,
      y: 260,
      state: "fusing" as const,
      stateTicks: 0,
      fuseTicks: 2,
    };
    state.enemies.push(second);
    caterpillar.state = "fusing";
    caterpillar.stateTicks = caterpillar.fuseTicks;
    blastHits(state, []);
    expect(second.fuseTicks).toBe(2);
  });

  test("cost Seven two spots in their burst, and nothing out of it", () => {
    const hitAt = (x: number, spots = 7): number => {
      const state = createState(1, WAVES.caterpillars);
      state.player.spots = spots;
      state.player.x = x;
      state.player.y = 0;
      state.blasts = [{ x: 0, y: 0 }];
      playerHits(state, []);
      return state.player.spots;
    };
    expect(hitAt(CATERPILLAR.blastRadius - 10)).toBe(5);
    expect(hitAt(CATERPILLAR.blastRadius + 40)).toBe(7);
    // With one spot left, the burst ends the game. The spots do not go under zero.
    expect(hitAt(0, 1)).toBe(0);
  });

  test("do not start a fuse near Seven after the end of the game", () => {
    const { state, caterpillar } = oneCaterpillarAt(0, 100);
    state.over = "lost";
    state.player.x = 0;
    state.player.y = 0;
    run(state, 0.2);
    expect(caterpillar.state).toBe("falling");
  });

  test("burst with a damage that kills an ant and a mosquito", () => {
    expect(CATERPILLAR.blastDamage).toBeGreaterThanOrEqual(ANT.hitPoints);
    expect(CATERPILLAR.blastDamage).toBeGreaterThanOrEqual(MOSQUITO.hitPoints);
  });
});
