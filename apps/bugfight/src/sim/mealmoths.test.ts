import { describe, expect, test } from "vitest";
import { CELLAR_LAMPS } from "../content/lamps.ts";
import { MEAL_MOTH } from "../content/lightfolk.ts";
import { WAVES } from "../content/waves.ts";
import { wrap } from "./cocoons.ts";
import { simOf } from "./enemy-kinds.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { hurt } from "./hits.ts";
import { flare } from "./lamps.ts";
import { ageDust, dustDanger, dustHurts, layDust } from "./moth-dust.ts";
import { flocksOf, lightOf } from "./moth-flocks.ts";
import { isOnLine, lineOfMoth } from "./mealmoths.ts";
import { createState, type GameState, type Mealmoth } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const mothsOf = (state: GameState): Mealmoth[] =>
  state.enemies.filter((enemy): enemy is Mealmoth => enemy.kind === "mealmoth");

/** The moths in the pantry, with its lamps, or in the garden. */
function game(place: "pantry" | "garden" = "pantry", count = 30): GameState {
  const wave = { ...WAVES.mealmoths, mealmoths: { count, top: 230 } };
  const state = createState(1, place === "pantry" ? { ...wave, lamps: CELLAR_LAMPS.pantry } : wave);
  state.player.immortal = true;
  return state;
}

/** The moths are at their lamps, and no flock attacks. */
function calm(state: GameState) {
  state.attacks.mealmoth.ticks = 1e6;
  runFor(state, 5);
  return state;
}

/** Makes the lamp with the most moths around it flare. */
function flareUp(state: GameState) {
  const moths = mothsOf(state);
  const near = (lamp: { x: number; y: number }) =>
    moths.filter((moth) => Math.hypot(moth.x - lamp.x, moth.y - lamp.y) < 300).length;
  const lamp = state.lamps.toSorted((one, other) => near(other) - near(one))[0]!;
  flare(lamp, []);
  return lamp;
}

describe("the flocks at their lamps", () => {
  test("each flock circles the light of a lamp, spread out and in the field", () => {
    const state = calm(game());
    expect(state.attacks.mealmoth.flocks).toHaveLength(flocksOf({ count: 30, top: 230 }));
    const lamps = new Set(state.attacks.mealmoth.flocks.map(({ lamp }) => lamp));
    expect(lamps.size).toBeGreaterThan(1);
    for (const moth of mothsOf(state)) {
      expect(moth.state).toBe("circling");
      expect(Math.abs(moth.x)).toBeLessThan(FIELD.width / 2);
      expect(moth.y).toBeGreaterThan(-150);
    }
  });

  test("a flock leaves a lamp that comes down too low", () => {
    const state = calm(game());
    const first = state.attacks.mealmoth.flocks.map(({ lamp }) => lamp);
    runFor(state, 14);
    expect(state.attacks.mealmoth.flocks.map(({ lamp }) => lamp)).not.toEqual(first);
  });

  test("the last moths stay in one flock", () => {
    const state = calm(game());
    state.enemies = mothsOf(state).filter((_, index) => index < MEAL_MOTH.last);
    runUntil(state, () => new Set(mothsOf(state).map(({ flock }) => flock)).size === 1, 3);
    expect(new Set(mothsOf(state).map(({ flock }) => flock)).size).toBe(1);
  });
});

describe("the bait", () => {
  test("a flare draws many moths into a tight ball, and they do no harm in it", () => {
    const state = calm(game());
    const lamp = flareUp(state);
    const events = runFor(state, 1.6);
    const lured = mothsOf(state).filter((moth) => moth.state === "lured");
    expect(lured.length).toBeGreaterThanOrEqual(8);
    // A feast, but not the whole wave.
    expect(lured.length).toBeLessThan(28);
    expect(events.find(({ type }) => type === "moth-lure")).toMatchObject({ x: lamp.x });
    for (const moth of lured) {
      expect(Math.hypot(moth.x - lamp.x, moth.y - lamp.y)).toBeLessThan(150);
      expect(simOf(moth.kind).harmless!(moth as never)).toBe(true);
    }
  });

  test("after the light, a moth is dizzy, and for a time no flare draws it", () => {
    const state = calm(game());
    const lamp = flareUp(state);
    runFor(state, 1);
    const moth = mothsOf(state).find((one) => one.state === "lured")!;
    lamp.flareTicks = 1;
    runUntil(state, () => moth.state !== "lured", 1);
    expect(moth.dizzyTicks).toBeGreaterThan(0);
    expect(moth.fullTicks).toBeGreaterThan(0);
    Object.assign(lamp, { flareTicks: 0, restTicks: 0 });
    flare(lamp, []);
    runFor(state, 1);
    expect(moth.state).toBe("circling");
    moth.fullTicks = 0;
    runFor(state, 0.5);
    expect(moth.state).toBe("lured");
  });

  test("a flare draws the moths out of their attack", () => {
    const state = calm(game());
    state.attacks.mealmoth.ticks = 1;
    runUntil(state, () => mothsOf(state).some((moth) => moth.state === "lining"), 3);
    const flock = state.attacks.mealmoth.flocks.find(({ phase }) => phase === "gathering")!;
    flare(
      state.lamps.find(({ id }) => id === flock.lamp)!,
      [],
    );
    state.attacks.mealmoth.ticks = 1e6;
    runUntil(state, () => flock.phase === "roaming", 1);
    expect(flock.phase).toBe("roaming");
  });

  test("a light that is gone draws nobody", () => {
    const state = calm(game());
    expect(lightOf(state, 9999)).toBeNull();
    expect(lightOf(state, -99)).toBeNull();
  });
});

