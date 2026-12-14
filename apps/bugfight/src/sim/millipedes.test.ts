import { describe, expect, test } from "vitest";
import { MILLIPEDE } from "../content/longlegs.ts";
import { WAVES } from "../content/waves.ts";
import { wrap } from "./cocoons.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { hurt, seedHits } from "./hits.ts";
import { middleOf, newBody, onTrail, placeOf, rowsOf, spiralRadius } from "./millipede-way.ts";
import { segmentsOf } from "./millipedes.ts";
import { createState, type GameState, type Millipede, type Seed } from "./state.ts";
import { runUntil } from "./testing.ts";

const { spiral } = MILLIPEDE;
const GROUP = WAVES.millipedes.millipedes!;

const bodyOf = (state: GameState, id = 0) =>
  state.attacks.millipede.bodies.find((body) => body.id === id)!;
const distance = (one: Millipede, other: Millipede) => Math.hypot(one.x - other.x, one.y - other.y);

function game(count = 1, length = 16): GameState {
  const state = createState(1, { millipedes: { ...GROUP, count, length } });
  state.player.immortal = true;
  return state;
}

/** The whole body is in the field. `calm`: it has no reason to roll up. */
function inField(count = 1, calm = true): GameState {
  const state = game(count);
  runUntil(
    state,
    () => {
      for (const body of state.attacks.millipede.bodies) if (calm) body.calmTicks = 0;
      return segmentsOf(state, 0).every((segment) => segment.state === "crawling");
    },
    8,
  );
  return state;
}

/** A hit that kills a segment. */
const kill = (state: GameState, segment: Millipede, events: SimEvent[] = []) => {
  hurt(state, segment, 1e5, events);
  state.enemies.splice(state.enemies.indexOf(segment), 1);
};

describe("the living wall", () => {
  test("it crawls in from the side as a string of beads, then slows down", () => {
    const state = game();
    runUntil(state, () => segmentsOf(state, 0)[0]!.state === "crawling", 2);
    expect(segmentsOf(state, 0).at(-1)?.state).toBe("waiting");
    const calm = inField();
    const segments = segmentsOf(calm, 0);
    expect(segments).toHaveLength(16);
    segments.forEach((segment, place) => {
      const before = segments[place - 1];
      const gap = before === undefined ? MILLIPEDE.spacing : distance(segment, before);
      expect(gap).toBeGreaterThan(MILLIPEDE.spacing * 0.8);
      expect(gap).toBeLessThan(MILLIPEDE.spacing * 1.1);
    });
  });

  test("it meanders from edge to edge, down to its lowest row and up again", () => {
    const state = inField();
    const rows = new Set<number>();
    const [head] = segmentsOf(state, 0);
    runUntil(
      state,
      () => {
        const body = bodyOf(state);
        body.calmTicks = 0;
        rows.add(body.row);
        expect(Math.abs(head!.x)).toBeLessThan(FIELD.width / 2);
        return rows.size === rowsOf(GROUP).length && body.down === -1;
      },
      90,
    );
    expect(rowsOf(GROUP).at(-1)).toBeGreaterThanOrEqual(MILLIPEDE.lowest);
  });

  test("a broken segment leaves a gap, and the body behind it closes up slowly", () => {
    const state = inField();
    const [, , , before, broken, after] = segmentsOf(state, 0);
    kill(state, broken!);
    expect(bodyOf(state).lostSegments).toBe(1);
    expect(distance(before!, after!)).toBeGreaterThan(MILLIPEDE.spacing * 1.7);
    const half = after!.behind - MILLIPEDE.spacing / 2;
    runUntil(state, () => after!.behind <= half, 1);
    runUntil(state, () => after!.behind === before!.behind + MILLIPEDE.spacing, 1.2);
  });

  test("a segment in silk stops the whole animal", () => {
    const state = inField();
    const [head, second] = segmentsOf(state, 0);
    wrap(state, second!);
    const { x } = head!;
    runUntil(state, () => state.tick % 30 === 0, 1);
    expect(head!.x).toBe(x);
  });
});

describe("its death", () => {
  test("without its head, its segments break one after the other, and each one leaves its loot", () => {
    const state = inField();
    const [head] = segmentsOf(state, 0);
    const events: SimEvent[] = [];
    kill(state, head!, events);
    expect(events.some(({ type }) => type === "millipede-falls")).toBe(true);
    expect(state.attacks.millipede.bodies).toHaveLength(0);
    const segments = segmentsOf(state, 0);
    expect(segments.every((segment) => segment.state === "bursting")).toBe(true);
    expect(simOf("millipede").harmless?.(segments[0]!)).toBe(true);
    expect(simOf("millipede").botIgnores?.(segments[0]!)).toBe(true);
    const later = runUntil(state, () => state.enemies.length === 0, 2);
    expect(later.filter(({ type }) => type === "enemy-died")).toHaveLength(15);
  });

  test("a head that dies at the edge takes the segments that wait outside with it", () => {
    const state = game();
    runUntil(state, () => segmentsOf(state, 0)[2]!.state === "crawling", 3);
    kill(state, segmentsOf(state, 0)[0]!);
    expect(segmentsOf(state, 0).every(({ x }) => Math.abs(x) <= FIELD.width / 2 + 60)).toBe(true);
    runUntil(state, () => state.enemies.length === 0, 2);
  });
});

