import { describe, expect, it } from "vitest";
import type { Group, InstancedMesh, Mesh } from "three";
import { CREAM_GLOB, FLYLORD } from "../content/flylord.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { flylordOf } from "../sim/flylord.ts";
import { createState, type Flylord } from "../sim/state.ts";
import { createFlylordMarksView } from "./flylord-marks-view.ts";

const MOST_GLOBS = 8;
const WAY = [
  { x: 600, y: -100 },
  { x: -600, y: -300 },
  { x: 0, y: 205 },
];

/** The view of a fight with the boss in this state. */
function show(changes: Partial<Flylord>) {
  const state = createState(1, BOSS_WAVES.flylord);
  const boss = flylordOf(state)!;
  Object.assign(boss, { x: 0, y: 205, state: "hovering" }, changes);
  const view = createFlylordMarksView();
  view.update(state);
  const { children } = view.object;
  const [spot, ring, blob] = children as [Mesh, Mesh, Group];
  const [flop, ...rest] = children.slice(MOST_GLOBS * 3);
  const lanes = rest.slice(0, 4);
  const dots = rest[4] as InstancedMesh;
  return { state, boss, view, spot, ring, blob, flop: flop!, lanes, dots };
}

const visible = (things: readonly { visible: boolean }[]) =>
  things.filter((thing) => thing.visible).length;

describe("the marks of the Lord of the Flies", () => {
  it("show only in his fight", () => {
    const view = createFlylordMarksView();
    view.update(createState(1, FIRST_WAVE));
    expect(view.object.visible).toBe(false);
    view.update(createState(1, BOSS_WAVES.flylord));
    expect(view.object.visible).toBe(false);
    view.dispose();
    const { flop, lanes, dots, blob, view: now } = show({});
    expect(now.object.visible).toBe(true);
    expect(visible([flop, ...lanes, dots, blob])).toBe(0);
  });

  it("the ring of his belly flop closes on the edge of the splash", () => {
    const { state, boss, view, flop } = show({ state: "squatting", markX: 80, markY: -200 });
    expect(flop.visible).toBe(true);
    expect([flop.position.x, flop.position.y]).toEqual([80, -200]);
    const ring = flop.children[1]!;
    const wide = ring.scale.x;
    boss.state = "leaping";
    boss.stateTicks = ticksOf(FLYLORD.flop.flightSeconds);
    view.update(state);
    expect(ring.scale.x).toBeLessThan(wide);
    expect(ring.scale.x).toBeGreaterThanOrEqual(FLYLORD.flop.reach * 0.99);
  });

  it("his roll shows a lane for each way, as wide as his body, and dots along it", () => {
    const { state, boss, view, lanes, dots } = show({ state: "tucking", stateTicks: 100, fat: 1 });
    expect(visible(lanes)).toBe(0);
    boss.path = WAY;
    view.update(state);
    expect(visible(lanes)).toBe(3);
    expect(lanes[0]!.scale.y).toBeCloseTo(FLYLORD.fatRadius * 2);
    expect(dots.count).toBeGreaterThan(30);
    boss.state = "rolling";
    boss.leg = 2;
    view.update(state);
    expect(visible(lanes)).toBe(1);
  });

  it("the zigzag of his dash comes dot by dot, in his order", () => {
    const { state, boss, view, lanes, dots } = show({ state: "twitching", stateTicks: 10 });
    boss.path = WAY;
    view.update(state);
    const few = dots.count;
    boss.stateTicks = ticksOf(FLYLORD.dash.twitchSeconds * 0.5);
    view.update(state);
    expect(dots.count).toBeGreaterThan(few);
    expect(visible(lanes)).toBe(0);
    boss.state = "dashing";
    boss.leg = 2;
    view.update(state);
    expect(dots.count).toBeLessThan(30);
  });

  it("a blob looks larger at the top of its flight, its ring closes, and both go at the burst", () => {
    const flight = ticksOf(CREAM_GLOB.flightSeconds);
    const glob = { fromX: 0, fromY: 150, toX: 200, toY: -150, ticks: 1 };
    const { state, view, spot, ring, blob } = show({ globs: [glob] });
    expect(visible([spot, ring, blob])).toBe(3);
    const [low, wide] = [blob.scale.z, ring.scale.x];
    glob.ticks = flight / 2;
    view.update(state);
    expect(blob.scale.z).toBeGreaterThan(low * 1.5);
    expect(blob.position.x).toBeCloseTo(100);
    expect(ring.scale.x).toBeLessThan(wide);
    glob.ticks = flight;
    view.update(state);
    expect(visible([spot, ring, blob])).toBe(0);
    view.dispose();
  });
});
