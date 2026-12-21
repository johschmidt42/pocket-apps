import { describe, expect, test } from "vitest";
import { HERDER, MEALYBUG } from "../content/mealybugs.ts";
import { WAVES } from "../content/waves.ts";
import { createEnemies } from "./enemies.ts";
import { simOf } from "./enemy-kinds.ts";
import { ABOVE_FIELD } from "./enemy-helpers.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { fallOf, herderLine, herderWings, waxLeft } from "./mealybugs.ts";
import { createState, type GameState, type Herder, type Mealybug } from "./state.ts";
import { step } from "./step.ts";
import { runFor, runUntil } from "./testing.ts";

const BLOCK = WAVES.mealybugs.mealybugs!;

const bugsOf = (state: GameState): Mealybug[] =>
  state.enemies.filter((enemy): enemy is Mealybug => enemy.kind === "mealybug");
const antsOf = (state: GameState): Herder[] =>
  state.enemies.filter((enemy): enemy is Herder => enemy.kind === "herder");
const antOf = (state: GameState, bug: Mealybug): Herder =>
  antsOf(state).find((ant) => ant.bugId === bug.id)!;

/** A game with the wave of mealybugs, all in their places. Nothing can hurt Seven. */
function inPlace(): GameState {
  const state = createState(1, WAVES.mealybugs);
  state.player.immortal = true;
  runUntil(state, () =>
    bugsOf(state).every((bug) => bug.state !== "waiting" && bug.state !== "entering"),
  );
  return state;
}

