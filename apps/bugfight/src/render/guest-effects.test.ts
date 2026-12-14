import { describe, expect, it, vi } from "vitest";
import { WAVES } from "../content/waves.ts";
import { createState, type GameState } from "../sim/state.ts";
import { createGuestTrails, guestEffects, isGuestEvent } from "./guest-effects.ts";
import type { Particles } from "./particles.ts";

/** Particles that only count their bursts. */
function fakeParticles() {
  const burst = vi.fn();
  return { burst, particles: { burst } as never as Particles };
}

const withStates = (state: GameState, name: string): GameState => {
  for (const enemy of state.enemies) Object.assign(enemy, { state: name });
  return state;
};

describe("the effects of the harlequin ladybugs and the cuckoo wasps", () => {
  it("knows their events", () => {
    expect(isGuestEvent({ type: "cuckoo-open", x: 0, y: 0 })).toBe(true);
    expect(isGuestEvent({ type: "harlequin-command", x: 0, y: 0 })).toBe(true);
    expect(isGuestEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("a strike of a ball shakes the screen more than a bounce, a clink does not shake it", () => {
    const { burst, particles } = fakeParticles();
    const strike = guestEffects({ type: "cuckoo-strike", x: 5, y: 6 }, particles);
    expect(burst).toHaveBeenCalledWith(5, 6, expect.objectContaining({ look: "star" }));
    const bounce = guestEffects({ type: "cuckoo-bounce", x: 0, y: 0 }, particles);
    expect(strike).toBeGreaterThan(bounce);
    expect(guestEffects({ type: "cuckoo-clink", x: 0, y: 0 }, particles)).toBe(0);
  });

  it("the squad draws smoke in its show, and none in its formation", () => {
    const { burst, particles } = fakeParticles();
    const trails = createGuestTrails(particles);
    const state = createState(1, WAVES.harlequins);
    trails.emit(withStates(state, "showing"), [], 0, 0.05);
    expect(burst.mock.calls.length).toBeGreaterThanOrEqual(7);
    burst.mockClear();
    trails.emit(withStates(state, "holding"), [], 0.05, 0.05);
    expect(burst).not.toHaveBeenCalled();
  });

  it("a hit splashes bitter drops, and one that was shot down smokes for a while", () => {
    const { burst, particles } = fakeParticles();
    const trails = createGuestTrails(particles);
    const state = withStates(createState(1, WAVES.harlequins), "holding");
    trails.emit(state, [{ type: "enemy-hit", id: 1, kind: "harlequin" }], 0, 0.01);
    trails.emit(state, [{ type: "enemy-hit", id: 1, kind: "beetle" }], 0, 0.01);
    expect(burst).toHaveBeenCalledTimes(1);
    burst.mockClear();
    const died = { type: "enemy-died", id: 99, kind: "harlequin", x: 7, y: 8 } as const;
    trails.emit(state, [died], 0, 0.1);
    expect(burst).toHaveBeenCalledTimes(2);
    trails.emit(state, [], 0.1, 0.7);
    burst.mockClear();
    trails.emit(state, [], 0.8, 0.1);
    expect(burst).not.toHaveBeenCalled();
    trails.emit(state, [died], 0.9, 0.1);
    trails.reset();
    burst.mockClear();
    trails.emit(state, [], 1, 0.1);
    expect(burst).not.toHaveBeenCalled();
  });

  it("a flying cuckoo wasp sparkles, its ball leaves a trail, a dizzy one has none", () => {
    const { burst, particles } = fakeParticles();
    const trails = createGuestTrails(particles);
    const state = createState(1, WAVES.cuckoowasps);
    for (const [name, count] of [
      ["gliding", 5],
      ["balled", 5],
      ["dizzy", 0],
    ] as const) {
      burst.mockClear();
      trails.emit(withStates(state, name), [], 0, 0.25);
      expect(burst).toHaveBeenCalledTimes(count);
    }
  });
});
