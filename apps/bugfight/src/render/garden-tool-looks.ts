import { CircleGeometry, Color, Group, Mesh, MeshBasicMaterial, RingGeometry } from "three";
import { ease } from "../models/pose.ts";
import { CAN_TICKS, SAND_TICKS } from "../sim/specials.ts";
import type { Burst } from "./particles.ts";
import type { BurstLook, FlightLook, SpecialLook } from "./special-looks.ts";

/**
 * PROTOTYPE (2026-12-21): the looks of the watering can and of the funnel of the ant lion, in one file.
 * - The flight: the thing tumbles in a small arc, and its shadow stays on the ground (as the pod of the touch-me-not).
 * - The burst: a ring of light, and drops of water or grains of sand. The wave and the funnel themselves are in
 *   `garden-tools-view.ts`.
 */

/** A flight in an arc of `ticks`. The figure is `scale` times as large, and it turns over `tumble` radians a second. */
function arcFlight(ticks: number, scale: number, tumble: number): () => FlightLook {
  return () => {
    const disc = new CircleGeometry(1, 24);
    const shadow = new MeshBasicMaterial({
      color: "#000000",
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    return {
      dress(holder, spin) {
        const ground = new Mesh(disc, shadow);
        ground.name = "shadow";
        holder.add(ground);
        return (shot, alpha, time) => {
          const part = Math.min((shot.age + alpha) / ticks, 1);
          const height = Math.sin(part * Math.PI);
          spin.scale.setScalar(scale * (1 + 0.45 * height));
          spin.rotation.set(0, 0, -time * tumble);
          ground.position.set(height * 8, -height * 24, -30);
          ground.scale.setScalar(11 * (1 - 0.3 * height));
        };
      },
      dispose() {
        disc.dispose();
        shadow.dispose();
      },
    };
  };
}

/** A ring of light that grows to `radius` in `seconds` and fades. */
function ringBurst(color: string, radius: number, seconds: number): () => BurstLook {
  return () => {
    const ring = new RingGeometry(0.72, 1, 40);
    return {
      add(x, y) {
        const group = new Group();
        group.position.set(x, y, 0);
        const light = new MeshBasicMaterial({ color, transparent: true, depthWrite: false });
        group.add(new Mesh(ring, light));
        return {
          group,
          move(age) {
            const part = Math.min(age / seconds, 1);
            group.scale.setScalar(radius * (0.2 + 0.8 * ease(part)));
            light.opacity = 0.75 * (1 - part);
            return part < 1;
          },
          dispose() {
            light.dispose();
          },
        };
      },
      dispose() {
        ring.dispose();
      },
    };
  };
}

/** The drops of water when the can tips over. */
export const CAN_SPLASH: Burst = {
  count: 26,
  colors: [new Color("#8fd3ff"), new Color("#d8f2ff"), new Color("#4aa6e0")],
  slowest: 80,
  fastest: 360,
  size: 4,
  seconds: 0.5,
  fall: 300,
};

/** The grains of sand when the funnel opens and when it closes. */
export const SAND_GRAINS: Burst = {
  count: 22,
  colors: [new Color("#d9bf86"), new Color("#a88a52"), new Color("#efe0b4")],
  slowest: 40,
  fastest: 220,
  size: 3.4,
  seconds: 0.5,
  fall: 200,
};

export const CAN_LOOK: SpecialLook = {
  flight: arcFlight(CAN_TICKS, 1.6, 4),
  burst: ringBurst("#bfe8ff", 90, 0.3),
  launch: null,
  trail: [],
  burstParticles: [CAN_SPLASH],
  trauma: 0.12,
};

export const FUNNEL_LOOK: SpecialLook = {
  flight: arcFlight(SAND_TICKS, 1.6, 9),
  burst: ringBurst("#f2dca0", 120, 0.35),
  launch: null,
  trail: [],
  burstParticles: [SAND_GRAINS],
  trauma: 0.08,
};
