import { describe, expect, test } from "vitest";
import { STINK, STINKBUG } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, PLAYER_HIT_RADIUS, type GameState, type Stinkbug } from "./state.ts";
import { step } from "./step.ts";
import { stinkbugPlaceOf } from "./stinkbugs.ts";

const stinkbugsOf = (state: GameState): Stinkbug[] =>
  state.enemies.filter((enemy): enemy is Stinkbug => enemy.kind === "stinkbug");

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

/** A game with the wave of stink bugs. Nothing can hurt Seven. */
function stinkGame(): GameState {
  const state = createState(1, WAVES.stinkbugs);
  state.player.immortal = true;
  return state;
}

describe("the stink bugs", () => {
  test("do not care about the gas of Seven: the citronella does not hurt them", () => {
    const state = stinkGame();
    runUntil(state, () => stinkbugsOf(state).every((bug) => bug.state === "cruising"));
    // No bomb in this test.
    state.attacks.stinkbug.ticks = 100_000;
    const bug = stinkbugsOf(state)[0]!;
    for (let tick = 0; tick < TICKS_PER_SECOND; tick++) {
      state.player.x = bug.x;
      state.player.y = bug.y - 150;
      step(state, { ...NO_INPUT, fire: true, weapon: "spray" });
    }
    expect(state.puffs.length).toBeGreaterThan(0);
    expect(bug.hitPoints).toBe(STINKBUG.hitPoints);
  });

  test("fly in from the top edge, one after the other, and cruise slowly after their places", () => {
    const state = stinkGame();
    expect(stinkbugsOf(state)).toHaveLength(4);
    run(state, STINKBUG.entrySeconds + 3 * STINKBUG.entryGapSeconds + 0.05);
    const bugs = stinkbugsOf(state);
    for (const bug of bugs) expect(["cruising", "charging", "releasing"]).toContain(bug.state);
    const xs = bugs.map((bug) => bug.x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    // Every second stink bug has its place lower.
    const [first, second] = bugs;
    const top = stinkbugPlaceOf(state.wave.stinkbugs!, first!, state.tick).y;
    expect(top - stinkbugPlaceOf(state.wave.stinkbugs!, second!, state.tick).y).toBeGreaterThan(
      STINKBUG.rowGap / 2,
    );

    // A cruising stink bug never flies faster than its cruise speed, and its head points down to the field.
    const cruiser = bugs.find((bug) => bug.state === "cruising")!;
    for (let tick = 0; tick < 60; tick++) {
      step(state, NO_INPUT);
      if (cruiser.state !== "cruising") break;
      const speed = Math.hypot(cruiser.x - cruiser.prevX, cruiser.y - cruiser.prevY);
      expect(speed * TICKS_PER_SECOND).toBeLessThanOrEqual(STINKBUG.cruiseSpeed + 0.001);
      expect(cruiser.aimY).toBeLessThan(0);
    }
  });

  test("pump themselves up and lob a stink bomb that bursts into a cloud at the place of Seven", () => {
    const state = stinkGame();
    state.player.x = 250;
    runUntil(state, () => stinkbugsOf(state).some((bug) => bug.state === "charging"));
    const charger = stinkbugsOf(state).find((bug) => bug.state === "charging")!;
    // Of the stink bugs at their places, the one nearest to Seven drops the first bomb.
    const ready = stinkbugsOf(state).filter((bug) => bug.state !== "entering");
    expect(ready.length).toBeGreaterThan(1);
    const nearest = Math.min(...ready.map((bug) => Math.abs(bug.x - 250)));
    expect(Math.abs(charger.x - 250)).toBeCloseTo(nearest, 5);
    const place = { x: charger.x, y: charger.y };

    const events = runUntil(state, () => charger.state === "releasing", 2);
    // It held still and turned its head to Seven.
    expect(charger.x).toBe(place.x);
    const toSeven = Math.atan2(state.player.y - charger.y, state.player.x - charger.x);
    expect(Math.atan2(charger.aimY, charger.aimX)).toBeCloseTo(toSeven, 5);
    expect(events.some((event) => event.type === "stink-bomb")).toBe(true);
    expect(state.stinkBombs).toHaveLength(1);
    const bomb = state.stinkBombs[0]!;
    expect([bomb.targetX, bomb.targetY]).toEqual([state.player.x, state.player.y]);

    // Seven flies away. The bomb flies in an arc and bursts at its target after one second.
    state.player.x = -500;
    const burst = runUntil(state, () => state.stinkBombs.length === 0, 2);
    expect(state.tick).toBeGreaterThan(0);
    const cloudEvent = burst.find((event) => event.type === "stink-cloud");
    expect(cloudEvent).toMatchObject({ x: 250, radius: STINK.bomb.radius });
    expect(state.clouds).toHaveLength(1);

    // After the bomb, it shakes, and then it cruises again.
    runUntil(state, () => charger.state === "cruising", 1);
    expect(charger.restTicks).toBeGreaterThan(0);
  });

  test("let a bomb burst at once when it touches Seven on its way", () => {
    const state = stinkGame();
    state.stinkBombs.push({
      x: 0,
      y: 40,
      prevX: 0,
      prevY: 40,
      speedX: 0,
      speedY: -300,
      targetX: 0,
      targetY: -400,
      ticks: 120,
    });
    state.player.x = 0;
    state.player.y = 0;
    run(state, 0.2);
    expect(state.stinkBombs).toHaveLength(0);
    expect(state.clouds).toHaveLength(1);
    expect(state.clouds[0]!.y).toBeGreaterThan(-STINKBUG.bombRadius - PLAYER_HIT_RADIUS);
  });

  test("lob the bomb at least a bit down, also when Seven is over them", () => {
    const state = stinkGame();
    runUntil(state, () => stinkbugsOf(state).some((bug) => bug.state === "charging"));
    const charger = stinkbugsOf(state).find((bug) => bug.state === "charging")!;
    state.player.x = charger.x;
    state.player.y = charger.y + 100;
    runUntil(state, () => state.stinkBombs.length > 0, 2);
    expect(state.stinkBombs[0]!.targetY).toBeCloseTo(charger.y - STINKBUG.lowestDrop, 5);
  });

  test("drop in turn, about one bomb in 1.5 seconds, and a stink bug rests after its bomb", () => {
    const state = stinkGame();
    const events = run(state, 20);
    const bombs = events.filter((event) => event.type === "stink-bomb").length;
    // The first bomb comes after 2.5 seconds, then one each 1.5 seconds: about 11 in 20 seconds.
    expect(bombs).toBeGreaterThanOrEqual(9);
    expect(bombs).toBeLessThanOrEqual(12);
  });

  test("try again soon when no stink bug is ready", () => {
    const state = stinkGame();
    for (const bug of stinkbugsOf(state)) bug.restTicks = 10_000;
    run(state, 5);
    expect(stinkbugsOf(state).every((bug) => bug.state === "cruising")).toBe(true);
    expect(state.attacks.stinkbug.ticks).toBeLessThanOrEqual(ticksOf(0.25));
  });

  test("drop no bomb after the end of the game", () => {
    const state = stinkGame();
    runUntil(state, () => stinkbugsOf(state).some((bug) => bug.state === "charging"));
    state.over = "won";
    const events = run(state, 3);
    expect(events.some((event) => event.type === "stink-bomb")).toBe(false);
  });

  test("puff a small cloud at each third of their hit points, and leave a big cloud when they die", () => {
    const state = stinkGame();
    runUntil(state, () => stinkbugsOf(state).every((bug) => bug.state === "cruising"));
    const bug = stinkbugsOf(state)[0]!;
    state.enemies = [bug];
    /** Shoots one stone into the stink bug. */
    const shoot = (damage: number) => {
      state.seeds.push({
        x: bug.x,
        y: bug.y,
        prevX: bug.x,
        prevY: bug.y,
        speedY: 0,
        radius: 7,
        damage,
      });
      return step(state, NO_INPUT).filter((event) => event.type === "stink-cloud");
    };
    // The first third is not gone yet: no puff.
    expect(shoot(20)).toHaveLength(0);
    // Now the first third is gone: a small puff.
    expect(shoot(20)).toEqual([expect.objectContaining({ radius: STINK.puff.radius })]);
    expect(shoot(30)).toEqual([expect.objectContaining({ radius: STINK.puff.radius })]);
    // The last stone kills it: a big cloud, and no small one.
    const death = step(state, NO_INPUT);
    expect(death.filter((event) => event.type === "stink-cloud")).toHaveLength(0);
    expect(shoot(30)).toEqual([expect.objectContaining({ radius: STINK.death.radius })]);
    expect(state.enemies).toHaveLength(0);
    expect(state.over).toBe("won");
  });
});

describe("the stink clouds", () => {
  /**
   * A game with one cloud of a bomb at a place. Its only stink bug waits over the field for a very long time: the
   * game goes on, and no bomb comes.
   */
  function cloudGame(x: number, y: number): GameState {
    const state = createState(1, { stinkbugs: { count: 1, top: 270 } });
    stinkbugsOf(state)[0]!.delayTicks = 1_000_000;
    state.clouds.push({
      x,
      y,
      prevX: x,
      prevY: y,
      pushX: 0,
      pushY: 0,
      radius: STINK.bomb.radius / 3,
      size: STINK.bomb.radius,
      age: 0,
      life: ticksOf(STINK.bomb.seconds),
      look: 0.5,
    });
    return state;
  }

  test("grow fast, swell slowly, sink, and shrink to nothing at the end of their life", () => {
    const state = cloudGame(0, 200);
    const cloud = state.clouds[0]!;
    run(state, STINK.growSeconds);
    expect(cloud.radius).toBeGreaterThan(STINK.bomb.radius * 0.99);
    run(state, 3);
    expect(cloud.radius).toBeGreaterThan(STINK.bomb.radius * 1.05);
    expect(cloud.y).toBeLessThan(200 - 3 * STINK.sinkSpeed * 0.9);
    run(state, STINK.bomb.seconds - 3 - STINK.growSeconds - 0.3);
    expect(cloud.radius).toBeLessThan(STINK.bomb.radius * 0.6);
    run(state, 0.4);
    expect(state.clouds).toHaveLength(0);
  });

  test("go away when they sink out of the field", () => {
    const state = cloudGame(0, -FIELD.height / 2 - 60);
    run(state, 0.1);
    expect(state.clouds).toHaveLength(0);
  });

  test("take a spot from Seven after a short time in them, and nothing from him when he leaves in time", () => {
    const state = cloudGame(0, -200);
    state.player.x = 0;
    state.player.y = -200;
    const events = run(state, STINK.hurtSeconds - 0.05);
    expect(events.some((event) => event.type === "player-hit")).toBe(false);
    expect(state.player.stink).toBeGreaterThan(0.3);
    // Seven leaves the cloud: the time in the stink goes back slowly.
    state.player.x = 500;
    run(state, 0.2);
    expect(state.player.stink).toBeGreaterThan(0.2);
    expect(state.player.stink).toBeLessThan(STINK.hurtSeconds - 0.1);
    // Back in the cloud, he soon loses a spot. Then nothing can hurt him for a moment.
    state.player.x = 0;
    const hit = run(state, 0.3);
    expect(hit.filter((event) => event.type === "player-hit")).toHaveLength(1);
    expect(state.player.spots).toBe(6);
    expect(state.player.stink).toBe(0);
  });

  test("are blown away by the gas of Seven, and the citronella makes them fade faster", () => {
    const blown = cloudGame(0, 0);
    const still = cloudGame(0, 0);
    for (const state of [blown, still]) {
      state.player.y = -350;
      state.player.x = 600;
    }
    blown.player.x = 0;
    blown.player.y = -300;
    blown.player.weapon = "spray";
    for (let tick = 0; tick < 1.5 * TICKS_PER_SECOND; tick++) {
      step(blown, { ...NO_INPUT, fire: true });
      step(still, NO_INPUT);
    }
    const [pushed] = blown.clouds;
    const [calm] = still.clouds;
    // The puffs fly up: they push the cloud up.
    expect(pushed!.y).toBeGreaterThan(calm!.y + 40);
    expect(pushed!.age).toBeGreaterThan(calm!.age);
    expect(Math.hypot(pushed!.pushX, pushed!.pushY)).toBeLessThanOrEqual(STINK.pushMost + 0.001);
  });
});