describe("the line", () => {
  test("a flock winds up, then it flies in a line through the place of Seven and leaves dust", () => {
    const state = game();
    const events = runUntil(state, () => mothsOf(state).some(isOnLine), 8);
    const types = events.map(({ type }) => type);
    expect(types.indexOf("moth-gather")).toBeGreaterThan(-1);
    expect(types.indexOf("moth-line")).toBeGreaterThan(types.indexOf("moth-gather"));
    const first = mothsOf(state).find(isOnLine)!;
    const line = lineOfMoth(first)!;
    const { player } = state;
    const aside = (player.x - first.lineX) * line.aimY - (player.y - first.lineY) * line.aimX;
    expect(Math.abs(aside)).toBeLessThan(1);
    // The others wait behind it, and their line is known.
    const waits = mothsOf(state).find((moth) => moth.state === "diving" && !isOnLine(moth))!;
    expect(lineOfMoth(waits)).toMatchObject({ x: waits.lineX, y: waits.lineY });
    runFor(state, 1);
    expect(state.attacks.mealmoth.dust.length).toBeGreaterThan(8);
  });

  test("a moth out of the field comes back over the top edge and flies to its lamp", () => {
    const state = game();
    runUntil(state, () => mothsOf(state).some(isOnLine), 8);
    const moth = mothsOf(state).find(isOnLine)!;
    state.attacks.mealmoth.ticks = 1e6;
    runUntil(state, () => moth.state === "circling", 6);
    expect(moth.y).toBeGreaterThan(FIELD.height / 2 - 40);
    expect(lineOfMoth(moth)).toBeNull();
  });

  test("a flock stops its attack when the game is over", () => {
    const state = calm(game());
    state.attacks.mealmoth.ticks = 1;
    runUntil(state, () => mothsOf(state).some((moth) => moth.state === "lining"), 3);
    state.over = "won";
    simOf("mealmoth").startAttacks!(state, mothsOf(state), state.wave.mealmoths as never, []);
    expect(mothsOf(state).some((moth) => moth.state === "lining")).toBe(false);
  });
});

describe("the dust", () => {
  test("hurts only while it has its pink rim", () => {
    const state = game();
    state.player.x = 0;
    state.player.y = 0;
    layDust(state, 0, 0);
    const [puff] = state.attacks.mealmoth.dust;
    expect(dustDanger(puff!)).toBe(0);
    expect(dustHurts(state)).toBe(false);
    puff!.age = ticksOf(0.6);
    expect(dustDanger(puff!)).toBe(1);
    expect(dustHurts(state)).toBe(true);
    state.player.x = 90;
    expect(dustHurts(state)).toBe(false);
    state.player.x = 0;
    puff!.age = ticksOf(MEAL_MOTH.dust.harmTo + 0.2);
    expect(dustHurts(state)).toBe(false);
    puff!.age = ticksOf(MEAL_MOTH.dust.seconds);
    ageDust(state);
    expect(state.attacks.mealmoth.dust).toEqual([]);
  });

  test("the next moth of a line keeps the dust alive, and adds no second puff", () => {
    const state = game();
    layDust(state, 0, 0);
    state.attacks.mealmoth.dust[0]!.age = ticksOf(0.4);
    layDust(state, 5, 0);
    expect(state.attacks.mealmoth.dust).toHaveLength(1);
    expect(state.attacks.mealmoth.dust[0]!.age).toBeLessThan(ticksOf(0.4));
    layDust(state, 100, 0);
    expect(state.attacks.mealmoth.dust).toHaveLength(2);
  });
});

describe("a place without lamps", () => {
  test("the leader of a flock has the moon in its eyes, and a hit makes it flare up", () => {
    const state = calm(game("garden"));
    const leaders = mothsOf(state).filter(({ moon }) => moon);
    expect(leaders).toHaveLength(6);
    const [leader] = leaders;
    const flock = state.attacks.mealmoth.flocks.find(({ number }) => number === leader!.flock)!;
    const events: SimEvent[] = [];
    // It is tougher than the others.
    const { damage } = simOf("mealmoth");
    expect(damage!(leader as never, "seed" as never, 10)).toBe(10 * MEAL_MOTH.moon.damage);
    hurt(state, leader!, 10, events);
    expect(flock.flareTicks).toBe(ticksOf(MEAL_MOTH.moon.seconds));
    // A second hit does not make it longer.
    flock.flareTicks = 50;
    hurt(state, leader!, 1, events);
    expect(flock.flareTicks).toBe(50);
    // A moth without the moon has no light.
    hurt(
      state,
      mothsOf(state).find((moth) => !moth.moon && moth.flock !== flock.number)!,
      1,

      events,
    );
    expect(state.attacks.mealmoth.flocks.filter(({ flareTicks }) => flareTicks > 0)).toHaveLength(
      1,
    );
    runUntil(state, () => mothsOf(state).some((moth) => moth.state === "lured"), 0.4);
    runUntil(state, () => mothsOf(state).every((moth) => moth.state !== "lured"), 0.5);
    expect(flock.restTicks).toBeGreaterThan(0);
  });

  test("the moths come, circle and attack there too", () => {
    const state = game("garden");
    const events = runFor(state, 8);
    expect(events.filter(({ type }) => type === "moth-line").length).toBeGreaterThan(1);
  });
});

test("a moth in silk does not move, and its flock goes on without it", () => {
  const state = calm(game());
  const [moth] = mothsOf(state);
  wrap(state, moth!);
  const { baseX } = moth!;
  runFor(state, 0.5);
  expect(moth!.baseX).toBe(baseX);
});
