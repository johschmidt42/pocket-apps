import { describe, expect, it, vi } from "vitest";
import {
  deathwatchEffects,
  isDeathwatchEvent,
  OAK_CHIPS,
  type DeathwatchEvent,
} from "./deathwatch-effects.ts";

const at = { x: 12, y: 34 };

/** The shake of the picture after this event, and the number of its bursts. */
function shown(event: DeathwatchEvent) {
  const burst = vi.fn();
  const shake = deathwatchEffects(event, { burst } as never);
  return { shake, burst, bursts: burst.mock.calls.length };
}

describe("the effects of the Deathwatch", () => {
  it("knows its events", () => {
    expect(isDeathwatchEvent({ type: "deathwatch-out", ...at })).toBe(true);
    expect(isDeathwatchEvent({ type: "wave-cleared" })).toBe(false);
    expect(OAK_CHIPS.count).toBeGreaterThan(0);
  });

  it("a knock is harder each time", () => {
    const knock = (power: number) => shown({ type: "deathwatch-knock", ...at, power });
    expect(knock(3).shake).toBeGreaterThan(knock(1).shake);
    expect(knock(1).burst).toHaveBeenCalledWith(12, 34, expect.anything());
  });

  it("the burst of the barrel is the hardest one", () => {
    const burst = shown({ type: "deathwatch-burst", ...at, turn: 0 });
    expect(burst.bursts).toBeGreaterThan(2);
    for (const type of [
      ...(["deathwatch-out", "deathwatch-strike", "deathwatch-crash"] as const),
      ...(["deathwatch-cork", "deathwatch-stave", "deathwatch-spit"] as const),
    ])
      expect(shown({ type, ...at }).shake).toBeLessThan(burst.shake);
  });

  it("the pendulum and the clock shake the picture only a little", () => {
    expect(shown({ type: "deathwatch-swing", ...at })).toMatchObject({ shake: 0.05, bursts: 0 });
    expect(shown({ type: "deathwatch-tick", ...at, hard: false }).shake).toBeLessThan(0.2);
  });
});
