import { describe, expect, test } from "vitest";
import { NUPTIAL, NUPTIAL_PATHS, type NuptialFlight } from "../content/enemies.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { flightSeconds, isNuptialRunning, nuptialSeconds, swarmPoint } from "./nuptial.ts";
import { roundProgress } from "./round.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import type { SimEvent } from "./events.ts";

/** A swarm for a test: a short column that falls at Seven, 1 second after the start. */
function flight(more: Partial<NuptialFlight> = {}): NuptialFlight {
  return { at: 1, path: "drop", side: 1, count: 3, princess: false, speed: 460, aim: 0, ...more };
}

/** A game of a nuptial flight with these swarms. Seven cannot lose a spot. */
function nuptialGame(flights: NuptialFlight[]): GameState {
  const state = createState(1, { nuptial: { flights } });
  state.player.immortal = true;
  return state;
}

/** Plays ticks with an input until `done` or the time ends. Returns the events. */
function playUntil(
  state: GameState,
  input: (state: GameState) => Input,
  done: () => boolean,
  mostSeconds = 30,
): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < mostSeconds * TICKS_PER_SECOND && !done(); tick++) {
    events.push(...step(state, input(state)));
  }
  return events;
}

/** The members of the swarms in the field now. */
const members = (state: GameState) =>
  state.enemies.filter((enemy) => enemy.kind === "drone" || enemy.kind === "princess");

/** True for a point out of the field. */
const outside = ({ x, y }: { x: number; y: number }) =>
  Math.abs(x) > FIELD.width / 2 || Math.abs(y) > FIELD.height / 2;

const FIRE: Input = { ...NO_INPUT, fire: true };

describe("the nuptial flight", () => {
  test.each(NUPTIAL_PATHS)(
    "the path %s comes from out of the field, crosses it and leaves it again, from both sides",
    (path) => {
      for (const side of [1, -1] as const) {
        const length = flightSeconds({ ...flight(), path, side, count: 1 }) * 460;
        expect(outside(swarmPoint(path, side, 0))).toBe(true);
        expect(outside(swarmPoint(path, side, length))).toBe(true);
        const inside = Array.from({ length: 50 }, (_, step) =>
          swarmPoint(path, side, (length * step) / 49),
        ).filter((point) => !outside(point));
        expect(inside.length).toBeGreaterThan(10);
      }
    },
  );

  test("the swarms of the level come in the order of their times, and the level ends after about a minute", () => {
    const times = NUPTIAL.flights.map((one) => one.at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    const seconds = nuptialSeconds({ flights: NUPTIAL.flights });
    expect(seconds).toBeGreaterThan(55);
    expect(seconds).toBeLessThan(75);
  });

  test("a swarm comes on time, in a chain, with its young queen at the end; members that get away drop nothing", () => {
    const state = nuptialGame([flight({ path: "arc", aim: null, count: 4, princess: true })]);
    expect(lessonHint(state)).toBe("nuptial");
    playUntil(
      state,
      () => NO_INPUT,
      () => state.tick >= 0.9 * TICKS_PER_SECOND,
    );
    expect(members(state)).toEqual([]);
    playUntil(
      state,
      () => NO_INPUT,
      () => members(state).length > 0,
    );
    const swarm = members(state);
    expect(swarm.map((member) => member.kind)).toEqual([
      "drone",
      "drone",
      "drone",
      "drone",
      "princess",
    ]);
    const delays = swarm.map((member) => member.delayTicks);
    expect(delays).toEqual([...delays].sort((a, b) => a - b));
    expect(new Set(delays).size).toBe(5);
    // They fly through the field and out again: the level is won, with no pollen and no perfect swarm.
    const events = playUntil(
      state,
      () => NO_INPUT,
      () => state.over !== null,
    );
    expect(state.over).toBe("won");
    expect(state.dropped).toBe(0);
    expect(events.some((event) => event.type === "swarm-perfect")).toBe(false);
    expect(lessonHint(state)).toBeNull();
  });

  test("a column with an aim falls by Seven, but not near an edge", () => {
    const state = nuptialGame([flight({ aim: -150 }), flight({ at: 3, aim: 0 })]);
    state.player.x = 300;
    playUntil(
      state,
      () => NO_INPUT,
      () => members(state).length > 0,
    );
    expect(members(state).every((member) => member.x === 150)).toBe(true);
    state.player.x = FIELD.width / 2 - 10;
    playUntil(
      state,
      () => NO_INPUT,
      () => members(state).some((member) => member.x !== 150),
    );
    expect(members(state).find((member) => member.x !== 150)?.x).toBe(FIELD.width / 2 - 120);
  });

  test("Seven under a column shoots each member: the swarm is perfect, with a bonus of pollen and its hint", () => {
    const state = nuptialGame([flight({ princess: true })]);
    const events = playUntil(
      state,
      () => FIRE,
      () => state.attacks.drone.perfectTicks > 0,
    );
    expect(events.filter((event) => event.type === "swarm-perfect")).toHaveLength(1);
    expect(lessonHint(state)).toBe("perfect");
    // The young queen and the bonus always drop pollen.
    expect(state.dropped).toBeGreaterThanOrEqual(NUPTIAL.princessPollen + NUPTIAL.perfectPollen);
  });

  test("a swarm in which one member got away is not perfect", () => {
    const state = nuptialGame([flight({ count: 3 })]);
    // Seven fires only when the first member flew past him.
    const passed = () => members(state).some((member) => member.y < state.player.y - 40);
    const events = playUntil(
      state,
      () => (passed() ? FIRE : NO_INPUT),
      () => state.over !== null,
    );
    expect(state.over).toBe("won");
    expect(events.filter((event) => event.type === "enemy-died")).toHaveLength(2);
    expect(events.some((event) => event.type === "swarm-perfect")).toBe(false);
  });

  test("the level is won only after the last swarm is gone, and the way to the goal counts the time", () => {
    const flights = [flight({ at: 2, path: "wave", aim: null })];
    const state = nuptialGame(flights);
    playUntil(
      state,
      () => NO_INPUT,
      () => state.tick >= TICKS_PER_SECOND,
    );
    expect(isNuptialRunning(state)).toBe(true);
    expect(state.over).toBeNull();
    expect(roundProgress(state)).toBeCloseTo(1 / nuptialSeconds({ flights }), 2);
    playUntil(
      state,
      () => NO_INPUT,
      () => state.over !== null,
    );
    expect(state.over).toBe("won");
    const ended = state.tick / TICKS_PER_SECOND;
    expect(ended).toBeGreaterThan(nuptialSeconds({ flights }) - 0.5);
    expect(ended).toBeLessThan(nuptialSeconds({ flights }) + 1);
  });
});