describe("the spiral", () => {
  /** A body that is rolled up and sprays. */
  const sprays = () => {
    const state = inField();
    bodyOf(state).calmTicks = ticksOf(spiral.firstSeconds);
    bodyOf(state).lostSegments = spiral.lost;
    runUntil(state, () => bodyOf(state).mode === "spraying", 3);
    return state;
  };

  test("it rolls up after its losses, after a hard hit on its head, near Seven, or after a calm time", () => {
    const rolls = (change: (state: GameState) => void) => {
      const state = inField();
      bodyOf(state).calmTicks = ticksOf(spiral.firstSeconds);
      change(state);
      runUntil(state, () => state.tick % 5 === 0, 1);
      return bodyOf(state).mode === "rolling";
    };
    expect(rolls(() => undefined)).toBe(false);
    expect(rolls((state) => (bodyOf(state).lostSegments = spiral.lost))).toBe(true);
    expect(
      rolls((state) => {
        hurt(state, segmentsOf(state, 0)[0]!, MILLIPEDE.headHitPoints * 0.3, []);
      }),
    ).toBe(true);
    expect(
      rolls((state) => {
        const [head] = segmentsOf(state, 0);
        Object.assign(state.player, { x: head!.x, y: head!.y - 120 });
      }),
    ).toBe(true);
    expect(
      rolls((state) => {
        bodyOf(state).calmTicks = ticksOf(spiral.firstSeconds + spiral.calmSeconds + 1);
      }),
    ).toBe(true);
  });

  test("the body is one string on its way, in the roll and in the disc", () => {
    const state = inField();
    bodyOf(state).calmTicks = ticksOf(spiral.firstSeconds);
    bodyOf(state).lostSegments = spiral.lost;
    const segments = segmentsOf(state, 0);
    runUntil(
      state,
      () => {
        for (let place = 2; place < segments.length; place++)
          expect(distance(segments[place]!, segments[place - 1]!)).toBeLessThan(
            MILLIPEDE.spacing * 1.25,
          );
        return bodyOf(state).mode === "unrolling";
      },
      9,
    );
    expect(segments.at(-1)?.state).toBe("curled");
    runUntil(state, () => bodyOf(state).mode === "crawling", 2);
    runUntil(state, () => segments.every((segment) => segment.state === "crawling"), 0.1);
    // Then it rests.
    expect(bodyOf(state).calmTicks).toBeLessThan(0);
    expect(bodyOf(state).lostSegments).toBe(0);
  });

  test("the disc lies in the field, also at the top and the bottom edge", () => {
    for (const y of [330, -260]) {
      const state = inField();
      const body = bodyOf(state);
      body.trail = body.trail.map((point) => ({ ...point, y }));
      body.calmTicks = ticksOf(spiral.firstSeconds);
      body.lostSegments = spiral.lost;
      runUntil(state, () => body.mode === "spraying", 2);
      const radius = spiralRadius(16 * MILLIPEDE.spacing);
      expect(Math.abs(middleOf(body).y) + radius).toBeLessThan(FIELD.height / 2);
    }
  });

  test("it sprays three arms of drops that turn", () => {
    const state = sprays();
    const events = runUntil(state, () => state.drops.length >= 6, 2);
    expect(state.drops.length % spiral.arms).toBe(0);
    expect(events.some(({ type }) => type === "millipede-spray")).toBe(true);
    const angle = (index: number) =>
      Math.atan2(state.drops[index]!.speedY, state.drops[index]!.speedX);
    expect(angle(spiral.arms)).not.toBeCloseTo(angle(0), 3);
  });

  test("a stone at its middle flies over the outer turns and hits the head, where it counts more", () => {
    const state = sprays();
    const { x } = middleOf(bodyOf(state));
    const segments = segmentsOf(state, 0);
    const [head, ...rest] = segments;
    const { flownOver, damage } = simOf("millipede");
    expect(damage?.(head!, "stone", 10)).toBe(10 * spiral.headDamage);
    expect(damage?.(rest[0]!, "stone", 10)).toBe(10);
    expect(flownOver?.(rest.at(-1)!, x)).toBe(true);
    expect(flownOver?.(rest.at(-1)!, x + 60)).toBe(false);
    expect(flownOver?.(head!, x)).toBe(false);
    const life = rest.map(({ hitPoints }) => hitPoints);
    const seed = { x, y: head!.y, prevX: x, prevY: head!.y, speedX: 0, speedY: 900, radius: 7 };
    state.seeds = [
      { ...seed, damage: 20, kind: "stone", coat: null, pierce: 0, hit: [], finale: false },
    ] as unknown as Seed[];
    seedHits(state, []);
    expect(head!.hitPoints).toBeLessThan(MILLIPEDE.headHitPoints);
    expect(rest.map(({ hitPoints }) => hitPoints)).toEqual(life);
  });

  test("only one of them rolls up at a time", () => {
    const state = inField(2);
    for (const body of state.attacks.millipede.bodies) body.calmTicks = 1e5;
    runUntil(state, () => bodyOf(state).mode === "unrolling", 9);
    expect(bodyOf(state, 1).mode).toBe("crawling");
  });
});

test("the way of a body goes on over its ends, and a body without a trail has a place too", () => {
  const body = newBody(0, GROUP);
  expect(onTrail(body, -50).x).toBeLessThan(body.trail[0]!.x);
  expect(placeOf({ ...body, trail: [] }, 0)).toEqual({ x: 0, y: 0, aimX: 1, aimY: 0 });
});
