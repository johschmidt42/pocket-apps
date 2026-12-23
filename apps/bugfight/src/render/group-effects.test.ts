import { expect, it, vi } from "vitest";
import type { SimEvent } from "../sim/events.ts";
import { groupEffects, isGroupEvent } from "./group-effects.ts";
import { createParticles } from "./particles.ts";

it("shows an event with the effects of its group", () => {
  const particles = createParticles(1);
  const burst = vi.spyOn(particles, "burst");
  const event = { type: "greenknight-land", x: 10, y: 20 } as const;
  expect(isGroupEvent(event)).toBe(true);
  expect(groupEffects(event, particles)).toBeGreaterThan(0);
  expect(burst).toHaveBeenCalled();
});

it("leaves the other events to `effects.ts`", () => {
  expect(isGroupEvent({ type: "boss-roar", x: 0, y: 0 } as SimEvent)).toBe(false);
});
