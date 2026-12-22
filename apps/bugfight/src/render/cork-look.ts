import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { CHAMPAGNE_CORK } from "../content/weapons.ts";
import { ease } from "../models/pose.ts";
import type { Burst } from "./particles.ts";
import { createPuffTexture, FOAM_COLORS as PAINTED_FOAM } from "./puff-painter.ts";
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
/** The burst lies over the enemies: they must show through it. */
const FOAM_OPACITY = 0.28;
/** The foam of the burst grows in this time. In the second half of its time, it goes away. */
const FOAM_SECONDS = { grow: 0.16, all: 0.75 };
const GOLD = glow("#ffd75a");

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

/** The burst: thick painted foam that swells up with a spring and slowly goes away, and a golden wave. */
function corkBurst(): BurstLook {
  const plane = new PlaneGeometry(2, 2);
  const texture = createPuffTexture(101, PAINTED_FOAM, 130);
  const ring = new RingGeometry(0.94, 1, 56);
  return {
    add(x, y) {
      const group = new Group();
      group.position.set(x, y, 0);
      const foam = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
      const edge = new MeshBasicMaterial({ color: GOLD, transparent: true, depthWrite: false });
      const cloud = new Mesh(plane, foam);
      const line = new Mesh(ring, edge);
      line.position.z = -1;
      group.add(line, cloud);
      return {
        group,
        move(seconds) {
          const part = Math.min(seconds / FOAM_SECONDS.all, 1);
          const grown = ease(Math.min(seconds / FOAM_SECONDS.grow, 1));
          const gone = Math.max(part * 2 - 1, 0);
          const radius = CHAMPAGNE_CORK.blastRadius;
          const spring = 0.12 * Math.exp(-seconds * 8) * Math.sin(seconds * 30);
          const size = radius * (0.2 + 0.85 * grown);
          cloud.scale.set(size * (1 + spring), size * (1 - spring), 1);
          line.scale.setScalar(radius * (0.4 + 0.85 * (1 - (1 - part) ** 3)));
          foam.opacity = FOAM_OPACITY * (1 - gone ** 2);
          edge.opacity = (1 - part) ** 2;
          return part < 1;
        },
        dispose() {
          foam.dispose();
          edge.dispose();
        },
      };
    },
    dispose() {
      plane.dispose();
      texture.dispose();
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
