import { describe, expect, it, vi } from "vitest";
import { COAL_STUFFS, FOSSILS, LUMP_SIZES } from "../content/coal.ts";
import { coalEffects, isCoalEvent, type CoalEvent } from "./coal-effects.ts";

const AT = { x: 12, y: 34 };
const BREAK = { type: "lump-break", ...AT, stuff: "coal", dust: false, last: false } as const;

describe("the effects of the coal chute", () => {
  const shake = (event: CoalEvent, burst = vi.fn()) => coalEffects(event, { burst } as never);

  it("knows its events", () => {
    expect(isCoalEvent({ type: "chute-rattle", ...AT })).toBe(true);
    expect(isCoalEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("shakes more for a larger lump", () => {
    const shakes = LUMP_SIZES.map((size) => shake({ ...BREAK, size }));
    expect(shakes).toEqual(shakes.toSorted((one, other) => one - other));
    const tips = LUMP_SIZES.map((size) => shake({ type: "lump-tip", ...AT, size }));
    expect(tips[0]).toBe(0);
    expect(tips[3]).toBeGreaterThan(0.3);
    const burst = { type: "briquette-burst", ...AT } as const;
    expect(shake({ ...burst, wild: true })).toBeGreaterThan(shake({ ...burst, wild: false }));
  });

  it("has chips for each stuff, sparks for pyrite and gold for the last lump", () => {
    for (const stuff of COAL_STUFFS) {
      const burst = vi.fn();
      shake({ ...BREAK, size: "middle", stuff }, burst);
      expect(burst).toHaveBeenCalledTimes(stuff === "pyrite" ? 3 : 2);
    }
    const burst = vi.fn();
    shake({ ...BREAK, size: "small", last: true }, burst);
    expect(burst).toHaveBeenCalledTimes(3);
  });

  it("shows each other event at its place", () => {
    const events: CoalEvent[] = [
      { type: "chute-rattle", ...AT },
      { type: "lump-bounce", ...AT },
      { type: "lump-push", ...AT },
      { type: "block-crack", ...AT },
      { type: "boot-squeak", ...AT },
      { type: "fossil-free", ...AT },
      ...FOSSILS.map((fossil) => ({ type: "fossil-wake", ...AT, fossil }) as const),
      { type: "load-done", ...AT, perfect: true },
      { type: "load-done", ...AT, perfect: false },
    ];
    for (const event of events) {
      const burst = vi.fn();
      shake(event, burst);
      expect(burst).toHaveBeenCalledWith(12, 34, expect.anything());
    }
  });
});
