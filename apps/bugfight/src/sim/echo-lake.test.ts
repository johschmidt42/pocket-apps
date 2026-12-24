import { describe, expect, it } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { ECHO_LAKE, ECHO_ROWS, type EchoGroup } from "../content/echo-lake.ts";
import { fightEchoLake } from "./bot-echo.ts";
import { isDropAt } from "./bot-paths.ts";
import { caveGroundOf, caveHurts, touchesCaveThing } from "./cave-hazards.ts";
import {
  crystalLight,
  darknessOf,
  echoLakeHint,
  echoLakePart,
  isEchoLakeOn,
  ringLight,
  ringRadius,
} from "./echo-lake.ts";
import type { Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type EchoThing, type GameState } from "./state.ts";
import { step } from "./step.ts";

/** The dark lake with these things at once, and no guest. More rows come only much later. */
function level(things: Partial<EchoThing>[] = [], more: Partial<EchoGroup> = {}) {
  const wave = waveOfHazard("echo");
  const later = { at: 900, things: [] };
  const state = createState(1, {
    ...wave,
    echoLake: { rows: [later], olms: [], crowds: [], ...more },
  });
  Object.assign(state.player, { x: 0, y: -300 });
  const lake = state.attacks.echoLake;
  lake.things = things.map((thing, index) => {
    const y = thing.y ?? 100;
    const base = { id: 500 + index, what: "rock" as const, x: 0, radius: 70, litTicks: null };
    return { ...base, paid: false, ...thing, y, prevY: y };
  });
  return { state, lake };
}

function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++)
    events.push(...step(state, NO_INPUT));
  return events;
}

/** A stone of Seven at this place. */
function shoot(state: GameState, { x, y }: Point): SimEvent[] {
  state.seeds.push({
    ...{ x, y: y - 10, prevX: x, prevY: y - 10, speedX: 0, speedY: 900, radius: 6, damage: 20 },
    ...{ id: state.nextId++, kind: "stone", hit: [], pierce: 0, finale: false },
  } as never);
  return step(state, NO_INPUT);
}

function enemyAt(state: GameState, x: number, y: number): number {
  const id = state.nextId++;
  state.enemies.push({
    ...{ id, kind: "ant", x, y, prevX: x, prevY: y, hitPoints: 30, state: "floating" },
    ...{
      flash: 0,
      burn: 0,
      slot: 0,
      column: 0,
      row: 0,
      burning: 0,
      ticks: 0,
      speedX: 0,
      speedY: 0,
    },
  } as never);
  return id;
}

const types = (events: readonly SimEvent[]) => events.map(({ type }) => type);

