import { Color } from "three";
import { describe, expect, it } from "vitest";
import { createRibbons, softCurve } from "./ribbons.ts";

const LINE = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 200, y: 0 },
];
const look = () => ({ half: 10, color: new Color("#ffffff"), alpha: 0.8 });

describe("the ribbons", () => {
  it("puts bands along curves, with soft edges if the caller wants them", () => {
    const ribbons = createRibbons(10);
    const { geometry } = ribbons.mesh;
    ribbons.clear();
    ribbons.add(LINE, look);
    ribbons.add(LINE, look, true);
    ribbons.done();
    // Two bands with two pieces, each of two squares.
    expect(geometry.drawRange.count).toBe(2 * 2 * 12);
    const places = geometry.getAttribute("position");
    expect([places.getY(0), places.getY(1), places.getY(2)].map(Math.abs)).toEqual([10, 0, 10]);
    const colors = geometry.getAttribute("color");
    expect([colors.getW(0), colors.getW(1)]).toEqual([Math.fround(0.8), Math.fround(0.8)]);
    expect([colors.getW(9), colors.getW(10)]).toEqual([0, Math.fround(0.8)]);
    ribbons.dispose();
  });

  it("leaves out a band that is too short or has no room", () => {
    const ribbons = createRibbons(4);
    ribbons.add(LINE.slice(0, 1), look);
    ribbons.add(LINE, look);
    ribbons.add(LINE, look);
    ribbons.done();
    expect(ribbons.mesh.geometry.drawRange.count).toBe(24);
    ribbons.dispose();
  });

  it("a soft curve goes through all its points", () => {
    const points = [
      { x: 0, y: 0 },
      { x: 50, y: 80 },
      { x: 100, y: 0 },
    ];
    const curve = softCurve(points, 9);
    expect(curve).toHaveLength(9);
    expect(curve[0]).toEqual(points[0]);
    expect(curve[4]).toEqual(points[1]);
    expect(curve[8]).toEqual(points[2]);
  });
});
