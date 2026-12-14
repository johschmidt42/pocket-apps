import { describe, expect, it, test } from "vitest";
import { BOTTLES, bottlePollen, type BottlesGroup, type BottleThing } from "../content/bottles.ts";
import { createBot } from "./bot.ts";
import { bottlePart, bottleRadius, clink, isBottleRunOn, isThick, rushSpeed } from "./bottles.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { createState, type Bottle, type Chaser, type GameState } from "./state.ts";
import { step } from "./step.ts";

/** A run with these sections. `empty`: without its things, grains and wasps, for tests with one thing. */
function runOf(sections: BottlesGroup["sections"], empty = false): GameState {
  const state = createState(1, { bottles: { sections } });
  state.round.budget = bottlePollen({ sections });
  step(state, NO_INPUT);
  const { course } = state.attacks.bottle;
  if (course !== null && empty) Object.assign(course, { things: [], grains: [], troops: [] });
  return state;
}

/** Goes on for this time and gives all events. */
function go(state: GameState, seconds: number, input: Input = NO_INPUT): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick++) events.push(...step(state, input));
  return events;
}

const bottlesOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is Bottle => enemy.kind === "bottle");
const waspsOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is Chaser => enemy.kind === "chaser");
const typesOf = (events: SimEvent[]) => events.map(({ type }) => type);

/** Puts one thing into an empty run, and the run has its full speed. */
function withThing(thing: BottleThing, x: number, y: number, more: Partial<Bottle> = {}) {
  const state = runOf(["start"], true);
  go(state, BOTTLES.startSeconds);
  const bottle: Bottle = {
    ...{ id: 900, kind: "bottle", x, y, prevX: x, prevY: y, hitPoints: 8 },
    ...{ state: "standing", stateTicks: 0, delayTicks: 0, gasTicks: 0, thing },
    ...{ slant: 0, aimX: 0, aimY: 1, fizz: 0, party: false, popped: false, speedX: 0, speedY: 0 },
    ...more,
  };
  state.enemies.push(bottle);
  return { state, bottle };
}

/** A stone flies up from under the place. */
function shoot(state: GameState, x: number, y: number, damage = 12) {
  state.seeds.push({
    ...{ x, y, prevX: x, prevY: y - 5, speedX: 0, speedY: 1700 },
    ...{ radius: 7, damage, kind: "stone", pierce: 0, hit: [], finale: false },
  });
}

describe("the flight of the bottle run", () => {
  it("starts softly, has one speed, and stands still at its finish: then the level is won", () => {
    const state = runOf(["start"], true);
    expect(lessonHint(state)).toBe("bottles");
    expect(rushSpeed(state)).toBeLessThan(20);
    go(state, BOTTLES.startSeconds);
    expect(rushSpeed(state)).toBeCloseTo(BOTTLES.speed, 0);
    expect(bottlePart(state)).toBeGreaterThan(0.1);
    expect(bottlePart(state)).toBeLessThan(0.4);
    while (rushSpeed(state) > 0) step(state, NO_INPUT);
    expect(bottlePart(state)).toBeGreaterThan(0.99);
    expect(isBottleRunOn(state)).toBe(true);
    expect(lessonHint(state)).not.toBe("bottles");
    go(state, 1.5);
    expect(isBottleRunOn(state)).toBe(false);
    expect(state.over).toBe("won");
  });

  it("is in no other level", () => {
    const state = createState(1);
    expect(rushSpeed(state)).toBe(0);
    expect(bottlePart(state)).toBe(0);
    expect(isBottleRunOn(state)).toBe(false);
  });

  it("runs out softly when Seven dies", () => {
    const state = runOf(["start", "lanes"]);
    state.player.spots = 1;
    while (state.over === null) step(state, NO_INPUT);
    expect(state.over).toBe("lost");
    const before = rushSpeed(state);
    go(state, 1);
    expect(rushSpeed(state)).toBeLessThan(before * 0.4);
  });

  it("gives one sure drop before the forest", () => {
    const state = runOf(["start", "forest"], true);
    const count = () => state.loot.filter(({ kind }) => kind !== "pollen").length;
    expect(count()).toBe(0);
    while (!state.attacks.bottle.helped) step(state, NO_INPUT);
    expect(count()).toBe(1);
  });
});

