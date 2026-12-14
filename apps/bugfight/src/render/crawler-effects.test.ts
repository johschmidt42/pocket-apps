import { describe, expect, it, vi } from "vitest";
import { WAVES } from "../content/waves.ts";
import { createState } from "../sim/state.ts";
import type { Particles } from "./particles.ts";
import { crawlerEffects, crawlerTrails, isCrawlerEvent } from "./crawler-effects.ts";

const fake = () => {
  const burst = vi.fn();
  return { burst, particles: { burst } as never as Particles };
};
const AT = { x: 12, y: 34 };

describe("the effects of the runners on the floor", () => {
  it("knows their events", () => {
    expect(isCrawlerEvent({ type: "woodlouse-curl", ...AT })).toBe(true);
    expect(isCrawlerEvent({ type: "wave-cleared" })).toBe(false);
  });

  it.each([
    { type: "woodlouse-curl", ...AT },
    { type: "woodlouse-push", ...AT },
    { type: "woodlouse-open", ...AT },
    { type: "woodlouse-tick", ...AT, speed: 400 },
    { type: "cockroach-squeeze", ...AT },
    { type: "cockroach-panic", ...AT },
    { type: "cockroach-rush", ...AT },
    { type: "cockroach-headless", ...AT, id: 1, aimX: 0, aimY: 1 },
    { type: "cockroach-bump", ...AT },
  ] as const)("shows $type at its place", (event) => {
    const { burst, particles } = fake();
    crawlerEffects(event, particles);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.anything());
  });

  it("gives a soft touch no dust, and a long chain golden stars and a shake", () => {
    const { burst, particles } = fake();
    expect(crawlerEffects({ type: "woodlouse-tick", ...AT, speed: 50 }, particles)).toBe(0);
    expect(burst).not.toHaveBeenCalled();
    const clack = (count: number, grains: number) =>
      crawlerEffects(
        { type: "woodlouse-clack", ...AT, speed: 300, count, chain: 1, grains },
        particles,
      );
    const short = clack(1, 0);
    expect(burst).toHaveBeenCalledTimes(1);
    expect(clack(6, 2)).toBeGreaterThan(short);
    expect(clack(7, 0)).toBeLessThan(0.2);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "star" }));
  });

  it("raises dust behind all that run at Seven, and behind no other one", () => {
    const { burst, particles } = fake();
    const state = createState(1, { ...WAVES.woodlice, ...WAVES.cockroaches });
    crawlerTrails(state, particles, 1, 0.1);
    expect(burst).not.toHaveBeenCalled();
    const louse = state.enemies.find(({ kind }) => kind === "woodlouse")!;
    const roach = state.enemies.find(({ kind }) => kind === "cockroach")!;
    Object.assign(louse, { state: "rolling", bowling: true });
    Object.assign(roach, { state: "rushing" });
    crawlerTrails(state, particles, 1, 0.1);
    expect(burst).toHaveBeenCalledTimes(2);
    crawlerTrails(state, particles, 1, 0);
    expect(burst).toHaveBeenCalledTimes(2);
  });
});