describe("the echo on the dark lake", () => {
  it("does nothing in other levels", () => {
    const state = createState(1);
    expect(caveHurts(state)).toBe(false);
    expect(echoLakePart(state)).toBe(0);
    expect(echoLakeHint(state)).toBeNull();
    expect(isEchoLakeOn(state)).toBe(false);
    expect(fightEchoLake(state, { x: 0, y: 0 }, 900)).toBeUndefined();
  });

  it("leaves room for Seven between the rocks of each row", () => {
    for (const { things } of ECHO_ROWS) {
      const rocks = things
        .filter(({ what }) => what === "rock")
        .toSorted((one, other) => one.x - other.x);
      rocks.slice(1).forEach((rock, index) => {
        const last = rocks[index]!;
        expect(rock.x - rock.radius - (last.x + last.radius)).toBeGreaterThan(110);
      });
    }
  });

  it("gets dark at the start, and the way comes toward Seven", () => {
    const { state, lake } = level([], { rows: [{ at: 0.1, things: ECHO_ROWS[1]!.things }] });
    expect(darknessOf(lake)).toBe(0);
    expect(echoLakeHint(state)).toBe("echoLake");
    run(state, ECHO_LAKE.dusk);
    expect(darknessOf(lake)).toBe(1);
    expect(lake.things).toHaveLength(3);
    expect(caveGroundOf(state)!.travelled).toBeGreaterThan(200);
    const [first] = lake.things;
    const { y } = first!;
    run(state, 1);
    expect(first!.y).toBeCloseTo(y - ECHO_LAKE.speed, 0);
  });

  it("a stone on a rock makes a ring of light that runs outward and fades", () => {
    const { state, lake } = level([{ x: 0, y: 100 }]);
    expect(types(shoot(state, { x: 0, y: 40 }))).toContain("darklake-rock");
    expect(state.seeds).toHaveLength(0);
    const [ring] = lake.rings;
    // A second stone a moment later makes no ring of its own.
    expect(types(shoot(state, { x: 30, y: 40 }))).not.toContain("darklake-rock");
    run(state, 0.2);
    expect(ringRadius(ring!)).toBeGreaterThan(150);
    expect(ringLight(ring!)).toBeGreaterThan(0.5);
    run(state, 2);
    expect(lake.rings).toHaveLength(0);
  });

  it("a hit on an enemy makes a ring too", () => {
    const { state, lake } = level();
    enemyAt(state, 0, 100);
    shoot(state, { x: 0, y: 90 });
    run(state, 0.05);
    expect(lake.rings.length).toBeGreaterThan(0);
    // There are never too many rings.
    for (let index = 0; index < 20; index++) {
      enemyAt(state, -600 + index * 60, 200);
      shoot(state, { x: -600 + index * 60, y: 190 });
    }
    expect(lake.rings.length).toBeLessThanOrEqual(ECHO_LAKE.ring.most);
  });

  it("a crystal keeps the light, pays one time, and lights the next one", () => {
    const { state, lake } = level([
      { what: "crystal", radius: 42, x: 0, y: 100 },
      { what: "crystal", radius: 42, x: 250, y: 100 },
      { what: "crystal", radius: 42, x: -700, y: 100 },
    ]);
    expect(types(shoot(state, { x: 0, y: 80 }))).toContain("darklake-crystal");
    const events = run(state, 0.5);
    // The ring reaches the near one, not the one far away.
    expect(events).toContainEqual(expect.objectContaining({ type: "darklake-crystal", count: 2 }));
    expect(lake.lit).toBe(2);
    expect(crystalLight(lake.things[0]!)).toBe(1);
    expect(crystalLight(lake.things[2]!)).toBe(0);
    run(state, ECHO_LAKE.crystal.seconds - 3.5);
    lake.things[0]!.litTicks = ECHO_LAKE.crystal.seconds * TICKS_PER_SECOND;
    expect(crystalLight(lake.things[0]!)).toBe(0);
    // Again it shines, but it pays no more.
    expect(types(shoot(state, lake.things[0]!))).not.toContain("darklake-crystal");
    expect(lake.lit).toBe(2);
    expect(lake.things[0]!.litTicks).toBeLessThan(5);
  });

  it("pays for enough crystals", () => {
    const { state, lake } = level([{ what: "crystal", radius: 42 }]);
    lake.lit = ECHO_LAKE.goal - 1;
    lake.clock = 30 * TICKS_PER_SECOND;
    expect(types(shoot(state, { x: 0, y: 80 }))).toContain("darklake-goal");
    expect(echoLakeHint(state)).toBe("echoGoal");
  });

  it("a rock hurts Seven, a crystal does not", () => {
    const crystal = level([{ what: "crystal", radius: 42, y: -300 }]);
    expect(types(run(crystal.state, 0.1))).not.toContain("player-hit");
    const rock = level([{ y: -300 }]);
    expect(types(run(rock.state, 0.1))).toContain("player-hit");
    expect(touchesCaveThing(rock.state, { x: 0, y: -300 }, 5)).toBe(true);
  });

  it("the olm warns with waves, hurts Seven on its line, and eats the enemies there", () => {
    const { state, lake } = level([], { olms: [{ at: 0, from: -1 }] });
    lake.clock = 20 * TICKS_PER_SECOND;
    const eaten = enemyAt(state, 300, -300);
    const free = enemyAt(state, 300, 100);
    const warned = run(state, ECHO_LAKE.olm.warn - 0.1);
    expect(types(warned)).toContain("darklake-ripples");
    expect(types(warned)).not.toContain("player-hit");
    expect(echoLakeHint(state)).toBe("echoOlm");
    const events = run(state, 3);
    expect(types(events)).toEqual(
      expect.arrayContaining(["darklake-olm", "player-hit", "darklake-eats"]),
    );
    expect(state.enemies.map(({ id }) => id)).toEqual([free]);
    expect(eaten).not.toBe(free);
    expect(lake.olms).toHaveLength(0);
  });

  it("an olm with its own height leaves Seven alone", () => {
    const { state } = level([], { olms: [{ at: 0, from: 1, height: 250 }] });
    enemyAt(state, 0, 250);
    const events = run(state, 5);
    expect(types(events)).toContain("darklake-eats");
    expect(types(events)).not.toContain("player-hit");
  });

  it("gets light at the end, and the level is won", () => {
    const { state, lake } = level([], { rows: [] });
    lake.clock = 9 * TICKS_PER_SECOND;
    expect(echoLakeHint(state)).toBe("echoCrystals");
    expect(echoLakePart(state)).toBeLessThan(1);
    expect(types(run(state, 0.1))).toContain("darklake-ends");
    expect(echoLakeHint(state)).toBe("echoEnds");
    expect(echoLakePart(state)).toBe(1);
    run(state, ECHO_LAKE.dawn);
    expect(darknessOf(lake)).toBe(0);
    run(state, 10);
    expect(state.over).toBe("won");
    expect(isEchoLakeOn(state)).toBe(false);
  });

  it("has no hint after the first ones", () => {
    const { state, lake } = level();
    lake.clock = 30 * TICKS_PER_SECOND;
    expect(echoLakeHint(state)).toBeNull();
  });

  it("the bot flies around a rock, to a crystal, and off the line of the olm", () => {
    const want = { x: 0, y: -140 };
    const { state, lake } = level([
      { x: 0, y: -100, radius: 90 },
      { what: "crystal", radius: 42, x: 400, y: 200 },
    ]);
    const { x } = fightEchoLake(state, want, 900)!;
    expect(x).toBeGreaterThan(200);
    lake.olms.push({ id: 1, from: 1, y: -230, ticks: -50, struck: [] });
    expect(Math.abs(fightEchoLake(state, want, 900)!.y + 230)).toBeGreaterThan(100);
    lake.things = [];
    lake.olms = [];
    enemyAt(state, -500, 100);
    expect(fightEchoLake(state, want, 900)!.x).toBeLessThan(-300);
    state.enemies = [];
    expect(fightEchoLake(state, { x: 300, y: 0 }, 900)!.x).toBeCloseTo(300, -2);
    const drop = { x: 0, y: 100, speedX: 0, speedY: -100, radius: 10 } as never;
    expect(isDropAt([drop], { x: 0, y: 0 }, 1)).toBe(true);
    expect(isDropAt([drop], { x: 0, y: 0 }, 5)).toBe(false);
  });
});
