import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { SNOWBERRIES } from "../content/weapons.ts";
import { ease } from "../models/pose.ts";
import { createGlowTexture } from "./glow-texture.ts";
import type { Burst } from "./particles.ts";
import type { BurstLook, FlightLook, SpecialLook } from "./special-looks.ts";
import { GLOW } from "./stage.ts";

/**
 * The look of the snowberries.
 * - The flight: white berries fly out in a fan. Each one tumbles, gets larger in the middle of its way (it flies in a low
 *   arc), and its shadow stays on the ground.
 * - The pop: a white flash, a ring with the size of the pop, and a star of torn skin. White bits of the skin fly off.
 *   It is cold and white, not a fire: the player knows it from the rocket and from the blast stones.
 */

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** A berry in its flight is this much larger in the middle of its way. Its shadow is this far under it there. */
const ARC_GROWTH = 0.45;
const SHADOW_DROP = 22;
/** A berry tumbles this many radians per second. */
const TUMBLE = 9;

/** The ring and the star of a pop last this long, the flash shorter. */
const POP_SECONDS = 0.3;
const FLASH_SECONDS = 0.12;
/** The points of the star of torn skin. */
const STAR_POINTS = 8;

/** The torn skin and the foam of the white flesh. */
const SKIN: Burst = {
  count: 7,
  colors: [new Color("#ffffff"), new Color("#e6f3ea"), new Color("#cfe0d6")],
  slowest: 90,
  fastest: 340,
  size: 5,
  seconds: 0.45,
  fall: 420,
  look: "chip",
};
const FOAM: Burst = {
  count: 4,
  colors: [new Color("#ffffff"), new Color("#eef6f0")],
  slowest: 20,
  fastest: 110,
  size: 13,
  seconds: 0.35,
  look: "puff",
};
/** Seven throws the handful: a few small green leaves of the twig. */
const LEAVES: Burst = {
  count: 8,
  colors: [new Color("#7fa653"), new Color("#a8c77a"), glow("#ffffff")],
  slowest: 60,
  fastest: 260,
  size: 6,
  seconds: 0.4,
  fall: 200,
  look: "chip",
};

/** The flight: the berry and its shadow on the ground. */
function berryFlight(): FlightLook {
  const disc = new CircleGeometry(1, 20);
  const shadow = new MeshBasicMaterial({
    color: "#000000",
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  return {
    dress(holder, spin) {
      const ground = new Mesh(disc, shadow);
      ground.name = "shadow";
      holder.add(ground);
      return (shot, alpha, time) => {
        const part = Math.min((shot.age + alpha) / (shot.handful?.life ?? 1), 1);
        const height = Math.sin(part * Math.PI);
        spin.scale.setScalar(1 + ARC_GROWTH * height);
        spin.rotation.set(time * TUMBLE, time * TUMBLE * 0.7, 0);
        ground.position.set(height * 7, -height * SHADOW_DROP, -30);
        ground.scale.setScalar(8 * (1 - 0.25 * height));
      };
    },
    dispose() {
      disc.dispose();
      shadow.dispose();
    },
  };
}

/** A star of torn skin: a ring with points, one geometry for all pops. Its radius is 1. */
function starGeometry(): RingGeometry {
  const star = new RingGeometry(0.2, 1, STAR_POINTS * 2, 1);
  const position = star.getAttribute("position");
  // The outer corners are in the second half of the list: each second one goes to the middle.
  for (let index = STAR_POINTS * 2 + 1; index < position.count; index++) {
    if (index % 2 === 0) continue;
    position.setXY(index, position.getX(index) * 0.45, position.getY(index) * 0.45);
  }
  return star;
}

/** The pop: the flash, the ring and the star. */
function berryBurst(): BurstLook {
  const glowTexture = createGlowTexture();
  const square = new PlaneGeometry(2, 2);
  const ring = new RingGeometry(0.91, 1, 40);
  const star = starGeometry();
  const radius = SNOWBERRIES.blastRadius;
  return {
    add(x, y) {
      const group = new Group();
      group.position.set(x, y, 0);
      const flash = new MeshBasicMaterial({
        color: new Color("#f2fff6"),
        map: glowTexture,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      });
      const white = new MeshBasicMaterial({
        color: new Color("#dff3e6").multiplyScalar(0.82),
        transparent: true,
        depthWrite: false,
      });
      const light = new Mesh(square, flash);
      const edge = new Mesh(ring, white);
      const skin = new Mesh(star, white);
      // No two pops look the same: the star turns with its place.
      skin.rotation.z = (x * 0.037 + y * 0.051) % Math.PI;
      group.add(light, edge, skin);
      return {
        group,
        move(seconds) {
          const flashPart = Math.min(seconds / FLASH_SECONDS, 1);
          const part = Math.min(seconds / POP_SECONDS, 1);
          const out = 1 - (1 - part) ** 3;
          light.scale.setScalar(radius * (0.6 + 0.6 * ease(flashPart)));
          edge.scale.setScalar(radius * (0.3 + 0.7 * out));
          skin.scale.setScalar(radius * (0.25 + 0.5 * out) * (1 - 0.5 * part));
          flash.opacity = 0.4 * (1 - part);
          white.opacity = 0.85 * (1 - part * part);
          return seconds < POP_SECONDS;
        },
        dispose() {
          flash.dispose();
          white.dispose();
        },
      };
    },
    dispose() {
      glowTexture.dispose();
      square.dispose();
      ring.dispose();
      star.dispose();
    },
  };
}

export const BERRIES_LOOK: SpecialLook = {
  flight: berryFlight,
  burst: berryBurst,
  launch: LEAVES,
  trail: [],
  burstParticles: [SKIN, FOAM],
  // Nine pops come nearly at the same moment: each shakes only a little.
  trauma: 0.05,
};
