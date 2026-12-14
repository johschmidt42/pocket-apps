import { expect, test, vi } from "vitest";
import { ambushEffects, isAmbushEvent } from "./ambush-effects.ts";
import type { Particles } from "./particles.ts";

test("a leap throws up water and shakes the picture; bubbles alone do not", () => {
  const burst = vi.fn();
  const particles = { burst } as unknown as Particles;
  expect(isAmbushEvent({ type: "seed-shot" })).toBe(false);
  const leap = { type: "beetle-leap", x: 3, y: 4 } as const;
  expect(isAmbushEvent(leap)).toBe(true);
  expect(ambushEffects(leap, particles)).toBeGreaterThan(0);
  expect(burst).toHaveBeenCalledWith(3, 4, expect.anything());
  burst.mockClear();
  expect(ambushEffects({ type: "beetle-bubbles", x: 0, y: 0 }, particles)).toBe(0);
  expect(burst).not.toHaveBeenCalled();
});
