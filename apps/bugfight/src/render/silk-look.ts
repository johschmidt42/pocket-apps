import {
  CircleGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { SILK_BOMB } from "../content/weapons.ts";
import { ease } from "../models/pose.ts";
import { SILK_TICKS } from "../sim/specials.ts";
import { GLOW } from "./stage.ts";
import type { Burst } from "./particles.ts";
import type { BurstLook, FlightLook, SpecialLook } from "./special-looks.ts";

/**
 * The look of the silk bomb.
 * - The flight: the ball tumbles in its arc. It grows to the top of the arc and gets small again, and its shadow stays
 *   on the ground. A few white fibers trail behind it.
 * - The burst: a web of silk that opens fast to the size of the net, stays for a moment and fades. White fibers float
 *   down. The screen shakes a little.
 */

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The silk ball is this much larger at the top of its arc. */
const ARC_GROWTH = 0.75;
/** The shadow of the silk ball is this far under it at the top of the arc. */
const SHADOW_DROP = 34;
/** The silk ball turns over this many radians per second. */
const SILK_TUMBLE = 7;

/** The web opens in this time, stays, and fades until its end. */
const WEB_OPEN_SECONDS = 0.16;
const WEB_SECONDS = 0.9;
/** The web has this many spokes and rings. The rings are polygons, as in a real web. */
const SPOKES = 12;
const RINGS = 4;
/** The width of a thread of the web, in field units. */
const THREAD = 2.4;
/** Silk is a little brighter than white: it shines softly in the glow. */
const SILK = new Color("#ffffff").multiplyScalar(1.35);

/** The silk bomb leaves a few white fibers on its way. */
const SILK_TRAIL: Burst = {
  count: 1,
  colors: [new Color("#ffffff"), new Color("#e9e6f2")],
  slowest: 5,
  fastest: 40,
  size: 3,
  seconds: 0.4,
  fall: 120,
};
/** The net of silk opens: white fibers that float down slowly. */
const SILK_FIBERS: Burst = {
  count: 30,
  colors: [new Color("#ffffff"), new Color("#f4f1ea"), glow("#ffffff")],
  slowest: 60,
  fastest: 420,
  size: 4,
  seconds: 0.7,
  fall: 160,
};

/** The flight: the ball and its shadow on the ground. */
function silkFlight(): FlightLook {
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
        // The arc: up and down again. At the top, the ball is larger, and its shadow is far under it.
        const part = Math.min((shot.age + alpha) / SILK_TICKS, 1);
        const height = Math.sin(part * Math.PI);
        spin.scale.setScalar(1.15 * (1 + ARC_GROWTH * height));
        spin.rotation.set(time * SILK_TUMBLE, time * SILK_TUMBLE * 0.6, 0);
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

/** The burst: the web of the net. One geometry per ring, in field units. The spokes are long thin squares. */
function silkBurst(): BurstLook {
  const radius = SILK_BOMB.netRadius;
  const webRings = Array.from({ length: RINGS }, (_, index) => {
    const middle = (radius * (index + 1)) / RINGS;
    return new RingGeometry(middle - THREAD / 2, middle + THREAD / 2, SPOKES, 1, Math.PI / SPOKES);
  });
  const spoke = new PlaneGeometry(THREAD, radius);
  return {
    add(x, y) {
      const group = new Group();
      group.position.set(x, y, 0);
      const silk = new MeshBasicMaterial({ color: SILK, transparent: true, depthWrite: false });
      for (const geometry of webRings) group.add(new Mesh(geometry, silk));
      for (let index = 0; index < SPOKES; index++) {
        const thread = new Mesh(spoke, silk);
        const angle = (index / SPOKES) * 2 * Math.PI;
        // The square stands along +y from the middle: half its length out.
        thread.position.set((-Math.sin(angle) * radius) / 2, (Math.cos(angle) * radius) / 2, 0);
        thread.rotation.z = angle;
        group.add(thread);
      }
      // A web is never quite round: it turns a little at random places.
      group.rotation.z = (x * 0.013 + y * 0.007) % (Math.PI / SPOKES);
      return {
        group,
        move(seconds) {
          const open = ease(Math.min(seconds / WEB_OPEN_SECONDS, 1));
          // A small overshoot: the web snaps open.
          group.scale.setScalar(0.15 + 0.85 * open + 0.06 * Math.sin(open * Math.PI));
          const fade = Math.min(Math.max((seconds - 0.35) / (WEB_SECONDS - 0.35), 0), 1);
          silk.opacity = 0.9 * (1 - fade * fade);
          return seconds < WEB_SECONDS;
        },
        dispose() {
          silk.dispose();
        },
      };
    },
    dispose() {
      for (const geometry of webRings) geometry.dispose();
      spoke.dispose();
    },
  };
}

export const SILK_LOOK: SpecialLook = {
  flight: silkFlight,
  burst: silkBurst,
  launch: null,
  trail: [{ burst: SILK_TRAIL, perSecond: 24, behind: 0 }],
  burstParticles: [SILK_FIBERS],
  trauma: 0.2,
  hitStopSeconds: null,
};
