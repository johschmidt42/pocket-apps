import { describe, expect, test } from "vitest";
import { ANT, WEAVER } from "../content/enemies.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Ant, type GameState, type Seed, type Web } from "./state.ts";
import { step } from "./step.ts";
import {
  catchSeed,
  cellAt,
  cellX,
  inWeb,
  mendPlaceOf,
  newWeb,
  radialTimes,
  RADIALS,
  rimOf,
  SPIN,
  spinPlaceOf,
  startAnchorOf,
  webHalfSpan,
  webInBeam,
  webSpanAt,
} from "./webs.ts";

/** A finished web at a place. */
function finishedWeb(x = 200, y = 100): Web {
  return { ...newWeb(1, x, y), built: 1 };
}

/** A game with only a finished web and no enemies. Nothing can hurt Seven. */
function webGame(web = finishedWeb()): GameState {
  const state = createState(1, {});
  state.enemies = [];
  state.webs = [web];
  state.player.immortal = true;
  return state;
}

function stone(x: number, y: number): Seed {
  return {
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: 0,
    kind: "stone",
    pierce: 0,
    charged: false,
    hit: [],
    speedY: SEED_SHOOTER.speed,
    radius: 7,
    damage: 8,
  };
}

describe("the shape of a web", () => {
  test("is an orb whose outer end is higher, with cells from its left to its right edge", () => {
    const right = finishedWeb(200, 100);
    const left = finishedWeb(-200, 100);
    expect(right.tilt).toBeGreaterThan(0);
    expect(left.tilt).toBeLessThan(0);
    // The weaver starts at the outer end, and that end is higher than the hub.
    expect(startAnchorOf(right).x).toBeGreaterThan(right.x);
    expect(startAnchorOf(left).x).toBeLessThan(left.x);
    expect(startAnchorOf(right).y).toBeGreaterThan(right.y + 20);

    const span = webHalfSpan(right);
    expect(span).toBeGreaterThan(WEAVER.webHalfWidth * 0.9);
    expect(cellAt(right, right.x - span + 1)).toBe(0);
    expect(cellAt(right, right.x + span - 1)).toBe(WEAVER.cells - 1);
    expect(cellAt(right, right.x - span - 1)).toBe(-1);
    expect(cellAt(right, right.x + span + 1)).toBe(-1);
    for (let cell = 0; cell < WEAVER.cells; cell++) {
      expect(cellAt(right, cellX(right, cell))).toBe(cell);
      // The weaver mends a cell on the long side of the web.
      const place = mendPlaceOf(right, cell);
      expect(inWeb(right, place.x, place.y)).toBe(true);
    }
  });

  test("gives the bottom and the top of the orb on a vertical line, and nothing beside it", () => {
    const web = finishedWeb(200, 100);
    for (const x of [60, 120, 200, 280, 340]) {
      const span = webSpanAt(web, x)!;
      expect(span.bottom).toBeLessThan(span.top);
      expect(inWeb(web, x, (span.bottom + span.top) / 2)).toBe(true);
      expect(inWeb(web, x, span.bottom - 1)).toBe(false);
      expect(inWeb(web, x, span.top + 1)).toBe(false);
      expect(inWeb(web, x, span.bottom + 1)).toBe(true);
    }
    expect(webSpanAt(web, 200 + webHalfSpan(web) + 5)).toBeNull();
  });

  test("has an uneven edge, but the two ends of the bridge reach the edge exactly", () => {
    expect(rimOf(0)).toBe(1);
    expect(rimOf(RADIALS / 2)).toBe(1);
    for (let radial = 1; radial < RADIALS / 2; radial++) {
      expect(rimOf(radial)).toBeGreaterThan(0.9);
      expect(rimOf(radial)).toBeLessThan(1);
    }
    expect(rimOf(-1)).toBe(rimOf(RADIALS - 1));
  });

  test("is spun in order: the bridge, then each radial thread from the hub out, then the spiral", () => {
    const web = finishedWeb(200, 100);
    const starts = Array.from({ length: RADIALS }, (_, radial) => radialTimes(web, radial));
    // The right web starts at its right end (radial 0): the bridge goes from there to the other end.
    expect(starts[0]).toEqual({ rim: 0, hub: SPIN.bridge / 2 });
    expect(starts[RADIALS / 2]).toEqual({ hub: SPIN.bridge / 2, rim: SPIN.bridge });
    for (const time of starts) {
      expect(time.rim).toBeLessThanOrEqual(SPIN.radials);
      expect(Math.abs(time.rim - time.hub)).toBeGreaterThan(0);
    }
    // The left web starts at its left end.
    expect(radialTimes(finishedWeb(-200, 100), RADIALS / 2).rim).toBe(0);
  });

  test("lets the weaver run around without a jump while it spins, and ends in the hub", () => {
    for (const web of [finishedWeb(200, 100), finishedWeb(-200, 100)]) {
      let last = spinPlaceOf(web, 0);
      expect(last).toEqual(startAnchorOf(web));
      const ticks = Math.round(WEAVER.spinSeconds * TICKS_PER_SECOND);
      for (let tick = 1; tick <= ticks; tick++) {
        const place = spinPlaceOf(web, tick / ticks);
        // It is fast, but it never jumps.
        expect(Math.hypot(place.x - last.x, place.y - last.y)).toBeLessThan(40);
        last = place;
      }
      expect(last.x).toBeCloseTo(web.x, 6);
      expect(last.y).toBeCloseTo(web.y, 6);
    }
  });
});