describe("a thing of the bottle run", () => {
  it.each<BottleThing>(["wine", "jar", "light", "glass", "sparkling"])(
    "costs a spot when Seven flies into it, and does not stop him (%s)",
    (thing) => {
      const { state } = withThing(thing, 0, 0);
      const { spots, x, y } = state.player;
      const events = go(state, 1);
      expect(state.player.spots).toBe(spots - 1);
      expect(typesOf(events)).toContain(thing === "glass" ? "bottle-break" : "bottle-knock");
      expect([state.player.x, state.player.y]).toEqual([x, y]);
      expect(rushSpeed(state)).toBeCloseTo(BOTTLES.speed, 0);
    },
  );

  it("is solid only in its circle: Seven passes close beside it", () => {
    const { state } = withThing("wine", BOTTLES.radius.wine + 8, 0);
    const { spots } = state.player;
    go(state, 1.5);
    expect(state.player.spots).toBe(spots);
  });

  it("falls over, slides away and does no more harm", () => {
    const { state, bottle } = withThing("wine", 20, -200);
    go(state, 0.4);
    expect(bottle.state).toBe("knocked");
    const { x } = bottle;
    go(state, 0.3);
    expect(bottle.x).toBeGreaterThan(x + 10);
  });

  it("is thick: a stone clinks and does not hurt it. A thin glass breaks by one stone", () => {
    const { state, bottle } = withThing("wine", 300, 200);
    shoot(state, 300, 60);
    expect(typesOf(go(state, 0.1))).toContain("bottle-clink");
    expect(bottlesOf(state)).toEqual([bottle]);
    expect(isThick(bottle)).toBe(true);
    const thin = withThing("glass", 300, 200);
    shoot(thin.state, 300, 60, 5);
    const events = typesOf(go(thin.state, 0.1));
    shoot(thin.state, 300, 60, 5);
    events.push(...typesOf(go(thin.state, 0.1)));
    expect(events).toContain("bottle-break");
    expect(bottlesOf(thin.state)).toEqual([]);
    const none: SimEvent[] = [];
    clink(thin.bottle, { x: 0, y: 0 }, 5, none);
    expect(none).toEqual([]);
  });

  it("of sparkling wine pops after some stones and sweeps its lane clear", () => {
    const { state, bottle } = withThing("sparkling", 300, 100);
    const { bottle: other } = withThing("wine", 320, 380, { id: 901 });
    const { bottle: far } = withThing("jar", -300, 380, { id: 902 });
    state.enemies.push(other, far);
    const events: SimEvent[] = [];
    for (let stone = 0; stone < 3; stone++) {
      shoot(state, 300, bottle.y - 120);
      events.push(...go(state, 0.08));
    }
    expect(events).toContainEqual(expect.objectContaining({ type: "bottle-clink", foam: true }));
    expect(typesOf(events)).toContain("bottle-pop");
    expect(bottle.state).toBe("flying");
    events.push(...go(state, 0.6));
    expect(events).toContainEqual(expect.objectContaining({ type: "bottle-break", thing: "wine" }));
    expect(bottlesOf(state)).toContain(far);
    expect(bottlesOf(state)).not.toContain(other);
    go(state, 1);
    expect(bottlesOf(state)).not.toContain(bottle);
  });

  it("at the finish pops by itself and stays", () => {
    const { state, bottle } = withThing("sparkling", 300, 300, { party: true });
    expect(typesOf(go(state, 0.3))).toContain("bottle-pop");
    expect([bottle.state, bottle.popped]).toEqual(["standing", true]);
  });

  it("that rolls crosses the way and is as long as a bottle", () => {
    const { state, bottle } = withThing("rolling", 0, 100, { state: "rolling", slant: 0.7 });
    const { spots } = state.player;
    // Seven is under its end, not under its middle.
    state.player.x = 0;
    state.player.y = bottle.y - 130;
    go(state, 0.05);
    expect(state.player.spots).toBe(spots - 1);
    const rolls = withThing("rolling", 300, 300, { state: "rolling", slant: 0.7 });
    go(rolls.state, 0.5);
    expect(rolls.bottle.x).toBeCloseTo(300 + 0.7 * BOTTLES.speed * 0.5, -1);
    expect(bottleRadius(rolls.bottle)).toBe(BOTTLES.radius.rolling);
  });
});

