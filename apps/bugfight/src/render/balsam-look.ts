import { CircleGeometry, Color, Group, Mesh, MeshBasicMaterial, RingGeometry } from "three";
import { ease } from "../models/pose.ts";
import { POD_TICKS } from "../sim/specials.ts";
import type { Burst } from "./particles.ts";
import type { BurstLook, FlightLook, SpecialLook } from "./special-looks.ts";

/**
 * The look of the touch-me-not.
 * - The flight: one fat pod tumbles in an arc. It grows to the top of the arc, and its shadow stays on the ground.
 * - The burst: the big pod opens with a light green flash, and its green shells fly off. The ripe pods that come out of
 *   it are not a burst: they stay in the field (`pods-view.ts`).
 */

/** The pod is this much larger at the top of its arc. */
const ARC_GROWTH = 0.5;
/** The shadow of the pod is this far under it at the top of the arc. */
const SHADOW_DROP = 30;
/** The pod turns over this many radians per second. */
const TUMBLE = 11;
/** The flash of the opening: its radius and its time. */
const FLASH = { radius: 74, seconds: 0.26 };

const GREENS = [new Color("#9ccb3a"), new Color("#cfe87a"), new Color("#5f8f2a")];

/** A few green crumbs behind the pod. */
const TRAIL: Burst = {
  count: 1,
  colors: GREENS,
  slowest: 5,
  fastest: 40,
  size: 3,
  seconds: 0.35,
  fall: 160,
};
/** The shells of the big pod fly off. */
const SHELLS: Burst = {
  look: "chip",
  count: 16,
  colors: GREENS,
  slowest: 120,
  fastest: 430,
  size: 6.5,
  seconds: 0.6,
  fall: 380,
};

function balsamFlight(): FlightLook {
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
        const part = Math.min((shot.age + alpha) / POD_TICKS, 1);
        const height = Math.sin(part * Math.PI);
        spin.scale.setScalar(1.2 * (1 + ARC_GROWTH * height));
        spin.rotation.set(0, time * 3, -time * TUMBLE);
        ground.position.set(height * 10, -height * SHADOW_DROP, -30);
        ground.scale.setScalar(12 * (1 - 0.3 * height));
      };
    },
    dispose() {
      disc.dispose();
      shadow.dispose();
    },
  };
}

function balsamBurst(): BurstLook {
  const ring = new RingGeometry(0.72, 1, 40);
  return {
    add(x, y) {
      const group = new Group();
      group.position.set(x, y, 0);
      const light = new MeshBasicMaterial({
        color: "#dff59a",
        transparent: true,
        depthWrite: false,
      });
      group.add(new Mesh(ring, light));
      return {
        group,
        move(seconds) {
          const part = Math.min(seconds / FLASH.seconds, 1);
          group.scale.setScalar(FLASH.radius * (0.2 + 0.8 * ease(part)));
          light.opacity = 0.8 * (1 - part);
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

export const BALSAM_LOOK: SpecialLook = {
  flight: balsamFlight,
  burst: balsamBurst,
  launch: null,
  trail: [{ burst: TRAIL, perSecond: 22, behind: 6 }],
  burstParticles: [SHELLS],
  trauma: 0.1,
};
