import { describe, expect, it, vi } from "vitest";
import { autumnFlierEffects, isAutumnFlierEvent } from "./autumn-fliers-effects.ts";

const AT = { x: 12, y: 34 };

describe("the effects of the red admirals, the acorn weevils and the winter moths", () => {
  it("knows their events", () => {
    expect(isAutumnFlierEvent({ type: "weevil-bore", ...AT })).toBe(true);
    expect(isAutumnFlierEvent({ type: "wave-cleared" })).toBe(false);
  });

  it.each([
    { event: { type: "admiral-puff" }, shakes: false },
    { event: { type: "admiral-hiccup" }, shakes: true },
    { event: { type: "admiral-whizz" }, shakes: true },
    { event: { type: "admiral-bump" }, shakes: true },
    { event: { type: "weevil-land" }, shakes: false },
    { event: { type: "weevil-bore" }, shakes: false },
    { event: { type: "weevil-spin" }, shakes: true },
    { event: { type: "weevil-stuck" }, shakes: false },
    { event: { type: "weevil-free" }, shakes: true },
    { event: { type: "weevilacorn-aim" }, shakes: false },
    { event: { type: "weevilacorn-roll" }, shakes: true },
    { event: { type: "weevilacorn-bounce" }, shakes: true },
    { event: { type: "weevilacorn-hit" }, shakes: false },
    { event: { type: "weevilacorn-bowl" }, shakes: true },
    { event: { type: "weevilacorn-break" }, shakes: true },
    { event: { type: "icestar-new" }, shakes: false },
    { event: { type: "icestar-warn" }, shakes: false },
    { event: { type: "icestar-burst", big: false }, shakes: true },
    { event: { type: "icestar-burst", big: true }, shakes: true },
    { event: { type: "icestar-break", reach: 120 }, shakes: true },
    { event: { type: "wintermoth-call" }, shakes: false },
    { event: { type: "wintermoth-pair" }, shakes: false },
  ] as const)("shows $event.type at its place", ({ event, shakes }) => {
    const burst = vi.fn();
    const shake = autumnFlierEffects({ ...event, ...AT }, { burst } as never);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.anything());
    expect(shake > 0).toBe(shakes);
  });
});
