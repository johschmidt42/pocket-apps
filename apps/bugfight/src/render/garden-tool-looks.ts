import { CircleGeometry, Color, Group, Mesh, MeshBasicMaterial, RingGeometry } from "three";
import { ease } from "../models/pose.ts";
import { SAND_TICKS } from "../sim/specials.ts";
import type { Burst } from "./particles.ts";
import type { BurstLook, FlightLook, SpecialLook } from "./special-looks.ts";

/**
 * PROTOTYPE (2026-12-21): the looks of the whirl spring and of the funnel of the ant lion, in one file.
 * - The whirl spring has no flight. When it lets go, a ring of brass light grows around Seven, and sparks fly. Seven
 *   himself spins in `player-view.ts`; the stones are plain stones.
 * - The clump of sand tumbles in a small arc, and its shadow stays on the ground (as the pod of the touch-me-not). When
 *   it lands, grains of sand fly. The funnel itself is in `funnels-view.ts`.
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

/** The sparks of brass when the spring lets go. */
const SPRING_SPARKS: Burst = {
  count: 18,
  colors: [new Color("#ffd27a"), new Color("#d9a640"), new Color("#fff2c4")],
  slowest: 120,
  fastest: 420,
  size: 3,
  seconds: 0.4,
  fall: 0,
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

/** The spring has no flight: its special shot lives for one tick, and the view shows nothing of it. */
function noFlight(): FlightLook {
  return {
    dress(_holder, spin) {
      return () => {
        spin.visible = false;
      };
    },
    dispose() {
      // The look owns no geometry and no material.
    },
  };
}

export const SPRING_LOOK: SpecialLook = {
  flight: noFlight,
  burst: ringBurst("#ffd27a", 110, 0.5),
  launch: null,
  trail: [],
  burstParticles: [SPRING_SPARKS],
  trauma: 0.06,
};

export const FUNNEL_LOOK: SpecialLook = {
  flight: arcFlight(SAND_TICKS, 1.6, 9),
  burst: ringBurst("#f2dca0", 120, 0.35),
  launch: null,
  trail: [],
  burstParticles: [SAND_GRAINS],
  trauma: 0.08,
};
