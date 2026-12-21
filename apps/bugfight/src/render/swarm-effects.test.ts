import { describe, expect, it, vi } from "vitest";
import type { Particles } from "./particles.ts";
import { isSwarmEvent, swarmEffects } from "./swarm-effects.ts";

const fake = () => {
  const burst = vi.fn();
  return { burst, particles: { burst } as never as Particles };
};
const AT = { x: 12, y: 34 };

describe("the effects of the swarms of the greenhouse", () => {
  it("knows their events", () => {
    expect(isSwarmEvent({ type: "owl-open", ...AT })).toBe(true);
    expect(isSwarmEvent({ type: "wave-cleared" })).toBe(false);
  });

  it.each([
    { type: "mealybug-wax", ...AT, left: 0.5, burnt: false },
    { type: "mealybug-wax", ...AT, left: 0, burnt: false },
    { type: "mealybug-warn", ...AT },
    { type: "mealybug-flick", ...AT },
    { type: "mealybug-fall", ...AT },
    { type: "mealybug-land", ...AT },
    { type: "owl-flutter", ...AT },
    { type: "owl-open", ...AT },
    { type: "owl-fan", ...AT },
    { type: "owl-hit", ...AT, open: true },
    { type: "owl-hit", ...AT, open: false },
  ] as const)("shows $type at its place", (event) => {
    const { burst, particles } = fake();
    swarmEffects(event, particles);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.anything());
  });

  it("burns the wax with smoke, embers and a small shake; the last flakes are more", () => {
    const { burst, particles } = fake();
    expect(
      swarmEffects({ type: "mealybug-wax", ...AT, left: 0, burnt: true }, particles),
    ).toBeGreaterThan(0);
    expect(burst).toHaveBeenCalledTimes(3);
    const counts = (left: number) => {
      const one = fake();
      swarmEffects({ type: "mealybug-wax", ...AT, left, burnt: false }, one.particles);
      const [, , look] = one.burst.mock.calls[0] as [number, number, { count: number }];
      return look.count;
    };
    expect(counts(0)).toBeGreaterThan(counts(0.6));
  });
});
