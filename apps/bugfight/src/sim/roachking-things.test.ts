import { describe, expect, test } from "vitest";
import {
  ROACH_BONE as BONE,
  ROACH_KING as BOSS,
  ROACH_POTATO as POTATO,
  ROACH_STEAM as STEAM,
} from "../content/roachking.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import {
  bonePlace,
  insideSteam,
  openValve,
  potatoPlace,
  steamHurts,
  thingsHurt,
  throwBone,
  throwPotato,
  valvesNear,
} from "./roachking-things.ts";
import { countOf, strutting } from "./roachking-testing.ts";
import { chargePath, flutterAt, flutterShadow, whipCurve } from "./roachking-ways.ts";
import { runUntil } from "./testing.ts";

describe("his fish bones", () => {
  test("a bone flies through the place of Seven and comes back", () => {
    const { boss } = strutting(1);
    const from = { x: 0, y: 100 };
    const player = { x: 100, y: -200 };
    throwBone(boss, from, player, 1);
    const [bone] = boss.bones;
    expect(bonePlace(bone!, 0)).toEqual(from);
    const end = bonePlace(bone!, BONE.seconds);
    expect(end.x).toBeCloseTo(from.x);
    expect(end.y).toBeCloseTo(from.y);
    const middle = bonePlace(bone!, BONE.seconds / 2);
    expect(Math.hypot(middle.x - player.x, middle.y - player.y)).toBeCloseTo(BONE.behind);
    bone!.ticks = ticksOf(BONE.seconds / 2);
    expect(thingsHurt(boss, middle)).toBe(true);
    expect(thingsHurt(boss, { x: -500, y: -300 })).toBe(false);
  });
});

describe("his moldy potatoes", () => {
  test("a potato hops after Seven and bursts after its last hop", () => {
    const { state, boss } = strutting(1);
    Object.assign(state.player, { x: 250, y: -250 });
    throwPotato(boss, { x: 0, y: 160 }, state.player);
    const [potato] = boss.potatoes;
    potato!.ticks = ticksOf(POTATO.hopSeconds) / 2;
    expect(potatoPlace(potato!).high).toBeCloseTo(1);
    const events = runUntil(state, () => boss.potatoes.length === 0, 5);
    expect(countOf(events, "roachking-hop")).toBe(POTATO.hops - 1);
    expect(countOf(events, "roachking-splat")).toBe(1);
    expect(state.drops.length).toBe(POTATO.drops);
    const splat = events.find((event) => event.type === "roachking-splat");
    expect(splat).toMatchObject({ x: 250, y: -250 });
  });

  test("it hurts where it lands, not high in the air", () => {
    const { boss } = strutting(1);
    throwPotato(boss, { x: 0, y: 0 }, { x: 0, y: -200 });
    const [potato] = boss.potatoes;
    potato!.ticks = ticksOf(POTATO.hopSeconds) / 2;
    expect(thingsHurt(boss, potatoPlace(potato!))).toBe(false);
    potato!.ticks = ticksOf(POTATO.hopSeconds) - 1;
    expect(thingsHurt(boss, potatoPlace(potato!))).toBe(true);
  });
});

