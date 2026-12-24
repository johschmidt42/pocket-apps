import { expect, it, vi } from "vitest";
import {
  greatWeaverEffects,
  isGreatWeaverEvent,
  weaverDeath,
  type GreatWeaverEvent,
} from "./greatweaver-effects.ts";
import type { Particles } from "./particles.ts";

const at = { x: 3, y: 4 };

const particles = () => {
  const burst = vi.fn();
  return { burst, particles: { burst } as unknown as Particles };
};

/** Shows an event. Returns the number of its bursts and its shake. */
function show(event: GreatWeaverEvent): [number, number] {
  const fake = particles();
  const shake = greatWeaverEffects(event, fake.particles);
  for (const call of fake.burst.mock.calls) expect(call.slice(0, 2)).toEqual([3, 4]);
  return [fake.burst.mock.calls.length, shake];
}

it("knows her events", () => {
  expect(isGreatWeaverEvent({ type: "greatweaver-land", ...at })).toBe(true);
  expect(isGreatWeaverEvent({ type: "mantis-lock", ...at })).toBe(false);
});

it("a panel that tears throws rags and dew", () => {
  expect(show({ type: "greatweaver-tear", ...at, panel: 2 })[0]).toBe(2);
});

it.each([
  "greatweaver-land",
  "greatweaver-break",
  "greatweaver-rush",
  "greatweaver-climb",
  "greatweaver-rise",
  "greatweaver-star",
  "greatweaver-string",
  "greatweaver-hatch",
] as const)("%s throws up pieces and shakes the camera a little", (type) => {
  const [bursts, shake] = show({ type, ...at });
  expect(bursts).toBeGreaterThan(0);
  expect(shake).toBeGreaterThan(0);
  expect(shake).toBeLessThanOrEqual(0.55);
});

it.each(["greatweaver-knot", "greatweaver-answer", "greatweaver-net", "greatweaver-mend"] as const)(
  "%s is small: no shake",
  (type) => {
    const [bursts, shake] = show({ type, ...at });
    expect(bursts).toBeGreaterThan(0);
    expect(shake).toBe(0);
  },
);

it.each(["greatweaver-tremble", "greatweaver-pour"] as const)("%s only shakes", (type) => {
  const [bursts, shake] = show({ type, ...at });
  expect(bursts).toBe(0);
  expect(shake).toBeGreaterThan(0);
});

it.each(["greatweaver-pluck", "greatweaver-lock", "greatweaver-pant"] as const)(
  "%s has no effect: its sound and its marks are enough",
  (type) => {
    expect(show({ type, ...at })).toEqual([0, 0]);
  },
);

it("in her death the threads tear one after the other, and at the end dust comes up from the depth", () => {
  const { burst, particles: fake } = particles();
  const end = 1.8;
  let most = 0;
  for (let now = 0; now < end - 0.01; now += 0.02)
    most = Math.max(most, weaverDeath(at, now - 0.02, now, end, fake));
  const snaps = burst.mock.calls.length / 2;
  expect(snaps).toBeGreaterThan(14);
  expect(snaps).toBeLessThan(24);
  expect(most).toBeLessThan(0.7);
  burst.mockClear();
  expect(weaverDeath(at, end - 0.01, end, end, fake)).toBe(1);
  expect(burst).toHaveBeenCalledTimes(3);
  burst.mockClear();
  weaverDeath(at, end + 0.1, end + 0.2, end, fake);
  expect(burst).not.toHaveBeenCalled();
});
