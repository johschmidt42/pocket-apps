import { describe, expect, it, vi } from "vitest";
import {
  cellarHazardEffects,
  isCellarHazardEvent,
  type CellarHazardEvent,
} from "./cellar-hazard-effects.ts";

const AT = { x: 12, y: 34 };

/** The shake of an event, and the number of its bursts. */
function show(event: CellarHazardEvent) {
  const burst = vi.fn();
  return { shake: cellarHazardEffects(event, { burst } as never), bursts: burst.mock.calls.length };
}

describe("the effects of the mousetraps and the candles", () => {
  it("knows their events", () => {
    expect(isCellarHazardEvent({ type: "trap-lands", ...AT })).toBe(true);
    expect(isCellarHazardEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("has crumbs and splinters for a trap, and more for a great chain and the paw", () => {
    const snap = show({ type: "trap-snap", ...AT, kind: "single" });
    const great = show({ type: "trap-great", ...AT, count: 25 });
    const slam = show({ type: "paw-slam", ...AT });
    expect(snap.bursts).toBe(3);
    expect(great.shake).toBeGreaterThan(snap.shake * 3);
    expect(slam.shake).toBeGreaterThan(great.shake);
  });

  it("fires crumbs over the whole field when the giant trap catches the paw", () => {
    const caught = show({ type: "paw-caught", ...AT, lured: true });
    expect(caught.bursts).toBeGreaterThan(12);
    expect(caught.shake).toBeGreaterThan(show({ type: "giant-lands", ...AT }).shake);
  });

  it("has a burst for each thing that happens at a place", () => {
    const loud = [
      ...([
        "trap-lands",
        "trap-hops",
        "bait-breaks",
        "jar-clink",
        "cricket-nibbles",
        "trap-push",
      ] as const),
      ...(["candle-out", "moths-squeak", "vault-drop-hit", "vault-spray"] as const),
      ...(["vault-splash", "dark-bites"] as const),
    ];
    for (const type of loud) expect(show({ type, ...AT }).bursts).toBeGreaterThan(0);
    expect(show({ type: "candle-lit", ...AT, number: 2 }).bursts).toBe(1);
    expect(show({ type: "candle-blaze", ...AT, count: 6 }).bursts).toBe(2);
    expect(show({ type: "cricket-caught", id: 1, ...AT }).bursts).toBe(2);
  });

  it("only shakes the picture a little for the great gust and the rattling traps", () => {
    expect(show({ type: "great-gust" })).toEqual({ shake: 0.3, bursts: 0 });
    expect(show({ type: "traps-wake", ...AT })).toEqual({ shake: 0.12, bursts: 0 });
  });

  it("leaves the signals to the sounds and the views", () => {
    const quiet: CellarHazardEvent[] = [
      { type: "draft-warn", side: 1, y: 0 },
      { type: "draft-blows", side: 1, y: 0 },
      { type: "trap-clicks", ...AT },
      { type: "paw-mark", ...AT },
      { type: "mouse-squeaks", ...AT },
      { type: "dark-comes" },
      { type: "trap-chain", ...AT, chain: 1, number: 2 },
      { type: "lid-turns", ...AT },
      { type: "cricket-chirp", ...AT },
      { type: "candle-chime", ...AT, count: 2 },
      { type: "vault-drip", ...AT },
    ];
    for (const event of quiet) expect(show(event)).toEqual({ shake: 0, bursts: 0 });
  });
});
