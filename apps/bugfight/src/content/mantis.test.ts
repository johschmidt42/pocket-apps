import { expect, test } from "vitest";
import { MANTIS } from "./mantis.ts";

test("the stems of the praying mantis point away from their root, down into the field", () => {
  for (const perch of MANTIS.perches) {
    expect(Math.hypot(perch.aimX, perch.aimY)).toBeCloseTo(1);
    expect(perch.aimY).toBeLessThan(0);
    expect(Math.sign(perch.aimX)).toBe(Math.sign(perch.x));
  }
  expect(MANTIS.perches[MANTIS.firstPerch]?.y).toBe(MANTIS.entrance.floorY);
});

test("her phases start at lower and lower hit points, and each one has attacks", () => {
  const phases = Object.values(MANTIS.phases);
  expect(phases.map((phase) => phase.from)).toEqual(
    [...phases.map((phase) => phase.from)].sort((a, b) => b - a),
  );
  for (const phase of phases) expect(phase.attacks.length).toBeGreaterThan(0);
});
