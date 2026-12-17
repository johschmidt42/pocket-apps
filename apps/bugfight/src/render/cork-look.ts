import {
  AdditiveBlending,
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CHAMPAGNE_CORK } from "../content/weapons.ts";
import { ease } from "../models/pose.ts";
import type { Burst } from "./particles.ts";
import type { BurstLook, FlightLook, SpecialLook } from "./special-looks.ts";
import { GLOW, ONE_PASS } from "./stage.ts";

/**
 * The look of the champagne cork.
 * - The flight: the cork tumbles very fast, with a golden streak behind it that shows its way: the player sees each bounce.
 * - The burst: a cloud of cream foam with the size of the burst, and golden drops.
 */

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The cork turns over this many radians per second. */
const TUMBLE = 26;
/** The streak behind the cork: its length and its width at the cork. */
const STREAK = { length: 130, wide: 24 };
/** The foam of the burst grows in this time, and then goes away until the end. */
const FOAM_SECONDS = { grow: 0.16, all: 0.5 };
/** The lumps of the foam cloud: their number in the outer ring, and their size as a part of the cloud. */
const LUMPS = { count: 9, size: 0.36 };

const FOAM_COLORS = [new Color("#ffffff"), new Color("#fff3cf"), new Color("#f7e3b0")];
const DROPS = [glow("#ffd75a"), new Color("#ffe9a0"), new Color("#f2b93c")];

/** The foam that shoots out of the bottle with the cork. */
const POP: Burst = {
  look: "puff",
  count: 9,
  colors: FOAM_COLORS,
  slowest: 40,
  fastest: 260,
  size: 15,
  seconds: 0.4,
  fall: 120,
};
/** Small bubbles behind the cork. */
const FIZZ: Burst = {
  look: "dot",
  count: 1,
  colors: DROPS,
  slowest: 10,
  fastest: 70,
  size: 4,
  seconds: 0.4,
  fall: 90,
};
const BURST_FOAM: Burst = {
  look: "puff",
  count: 10,
  colors: FOAM_COLORS,
  slowest: 60,
  fastest: 300,
  size: 17,
  seconds: 0.5,
  fall: 160,
};
const BURST_DROPS: Burst = {
  look: "dot",
  count: 18,
  colors: DROPS,
  slowest: 140,
  fastest: 480,
  size: 5,
  seconds: 0.55,
  fall: 420,
};

function corkFlight(): FlightLook {
  // A long thin triangle: wide at the cork, with its tip behind it. It gets clear to its tip.
  const streak = new BufferGeometry();
  const { length, wide } = STREAK;
  streak.setAttribute(
    "position",
    new Float32BufferAttribute([0, wide / 2, 0, -length, 0, 0, 0, -wide / 2, 0], 3),
  );
  streak.setAttribute(
    "color",
    new Float32BufferAttribute([1, 0.82, 0.36, 0, 0, 0, 1, 0.82, 0.36], 3),
  );
  const light = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
    ...ONE_PASS,
  });
  return {
    dress(holder, spin) {
      const tail = new Mesh(streak, light);
      tail.name = "streak";
      tail.position.z = -20;
      holder.add(tail);
      return (shot, _, time) => {
        spin.scale.setScalar(1.15);
        spin.rotation.set(0, time * 5, -time * TUMBLE);
        tail.rotation.z = Math.atan2(shot.speedY, shot.cork?.speedX ?? 0);
        // Just after the launch, the streak is short: it does not start behind Seven.
        tail.scale.x = Math.min(0.2 + time * 8, 1);
      };
    },
    dispose() {
      streak.dispose();
      light.dispose();
    },
  };
}

/** A cloud of foam with the radius 1: lumps in a ring around a big one. */
function cloudGeometry(): BufferGeometry {
  const lumps = Array.from({ length: LUMPS.count }, (_, index) => {
    const angle = (index / LUMPS.count) * 2 * Math.PI;
    const size = LUMPS.size * (index % 2 === 0 ? 1 : 0.78);
    return new CircleGeometry(size, 20).translate(
      Math.cos(angle) * (1 - size),
      Math.sin(angle) * (1 - size),
      0,
    );
  });
  const parts = [new CircleGeometry(0.72, 28), ...lumps];
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}

function corkBurst(): BurstLook {
  const cloud = cloudGeometry();
  const ring = new RingGeometry(0.9, 1, 44);
  return {
    add(x, y) {
      const group = new Group();
      group.position.set(x, y, 0);
      const material = (color: string) =>
        new MeshBasicMaterial({ color, transparent: true, depthWrite: false });
      const shade = material("#c99a4a");
      const foam = material("#fff6dc");
      const edge = material("#ffd75a");
      const under = new Mesh(cloud, shade);
      const over = new Mesh(cloud, foam);
      const line = new Mesh(ring, edge);
      over.position.set(-0.02, 0.03, 1);
      over.scale.setScalar(0.93);
      line.position.z = 2;
      const lumps = new Group();
      lumps.rotation.z = (x + y) % 1.4;
      lumps.add(under, over);
      group.add(lumps, line);
      return {
        group,
        move(seconds) {
          const part = Math.min(seconds / FOAM_SECONDS.all, 1);
          const grown = ease(Math.min(seconds / FOAM_SECONDS.grow, 1));
          const gone = Math.max(
            (seconds - FOAM_SECONDS.grow) / (FOAM_SECONDS.all - FOAM_SECONDS.grow),
            0,
          );
          const radius = CHAMPAGNE_CORK.blastRadius;
          lumps.scale.setScalar(radius * (0.25 + 0.65 * grown));
          line.scale.setScalar(radius * (0.4 + 0.6 * grown));
          foam.opacity = 0.9 * (1 - gone);
          shade.opacity = 0.7 * (1 - gone);
          edge.opacity = 1 - part;
          return part < 1;
        },
        dispose() {
          shade.dispose();
          foam.dispose();
          edge.dispose();
        },
      };
    },
    dispose() {
      cloud.dispose();
      ring.dispose();
    },
  };
}

export const CORK_LOOK: SpecialLook = {
  flight: corkFlight,
  burst: corkBurst,
  launch: POP,
  trail: [{ burst: FIZZ, perSecond: 40, behind: 0 }],
  burstParticles: [BURST_FOAM, BURST_DROPS],
  trauma: 0.16,
};
