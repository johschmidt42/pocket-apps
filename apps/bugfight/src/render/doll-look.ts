import { CircleGeometry, Color, Group, Mesh, MeshBasicMaterial, RingGeometry } from "three";
import { ease } from "../models/pose.ts";
import { DOLL_TICKS } from "../sim/specials.ts";
import type { Burst } from "./particles.ts";
import type { BurstLook, FlightLook, SpecialLook } from "./special-looks.ts";

/**
 * The look of the bark doll.
 * - The flight: Seven tosses it just above himself. It turns over once in a small arc, and its shadow stays on the
 *   ground.
 * - The landing (its "burst"): a puff of bark dust and a warm ring. The doll itself then stands in the field: its picture
 *   is in `doll-view.ts`.
 */

/** The figure of the doll is small: the picture shows it this many times as large, so that the eye finds it at once. */
export const DOLL_LOOK_SIZE = 2.2;
/** The doll is this much larger at the top of its arc. */
const ARC_GROWTH = 0.45;
/** Its shadow is this far under it at the top of the arc. */
const SHADOW_DROP = 22;
/** The ring of the landing: its radius and its time. */
const RING = { radius: 46, seconds: 0.35 };

/** The dust of the bark when the doll lands. */
export const BARK_DUST: Burst = {
  count: 14,
  colors: [new Color("#a7764e"), new Color("#7a5034"), new Color("#c9a27a")],
  slowest: 40,
  fastest: 200,
  size: 3.4,
  seconds: 0.45,
  fall: 140,
};

/** The splinters when the time of the doll is over. */
export const BARK_SPLINTERS: Burst = {
  count: 22,
  colors: [new Color("#8a5a36"), new Color("#4a2c18"), new Color("#c9a27a")],
  slowest: 80,
  fastest: 320,
  size: 4.4,
  seconds: 0.6,
  fall: 260,
};

function dollFlight(): FlightLook {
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
      return (shot, alpha) => {
        const part = Math.min((shot.age + alpha) / DOLL_TICKS, 1);
        const height = Math.sin(part * Math.PI);
        spin.scale.setScalar(DOLL_LOOK_SIZE * (1 + ARC_GROWTH * height));
        // One turn over its back in the air: it lands on its feet.
        spin.rotation.set(part * 2 * Math.PI, 0, 0);
        ground.position.set(height * 8, -height * SHADOW_DROP, -30);
        ground.scale.setScalar(11 * (1 - 0.3 * height));
      };
    },
    dispose() {
      disc.dispose();
      shadow.dispose();
    },
  };
}

function dollLanding(): BurstLook {
  const ring = new RingGeometry(0.8, 1, 36);
  return {
    add(x, y) {
      const group = new Group();
      group.position.set(x, y, 0);
      const light = new MeshBasicMaterial({
        color: "#ffd27a",
        transparent: true,
        depthWrite: false,
      });
      group.add(new Mesh(ring, light));
      return {
        group,
        move(seconds) {
          const part = Math.min(seconds / RING.seconds, 1);
          group.scale.setScalar(RING.radius * (0.3 + 0.7 * ease(part)));
          light.opacity = 0.7 * (1 - part);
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
}

export const DOLL_LOOK: SpecialLook = {
  flight: dollFlight,
  burst: dollLanding,
  launch: null,
  trail: [],
  burstParticles: [BARK_DUST],
  trauma: 0.05,
};
