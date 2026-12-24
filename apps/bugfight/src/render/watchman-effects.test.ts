import { describe, expect, it, vi } from "vitest";
import type { Particles } from "./particles.ts";
import {
  CRYSTAL_CHIPS,
  isWatchmanEvent,
  WATCHMAN_CHIPS,
  watchmanEffects,
} from "./watchman-effects.ts";

describe("the effects of the Blind Watchman", () => {
  it("knows its events", () => {
    expect(isWatchmanEvent({ type: "watchman-shatter", x: 0, y: 0 })).toBe(true);
    expect(isWatchmanEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("throws pieces of crystal at the place of the event, and shakes more than a stomp", () => {
    const burst = vi.fn();
    const particles = { burst } as never as Particles;
    const shatter = watchmanEffects({ type: "watchman-shatter", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "chip" }));
    burst.mockClear();
    expect(watchmanEffects({ type: "watchman-stomp", x: 0, y: 0 }, particles)).toBeLessThan(
      shatter,
    );
    burst.mockClear();
    expect(watchmanEffects({ type: "watchman-lock", x: 0, y: 0 }, particles)).toBe(0);
    expect(burst).not.toHaveBeenCalled();
  });

  it("has no pink: only its splinters hurt", () => {
    for (const color of [...WATCHMAN_CHIPS.colors, ...CRYSTAL_CHIPS.colors])
      expect(color.getHexString()).not.toBe("ff2e88");
  });
});
