import { expect, test } from "vitest";
import { waveStripe, type WaveRing } from "./strider-wave.ts";

const RING: WaveRing = { middle: 1, gap: 0.6, radius: 200 };
const wide = () => 20;

test("a stripe of the wave leaves the gap free and has a round end at both sides", () => {
  const points = waveStripe(RING, wide, 1);
  const [first, last] = [points[0]!, points.at(-1)!];
  expect(first.angle).toBeCloseTo(1.3);
  expect(last.angle).toBeCloseTo(0.7 + 2 * Math.PI);
  expect(first.half).toBeCloseTo(0);
  expect(last.half).toBeCloseTo(0);
  // Each point of an end lies on the circle around its middle.
  for (const { angle, half } of points.slice(0, 9)) {
    expect(Math.hypot((1.3 + 0.1 - angle) * RING.radius, half)).toBeCloseTo(20);
  }
  expect(points[20]!.half).toBe(20);
  // The points go round in one direction.
  expect(
    points.every((point, index) => index === 0 || point.angle > points[index - 1]!.angle),
  ).toBe(true);
});

test("a thin stripe ends in the round end of the wide one", () => {
  const [tip] = waveStripe(RING, wide, 0.25);
  // The middle of both half circles is 20 units from the gap: the thin one starts 5 units before it.
  expect((tip!.angle - 1.3) * RING.radius).toBeCloseTo(15);
});

test("a ring that is too small for its ends has no stripe", () => {
  expect(waveStripe({ ...RING, radius: 6 }, wide, 1)).toEqual([]);
});
