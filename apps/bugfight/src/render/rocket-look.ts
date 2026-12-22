import {
  AdditiveBlending,
  Color,
  ConeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { CHESTNUT_ROCKET } from "../content/weapons.ts";
import { ease } from "../models/pose.ts";
import { createGlowTexture } from "./glow-texture.ts";
import type { Burst } from "./particles.ts";
import type { BurstLook, FlightLook, SpecialLook } from "./special-looks.ts";
import { GLOW } from "./stage.ts";

/**
 * The look of the chestnut rocket.
 * - The flight: the shell spins and has a flame of fire at its back. Smoke and sparks trail behind it.
 * - The burst: a white-hot flash, a ring of fire that flies out to the edge of the burst, and the spines of the shell
 *   that fly out in all directions. Hot sparks, pieces of the shell and dark smoke. The screen shakes strongly.
 */

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The rocket is a little larger than its model, so that the player sees it well. */
const ROCKET_SIZE = 1.6;
/** A small chestnut (the last step of the rocket) is this part of a rocket. */
const SMALL_SIZE = 0.6;
/** The rocket spins this many radians per second. */
const ROCKET_SPIN = 11;
/** The flame flickers this many times per second. */
const FLICKER = 23;

/** The flash and the ring of the burst last this long. */
const FLASH_SECONDS = 0.16;
const RING_SECONDS = 0.32;
/** The spines fly this long, and start with this speed (field units per second). They get slower. */
const SPINE_SECONDS = 0.5;
const SPINE_SPEED = 1000;
const SPINES = 18;

const FLASH = new Color("#fff4d6").multiplyScalar(GLOW);
const FIRE = new Color("#ffb24a").multiplyScalar(GLOW);
const SPINE = new Color("#d8ec7f").multiplyScalar(2.2);

/** The burst of a chestnut rocket: hot sparks that fly far and fast. */
const ROCKET_FIRE: Burst = {
  count: 46,
  colors: [glow("#ffe08a"), glow("#ff9a2a"), glow("#fff6d8")],
  slowest: 200,
  fastest: 900,
  size: 6,
  seconds: 0.45,
};
/** Pieces of the green shell and of the brown nut. They fall. */
const SHELL_PIECES: Burst = {
  count: 22,
  colors: [new Color("#5d9a2c"), new Color("#3f6e1c"), new Color("#7a3a17"), new Color("#cfe27a")],
  slowest: 140,
  fastest: 560,
  size: 7,
  seconds: 0.8,
  fall: 800,
};
/** Dark smoke after the burst of a rocket. It rises slowly. */
const ROCKET_SMOKE: Burst = {
  count: 16,
  colors: [new Color("#4a4540"), new Color("#6b625a"), new Color("#2f2b28")],
  slowest: 30,
  fastest: 200,
  size: 16,
  seconds: 1.1,
  fall: -90,
};
/** The flight of a rocket: smoke and sparks at its back. */
const ROCKET_TRAIL_SMOKE: Burst = {
  look: "puff",
  count: 1,
  colors: [new Color("#8a8178"), new Color("#b7ada1"), new Color("#5d5650")],
  slowest: 10,
  fastest: 60,
  size: 7,
  seconds: 0.5,
};
const ROCKET_TRAIL_SPARKS: Burst = {
  count: 1,
  colors: [glow("#ffd36b"), glow("#ff8a2a")],
  slowest: 40,
  fastest: 200,
  size: 3,
  seconds: 0.25,
  fall: 600,
};
/** The rocket starts: a puff of smoke at the head of Seven. */
const LAUNCH_PUFF: Burst = {
  look: "puff",
  count: 10,
  colors: [new Color("#b7ada1"), new Color("#e8e2d8"), glow("#ffd36b")],
  slowest: 40,
  fastest: 220,
  size: 7,
  seconds: 0.4,
};

/** The flight: the flame is behind the shell, at its back. A wide orange glow and a small white-hot core. */
function rocketFlight(): FlightLook {
  const glowTexture = createGlowTexture();
  const square = new PlaneGeometry(2, 2);
  const flame = new MeshBasicMaterial({
    map: glowTexture,
    color: new Color("#ff8a2a").multiplyScalar(GLOW),
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const core = new MeshBasicMaterial({
    map: glowTexture,
    color: new Color("#fff3c4").multiplyScalar(GLOW),
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  return {
    dress(holder, spin) {
      spin.scale.setScalar(ROCKET_SIZE);
      const fire = new Mesh(square, flame);
      fire.name = "flame";
      fire.position.set(0, -26, -14);
      const heart = new Mesh(square, core);
      heart.position.set(0, -20, -13);
      holder.add(fire, heart);
      return (shot, _alpha, time) => {
        spin.rotation.z = time * ROCKET_SPIN;
        holder.scale.setScalar(shot.small === undefined ? 1 : SMALL_SIZE);
        // The flame lies behind the way of the shell: a small chestnut also flies to the side.
        holder.rotation.z = -Math.atan2(shot.small?.speedX ?? 0, shot.speedY);
        // The flame grows with the speed and flickers.
        const flicker = 1 + 0.25 * Math.sin(time * FLICKER * 2 * Math.PI);
        fire.scale.set(15 * flicker, (20 + shot.speedY / 45) * flicker, 1);
        heart.scale.setScalar(10 * flicker);
      };
    },
    dispose() {
      glowTexture.dispose();
      square.dispose();
      flame.dispose();
      core.dispose();
    },
  };
}

/** The burst: the flash, the ring of fire and the spines. */
function rocketBurst(): BurstLook {
  const glowTexture = createGlowTexture();
  const square = new PlaneGeometry(2, 2);
  const ring = new RingGeometry(0.86, 1, 64);
  const spine = new ConeGeometry(2.2, 24, 6);
  return {
    add(x, y) {
      const group = new Group();
      group.position.set(x, y, 0);
      const flash = new MeshBasicMaterial({
        color: FLASH,
        transparent: true,
        depthWrite: false,
        map: glowTexture,
        blending: AdditiveBlending,
      });
      const fire = new MeshBasicMaterial({ color: FIRE, transparent: true, depthWrite: false });
      const spines = new MeshBasicMaterial({ color: SPINE, transparent: true, depthWrite: false });
      const glowMesh = new Mesh(square, flash);
      const shock = new Mesh(ring, fire);
      group.add(glowMesh, shock);
      const pieces: { mesh: Mesh; angle: number; speed: number }[] = [];
      for (let index = 0; index < SPINES; index++) {
        const mesh = new Mesh(spine, spines);
        // The spines are not quite even: a little shift of the angle and of the speed for each one.
        const angle = ((index + 0.35 * ((index * 5) % 3)) / SPINES) * 2 * Math.PI;
        // The cone points along +y: the turn points it away from the middle.
        mesh.rotation.z = angle - Math.PI / 2;
        group.add(mesh);
        pieces.push({ mesh, angle, speed: SPINE_SPEED * (0.75 + 0.125 * ((index * 7) % 5)) });
      }
      return {
        group,
        move(seconds) {
          const flashPart = Math.min(seconds / FLASH_SECONDS, 1);
          const ringPart = Math.min(seconds / RING_SECONDS, 1);
          const spinePart = Math.min(seconds / SPINE_SECONDS, 1);
          const blast = CHESTNUT_ROCKET.blastRadius;
          glowMesh.scale.setScalar(blast * (0.5 + 0.7 * ease(flashPart)));
          // Fast at first, slow at the end, to the edge of the burst.
          shock.scale.setScalar(blast * (0.25 + 0.8 * (1 - (1 - ringPart) ** 2)));
          for (const piece of pieces) {
            // A spine gets slower: its way is speed × time × (1 - part / 2), with the part of its life.
            const way = piece.speed * SPINE_SECONDS * spinePart * (1 - spinePart / 2);
            piece.mesh.position.set(Math.cos(piece.angle) * way, Math.sin(piece.angle) * way, 0);
          }
          flash.opacity = 1 - flashPart;
          fire.opacity = 1 - ringPart;
          spines.opacity = 1 - spinePart * spinePart;
          return seconds < Math.max(RING_SECONDS, SPINE_SECONDS);
        },
        dispose() {
          flash.dispose();
          fire.dispose();
          spines.dispose();
        },
      };
    },
    dispose() {
      glowTexture.dispose();
      square.dispose();
      ring.dispose();
      spine.dispose();
    },
  };
}

export const ROCKET_LOOK: SpecialLook = {
  flight: rocketFlight,
  burst: rocketBurst,
  launch: LAUNCH_PUFF,
  // The back of the shell. The smoke stays behind, the sparks fall.
  trail: [
    { burst: ROCKET_TRAIL_SMOKE, perSecond: 70, behind: 22 },
    { burst: ROCKET_TRAIL_SPARKS, perSecond: 60, behind: 18 },
  ],
  burstParticles: [ROCKET_FIRE, SHELL_PIECES, ROCKET_SMOKE],
  trauma: 0.85,
};