describe("the steam of his pipes", () => {
  test("a valve hisses first, then its steam hurts along its way", () => {
    const { state, boss } = strutting(1);
    const valve = 0;
    const { x, y } = STEAM.valves[valve]!;
    openValve(boss, valve, []);
    const place = { x: x + 400, y };
    runUntil(state, () => boss.jets[0]!.ticks === ticksOf(STEAM.warnSeconds) - 1, 3);
    expect(steamHurts(boss.jets[0]!, place)).toBe(false);
    const events = runUntil(
      state,
      () => boss.jets[0]!.ticks > ticksOf(STEAM.warnSeconds + STEAM.growSeconds),
      3,
    );
    expect(countOf(events, "roachking-steam")).toBe(1);
    expect(steamHurts(boss.jets[0]!, place)).toBe(true);
    expect(steamHurts(boss.jets[0]!, { x: x + 400, y: y + 120 })).toBe(false);
    // You see the thin wisps at its end, but they do not hurt.
    const wisps = { x: x + STEAM.hurts + 40, y };
    expect(insideSteam(boss.jets[0]!, wisps)).toBeGreaterThan(0);
    expect(steamHurts(boss.jets[0]!, wisps)).toBe(false);
    expect(steamHurts(boss.jets[0]!, { x: x + STEAM.hurts - 40, y })).toBe(true);
    expect(insideSteam(boss.jets[0]!, { x: x - 200, y })).toBeLessThan(0);
    runUntil(state, () => boss.jets.length === 0, 3);
  });

  test("a valve that hisses already does not start again, and an unknown one does nothing", () => {
    const { boss } = strutting(1);
    openValve(boss, 3, []);
    openValve(boss, 3, []);
    openValve(boss, 99, []);
    expect(boss.jets).toHaveLength(1);
    expect(valvesNear(boss, { x: 0, y: 0 })).not.toContain(3);
    expect(insideSteam({ valve: 99, ticks: 0 }, { x: 0, y: 0 })).toBe(-Infinity);
    expect(steamHurts({ valve: 99, ticks: 1000 }, { x: 0, y: 0 })).toBe(false);
  });

  test("the valves near Seven come first", () => {
    const { boss } = strutting(1);
    const [first] = valvesNear(boss, { x: 300, y: 250 });
    expect(STEAM.valves[first!]!.x).toBe(300);
  });
});

describe("his ways", () => {
  test("the body bounces off the edges, never straight up and down, and ends high in the field", () => {
    for (const x of [-500, 0, 10, 640]) {
      const path = chargePath({ x: 0, y: 160 }, { x, y: -300 }, BOSS.charge.ways);
      for (const corner of path) {
        expect(Math.abs(corner.x)).toBeLessThanOrEqual(FIELD.width / 2 - BOSS.charge.edge + 1e-6);
        expect(Math.abs(corner.y)).toBeLessThanOrEqual(FIELD.height / 2 - BOSS.charge.edge + 1e-6);
      }
      expect(path.at(-1)!.y).toBeGreaterThan(0);
    }
    expect(chargePath({ x: 0, y: 0 }, { x: 0, y: 0 }, 1)[0]!.y).toBeLessThan(0);
  });

  test("his sweep goes from the side to the middle, in phase 3 the other way", () => {
    const { boss } = strutting(1);
    const tipAt = (phase: 1 | 3, part: number) =>
      whipCurve({
        ...boss,
        ...{ phase, side: 1, state: "whipping", aimX: 0, aimY: phase === 1 ? -1 : 1 },
        stateTicks: ticksOf(BOSS.whip.sweepSeconds) * part,
      }).at(-1)!;
    expect(tipAt(1, 0).x).toBeGreaterThan(700);
    expect(tipAt(1, 1).x).toBeLessThan(100);
    expect(tipAt(3, 0).x).toBeLessThan(100);
    expect(tipAt(3, 1).x).toBeGreaterThan(700);
  });

  test("his shadow flies before him on the same curve", () => {
    const { boss } = strutting(3);
    const path = [
      { x: 0, y: 160 },
      { x: 400, y: 0 },
      { x: -300, y: -200 },
      { x: 0, y: 40 },
    ];
    expect(flutterShadow(boss)).toBeNull();
    const flying = { ...boss, path, state: "fluttering" as const, stateTicks: 12 };
    const { x, y } = flutterShadow(flying)!;
    expect({ x, y }).toEqual(flutterAt(flying, 0.1 + BOSS.flutter.ahead));
    const early = { ...flying, state: "spreading" as const, stateTicks: 1 };
    expect(flutterShadow(early)!.part).toBeLessThan(0.1);
  });
});
