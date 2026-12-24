import { describe, expect, it, vi } from "vitest";
import { caveJumperEffects, isCaveJumperEvent } from "./cave-jumpers-effects.ts";

const AT = { x: 12, y: 34 };

describe("the effects of the springtails, the cave crickets and the trapdoor spiders", () => {
  it("knows their events", () => {
    expect(isCaveJumperEvent({ type: "trapdoor-open", ...AT })).toBe(true);
    expect(isCaveJumperEvent({ type: "wave-cleared" })).toBe(false);
  });

  it.each([
    { event: { type: "springtail-crouch" }, shakes: false },
    { event: { type: "springtail-flip", wild: false }, shakes: false },
    { event: { type: "springtail-flip", wild: true }, shakes: false },
    { event: { type: "springtail-land" }, shakes: false },
    { event: { type: "springtail-bump" }, shakes: true },
    { event: { type: "cavecricket-found" }, shakes: false },
    { event: { type: "cavecricket-crouch" }, shakes: false },
    { event: { type: "cavecricket-leap" }, shakes: true },
    { event: { type: "cavecricket-land" }, shakes: true },
    { event: { type: "trapdoor-dig" }, shakes: false },
    { event: { type: "trapdoor-trip" }, shakes: false },
    { event: { type: "trapdoor-tremble" }, shakes: false },
    { event: { type: "trapdoor-open" }, shakes: true },
    { event: { type: "trapdoor-snap" }, shakes: true },
    { event: { type: "trapdoor-shoot" }, shakes: false },
    { event: { type: "trapdoor-close" }, shakes: true },
  ] as const)("shows $event.type at its place", ({ event, shakes }) => {
    const burst = vi.fn();
    const shake = caveJumperEffects({ ...event, ...AT }, { burst } as never);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.anything());
    expect(shake > 0).toBe(shakes);
  });
});
