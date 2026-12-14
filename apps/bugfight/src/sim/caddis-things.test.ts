import { describe, expect, test } from "vitest";
import { CADDIS as BOSS, CADDIS_NET as NET, CADDIS_THING as THING } from "../content/caddis.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { caddisOf, fitPiece, lookOfPlace, PIECES, setHouse } from "./caddis-house.ts";
import { netsOf, spinNet, stopAtNets } from "./caddis-nets.ts";
import {
  bringThing,
  flickMarble,
  isThingHarmless,
  laySticks,
  loopPlace,
  reelIn,
  thingRadius,
  throwDisc,
  throwStone,
} from "./caddis-things.ts";
import { marbleWay, skipWay } from "./caddis-ways.ts";
import { FIELD } from "./field.ts";
import { hurt } from "./hits.ts";
import { createState, type CaddisThing } from "./state.ts";
import { runUntil } from "./testing.ts";

/** The fight: the boss crawls and does not attack. */
function fight() {
  const state = createState(1, BOSS_WAVES.caddis, { again: true });
  state.player.immortal = true;
  Object.assign(state.player, { x: 0, y: -380 });
  const boss = caddisOf(state)!;
  for (let index = 0; index < PIECES; index++) fitPiece(boss, index, lookOfPlace(index, false), 1);
  Object.assign(boss, { state: "crawling", out: 1, attackTicks: 1e6 });
  setHouse(boss, { x: 0, y: 190 });
  const things = () =>
    state.enemies.filter((enemy): enemy is CaddisThing => enemy.kind === "caddisthing");
  return { state, boss, things };
}

describe("the things of the Master Builder", () => {
  test("a stone lands with a ring at each hop and hurts only there, then it is gone", () => {
    const { state, things } = fight();
    const way = skipWay({ x: 0, y: 200 }, { x: 0, y: -100 });
    throwStone(state, { x: 0, y: 200 }, way);
    const harmless = new Set<boolean>();
    const events = runUntil(state, () => {
      for (const thing of things()) harmless.add(isThingHarmless(thing));
      return things().length === 0;
    });
    expect(events.filter(({ type }) => type === "caddis-skip")).toHaveLength(way.length);
    expect(harmless).toEqual(new Set([true, false]));
  });

  test("a button comes back to the head and closes a hole", () => {
    const { state, boss, things } = fight();
    throwDisc(state, "button", { x: boss.x, y: boss.y }, { x: 0, y: -200 }, 1);
    const [button] = things();
    expect(thingRadius(button!)).toBe(THING.button.radius);
    expect(Math.hypot(loopPlace(button!, boss, 9999).x - boss.x)).toBeLessThan(1);
    Object.assign(boss.pieces[7]!, { look: null });
    runUntil(state, () => things().length === 0);
    expect(boss.pieces[7]!.look).toBe("button");
    // Without a house, it gets nothing.
    throwDisc(state, "cap", { x: boss.x, y: boss.y }, { x: 0, y: -200 }, -1);
    expect(thingRadius(things()[0]!)).toBe(THING.cap.radius);
    boss.phase = 3;
    Object.assign(boss.pieces[7]!, { look: null });
    runUntil(state, () => things().length === 0);
    expect(boss.pieces[7]!.look).toBeNull();
  });

  test("the marble bounces and sinks", () => {
    const { state, things } = fight();
    const way = marbleWay({ x: 0, y: 150 }, { x: 200, y: -100 });
    flickMarble(state, { x: 0, y: 150 }, way);
    expect(thingRadius(things()[0]!)).toBe(THING.marble.radius);
    const events = runUntil(state, () => things().length === 0);
    expect(events.filter(({ type }) => type === "caddis-bounce")).toHaveLength(way.length);
    expect(events.at(-1)).toBeDefined();
  });

  test("the row of sticks has one gap that Seven can reach and fly through, and leaves with the brook", () => {
    const { state, things } = fight();
    laySticks(state, { x: 0, y: 200 }, 100);
    const places = things()
      .map(({ toX }) => toX)
      .sort((one, other) => one - other);
    const gaps = places.slice(1).map((x, index) => x - places[index]!);
    const open = Math.max(...gaps);
    expect(open - 2 * THING.stick.radius).toBeGreaterThan(60);
    expect(gaps.filter((gap) => gap > BOSS.sticks.apart * 1.5)).toHaveLength(1);
    expect(thingRadius(things()[0]!)).toBe(THING.stick.radius);
    expect(isThingHarmless(things()[0]!)).toBe(true);
    runUntil(state, () => things().every((thing) => thing.state === "floating"));
    expect(isThingHarmless(things()[0]!)).toBe(false);
    runUntil(state, () => things().length === 0);
  });

  test("a thing of the brook comes fast, then it drifts; a thread pulls it to its place", () => {
    const { state, boss, things } = fight();
    bringThing(state, boss, "glass", 1);
    const [glass] = things();
    const speed = glass!.drift;
    runUntil(state, () => glass!.y < 150);
    expect(glass!.drift).toBeLessThan(speed);
    expect(thingRadius(glass!)).toBe(THING.radius);
    Object.assign(boss.pieces[3]!, { look: null });
    reelIn(glass!, 3);
    const events = runUntil(state, () => things().length === 0);
    expect(events.some(({ type }) => type === "caddis-clack")).toBe(true);
    expect(boss.pieces[3]).toMatchObject({ look: "glass" });
  });

  test("the fire can destroy each thing", () => {
    const { state, boss, things } = fight();
    bringThing(state, boss, "glass", 0);
    expect(hurt(state, things()[0]!, 1000, [])).toBe(true);
  });
});

describe("the nets of the Master Builder", () => {
  test("a net stops Seven from both sides, but he slides along it and through a hole", () => {
    const { state } = fight();
    spinNet(state, 0, 0);
    expect(netsOf(state)).toHaveLength(NET.count);
    const { player } = state;
    const fly = (from: number, to: number, x = 0) => {
      Object.assign(player, { x, y: to });
      stopAtNets(state, { x, y: from });
      return player.y;
    };
    // Its threads still run: he flies through.
    expect(fly(-100, 100)).toBe(100);
    runUntil(state, () => netsOf(state).every((net) => net.state === "hanging"));
    expect(fly(-100, 100)).toBeLessThan(0);
    expect(fly(100, -20)).toBeGreaterThan(0);
    expect(fly(-100, 100, 790)).toBe(100);
    // It was spun on his place: he slides out.
    expect(fly(-4, -4)).toBeLessThan(-4);
    const middle = netsOf(state).find((net) => Math.abs(net.x) < 5)!;
    expect(hurt(state, middle, 1000, [])).toBe(true);
    state.enemies = state.enemies.filter((enemy) => enemy !== middle);
    expect(fly(-100, 100)).toBe(100);
  });

  test("it goes away after a time, and stays in the field", () => {
    const { state } = fight();
    spinNet(state, 900, 0);
    for (const net of netsOf(state)) expect(Math.abs(net.x)).toBeLessThan(FIELD.width / 2);
    runUntil(state, () => netsOf(state).length === 0, NET.hangSeconds + 5);
  });
});
