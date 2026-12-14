import { describe, expect, it, vi } from "vitest";
import { isPondEvent, pondEffects, type PondEvent } from "./pond-weather-effects.ts";

const AT = { x: 12, y: 34 };

/** The shake of an event, and the number of its bursts. */
function show(event: PondEvent) {
  const burst = vi.fn();
  return { shake: pondEffects(event, { burst } as never), bursts: burst.mock.calls.length };
}

describe("the effects of the frog and the thunderstorm", () => {
  it("knows their events", () => {
    expect(isPondEvent({ type: "frog-open", ...AT })).toBe(true);
    expect(isPondEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("shakes the picture most for the last lightning, and a little for the others", () => {
    const strike = { type: "storm-strike", ...AT, count: 4, finale: false } as const;
    expect(show({ ...strike, finale: true }).shake).toBeGreaterThan(show(strike).shake * 2);
    expect(show({ ...strike, count: 9 }).shake).toBeGreaterThan(show(strike).shake);
    expect(show({ type: "storm-gust", side: 1 }).shake).toBeLessThan(0.1);
  });

  it("has drops, stars or sparks for what happens on the water", () => {
    const loud = ["frog-come", "frog-dive", "frog-tongue", "frog-croak", "frog-dazed"] as const;
    for (const type of loud) expect(show({ type, ...AT }).bursts).toBeGreaterThan(0);
    expect(show({ type: "frog-ouch", id: 1, ...AT }).bursts).toBe(2);
    expect(show({ type: "nut-clink", id: 1, ...AT }).bursts).toBe(1);
    expect(show({ type: "cleg-zapped", id: 1, ...AT, count: 1, strike: 1 }).bursts).toBe(2);
    const caught = { type: "midge-caught", id: 1, ...AT, count: 1 } as const;
    expect(show({ ...caught, lured: true }).shake).toBeGreaterThan(
      show({ ...caught, lured: false }).shake,
    );
    expect(show({ type: "frog-gulp", ...AT, count: 3 }).bursts).toBe(0);
  });

  it("has only a sound and a picture of the view for the signals", () => {
    const quiet = ["frog-open", "frog-close", "midges-fly", "cattails-rise"] as const;
    for (const type of quiet) expect(show({ type, ...AT })).toEqual({ shake: 0, bursts: 0 });
  });
});
