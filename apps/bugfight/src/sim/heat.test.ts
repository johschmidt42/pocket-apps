import { describe, expect, test } from "vitest";
import { HEAT, type HeatGroup } from "../content/heat.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import type { RoofDrop } from "./greenhouse-hazards-state.ts";
import {
  heatHint,
  heatHurts,
  heatPart,
  heatPartOfLevel,
  heatPlay,
  isHeatOn,
  isNoon,
  middayHeatOf,
  roofDropHits,
  scorchPart,
  spotOf,
  spotRadius,
} from "./heat.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { createState, type GameState, type Seed } from "./state.ts";
import { step } from "./step.ts";

const EMPTY: HeatGroup = { drops: [], guests: [], noon: 60 };

function heatGame(group: Partial<HeatGroup> = {}): GameState {
  const state = createState(1, { heat: { ...EMPTY, ...group } });
  state.round.budget = 100;
  return state;
}
function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  const end = state.tick + Math.round(seconds * TICKS_PER_SECOND);
  while (state.tick < end && state.over === null) events.push(...step(state, NO_INPUT));
  return events;
}
const typesOf = (events: SimEvent[]) => events.map(({ type }) => type);
function heatOf(state: GameState) {
  const heat = middayHeatOf(state);
  if (heat === null) throw new Error("No heat.");
  return heat;
}
function firstDrop(state: GameState): RoofDrop {
  const [drop] = heatOf(state).drops;
  if (drop === undefined) throw new Error("No drop.");
  return drop;
}
/** A drop that burns now, with its spot at this place. It sticks to the glass. */
function burningAt(state: GameState, x: number, y: number): RoofDrop {
  const drop = firstDrop(state);
  const top = y + HEAT.lift;
  Object.assign(drop, { x, y: top, prevX: x, prevY: top, heat: 3, heatTicks: 0, stillTicks: 1e6 });
  return drop;
}
const oneAnt = (grains: number) => [
  { at: 0, wave: { ants: { ...FIRST_ANTS, columns: 1, rows: 1 } }, grains },
];
/** A plain stone at this place. */
const seedAt = (x: number, y: number, damage: number): Seed => ({
  ...{ x, y, prevX: x, prevY: y - 10, speedX: 0, speedY: 900, radius: 6, damage },
  ...{ kind: "stone", pierce: 0, hit: [], finale: false },
});

describe("the drops on the roof", () => {
  test("a drop forms, and its spot gets warm, hot and burning in steps, with a warning before it burns", () => {
    const state = heatGame({ drops: [{ at: 0, x: 0 }] });
    const formed = run(state, 0.1);
    expect(typesOf(formed)).toContain("roof-drop-forms");
    const drop = firstDrop(state);
    expect(spotRadius(drop)).toBe(0);
    expect(heatPart(state, drop)).toBeGreaterThan(0);
    run(state, HEAT.steps.form);
    expect(drop.heat).toBe(1);
    expect(spotRadius(drop)).toBe(HEAT.spot.warm);
    const hot = run(state, HEAT.steps.warm);
    expect(typesOf(hot)).toContain("spot-hot");
    expect(spotRadius(drop)).toBe(HEAT.spot.hot);
    const burns = run(state, HEAT.steps.hot);
    expect(typesOf(burns)).toContain("spot-burns");
    expect(spotRadius(drop)).toBe(HEAT.spot.burning);
  });

  test("slides down the glass, and its spot wanders with it until it leaves the field", () => {
    const state = heatGame({ drops: [{ at: 0, x: 100 }] });
    run(state, 0.1);
    const drop = firstDrop(state);
    const { y } = drop;
    run(state, 6);
    expect(drop.y).toBeLessThan(y - 100);
    expect(spotOf(drop).y).toBe(drop.y - HEAT.lift);
    run(state, 40);
    expect(heatOf(state).drops).toHaveLength(0);
  });

  test("at noon, a spot gets hot faster", () => {
    const state = heatGame({ drops: [{ at: 0, x: 0 }], noon: 0 });
    expect(isNoon(state)).toBe(true);
    run(state, (HEAT.steps.form + HEAT.steps.warm + HEAT.steps.hot) * HEAT.noonPart + 0.1);
    expect(firstDrop(state).heat).toBe(3);
  });

  test("a stone makes a drop burst: its spot goes out, and it gives its grain", () => {
    const state = heatGame({ drops: [{ at: 0, x: 0, y: 300 }] });
    run(state, 0.1);
    const drop = firstDrop(state);
    drop.stillTicks = 1e6;
    const events: SimEvent[] = [];
    // Two stones of 60 damage: the first one makes the drop wobble, the second one makes it burst.
    for (let shot = 0; shot < 2; shot++) {
      state.seeds = [seedAt(drop.x, drop.y, 60)];
      roofDropHits(state, events);
      expect(state.seeds).toHaveLength(0);
    }
    expect(typesOf(events)).toEqual(["roof-drop-hit", "roof-drop-burst"]);
    expect(heatOf(state).drops).toHaveLength(0);
    expect(state.dropped).toBe(HEAT.pollen.drop);
  });

  test("a special weapon and the beam make drops burst too", () => {
    const state = heatGame({ drops: [{ at: 0, x: 0, y: 300 }] });
    run(state, 0.1);
    const drop = firstDrop(state);
    state.specialBursts.push({ kind: "rocket", x: 0, y: 300, size: 1, power: 1 });
    const events: SimEvent[] = [];
    roofDropHits(state, events);
    expect(typesOf(events)).toContain("roof-drop-burst");
    expect(drop.hitPoints).toBe(0);
    const beamed = heatGame({ drops: [{ at: 0, x: 0, y: 300 }] });
    run(beamed, 0.1);
    beamed.beam = {
      ...{ x: 0, fromY: -300, toY: 450, halfWidth: 8, target: null, webCell: null },
      ...{ focus: 0, mirror: false, burnTicks: 0 },
    };
    for (let tick = 0; tick < TICKS_PER_SECOND; tick++) roofDropHits(beamed, events);
    expect(heatOf(beamed).drops).toHaveLength(0);
  });
});

