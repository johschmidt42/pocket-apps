import { expect, it, vi } from "vitest";
import type { Particles } from "./particles.ts";
import { isThornKingEvent, thornKingEffects, type ThornKingEvent } from "./thornking-effects.ts";

const at = { x: 3, y: 4 };

/** Shows an event. Returns the number of its bursts and its shake. */
function show(event: ThornKingEvent): [number, number] {
  const burst = vi.fn();
  const shake = thornKingEffects(event, { burst } as unknown as Particles);
  return [burst.mock.calls.length, shake];
}

it("knows his events", () => {
  expect(isThornKingEvent({ type: "thornking-husk", ...at })).toBe(true);
  expect(isThornKingEvent({ type: "mantis-lock", ...at })).toBe(false);
});

it.each([
  "thornking-lift",
  "thornking-tickled",
  "thornking-sneeze",
  "thornking-throw",
  "thornking-husk",
  "thornking-bounce",
  "thornking-rake",
  "thornking-whack",
  "thornking-flip",
  "thornking-sink",
  "thornking-stop",
  "thornking-burst",
  "thornking-fling",
  "thornking-tremble",
] as const)("%s throws up pieces and shakes the camera a little", (type) => {
  const [bursts, shake] = show({ type, ...at });
  expect(bursts).toBeGreaterThan(0);
  expect(shake).toBeGreaterThan(0);
  expect(shake).toBeLessThanOrEqual(0.6);
});

it("the start of his ball throws leaves up", () => {
  expect(show({ type: "thornking-roll", ...at, aimX: 1, aimY: 0 })).toEqual([2, 0.15]);
});

it.each(["thornking-snore", "thornking-crawl", "thornking-pop", "thornking-wake"] as const)(
  "%s is small: no shake",
  (type) => {
    expect(show({ type, ...at })).toEqual([1, 0]);
  },
);

it.each(["thornking-heave", "thornking-wave"] as const)("%s only shakes", (type) => {
  expect(show({ type, ...at })).toEqual([0, 0.06]);
});

it.each([
  "thornking-curl",
  "thornking-gust",
  "thornking-hunt",
  "thornking-lock",
  "thornking-notice",
  "thornking-pant",
  "thornking-shiver",
  "thornking-sniff",
  "thornking-spines",
  "thornking-uncurl",
] as const)("%s has no effect of its own", (type) => {
  expect(show({ type, ...at })).toEqual([0, 0]);
});
