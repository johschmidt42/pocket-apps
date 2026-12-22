import { CircleGeometry, Color, Group, Mesh, MeshBasicMaterial, RingGeometry } from "three";
import { MUZZLE_Y } from "../content/tuning.ts";
import { ease } from "../models/pose.ts";
import { GUST_TICKS } from "../sim/specials.ts";
import type { Burst } from "./particles.ts";
import type { BurstLook, FlightLook, SpecialLook } from "./special-looks.ts";

/**
 * PROTOTYPE (2026-12-21): the looks of the whirl spring and of the air vortex, in one file.
 * - The whirl spring has no flight. When it lets go, the screen shakes, a wide wave of air and a ring of brass light
 *   grow around Seven, and sparks fly (the user, 2026-12-22: the first look had too little punch). Seven
 *   himself spins in `player-view.ts`; the stones are plain stones.
 * - The gust tumbles in a small arc, and its shadow stays on the ground (as the pod of the touch-me-not). When it opens,
 *   bits of leaves fly. The vortex itself is in `vortex-view.ts`.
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

/** A ring of light that grows to `radius` in `seconds` and fades. `inner` is its inner edge, `opacity` its light. */
function ringBurst(
  color: string,
  radius: number,
  seconds: number,
  { inner = 0.72, opacity = 0.75 } = {},
): () => BurstLook {
  return () => {
    const ring = new RingGeometry(inner, 1, 64);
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
            light.opacity = opacity * (1 - part);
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

/** The wave of air of the whirl spring: a wide, pale ring, and a smaller ring of brass light in it. */
function airWave(): BurstLook {
  const air = ringBurst("#eef6ff", 270, 0.45, { inner: 0.93, opacity: 0.6 })();
  const brass = ringBurst("#ffd27a", 170, 0.5, { inner: 0.9 })();
  return {
    add(x, y) {
      // The burst is at the end of the barrel: the wave goes out from the middle of Seven.
      const parts = [air.add(0, 0), brass.add(0, 0)];
      const group = new Group();
      // The place is on the whole group: the size of the weapon makes it larger around this place.
      group.position.set(x, y - MUZZLE_Y, 0);
      for (const part of parts) group.add(part.group);
      return {
        group,
        move: (age) => parts.map((part) => part.move(age)).some(Boolean),
        dispose() {
          for (const part of parts) part.dispose();
        },
      };
    },
    dispose() {
      air.dispose();
      brass.dispose();
    },
  };
}

/** The sparks of brass when the spring lets go. */
const SPRING_SPARKS: Burst = {
  count: 34,
  colors: [new Color("#ffd27a"), new Color("#d9a640"), new Color("#fff2c4")],
  slowest: 120,
  fastest: 620,
  size: 3.6,
  seconds: 0.4,
  fall: 0,
};

/** The bits of leaves and the dust when the vortex opens and when it blows out. */
export const VORTEX_LEAVES: Burst = {
  count: 22,
  colors: [new Color("#7fa64a"), new Color("#c9b27a"), new Color("#eef6ff")],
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
  burst: airWave,
  launch: null,
  trail: [],
  burstParticles: [SPRING_SPARKS],
  trauma: 0.4,
};

export const VORTEX_LOOK: SpecialLook = {
  flight: arcFlight(GUST_TICKS, 1.6, 9),
  burst: ringBurst("#eef6ff", 140, 0.35),
  launch: null,
  trail: [],
  burstParticles: [VORTEX_LEAVES],
  trauma: 0.08,
};
