import { describe, expect, it, vi } from "vitest";
import type { SimEvent } from "../sim/events.ts";
import { centipedeEffects, isCentipedeEvent, segmentBursts } from "./centipede-effects.ts";
import type { Particles } from "./particles.ts";

const died = (id: number, kind: "centipede" | "centipedesegment"): SimEvent => ({
  type: "enemy-died",
  id,
  kind,
  x: 0,
  y: 0,
});

describe("the effects of the giant centipede", () => {
  it("knows its events", () => {
    expect(isCentipedeEvent({ type: "centipede-burst", x: 0, y: 0 })).toBe(true);
    expect(isCentipedeEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("starts the bursts at the place of the event. The burst out of the leaves shakes the most", () => {
    const burst = vi.fn();
    const particles = { burst } as never as Particles;
    const hard = centipedeEffects({ type: "centipede-burst", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "chip" }));
    expect(centipedeEffects({ type: "centipede-lurk", x: 0, y: 0 }, particles)).toBe(0);
    expect(centipedeEffects({ type: "centipede-dig", x: 0, y: 0 }, particles)).toBeLessThan(hard);
  });

  it("at its death, its segments burst one after the other, from its tail to its head", () => {
    const events = [died(1, "centipede"), ...[2, 3, 4].map((id) => died(id, "centipedesegment"))];
    const bursts = segmentBursts(events);
    expect([...bursts.keys()]).toEqual([4, 3, 2]);
    expect(bursts.get(2)!).toBeGreaterThan(bursts.get(4)!);
    // A segment that breaks off in the fight bursts at once.
    expect(segmentBursts([died(4, "centipedesegment")]).size).toBe(0);
  });
});
