import type { InstancedBufferGeometry } from "three";
import { describe, expect, it } from "vitest";
import { ant } from "../models/ant.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD } from "../sim/field.ts";
import { REMAINS_LOOK, remainsOf } from "./remains.ts";
import { createRemainsView } from "./remains-view.ts";

const PLACE = { x: 100, y: 50, turn: 0.5, size: 1.2 };
const BODY = { x: 90, y: 40 };
const STILL = { x: 0, y: 0 };

/** The figures of the parts in the view: all children but the mesh of the stains. */
function piecesOf(view: ReturnType<typeof createRemainsView>) {
  return view.object.children.filter((child) => child.name === "piece");
}

describe("the remains view", () => {
  it("lets a part fly off, fall to the ground, go with the ground, and fade", () => {
    const view = createRemainsView(1);
    view.shed(ant, "wing-right", PLACE, BODY, STILL);
    view.shed(ant, "no-such-part", PLACE, BODY, STILL);
    const [piece] = piecesOf(view);
    expect(piecesOf(view)).toHaveLength(1);
    expect(piece!.position.x).toBeCloseTo(PLACE.x);
    view.update([], 0, REMAINS_LOOK.flySeconds / 2);
    const flying = piece!.position.clone();
    expect(
      flying.distanceTo(piece!.position.clone().set(PLACE.x, PLACE.y, flying.z)),
    ).toBeGreaterThan(10);
    view.update([], 0, REMAINS_LOOK.flySeconds);
    const landed = piece!.position.clone();
    expect(landed.z).toBeLessThan(flying.z);
    expect(piece!.scale.x).toBeCloseTo(PLACE.size * REMAINS_LOOK.landedSize);
    // On the ground, it goes with the ground.
    view.update([], 30, 0.1);
    expect(piece!.position.y).toBeCloseTo(landed.y - 30);
    view.update([], 0, REMAINS_LOOK.lieSeconds + REMAINS_LOOK.fadeSeconds);
    expect(piecesOf(view)).toHaveLength(0);
    view.dispose();
  });

  it("takes the oldest part away when there are too many, and a part that the ground took out of the field", () => {
    const view = createRemainsView(2);
    for (let index = 0; index <= REMAINS_LOOK.mostPieces; index += 1)
      view.shed(ant, "leg-mid-left", PLACE, BODY, { x: 0, y: 300 });
    expect(piecesOf(view)).toHaveLength(REMAINS_LOOK.mostPieces);
    view.update([], 0, REMAINS_LOOK.flySeconds);
    view.update([], FIELD.height, 0.1);
    expect(piecesOf(view)).toHaveLength(0);
    view.shed(ant, "leg-mid-left", PLACE, BODY, STILL);
    view.reset();
    expect(piecesOf(view)).toHaveLength(0);
    view.dispose();
  });

  it("splashes a stain where an enemy that leaves remains died, a moment later, and fades it", () => {
    const view = createRemainsView(3);
    const stains = view.object.children.find((child) => child.name === "stains")!;
    const count = () =>
      (stains as unknown as { geometry: { instanceCount: number } }).geometry.instanceCount;
    const died = (kind: "ant" | "caterpillar" | "raindrop" | "bigcaterpillar"): SimEvent => ({
      type: "enemy-died",
      id: 1,
      kind,
      x: 0,
      y: 0,
      push: { x: 0, y: 100 },
    });
    // A raindrop is no insect: it leaves nothing.
    view.update([died("ant"), died("caterpillar"), died("raindrop")], 0, 0.01);
    // The body is still in the air.
    expect(count()).toBe(0);
    view.update([], 0, remainsOf("ant")!.stainDelay);
    expect(count()).toBe(2);
    view.update([], 5, REMAINS_LOOK.stainSeconds);
    expect(count()).toBe(2);
    view.update([], 0, REMAINS_LOOK.stainFadeSeconds);
    expect(count()).toBe(0);
    // The mini boss leaves its burn when it bursts, later.
    view.update([died("bigcaterpillar")], 0, remainsOf("ant")!.stainDelay + 0.01);
    expect(count()).toBe(0);
    view.update([], 0, remainsOf("bigcaterpillar")!.stainDelay);
    expect(count()).toBe(1);
    view.reset();
    for (let index = 0; index <= REMAINS_LOOK.mostStains; index += 1)
      view.update([died("ant")], 0, 0);
    view.update([], 0, remainsOf("ant")!.stainDelay + 0.01);
    expect(count()).toBe(REMAINS_LOOK.mostStains);
    view.reset();
    expect(count()).toBe(0);
    view.dispose();
  });

  it("makes the stain of an enemy as large as its figure looked, and the stain of a boss as large as its blast", () => {
    const view = createRemainsView(5);
    const stains = view.object.children.find((child) => child.name === "stains")!;
    const widths = () => {
      const geometry = (stains as unknown as { geometry: InstancedBufferGeometry }).geometry;
      const place = geometry.getAttribute("place");
      return Array.from({ length: geometry.instanceCount }, (_, index) => place.getZ(index));
    };
    const died = (id: number, kind: "ant" | "bigcaterpillar"): SimEvent => ({
      type: "enemy-died",
      id,
      kind,
      x: 0,
      y: 0,
    });
    view.measured(1, 100);
    view.measured(2, 100);
    view.update([died(1, "ant"), died(2, "bigcaterpillar")], 0, 0.01);
    view.update([], 0, remainsOf("bigcaterpillar")!.stainDelay);
    const [ant, boss] = widths();
    expect(ant).toBeGreaterThan(100 * remainsOf("ant")!.splash! * 0.84);
    expect(ant).toBeLessThan(100 * remainsOf("ant")!.splash! * 1.16);
    expect(boss).toBeGreaterThan(remainsOf("bigcaterpillar")!.size * 0.84);
    // A size from an update before does not stay: the next ant without a figure has the stain of its radius.
    view.update([died(1, "ant")], 0, remainsOf("ant")!.stainDelay + 0.01);
    expect(widths()[2]).toBeLessThan(remainsOf("ant")!.size * 1.16);
    view.dispose();
  });
});
