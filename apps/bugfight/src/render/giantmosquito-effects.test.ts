import { describe, expect, it, vi } from "vitest";
import { BELLY_BURST_SECONDS } from "../models/giantmosquito.ts";
import {
  giantMosquitoEffects,
  isGiantMosquitoEvent,
  mosquitoDeath,
} from "./giantmosquito-effects.ts";
import type { Particles } from "./particles.ts";

const setup = () => {
  const burst = vi.fn();
  return { burst, particles: { burst } as never as Particles };
};

describe("the effects of the giant mosquito", () => {
  it("knows her events", () => {
    expect(isGiantMosquitoEvent({ type: "giant-mosquito-sip", x: 0, y: 0 })).toBe(true);
    expect(isGiantMosquitoEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("starts the bursts at the place of the event: a stab in a leaf shakes more than a stitch", () => {
    const { burst, particles } = setup();
    const stuck = giantMosquitoEffects({ type: "giant-mosquito-stuck", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "chip" }));
    const stitch = { type: "giant-mosquito-stab", x: 0, y: 0, kind: "stitch" } as const;
    expect(giantMosquitoEffects(stitch, particles)).toBeLessThan(stuck);
    expect(giantMosquitoEffects({ ...stitch, kind: "stab" }, particles)).toBeGreaterThan(0.2);
  });

  it("a leg splashes along its whole lane", () => {
    const { burst, particles } = setup();
    giantMosquitoEffects({ type: "giant-mosquito-slap", x: 0, y: 0, toX: 600, toY: 0 }, particles);
    expect(Math.max(...burst.mock.calls.map(([x]) => Number(x)))).toBeGreaterThan(500);
  });

  it("at her death, her belly bursts one time as a firework, and at the end she sinks", () => {
    const { burst, particles } = setup();
    const at = { x: 100, y: 0 };
    expect(mosquitoDeath(at, 0, 0.1, 1.8, particles)).toBeGreaterThan(0);
    expect(burst).not.toHaveBeenCalled();
    expect(mosquitoDeath(at, 0.79, BELLY_BURST_SECONDS, 1.8, particles)).toBe(0.8);
    const first = burst.mock.calls.length;
    expect(first).toBeGreaterThan(1);
    expect(mosquitoDeath(at, BELLY_BURST_SECONDS, 0.81, 1.8, particles)).toBe(0);
    expect(burst).toHaveBeenCalledTimes(first);
    mosquitoDeath(at, 0.81, 1.5, 1.8, particles);
    expect(burst).toHaveBeenCalledTimes(first + 3);
    mosquitoDeath(at, 1.79, 1.81, 1.8, particles);
    expect(burst).toHaveBeenLastCalledWith(100, 0, expect.objectContaining({ look: "spark" }));
  });
});
