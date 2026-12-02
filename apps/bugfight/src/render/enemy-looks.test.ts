import { expect, test } from "vitest";
import { lookOf } from "./enemy-looks.ts";

test("no hit hides a motion of the big caterpillar: a hit in its roar keeps the roar", () => {
  // The view plays the motion "hit" after a hit, unless the motion is in `attackMotions`. The boss has no motion "hit":
  // the hit would show its base motion, also in the middle of its roar.
  const look = lookOf("bigcaterpillar");
  const motions = look.figure.motions
    .map((motion) => motion.name)
    .filter((name) => name !== "death");
  expect(motions).not.toContain("hit");
  for (const motion of motions) expect(look.attackMotions).toContain(motion);
});
