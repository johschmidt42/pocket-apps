import { describe, expect, it } from "vitest";
import { ringLineTouches, type RingLine } from "./ring-line.ts";

const RING: RingLine = {
  x: 0,
  y: 0,
  radius: 200,
  half: 10,
  gaps: [{ angle: Math.PI, half: 0.3 }],
};
const ball = (angle: number, far = 200) => ({
  x: Math.cos(angle) * far,
  y: Math.sin(angle) * far,
  radius: 20,
});

describe("the line of a ring of sound", () => {
  it("touches a circle on it, and not one inside or outside of it", () => {
    expect(ringLineTouches(RING, ball(0), 10)).toBe(true);
    expect(ringLineTouches(RING, ball(0, 165), 10)).toBe(false);
    expect(ringLineTouches(RING, ball(0, 235), 10)).toBe(false);
  });

  it("lets a circle through its gap, also where the angle jumps from π to -π", () => {
    expect(ringLineTouches(RING, ball(Math.PI - 0.1), 10)).toBe(false);
    expect(ringLineTouches(RING, ball(-Math.PI + 0.1), 10)).toBe(false);
  });

  it("touches a circle at the end of the gap that does not fit", () => {
    expect(ringLineTouches(RING, ball(Math.PI - 0.27), 0)).toBe(false);
    expect(ringLineTouches(RING, ball(Math.PI - 0.27), 20)).toBe(true);
  });
});