describe("the mealybugs", () => {
  test("come as a block, and an ant holds each bug from above", () => {
    const enemies = createEnemies(WAVES.mealybugs, 20);
    const bugs = enemies.filter((enemy): enemy is Mealybug => enemy.kind === "mealybug");
    const ants = enemies.filter((enemy): enemy is Herder => enemy.kind === "herder");
    expect(bugs).toHaveLength(BLOCK.columns * BLOCK.rows);
    expect(ants).toHaveLength(bugs.length);
    // Each ant knows its bug by its id, also with ids that do not start at 1.
    for (const ant of ants) {
      const bug = bugs.find((one) => one.id === ant.bugId);
      expect(bug).toBeDefined();
      expect(ant.y).toBe(bug!.y + HERDER.above);
    }

    const state = inPlace();
    for (const bug of bugsOf(state)) {
      const ant = antOf(state, bug);
      expect(ant.state).toBe("carrying");
      expect(ant.x).toBeCloseTo(bug.x, 5);
      expect(ant.y).toBeCloseTo(bug.y + HERDER.above, 5);
      // Its wings stick out at both sides of the wool: a weapon finds them there.
      expect(herderWings(ant)).toHaveLength(2);
      expect(herderLine(ant)).toBeNull();
    }
  });

  test("the wax takes the first hits: the body loses only a part, and the hit that takes the last wax goes through", () => {
    const state = inPlace();
    const bug = bugsOf(state)[0]!;
    const events: Parameters<typeof hurt>[3] = [];
    // The body is not hurt as by a full hit.
    expect(hurt(state, bug, 100, events)).toBe(false);
    expect(bug.wax).toBe(MEALYBUG.wax - 100);
    expect(bug.hitPoints).toBeCloseTo(MEALYBUG.hitPoints - 100 * MEALYBUG.through, 5);
    expect(events).toContainEqual({
      type: "mealybug-wax",
      x: bug.x,
      y: bug.y,
      left: waxLeft(bug),
      burnt: false,
    });
    expect(events).toContainEqual({ type: "enemy-hit", id: bug.id, kind: "mealybug" });

    // No hit kills it while it has wax.
    const tiny = bugsOf(state)[1]!;
    tiny.hitPoints = 2;
    hurt(state, tiny, MEALYBUG.wax - 1, []);
    expect(tiny.hitPoints).toBe(1);

    // The hit that takes the last wax does all its damage to the body.
    const before = bug.hitPoints;
    hurt(state, bug, MEALYBUG.wax, []);
    expect(bug.wax).toBe(0);
    expect(bug.hitPoints).toBeCloseTo(before - MEALYBUG.wax, 5);
    // A bare bug takes the full damage.
    hurt(state, bug, 10, []);
    expect(bug.hitPoints).toBeCloseTo(before - MEALYBUG.wax - 10, 5);
  });

  test("the chili burns all the wax off at once", () => {
    const state = inPlace();
    const [bug, other] = bugsOf(state);
    state.burns.push({ id: bug!.id, damage: 30, stone: 10, ticks: 120, pulseTicks: 30 });
    const events: Parameters<typeof hurt>[3] = [];
    hurt(state, bug!, 20, events);
    expect(bug!.wax).toBe(0);
    expect(events).toContainEqual({
      type: "mealybug-wax",
      x: bug!.x,
      y: bug!.y,
      left: 0,
      burnt: true,
    });
    expect(bug!.hitPoints).toBeCloseTo(MEALYBUG.hitPoints - 20, 5);

    // A fire that jumped to a bug burns its wax at its next move, also without a hit.
    state.burns.push({ id: other!.id, damage: 30, stone: 10, ticks: 120, pulseTicks: 30 });
    const later = runFor(state, 1 / TICKS_PER_SECOND);
    expect(other!.wax).toBe(0);
    expect(later.filter((event) => event.type === "mealybug-wax" && event.burnt)).not.toHaveLength(
      0,
    );
  });

  test("when its ant dies, the bug falls slowly to the floor: out of the fight, it gives its pollen there and goes", () => {
    const state = inPlace();
    const bug = bugsOf(state)[0]!;
    const ant = antOf(state, bug);
    const from = { x: bug.x, y: bug.y };
    hurt(state, ant, HERDER.hitPoints * 10, []);
    expect(bug.state).toBe("falling");

    const first = step(state, NO_INPUT);
    expect(first.some((event) => event.type === "mealybug-fall")).toBe(true);
    const sim = simOf("mealybug");
    expect(sim.hidden?.(bug)).toBe(true);
    expect(sim.harmless?.(bug)).toBe(true);
    expect(sim.botIgnores?.(bug)).toBe(true);
    // Nothing hurts it now.
    const hitPoints = bug.hitPoints;
    expect(state.enemies.includes(bug)).toBe(true);

    // Each dead enemy of this game drops pollen.
    state.round.pollen = 100;
    const loot = state.loot.length;
    const events = runUntil(state, () => !state.enemies.includes(bug), MEALYBUG.fall.seconds + 0.2);
    expect(events.some((event) => event.type === "mealybug-land")).toBe(true);
    // It did not die by a weapon: it landed, and its pollen lies there.
    expect(events.some((event) => event.type === "enemy-died" && event.id === bug.id)).toBe(false);
    expect(state.loot.length).toBeGreaterThan(loot);
    expect(bug.y).toBeCloseTo(from.y - MEALYBUG.fall.sink, 0);
    expect(fallOf(bug)).toBe(1);
    expect(hitPoints).toBeGreaterThan(0);
  });

  test("an ant without its bug rages, dives at Seven, comes back from the top edge and then spits from its place", () => {
    const state = inPlace();
    const bug = bugsOf(state)[0]!;
    const ant = antOf(state, bug);
    state.player.x = 250;
    hurt(state, bug, 1e6, []);
    step(state, NO_INPUT);
    expect(ant.state).toBe("rage");
    expect(herderWings(ant)).toEqual([]);

    const events = runUntil(state, () => ant.state === "diving", HERDER.rageSeconds + 0.1);
    expect(events).toContainEqual({ type: "enemy-dive", id: ant.id });
    expect(Math.sign(ant.aimX)).toBe(Math.sign(state.player.x - ant.x));
    expect(herderLine(ant)).toBe(ant);

    runUntil(state, () => ant.state === "returning", 3);
    expect(ant.y).toBe(ABOVE_FIELD);
    runUntil(state, () => ant.state === "free", HERDER.returnSeconds + 0.1);
    expect(Math.abs(ant.y)).toBeLessThan(FIELD.height / 2);
    // From its place, it spits now and then, or it dives again.
    runUntil(state, () => ant.state === "spitting" || ant.state === "rage", 30);
  });

  test("now and then a bug lifts its back end and flicks a drop of honeydew at Seven on a curve", () => {
    const state = inPlace();
    state.player.x = 120;
    runUntil(state, () => bugsOf(state).every((one) => one.state === "formation"), 6);
    state.attacks.mealybug.ticks = 1;
    const events = step(state, NO_INPUT);
    expect(events.some((event) => event.type === "mealybug-warn")).toBe(true);
    const bug = bugsOf(state).find((one) => one.state === "flicking")!;
    state.drops.length = 0;
    runUntil(state, () => state.drops.length > 0, MEALYBUG.honeydew.warnSeconds + 0.1);
    const drop = state.drops[0]!;
    expect(drop.bend?.ticks).toBeGreaterThan(0);
    // It leaves to one side of the line to Seven, and its curve brings it back to his place.
    const target = { x: state.player.x, y: state.player.y };
    let nearest = Infinity;
    for (let tick = 0; tick < 4 * TICKS_PER_SECOND && state.drops.includes(drop); tick++) {
      nearest = Math.min(nearest, Math.hypot(drop.x - target.x, drop.y - target.y));
      step(state, NO_INPUT);
    }
    expect(nearest).toBeLessThan(25);
    // After the flick, the bug is back in its block.
    expect(bug.state).toBe("formation");
  });

  test("with few bugs left, the drops come faster", () => {
    const state = inPlace();
    state.player.immortal = false;
    for (const bug of bugsOf(state).slice(MEALYBUG.honeydew.fewBugs)) hurt(state, bug, 1e6, []);
    const events = runFor(state, 6);
    const flicks = events.filter((event) => event.type === "mealybug-flick").length;
    expect(flicks).toBeGreaterThanOrEqual(
      Math.floor((6 - MEALYBUG.honeydew.everySeconds) / MEALYBUG.honeydew.everySeconds),
    );
  });
});
