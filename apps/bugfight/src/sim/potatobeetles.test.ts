import { describe, expect, test } from "vitest";
import { POTATO_BEETLE } from "../content/pests.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import {
  heightOfTomato,
  hitTomato,
  markOfTomato,
  ripenessOf,
  sizeOfTomato,
  smashZones,
  teamsOfGroup,
  tomatoHurts,
} from "./potatobeetles.ts";
import { createState, type GameState, type PotatoBeetle } from "./state.ts";
import type { Tomato } from "./state-pests.ts";
import { NO_INPUT } from "./input.ts";
import { step } from "./step.ts";
import { runFor, runUntil } from "./testing.ts";

const { juice, smash, team } = POTATO_BEETLE;

const beetlesOf = (state: GameState): PotatoBeetle[] =>
  state.enemies.filter((enemy): enemy is PotatoBeetle => enemy.kind === "potatobeetle");
const tomatoOf = (state: GameState): Tomato | undefined => state.attacks.potatobeetle.tomatoes[0];
const typesOf = (events: SimEvent[]) => events.map(({ type }) => type);

/** A wave of potato beetles with a Seven that nothing hurts. */
function game(count = 3): GameState {
  const state = createState(1, { potatobeetles: { count, top: 350 } });
  state.player.immortal = true;
  return state;
}
/** The game at the moment when the tomato of the first team gets this state. */
function gameAt(now: Tomato["state"], count = 3): { state: GameState; tomato: Tomato } {
  const state = game(count);
  runUntil(state, () => tomatoOf(state)?.state === now, 14);
  return { state, tomato: tomatoOf(state)! };
}
/** A shot of Seven at the tomato. */
function shoot(state: GameState, tomato: Tomato, damage = 1e4): SimEvent[] {
  const events: SimEvent[] = [];
  expect(hitTomato(state, { x: tomato.x, y: tomato.y, radius: 5, damage }, events)).toBe(true);
  return events;
}

describe("the teams", () => {
  test("three beetles are a team, and the teams come one after the other", () => {
    expect(teamsOfGroup({ count: 9, top: 350 })).toBe(3);
    expect(teamsOfGroup({ count: 7, top: 350 })).toBe(3);
    expect(teamsOfGroup({ count: 1, top: 350 })).toBe(1);
    const state = game(9);
    expect(beetlesOf(state).every((beetle) => beetle.state === "waiting")).toBe(true);
    runFor(state, 0.6);
    expect(beetlesOf(state).filter(({ state: now }) => now === "entering")).toHaveLength(3);
    runFor(state, team.entrySeconds + 2 * team.entryGapSeconds);
    expect(
      beetlesOf(state).every(({ state: now }) => now !== "entering" && now !== "waiting"),
    ).toBe(true);
    expect(beetlesOf(state).every(({ y }) => y < 400 && y > 0)).toBe(true);
  });
});

describe("the rally", () => {
  test("a beetle holds a small green tomato, and passes it on until it is red", () => {
    const { state, tomato } = gameAt("held");
    expect(sizeOfTomato(tomato)).toBeLessThan(0.5);
    expect(ripenessOf(tomato)).toBe(0);
    expect(heightOfTomato(tomato)).toBe(0);
    expect(markOfTomato(tomato)).toBeNull();
    const first = tomato.to;
    runUntil(state, () => tomato.state === "passed", 2);
    expect(sizeOfTomato(tomato)).toBe(1);
    expect(tomato.to).not.toBe(first);
    runFor(state, POTATO_BEETLE.tomato.passSeconds / 2);
    expect(heightOfTomato(tomato)).toBeGreaterThan(0.4);
    const events = runUntil(state, () => tomato.state === "set", 6);
    expect(typesOf(events)).toContain("tomato-touch");
    expect(typesOf(events)).toContain("tomato-windup");
    expect(ripenessOf(tomato)).toBe(1);
    expect(beetlesOf(state).find(({ id }) => id === tomato.to)?.state).toBe("winding");
  });

  test("a beetle that is alone plays to itself, and still smashes", () => {
    const { state } = gameAt("held");
    state.enemies = state.enemies.filter(({ id }) => id === tomatoOf(state)!.to);
    const events = runUntil(state, () => tomatoOf(state)?.state === "smashed", 8);
    expect(typesOf(events)).toContain("tomato-smash");
  });

  test("another beetle takes the tomato when its receiver is gone, also the smash", () => {
    const pass = gameAt("passed");
    const gone = pass.tomato.to;
    pass.state.enemies = pass.state.enemies.filter(({ id }) => id !== gone);
    runFor(pass.state, 0.02);
    expect(pass.tomato.to).not.toBe(gone);
    const set = gameAt("set");
    set.state.enemies = set.state.enemies.filter(({ id }) => id !== set.tomato.to);
    runFor(set.state, 0.02);
    const spiker = beetlesOf(set.state).find(({ id }) => id === set.tomato.to);
    expect(spiker?.state).toBe("winding");
  });
});

