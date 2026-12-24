import { describe, expect, test } from "vitest";
import { CADDIS as BOSS, CADDIS_NET as NET, CADDIS_THING as THING } from "../content/caddis.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { caddisOf, fitPiece, lifeOf, lookOfPlace, PIECES, setHouse } from "./caddis-house.ts";
import { netsOf, spinNet, stopAtNets } from "./caddis-nets.ts";
import {
  bringThing,
  flickMarble,
  heaveLead,
  isThingHarmless,
  loopPlace,
  reelIn,
  thingRadius,
  throwDisc,
  throwStone,
} from "./caddis-things.ts";
import { handOf, marbleWay, skipWay } from "./caddis-ways.ts";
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

  test("the lead swings through the place of Seven, throws drops, and at last it flies at him", () => {
    const { state, boss, things } = fight();
    Object.assign(state.player, { x: boss.x + 150, y: -150 });
    // It stands still while it swings.
    boss.state = "wrecking";
    heaveLead(state, boss);
    const lead = () => things()[0]!;
    expect(thingRadius(lead())).toBe(THING.lead.radius);
    // It starts on the side that is far from Seven.
    expect(lead().swing!.from).toBeLessThan(0);
    const nearest: number[] = [];
    const longest = () => Math.hypot(lead().x - handOf(boss).x, lead().y - handOf(boss).y);
    for (let swing = 0; swing < BOSS.wreck.swings; swing++) {
      runUntil(state, () => lead().state === "sweeping");
      expect(isThingHarmless(lead())).toBe(false);
      state.drops = [];
      let near = Infinity;
      runUntil(state, () => {
        near = Math.min(near, Math.hypot(lead().x - state.player.x, lead().y - state.player.y));
        return lead().state === "hanging";
      });
      nearest.push(near);
      expect(state.drops.length).toBeGreaterThan(0);
      expect(longest()).toBeLessThanOrEqual(BOSS.wreck.longest + 1);
    }
    expect(Math.max(...nearest)).toBeLessThan(45);
    runUntil(state, () => lead().state === "flung");
    expect(lead().swing).toBeNull();
    let near = Infinity;
    runUntil(state, () => {
      if (things().length === 0) return true;
      near = Math.min(near, Math.hypot(lead().x - state.player.x, lead().y - state.player.y));
      return false;
    });
    expect(near).toBeLessThan(45);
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

  test("the things are tough: a loose piece has more life than in the house, and a stone takes a few hits", () => {
    const { state, boss, things } = fight();
    bringThing(state, boss, "glass", 0);
    expect(things()[0]!.hitPoints).toBeGreaterThan(lifeOf("glass"));
    throwStone(state, { x: 0, y: 200 }, skipWay({ x: 0, y: 200 }, { x: 0, y: -100 }));
    expect(hurt(state, things()[1]!, 50, [])).toBe(false);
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
