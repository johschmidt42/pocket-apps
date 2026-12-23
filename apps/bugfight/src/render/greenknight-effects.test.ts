import { expect, it, vi } from "vitest";
import {
  greenKnightEffects,
  isGreenKnightEvent,
  type GreenKnightEvent,
} from "./greenknight-effects.ts";
import type { Particles } from "./particles.ts";

const at = { x: 3, y: 4 };

/** Shows an event. Returns the number of its bursts and its shake. */
function show(event: GreenKnightEvent): [number, number] {
  const burst = vi.fn();
  const shake = greenKnightEffects(event, { burst } as unknown as Particles);
  for (const call of burst.mock.calls) expect(call.slice(0, 2)).toEqual([3, 4]);
  return [burst.mock.calls.length, shake];
}

it("knows his events", () => {
  expect(isGreenKnightEvent({ type: "greenknight-land", ...at })).toBe(true);
  expect(isGreenKnightEvent({ type: "mantis-lock", ...at })).toBe(false);
});

it.each([
  "greenknight-land",
  "greenknight-fall",
  "greenknight-trip",
  "greenknight-leap",
  "greenknight-parry",
  "greenknight-shield",
  "greenknight-ricochet",
] as const)("%s throws up pieces and shakes the camera a little", (type) => {
  const [bursts, shake] = show({ type, ...at });
  expect(bursts).toBeGreaterThan(0);
  expect(shake).toBeGreaterThan(0);
  expect(shake).toBeLessThanOrEqual(0.5);
});

it("his ride and a plate that breaks off shake the camera, and the helmet loses petals of his crest", () => {
  expect(show({ type: "greenknight-ride", ...at, aimX: 1, aimY: 0 })[1]).toBeGreaterThan(0);
  const [helm] = show({ type: "greenknight-plate", ...at, plate: "helm", angle: 0 });
  const [croup] = show({ type: "greenknight-plate", ...at, plate: "croup", angle: 0 });
  expect(helm).toBe(croup + 1);
});

it.each([
  "greenknight-hop",
  "greenknight-step",
  "greenknight-crack",
  "greenknight-squire",
] as const)("%s is small: no shake", (type) => {
  expect(show({ type, ...at })).toEqual([type === "greenknight-crack" ? 2 : 1, 0]);
});

it("a swing shakes a little", () => {
  expect(show({ type: "greenknight-swing", ...at })).toEqual([0, 0.1]);
});

it.each([
  "greenknight-call",
  "greenknight-catch",
  "greenknight-chirp",
  "greenknight-crouch",
  "greenknight-kneel",
  "greenknight-level",
  "greenknight-lock",
  "greenknight-notice",
  "greenknight-return",
  "greenknight-salute",
  "greenknight-shadow",
  "greenknight-stop",
  "greenknight-throw",
  "greenknight-wind",
] as const)("%s has only a sound", (type) => {
  expect(show({ type, ...at })).toEqual([0, 0]);
});
