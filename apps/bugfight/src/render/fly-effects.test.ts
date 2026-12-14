import { expect, test, vi } from "vitest";
import { flyEffects, isFlyEvent } from "./fly-effects.ts";
import type { Particles } from "./particles.ts";

test("the events of the flies start their bursts at their place, and the burst of eggs shakes the picture", () => {
  const burst = vi.fn();
  const particles = { burst } as unknown as Particles;
  expect(isFlyEvent({ type: "seed-shot" })).toBe(false);
  const event = { type: "egg-burst", x: 3, y: 4 } as const;
  expect(isFlyEvent(event)).toBe(true);
  expect(flyEffects(event, particles)).toBeGreaterThan(0);
  expect(burst).toHaveBeenCalledWith(3, 4, expect.anything());
  burst.mockClear();
  expect(flyEffects({ type: "swarm-warn", x: 0, y: 0 }, particles)).toBe(0);
  expect(burst).not.toHaveBeenCalled();
});