describe("the smash", () => {
  test("its mark follows Seven, then it stands still, and the tomato bursts there into a ring of drops", () => {
    const { state, tomato } = gameAt("set");
    state.player.x = 200;
    runFor(state, 0.1);
    expect(markOfTomato(tomato)).toMatchObject({ x: 200 });
    runFor(state, POTATO_BEETLE.tomato.setSeconds * smash.lockAt);
    const { x } = markOfTomato(tomato)!;
    state.player.x = -300;
    const flight = runUntil(state, () => tomato.state === "smashed", 1);
    expect(typesOf(flight)).toContain("tomato-smash");
    expect(markOfTomato(tomato)).toMatchObject({ x, part: 1 });
    expect(smashZones(state).length).toBeGreaterThan(2);
    state.drops = [];
    const events = runUntil(state, () => tomatoOf(state) !== tomato, 2);
    expect(events).toContainEqual(expect.objectContaining({ type: "tomato-burst", team: false }));
    expect(state.drops).toHaveLength(smash.splash.drops);
    expect(state.attacks.potatobeetle.stains).toHaveLength(1);
    runFor(state, POTATO_BEETLE.stainSeconds + 0.1);
    expect(state.attacks.potatobeetle.stains.length).toBeLessThan(2);
  });

  test("the tomato hurts a Seven that stays, and it throws no drops then", () => {
    const { state } = gameAt("smashed");
    state.player.immortal = false;
    state.drops = [];
    const events = runUntil(state, () => state.attacks.potatobeetle.stains.length > 0, 2);
    expect(typesOf(events)).toContain("player-hit");
    expect(state.drops).toHaveLength(0);
    expect(tomatoHurts(state)).toBe(false);
  });

  test("the tomato hurts a Seven that flies into it, and then it bursts", () => {
    const { state, tomato } = gameAt("smashed");
    state.player.immortal = false;
    state.player.x = tomato.x;
    state.player.y = tomato.y;
    expect(typesOf(step(state, NO_INPUT))).toContain("player-hit");
    expect(typesOf(step(state, NO_INPUT))).toContain("tomato-burst");
  });

  test("the teams smash one after the other", () => {
    const state = game(9);
    const times: number[] = [];
    for (let tick = 0; tick < 12 * 120; tick++)
      if (typesOf(runFor(state, 1 / 120)).includes("tomato-windup")) times.push(state.tick / 120);
    expect(times.length).toBeGreaterThan(3);
    for (const [index, time] of times.slice(1).entries())
      expect(time - times[index]!).toBeGreaterThan(smash.everySeconds - 0.05);
  });
});

describe("a shot at a tomato", () => {
  test("bursts it over the team: it hurts all beetles near it and dazes them", () => {
    const { state, tomato } = gameAt("passed");
    runFor(state, 0.3);
    const before = beetlesOf(state).map(({ hitPoints }) => hitPoints);
    expect(typesOf(shoot(state, tomato))).toEqual(["tomato-hit"]);
    const events = runFor(state, 0.02);
    expect(events).toContainEqual(expect.objectContaining({ type: "tomato-burst", team: true }));
    const dazed = beetlesOf(state).filter(({ state: now }) => now === "dazed");
    expect(dazed.length).toBeGreaterThan(1);
    expect(Math.min(...beetlesOf(state).map(({ hitPoints }) => hitPoints))).toBe(
      before[0]! - juice.damage,
    );
    // A dazed team does not play. After that, it starts again.
    runFor(state, juice.dazeSeconds - 0.3);
    expect(beetlesOf(state).some(({ state: now }) => now === "dazed")).toBe(true);
    runUntil(state, () => tomatoOf(state)?.state === "held", 3);
  });

  test("a weak shot only takes a part of its strength, and a shot beside it goes on", () => {
    const { state, tomato } = gameAt("passed");
    shoot(state, tomato, 10);
    runFor(state, 0.02);
    expect(tomatoOf(state)).toBe(tomato);
    const beside = { x: tomato.x + 90, y: tomato.y, radius: 5, damage: 10 };
    expect(hitTomato(state, beside, [])).toBe(false);
  });

  test("throws a smash back: it bursts on the team and hurts much more", () => {
    const { state, tomato } = gameAt("smashed");
    shoot(state, tomato);
    const events = runUntil(state, () => tomatoOf(state) !== tomato, 2);
    expect(typesOf(events)).toContain("tomato-return");
    expect(events).toContainEqual(expect.objectContaining({ type: "tomato-burst", team: true }));
    expect(typesOf(events)).toContain("enemy-died");
  });

  test("a tomato without a team bursts", () => {
    const { state, tomato } = gameAt("passed");
    const events: SimEvent[] = [];
    // Another enemy keeps the game going.
    const [keeper] = beetlesOf(state);
    for (const beetle of beetlesOf(state)) hurt(state, beetle, 1e9, events);
    state.enemies = [{ ...keeper!, team: 5, hitPoints: 100 }];
    const more = runFor(state, 0.05);
    expect(typesOf(more)).toContain("tomato-burst");
    expect(state.attacks.potatobeetle.tomatoes).not.toContain(tomato);
  });
});
