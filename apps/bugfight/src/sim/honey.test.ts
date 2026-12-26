import { describe, expect, test } from "vitest";
import { HONEY, HONEYPOT, type HoneyPass } from "../content/enemies.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { honeySeconds, honeyWarning, isHoneyRunning, passSeconds } from "./honey.ts";
import { roundProgress } from "./round.ts";
import { createState, type Drop, type GameState, type Honeypot } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";
import type { SimEvent } from "./events.ts";

/** A pass for a test: one honeypot ant on the S path, 1 second after the start. */
function pass(more: Partial<HoneyPass> = {}): HoneyPass {
  return { at: 1, path: "snake", side: 1, count: 1, speed: 190, ...more };
}

/** A game of a honey chamber with these passes. Seven cannot lose a spot. */
function honeyGame(passes: HoneyPass[]): GameState {
  const state = createState(1, { honey: { passes } });
  state.player.immortal = true;
  return state;
}

/** The honeypot ants in the field now. */
const ants = (state: GameState): Honeypot[] =>
  state.enemies.filter((enemy): enemy is Honeypot => enemy.kind === "honeypot");

/** The drops of honey now. */
const honey = (state: GameState): Drop[] => state.drops.filter((drop) => drop.look === "honey");

describe("the honey chamber", () => {
  test("the passes of the level come in the order of their times, and the level lasts about a minute", () => {
    const times = HONEY.passes.map((one) => one.at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    const seconds = honeySeconds({ passes: HONEY.passes });
    expect(seconds).toBeGreaterThan(56);
    expect(seconds).toBeLessThan(63);
  });

  test("a pass comes on time, in a chain, and its hint shows at the start", () => {
    const state = honeyGame([pass({ count: 3 })]);
    expect(lessonHint(state)).toBe("honey");
    runUntil(state, () => state.tick >= 0.9 * TICKS_PER_SECOND);
    expect(ants(state)).toEqual([]);
    runUntil(state, () => ants(state).length > 0);
    const chain = ants(state);
    expect(chain).toHaveLength(3);
    for (const ant of chain) expect(ant.hitPoints).toBe(HONEYPOT.hitPoints);
    const delays = chain.map((ant) => ant.delayTicks);
    expect(new Set(delays).size).toBe(3);
    expect(delays).toEqual([...delays].sort((a, b) => a - b));
  });

  test("in the field, an ant lays clutches of three slow drops that fall straight down, never near the bottom edge", () => {
    const state = honeyGame([pass()]);
    const laid: Drop[] = [];
    const places: { x: number; y: number }[] = [];
    const events = runUntil(
      state,
      () => {
        for (const drop of honey(state)) {
          if (!laid.includes(drop)) {
            laid.push(drop);
            places.push({ x: drop.x, y: drop.y });
          }
        }
        return state.over !== null;
      },
      40,
    );
    // Each drop plops.
    expect(events.filter((event) => event.type === "honey-laid")).toHaveLength(laid.length);
    expect(laid.length % HONEY.clutch).toBe(0);
    expect(laid.length).toBeGreaterThanOrEqual(3 * HONEY.clutch);
    for (const drop of laid) {
      expect(drop.speedX).toBe(0);
      expect(drop.speedY).toBe(-HONEY.dropSpeed);
      expect(drop.radius).toBe(HONEY.dropRadius);
    }
    for (const place of places) {
      expect(Math.abs(place.x)).toBeLessThan(FIELD.width / 2);
      expect(place.y).toBeGreaterThanOrEqual(HONEY.noLayBottom - FIELD.height / 2);
      expect(place.y).toBeLessThan(FIELD.height / 2);
    }
  });

  test("an ant warns before each clutch, and never near the bottom edge", () => {
    const state = honeyGame([pass()]);
    const seen: { warning: number; laid: number; laying: number; y: number }[] = [];
    runUntil(
      state,
      () => {
        const [ant] = ants(state);
        if (ant !== undefined) {
          const laid = honey(state).length;
          seen.push({ warning: honeyWarning(ant), laid, laying: ant.laying, y: ant.y });
        }
        return state.over !== null;
      },
      40,
    );
    // The warning grows for its whole time before the first drop. The picture shows nothing earlier.
    const first = seen.findIndex((moment) => moment.laid > 0);
    const warnTicks = Math.round(HONEY.warnSeconds * TICKS_PER_SECOND);
    const before = seen.slice(first - warnTicks, first).map((moment) => moment.warning);
    expect(seen[first - warnTicks - 2]!.warning).toBe(0);
    expect(before).toEqual([...before].sort((a, b) => a - b));
    expect(before.at(-1)).toBeGreaterThan(0.9);
    // It gets less with each drop, and it is over with the last one.
    expect(seen[first]!.warning).toBeCloseTo((HONEY.clutch - 1) / HONEY.clutch);
    const last = seen.findIndex((moment, index) => index > first && moment.laying === 0);
    expect(seen[last]!.warning).toBe(0);
    const low = seen.filter((moment) => moment.y < HONEY.noLayBottom - FIELD.height / 2);
    expect(low.length).toBeGreaterThan(0);
    expect(low.filter((moment) => moment.warning > 0)).toEqual([]);
  });

  test("an ant that flies out of the field takes its pollen with it, and the level is won after the last pass", () => {
    const passes = [pass({ at: 2 })];
    const state = honeyGame(passes);
    runUntil(state, () => state.tick >= TICKS_PER_SECOND);
    expect(isHoneyRunning(state)).toBe(true);
    expect(roundProgress(state)).toBeCloseTo(1 / honeySeconds({ passes }), 2);
    runUntil(state, () => state.over !== null, 40);
    expect(state.over).toBe("won");
    expect(state.dropped).toBe(0);
    const ended = state.tick / TICKS_PER_SECOND;
    expect(ended).toBeGreaterThan(2 + passSeconds(pass()) - 0.5);
    expect(ended).toBeLessThan(2 + passSeconds(pass()) + 1);
    expect(lessonHint(state)).toBeNull();
  });

  test("Seven under an ant shoots it: it bursts, and its pollen falls", () => {
    const state = honeyGame([pass()]);
    state.player.level = 3;
    const fire: Input = { ...NO_INPUT, fire: true };
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 30 * TICKS_PER_SECOND && state.over === null; tick++) {
      const [ant] = ants(state);
      if (ant?.state === "flying") state.player.x = ant.x;
      events.push(...step(state, ant === undefined ? NO_INPUT : fire));
    }
    expect(events.filter((event) => event.type === "enemy-died")).toHaveLength(1);
    expect(state.dropped).toBe(HONEY.pollen);
    expect(state.over).toBe("won");
  });
});
