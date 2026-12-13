import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the ball rollers (`sim/rollers.ts`): earth and bits of leaves fly where a stone hits a ball, dust rises
 * where two balls knock, stars fly where a ball runs over a beetle. `effects.ts` calls it for their events.
 */

const ROLL_EVENTS = ["ball-push", "ball-knock", "bowled", "strike"] as const;

/** An event of the ball rollers. */
export type RollEvent = Extract<SimEvent, { type: (typeof ROLL_EVENTS)[number] }>;

/** True for an event of the ball rollers. */
export function isRollEvent(event: SimEvent): event is RollEvent {
  return ROLL_EVENTS.some((type) => type === event.type);
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

const EARTH = [new Color("#b08a6c"), new Color("#8d6a50"), new Color("#cdb49c")];
const LEAVES = [
  new Color("#b0572f"),
  new Color("#84606e"),
  new Color("#7d7b45"),
  new Color("#5c3d28"),
];

/** A stone hits a ball: a soft puff of earth. */
const PUSH_DUST: Burst = {
  look: "puff",
  count: 4,
  colors: EARTH,
  slowest: 30,
  fastest: 170,
  size: 9,
  seconds: 0.45,
};
/** And crumbs and bits of leaves. */
const PUSH_BITS: Burst = {
  look: "chip",
  count: 4,
  colors: LEAVES,
  slowest: 110,
  fastest: 380,
  size: 5.5,
  seconds: 0.5,
  fall: 260,
};
/** Two balls knock into each other: the same, and more of it for a hard knock. */
const KNOCK_DUST: Burst = { ...PUSH_DUST, count: 7, fastest: 240, size: 12, seconds: 0.6 };
const KNOCK_BITS: Burst = { ...PUSH_BITS, count: 7, fastest: 460, size: 7 };
/** A ball runs over a beetle: pale blue stars. They are not golden: gold is pollen. They do not glow: else the player does
 * not see the beetle fly. */
const BOWLED_STARS: Burst = {
  look: "star",
  count: 5,
  colors: [new Color("#e8f2ff"), new Color("#9fc4ee")],
  slowest: 220,
  fastest: 520,
  size: 9,
  seconds: 0.45,
};
/** A strike: a ring of white and blue sparks, and leaves whirl up. */
const STRIKE_RING: Burst = {
  look: "spark",
  count: 46,
  colors: [glow("#ffffff"), glow("#a9d4ff"), glow("#d9ecff")],
  slowest: 620,
  fastest: 900,
  size: 7,
  seconds: 0.6,
};
const STRIKE_LEAVES: Burst = {
  look: "chip",
  count: 40,
  colors: LEAVES,
  slowest: 140,
  fastest: 760,
  size: 11,
  seconds: 1.1,
  fall: 120,
};

/** The speed of a knock that counts as a hard one. */
const HARD = 520;

/** Starts the effects of an event of the ball rollers. Returns its shake. */
export function rollEffects(event: RollEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "ball-push":
      burst(PUSH_DUST);
      burst(PUSH_BITS);
      return 0;
    case "ball-knock": {
      const hard = Math.min(event.speed / HARD, 1);
      burst({ ...KNOCK_DUST, count: 3 + Math.round(KNOCK_DUST.count * hard) });
      burst({ ...KNOCK_BITS, count: 2 + Math.round(KNOCK_BITS.count * hard) });
      return 0.22 * hard;
    }
    case "bowled":
      burst(BOWLED_STARS);
      burst({ ...KNOCK_DUST, count: 10 });
      return 0.16;
    case "strike":
      burst(STRIKE_RING);
      burst(STRIKE_LEAVES);
      return 0.45;
  }
}
