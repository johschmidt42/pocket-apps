import { BoxGeometry, CapsuleGeometry, SphereGeometry } from "three";
import { describe, expect, it } from "vitest";
import { detailOf, segmentsFor } from "./part-detail.ts";

describe("the detail of the round parts", () => {
  it("gives a small circle few segments and a large one many", () => {
    expect(segmentsFor(0)).toBe(8);
    expect(segmentsFor(6)).toBe(8);
    expect(segmentsFor(12)).toBe(8);
    expect(segmentsFor(24)).toBe(12);
    expect(segmentsFor(48)).toBe(16);
    expect(segmentsFor(98)).toBe(22);
    expect(segmentsFor(500)).toBe(Number.POSITIVE_INFINITY);
  });

  it("gives a small ball fewer segments, the same shape each time", () => {
    const ball = new SphereGeometry(1, 28, 18);
    // 3 pixels for each unit: the ball is 6 pixels wide.
    const small = detailOf(ball, 3);
    expect(small).toBeInstanceOf(SphereGeometry);
    expect(small).toMatchObject({ parameters: { radius: 1, widthSegments: 8, heightSegments: 6 } });
    expect(detailOf(ball, 3)).toBe(small);
    // Far fewer triangles.
    expect(small.index!.count).toBeLessThan(ball.index!.count / 8);
    // A large ball keeps its shape.
    expect(detailOf(ball, 50)).toBe(ball);
  });

  it("keeps the part of the circle of a half ball", () => {
    const half = new SphereGeometry(1, 16, 18, Math.PI / 2, Math.PI);
    // 24 pixels wide: 12 segments for a full circle, 6 for the half.
    expect(detailOf(half, 12)).toMatchObject({
      parameters: {
        widthSegments: 6,
        heightSegments: 7,
        phiStart: Math.PI / 2,
        phiLength: Math.PI,
      },
    });
  });

  it("gives a thin capsule (a leg) fewer segments around and in its caps", () => {
    const leg = new CapsuleGeometry(1.1, 7, 6, 14);
    expect(detailOf(leg, 1.5)).toMatchObject({
      parameters: { radius: 1.1, height: 7, capSegments: 4, radialSegments: 8, heightSegments: 1 },
    });
    expect(detailOf(leg, 100)).toBe(leg);
  });

  it("keeps all other shapes", () => {
    const box = new BoxGeometry();
    expect(detailOf(box, 0.1)).toBe(box);
  });
});
