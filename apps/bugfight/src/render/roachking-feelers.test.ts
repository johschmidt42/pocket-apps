import type { Mesh } from "three";
import { describe, expect, it } from "vitest";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { ROACH_KING } from "../content/roachking.ts";
import { FIRST_WAVE } from "../content/waves.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { strutting } from "../sim/roachking-testing.ts";
import { whipCurve } from "../sim/roachking-ways.ts";
import { createState, type RoachKing, type RoachKingHead } from "../sim/state.ts";
import { feelersOf, whipTrail } from "./roachking-feelers.ts";
import { createRoachKingFeelersView } from "./roachking-feelers-view.ts";

const BODY_STATES = [
  "entering",
  "strutting",
  "roaring",
  "commanding",
  "cowering",
  "tangled",
  "fluttering",
  "winding",
] as const satisfies readonly RoachKing["state"][];
const HEAD_STATES = [
  "popping",
  "standing",
  "hopping",
  "confused",
  "blinded",
  "cursing",
] as const satisfies readonly RoachKingHead["state"][];

describe("the curves of his antennas", () => {
  it("there are none without him, and none while he waits", () => {
    expect(feelersOf(createState(1, FIRST_WAVE))).toEqual([]);
    const { state, boss, head } = strutting(2);
    head.state = "waiting";
    expect(feelersOf(state)).toEqual([]);
    boss.state = "waiting";
    expect(feelersOf(state)).toEqual([]);
  });

  it("both are on his head in each state, one at each side", () => {
    const { state, boss } = strutting(1);
    for (const each of BODY_STATES) {
      Object.assign(boss, { state: each, stateTicks: 40 });
      const feelers = feelersOf(state);
      expect(feelers.map(({ side }) => side)).toEqual([1, -1]);
      for (const { points } of feelers) {
        expect(Math.hypot(points[0]!.x - boss.x, points[0]!.y - boss.y)).toBeLessThan(150);
      }
    }
  });

  it("the sweep shows exactly the curve that hurts, with a trail. Only this antenna is a danger", () => {
    const { state, boss } = strutting(1);
    Object.assign(boss, { state: "whipping", side: -1, stateTicks: 30 });
    const [right, left] = feelersOf(state);
    expect(left).toMatchObject({ danger: 1, exact: true, points: whipCurve(boss) });
    expect(right!.danger).toBe(0);
    expect(whipTrail(boss, 5)).toHaveLength(5);
    expect(whipTrail({ ...boss, state: "winding" }, 5)).toEqual([]);
  });

  it("the antenna that will sweep grows and gets more and more dangerous, also in phase 3", () => {
    for (const phase of [1, 3] as const) {
      const { state, boss } = strutting(phase);
      const at = (part: number) => {
        Object.assign(boss, { state: "winding", side: 1, fired: 0 });
        boss.stateTicks = ticksOf(ROACH_KING.whip.windSeconds * part);
        return feelersOf(state)[0]!;
      };
      const [early, late] = [at(0.1), at(1)];
      expect(late.danger).toBeGreaterThan(early.danger);
      const end = late.points.at(-1)!;
      const start = whipCurve({ ...boss, state: "whipping", stateTicks: 0 }).at(-1)!;
      expect(Math.hypot(end.x - start.x, end.y - start.y)).toBeLessThan(90);
    }
  });

  it("in phase 2 the head stands on them, and one of them shows the place to the body", () => {
    const { state, head } = strutting(2);
    for (const each of HEAD_STATES) {
      Object.assign(head, { state: each, stateTicks: 10 });
      for (const { points } of feelersOf(state))
        expect(Math.hypot(points[0]!.x - head.x, points[0]!.y - head.y)).toBeLessThan(60);
    }
    Object.assign(head, { state: "pointing", markX: head.x - 400, markY: -250 });
    const [right, left] = feelersOf(state);
    expect(left!.danger).toBeGreaterThan(0);
    expect(left!.points.at(-1)!.x).toBeLessThan(head.x - 100);
    expect(right!.danger).toBe(0);
    expect(right!.points.at(-1)!.y).toBeLessThan(head.y);
  });
});

describe("the picture of his antennas", () => {
  const countOf = (object: { children: unknown[] }) =>
    object.children.map((child) => (child as Mesh).geometry.drawRange.count);

  it("shows only with him", () => {
    const view = createRoachKingFeelersView();
    view.update(createState(1, FIRST_WAVE), 0.016);
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("at rest both come out from under his head. A sweep lies over him and has a trail", () => {
    const { state, boss } = strutting(1);
    const view = createRoachKingFeelersView();
    view.update(state, 0.016);
    const [shadow, under, over] = countOf(view.object);
    expect(shadow).toBeGreaterThan(0);
    expect(under).toBeGreaterThan(0);
    expect(over).toBe(0);
    Object.assign(boss, { state: "whipping", stateTicks: 30 });
    view.update(state, 0.016);
    expect(countOf(view.object)[2]).toBeGreaterThan(under!);
    view.dispose();
  });

  it("they follow a new state softly", () => {
    const { state, boss } = strutting(1);
    const view = createRoachKingFeelersView();
    const tip = () => {
      const places = (view.object.children[0] as Mesh).geometry.getAttribute("position");
      return { x: places.getX(39 * 3 + 1), y: places.getY(39 * 3 + 1) };
    };
    view.update(state, 0.016);
    const before = tip();
    Object.assign(boss, { state: "cowering", stateTicks: 100 });
    view.update(state, 0.016);
    const soon = tip();
    for (let frame = 0; frame < 90; frame++) view.update(state, 0.016);
    const after = tip();
    const far = (one: typeof before) => Math.hypot(one.x - before.x, one.y - before.y);
    expect(far(soon)).toBeLessThan(far(after) * 0.5);
    view.reset();
    view.dispose();
  });

  it("at his death they twitch until he bursts", () => {
    const { state } = strutting(3);
    const view = createRoachKingFeelersView();
    view.update(state, 0.016);
    state.enemies = [];
    view.update(state, 0.5);
    expect(view.object.visible).toBe(true);
    view.update(state, BOSS_DEATH.blastSeconds);
    expect(view.object.visible).toBe(false);
    view.dispose();
  });
});
