import { describe, expect, it, vi } from "vitest";
import { PLANTS } from "../content/pearl.ts";
import { isPearlEvent, pearlEffects, type PearlEvent } from "./pearl-effects.ts";

const AT = { x: 12, y: 34 };

describe("the effects of the water pearl", () => {
  const shake = (event: PearlEvent, burst = vi.fn()) => pearlEffects(event, { burst } as never);

  it("knows its events", () => {
    expect(isPearlEvent({ type: "pearl-edge", ...AT })).toBe(true);
    expect(isPearlEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("shakes most for the last pearl, for the lily, and more in a long row", () => {
    const broken = { type: "plant-broken", ...AT, plant: "duckweed", row: 1 } as const;
    expect(shake({ ...broken, row: 8 })).toBeGreaterThan(shake(broken));
    expect(shake({ ...broken, plant: "snail" })).toBeGreaterThan(shake(broken));
    const burst = { type: "pearl-burst", ...AT, last: false } as const;
    expect(shake({ ...burst, last: true })).toBeGreaterThan(shake(burst));
    expect(shake({ type: "lily-open", ...AT })).toBeGreaterThan(0.4);
  });

  it("has scraps for each plant and drops for each bounce", () => {
    for (const plant of PLANTS) {
      const burst = vi.fn();
      shake({ type: "plant-hit", ...AT, plant }, burst);
      shake({ type: "plant-broken", ...AT, plant, row: 1 }, burst);
      expect(burst).toHaveBeenCalledTimes(4);
    }
    const bounces: PearlEvent[] = [
      { type: "pearl-roll", ...AT },
      { type: "pearl-back", ...AT, tray: false },
      { type: "pearl-push", ...AT },
      { type: "snail-bite", ...AT },
      { type: "pearl-net", ...AT },
      { type: "pearl-gift", ...AT, gift: "net" },
      { type: "picture-cleared", ...AT },
    ];
    for (const event of bounces) {
      const burst = vi.fn();
      shake(event, burst);
      expect(burst).toHaveBeenCalledWith(12, 34, expect.anything());
    }
    const quiet = vi.fn();
    shake({ type: "pearl-edge", ...AT }, quiet);
    shake({ type: "pond-current", ...AT, away: true }, quiet);
    expect(quiet).not.toHaveBeenCalled();
  });
});