describe("the wasps of the chase", () => {
  /** A run with a troop and no things. Seven is at the middle. */
  function chased(count = 2) {
    const state = runOf(["chase"], true);
    state.player.y = -100;
    go(state, BOTTLES.startSeconds);
    state.attacks.bottle.course?.troops.push({ way: 0, count });
    return state;
  }

  it("come from behind with a warning, follow Seven, buzz, and shoot up past him", () => {
    const state = chased();
    expect(typesOf(go(state, 0.1))).toContain("chasers-come");
    expect(waspsOf(state).map((wasp) => wasp.state)).toEqual(["coming", "coming"]);
    go(state, 1.3);
    state.player.x = 300;
    go(state, 0.3);
    expect(waspsOf(state)[0]?.x).toBeGreaterThan(50);
    const events = typesOf(go(state, 2));
    expect(events.indexOf("chaser-dash")).toBeGreaterThan(events.indexOf("chaser-buzz"));
    go(state, 2);
    expect(waspsOf(state)).toEqual([]);
    expect(state.player.spots).toBe(7);
  });

  it("that fly into a thing are out, and their pollen flies to Seven. A glass breaks with them", () => {
    for (const thing of ["wine", "glass"] as const) {
      const state = chased(1);
      go(state, 1.8);
      const [wasp] = waspsOf(state);
      const { bottle } = withThing(thing, wasp?.x ?? 0, (wasp?.y ?? 0) + 90);
      state.enemies.push(bottle);
      const events = go(state, 0.3);
      expect(typesOf(events)).toContain("chaser-crash");
      expect(typesOf(events).includes("bottle-break")).toBe(thing === "glass");
      expect(waspsOf(state)).toEqual([]);
      expect(state.dropped).toBe(BOTTLES.chaser.pollen.crashed);
    }
  });

  it("drop less pollen when Seven shoots them", () => {
    const state = chased(1);
    go(state, 1.5);
    const [wasp] = waspsOf(state);
    expect(wasp).toBeDefined();
    shoot(state, wasp?.x ?? 0, (wasp?.y ?? 0) - 60, 30);
    expect(typesOf(go(state, 0.1))).toContain("enemy-died");
    expect(state.dropped).toBe(BOTTLES.chaser.pollen.shot);
  });

  it("turn back before the finish, and fly beside Seven when he has no room behind him", () => {
    const state = chased(2);
    state.player.y = -400;
    go(state, 1.5);
    const aside = waspsOf(state).map((wasp) => Math.abs(wasp.x - state.player.x));
    expect(Math.min(...aside)).toBeGreaterThan(60);
    const { course } = state.attacks.bottle;
    if (course !== null) course.length = state.attacks.bottle.travelled + 500;
    go(state, 0.1);
    expect(waspsOf(state).every((wasp) => wasp.state === "leaving")).toBe(true);
    go(state, 1.5);
    expect(waspsOf(state)).toEqual([]);
  });
});

// The bot flies the whole run with the fire power of a player of chapter 3: in 8 courses, it lost no spot and took 53 to 67
// of the 80 pollen (2026-12-14). A hasty pilot (it looks 0.8 seconds ahead, again each 0.2 seconds, without a margin) lost
// 0 to 2 spots, a sloppy one (0.6 and 0.3 seconds, slower) 4 to 6, and 1 of 8 died.
test("the bot wins the bottle run with most of the pollen", () => {
  const state = createState(2, { bottles: { sections: BOTTLES.sections } });
  state.round.budget = 80;
  Object.assign(state.player, { weapon: "seeds", primary: "seeds", level: 3 });
  Object.assign(state.player, { barrel: "double", core: "pierce" });
  const bot = createBot();
  while (state.over === null && state.tick < 90 * TICKS_PER_SECOND) step(state, bot(state));
  expect(state.over).toBe("won");
  expect(state.tick / TICKS_PER_SECOND).toBeLessThan(65);
  expect(state.player.spots).toBeGreaterThanOrEqual(5);
  expect(state.score).toBeGreaterThan(50);
  expect(state.dropped).toBeLessThanOrEqual(80);
}, 60_000);

test("a player that does nothing loses the bottle run, but not at once", () => {
  const state = runOf(BOTTLES.sections);
  while (state.over === null) step(state, NO_INPUT);
  expect(state.over).toBe("lost");
  expect(state.tick / TICKS_PER_SECOND).toBeGreaterThan(18);
});
