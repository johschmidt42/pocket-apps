import { expect, test } from "vitest";
import { ENEMY_KINDS } from "../content/enemies.ts";
import { isBossKind } from "../sim/boss.ts";
import { DEATH_SECONDS } from "./enemies-view.ts";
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

// No weapon breaks a ball of the ball rollers: it has no death.
test.each(ENEMY_KINDS.filter((kind) => !isBossKind(kind) && kind !== "rollball"))(
  "the death of %s lasts as long as the dead figure stays: it does not show again",
  (kind) => {
    const death = lookOf(kind).figure.motions.find((motion) => motion.name === "death");
    expect(death?.seconds ?? 0).toBeGreaterThanOrEqual(DEATH_SECONDS);
  },
);
