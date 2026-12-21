import { describe, expect, test } from "vitest";
import { FUNGUS_GNAT } from "../content/pests.ts";
import { WAVES } from "../content/waves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { simOf } from "./enemy-kinds.ts";
import { FIELD } from "./field.ts";
import { columnsOf, isInSoil, lineOfGnat, placeOfGnat, SOIL_Y, warningOf } from "./fungusgnats.ts";
import { createState, type Fungusgnat, type GameState } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const { column: COLUMN, dive } = FUNGUS_GNAT;

const gnatsOf = (state: GameState): Fungusgnat[] =>
  state.enemies.filter((enemy): enemy is Fungusgnat => enemy.kind === "fungusgnat");
const count = (state: GameState, name: Fungusgnat["state"]) =>
  gnatsOf(state).filter((gnat) => gnat.state === name).length;

/** A wave of fungus gnats with a Seven that nothing hurts. */
function game(many = 10): GameState {
  const state = createState(1, { fungusgnats: { count: many, top: 330 } });
  state.player.immortal = true;
  return state;
}

describe("the columns out of the soil", () => {
  test("all gnats wait in the soil at the start: nothing reaches them, and they do not hurt", () => {
    const state = game();
    expect(gnatsOf(state)).toHaveLength(10);
    for (const gnat of gnatsOf(state)) {
      expect(gnat.y).toBe(SOIL_Y);
      expect(isInSoil(gnat)).toBe(true);
      expect(simOf("fungusgnat").hidden?.(gnat)).toBe(true);
      expect(simOf("fungusgnat").harmless?.(gnat)).toBe(true);
      expect(lineOfGnat(gnat)).toBeNull();
    }
    expect(SOIL_Y).toBeLessThan(-FIELD.height / 2);
  });

  test("crumbs of soil jump at the bottom edge before a column rises, near Seven", () => {
    const state = game();
    const events = runUntil(state, () => count(state, "rising") > 0, 3);
    const crumbs = events.filter((event) => event.type === "gnat-crumbs");
    expect(events.some((event) => event.type === "gnat-column")).toBe(true);
    expect(crumbs.length).toBeGreaterThan(3);
    const [column] = columnsOf(state);
    expect(column).toBeDefined();
    expect(Math.abs(column!.x - state.player.x)).toBeLessThanOrEqual(COLUMN.aside);
    expect(crumbs.every((event) => event.x === column!.x)).toBe(true);
    expect(warningOf(column!)).toBeCloseTo(1, 1);
    expect(count(state, "warning")).toBe(COLUMN.size - 1);
  });

  test("the gnats of a column rise one after the other, past Seven, and turn to their places at the top", () => {
    const state = game();
    runUntil(state, () => count(state, "rising") === COLUMN.size, 4);
    const rising = gnatsOf(state).filter((gnat) => gnat.state === "rising");
    const heights = rising.map(({ y }) => y).toSorted((one, other) => other - one);
    // One after the other: each one lower than the one before.
    expect(new Set(heights).size).toBe(COLUMN.size);
    expect(lineOfGnat(rising[0]!)).toMatchObject({ aimX: 0, aimY: 1 });
    expect(simOf("fungusgnat").botIgnores!(rising[0]!)).toBe(true);
    const first = rising[0]!;
    runUntil(state, () => first.state === "hovering", 5);
    expect(simOf("fungusgnat").botIgnores!(first)).toBe(false);
    const place = placeOfGnat({ count: 10, top: 330 }, first.slot);
    expect(Math.hypot(first.x - place.x, first.y - place.y)).toBeLessThan(40);
  });

  test("a column that finds no gnat in the soil waits", () => {
    const state = game(1);
    runUntil(state, () => count(state, "rising") === 1, 3);
    const before = columnsOf(state).length;
    runFor(state, COLUMN.everySeconds + 0.1);
    expect(columnsOf(state).length).toBeLessThanOrEqual(before);
  });
});

describe("the dives", () => {
  test("a gnat at its place quivers, then dives down at Seven, and goes into the soil again", () => {
    const state = game();
    runUntil(state, () => count(state, "quivering") > 0, 8);
    const gnat = gnatsOf(state).find((one) => one.state === "quivering")!;
    expect(lineOfGnat(gnat)).not.toBeNull();
    const events = runUntil(state, () => gnat.state === "diving", 1);
    expect(events.some((event) => event.type === "gnat-dive")).toBe(true);
    expect(gnat.aimY).toBeLessThanOrEqual(-0.55 + 1e-9);
    expect(simOf("fungusgnat").botIgnores!(gnat)).toBe(true);
    runUntil(state, () => gnat.state === "waiting", 3);
    expect(gnat.y).toBe(SOIL_Y);
    // A later column brings it up again.
    runUntil(state, () => gnat.state === "rising", 20);
  });

  test("a dive never goes up, also when Seven is over the gnats", () => {
    const state = game();
    runUntil(state, () => count(state, "hovering") >= 4, 8);
    const busy = new Set(
      gnatsOf(state)
        .filter((one) => !isInSoil(one) && one.state !== "hovering")
        .map(({ id }) => id),
    );
    state.player.y = 420;
    const fresh = () => gnatsOf(state).find((one) => one.state === "diving" && !busy.has(one.id));
    runUntil(state, () => fresh() !== undefined, 6);
    expect(fresh()!.aimY).toBeCloseTo(-0.55);
  });

  test("a dive that goes out at a side ends in the soil there, in the field", () => {
    const state = game();
    runUntil(state, () => count(state, "diving") > 0, 8);
    const gnat = gnatsOf(state).find((one) => one.state === "diving")!;
    gnat.x = FIELD.width / 2 + 25;
    gnat.aimX = 1;
    gnat.aimY = -0.55;
    runFor(state, 0.1);
    expect(gnat.state).toBe("waiting");
    expect(Math.abs(gnat.x)).toBeLessThanOrEqual(FIELD.width / 2 - COLUMN.edge);
  });

  test("the last gnats dive more often", () => {
    const state = game(3);
    runUntil(state, () => count(state, "quivering") > 0, 10);
    expect(state.attacks.fungusgnat.diveTicks).toBe(ticksOf(dive.fewSeconds));
  });

  test("the gnats at their places spit small drops at Seven", () => {
    const state = game();
    runUntil(state, () => state.drops.length > 0, 10);
    const [drop] = state.drops;
    expect(drop!.radius).toBe(FUNGUS_GNAT.spit.radius);
    expect(Math.hypot(drop!.speedX, drop!.speedY)).toBeCloseTo(FUNGUS_GNAT.spit.speed);
  });
});

describe("the places at the top", () => {
  test("rows across the field, each second row shifted, never at the edge", () => {
    const group = WAVES.fungusgnats.fungusgnats!;
    const first = placeOfGnat(group, 0);
    const lowest = placeOfGnat(group, group.count - 1);
    expect(first.y).toBe(group.top);
    expect(lowest.y).toBe(group.top - (FUNGUS_GNAT.rows - 1) * FUNGUS_GNAT.rowGap);
    const many = { count: 90, top: 330 };
    for (let slot = 0; slot < many.count; slot++)
      expect(Math.abs(placeOfGnat(many, slot).x)).toBeLessThanOrEqual(
        FIELD.width / 2 - COLUMN.edge,
      );
    expect(placeOfGnat({ count: 1, top: 200 }, 0).y).toBe(200);
  });
});