describe("a web", () => {
  test("catches a stone: the stone sticks, the web shakes, and the cell tears a little", () => {
    const state = webGame();
    const web = state.webs[0]!;
    const events: SimEvent[] = [];
    expect(catchSeed(state, stone(web.x, web.y), events)).toBe(true);
    expect(events).toEqual([{ type: "web-hit", id: web.id, x: web.x, y: web.y }]);
    const cell = web.cells[cellAt(web, web.x)]!;
    expect(cell.strength).toBeCloseTo(1 - 8 / WEAVER.cellStrength, 6);
    // Beside the web, the stone flies on.
    expect(catchSeed(state, stone(web.x, web.y + 200), events)).toBe(false);
  });

  test("tears open after some stones at one place, and then lets the stones fly through the hole", () => {
    const state = webGame();
    const web = state.webs[0]!;
    const events: SimEvent[] = [];
    const stones = WEAVER.cellStrength / 8;
    for (let index = 0; index < stones; index++) catchSeed(state, stone(web.x, web.y), events);
    const torn = events.filter((event) => event.type === "web-torn");
    expect(torn).toEqual([
      { type: "web-torn", id: web.id, cell: cellAt(web, web.x), x: web.x, y: web.y },
    ]);
    expect(catchSeed(state, stone(web.x, web.y), events)).toBe(false);
    // The cell beside the hole still catches.
    expect(catchSeed(state, stone(web.x + 60, web.y), events)).toBe(true);
  });

  test("catches nothing before it is finished", () => {
    const state = webGame({ ...newWeb(1, 200, 100), built: 0.6 });
    expect(catchSeed(state, stone(200, 100), [])).toBe(false);
  });

  test("protects an ant behind it from the stones in the game", () => {
    const state = webGame(finishedWeb(0, 100));
    const web = state.webs[0]!;
    const span = webSpanAt(web, web.x)!;
    const ant: Ant = {
      kind: "ant",
      id: 9,
      x: web.x,
      y: span.top + 60,
      prevX: web.x,
      prevY: span.top + 60,
      hitPoints: ANT.hitPoints,
      state: "formation",
      stateTicks: 0,
      delayTicks: 0,
      gasTicks: 0,
      column: 0,
      row: 0,
      side: 1,
    };
    state.enemies = [ant];
    // The block has one ant, and it stays at its place.
    state.wave = {
      ...state.wave,
      ants: { ...FIRST_ANTS, columns: 1, rows: 1, top: span.top + 60, swayDistance: 0 },
    };
    state.player.x = web.x;
    state.player.y = -300;
    const events: SimEvent[] = [];
    // Four shots: they stick in the web, and the fourth tears it open.
    for (let tick = 0; tick < 0.7 * TICKS_PER_SECOND; tick++) {
      state.player.x = web.x;
      events.push(...step(state, { ...NO_INPUT, fire: true }));
    }
    expect(ant.x).toBe(web.x);
    expect(events.some((event) => event.type === "web-hit")).toBe(true);
    expect(events.some((event) => event.type === "web-torn")).toBe(true);
    expect(ant.hitPoints).toBe(ANT.hitPoints);
    // Through the hole, the next stone kills the ant.
    for (let tick = 0; tick < 0.6 * TICKS_PER_SECOND && state.over === null; tick++) {
      state.player.x = web.x;
      step(state, { ...NO_INPUT, fire: true });
    }
    expect(state.enemies).toHaveLength(0);
  });

  test("stops the beam: the beam burns through its threads, faster with more focus", () => {
    const state = webGame();
    const web = state.webs[0]!;
    state.player.x = web.x + 30;
    state.player.y = -300;
    state.player.weapon = "lens";
    state.player.primary = "lens";
    const cell = web.cells[cellAt(web, state.player.x)]!;
    const events: SimEvent[] = [];
    step(state, { ...NO_INPUT, fire: true });
    const span = webSpanAt(web, state.player.x)!;
    expect(state.beam?.toY).toBeCloseTo(span.bottom, 6);
    expect(state.beam?.target).toBeNull();
    expect(state.beam?.webCell).toEqual({ web: web.id, cell: cellAt(web, state.player.x) });
    const first = 1 - cell.strength;
    for (let tick = 0; tick < 0.6 * TICKS_PER_SECOND && !cell.open; tick++) {
      events.push(...step(state, { ...NO_INPUT, fire: true }));
    }
    expect(state.beam?.focus).toBeGreaterThan(0.9);
    // A hot spot burns more than the first, cool burn.
    const before = cell.strength;
    for (let tick = 0; tick < TICKS_PER_SECOND / 10 && !cell.open; tick++) {
      step(state, { ...NO_INPUT, fire: true });
    }
    expect(cell.open || before - cell.strength > first * 2).toBe(true);
    for (let tick = 0; tick < 2 * TICKS_PER_SECOND && !cell.open; tick++) {
      events.push(...step(state, { ...NO_INPUT, fire: true }));
    }
    expect(cell.open).toBe(true);
    // Through the hole, the beam goes on to the top.
    step(state, { ...NO_INPUT, fire: true });
    expect(state.beam?.webCell).toBeNull();
    expect(state.beam!.toY).toBeGreaterThan(span.top);
  });

  test("stops a beam that starts in it at once, and not a beam that starts over it", () => {
    const state = webGame();
    const web = state.webs[0]!;
    const span = webSpanAt(web, web.x)!;
    expect(webInBeam(state, web.x, web.y)?.y).toBe(web.y);
    expect(webInBeam(state, web.x, span.top + 5)).toBeNull();
    expect(webInBeam(state, web.x, -300)?.y).toBeCloseTo(span.bottom, 6);
    // Of two webs, the lower one stops the beam.
    state.webs.push({ ...finishedWeb(200, 300), id: 2 });
    expect(webInBeam(state, web.x, -300)?.web.id).toBe(web.id);
  });

  test("lets the gas through: the gas hurts an ant behind it", () => {
    const state = webGame();
    const web = state.webs[0]!;
    const span = webSpanAt(web, web.x)!;
    state.wave = {
      ...state.wave,
      ants: { ...FIRST_ANTS, columns: 1, rows: 1, top: span.top + 30, swayDistance: 0 },
    };
    state.enemies = [
      {
        kind: "ant",
        id: 9,
        x: 0,
        y: 0,
        prevX: 0,
        prevY: 0,
        hitPoints: ANT.hitPoints,
        state: "formation",
        stateTicks: 0,
        delayTicks: 0,
        gasTicks: 0,
        column: 0,
        row: 0,
        side: 1,
      },
    ];
    state.wave = { ...state.wave, ants: { ...state.wave.ants!, spacingX: 0 } };
    state.webs = [{ ...web, x: 0 }];
    state.player.x = 0;
    state.player.y = span.bottom - 60;
    state.player.weapon = "spray";
    for (let tick = 0; tick < 2 * TICKS_PER_SECOND && state.over === null; tick++) {
      state.player.x = 0;
      step(state, { ...NO_INPUT, fire: true });
    }
    expect(state.over).toBe("won");
  });
});