describe("the burning spots", () => {
  test("set an enemy in them on fire, and its pollen flies to Seven: two times its share", () => {
    const state = heatGame({ drops: [{ at: 0, x: 0 }], guests: oneAnt(4) });
    // The ant flies to its place first.
    run(state, 4);
    const [ant] = state.enemies;
    if (ant === undefined) throw new Error("No ant.");
    ant.hitPoints = 1;
    const drop = burningAt(state, ant.x, ant.y);
    const events = run(state, 1);
    expect(typesOf(events)).toContain("sun-burns");
    expect(state.enemies.filter((enemy) => enemy.kind === "ant")).toHaveLength(0);
    expect(heatOf(state).sunKills).toBe(1);
    expect(state.dropped).toBe(8);
    expect(drop.heat).toBe(3);
  });

  test("an enemy that a stone kills pays only its share", () => {
    const state = heatGame({ drops: [{ at: 30, x: 0 }], guests: oneAnt(4) });
    run(state, 0.1);
    const [ant] = state.enemies;
    if (ant === undefined) throw new Error("No ant.");
    const events: SimEvent[] = [];
    hurt(state, ant, 1e9, events);
    heatPlay(state, events);
    expect(state.dropped).toBe(4);
  });

  test("burn Seven when he stays in one, and he cools when he leaves it", () => {
    const state = heatGame({ drops: [{ at: 0, x: 0 }] });
    run(state, 0.1);
    burningAt(state, state.player.x, state.player.y);
    const smokes = run(state, HEAT.scorch / 2);
    expect(typesOf(smokes)).toContain("seven-smokes");
    expect(scorchPart(heatOf(state))).toBeGreaterThan(0.3);
    const burns = run(state, HEAT.scorch / 2 + 0.05);
    expect(typesOf(burns)).toContain("player-hit");
    burningAt(state, 600, 0);
    run(state, 0.3);
    expect(scorchPart(heatOf(state))).toBe(0);
    expect(heatHurts(state)).toBe(false);
  });
});

describe("the level of the midday heat", () => {
  test("ends when the drops and the guests are gone: a cloud covers the sun, and the end gives its pollen", () => {
    const state = heatGame({ drops: [{ at: 0, x: 0, y: -100 }] });
    expect(heatHint(state)).toBe("heat");
    expect(lessonHint(state)).toBe("heat");
    expect(heatPartOfLevel(state)).toBe(0);
    const events = run(state, 12);
    expect(typesOf(events)).toContain("sun-covered");
    expect(state.dropped).toBe(HEAT.pollen.end);
    expect(heatPartOfLevel(state)).toBe(1);
    expect(heatHint(state)).toBe("sunCovered");
    run(state, HEAT.endSeconds + 4);
    expect(isHeatOn(state)).toBe(false);
  });

  test("shows the hint of the noon", () => {
    const state = heatGame({ drops: [{ at: 20, x: 0 }], noon: 8 });
    run(state, 7);
    expect(heatHint(state)).toBeNull();
    expect(heatPartOfLevel(state)).toBeGreaterThan(0.2);
    expect(isHeatOn(state)).toBe(true);
    run(state, 1.5);
    expect(heatHint(state)).toBe("noon");
  });

  test("does nothing in other levels", () => {
    const state = createState(1, {});
    heatPlay(state, []);
    roofDropHits(state, []);
    expect(middayHeatOf(state)).toBeNull();
    expect(isNoon(state)).toBe(false);
    expect(heatPartOfLevel(state)).toBe(0);
    expect(heatHint(state)).toBeNull();
    expect(heatHurts(state)).toBe(false);
    expect(isHeatOn(state)).toBe(false);
  });
});
