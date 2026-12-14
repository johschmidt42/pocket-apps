import { Color } from "three";
import type { Plant } from "../content/pearl.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";
import { WATER_DROPS } from "./water-view.ts";

/**
 * The sparks, drops and scraps of the level of the water pearl (`sim/pearl.ts`). `effects.ts` calls it for the events. The
 * larger pictures (a bud that blooms, a petal that swims away, the arc over Seven) are in `pearl-view.ts`.
 */

const PEARL_EVENTS = [
  "pearl-roll",
  "pearl-back",
  "pearl-edge",
  "pearl-push",
  "plant-hit",
  "plant-broken",
  "snail-bite",
  "pearl-burst",
  "pearl-net",
  "pearl-gift",
  "picture-cleared",
  "pond-current",
  "lily-open",
] as const;

export type PearlEvent = Extract<SimEvent, { type: (typeof PEARL_EVENTS)[number] }>;

export function isPearlEvent(event: SimEvent): event is PearlEvent {
  return PEARL_EVENTS.some((type) => type === event.type);
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);
const colors = (...hex: string[]) => hex.map((one) => new Color(one));

/** Small drops jump off the pearl. */
const DROPS: Burst = {
  look: "spark",
  count: 9,
  colors: colors("#f0fcff", "#a9e4ff", "#63b8ec"),
  slowest: 120,
  fastest: 360,
  size: 5.5,
  seconds: 0.4,
  fall: 520,
};
const LEAVES: Burst = {
  look: "chip",
  count: 13,
  colors: colors("#8fd04e", "#a6dd62", "#4f9436", "#d6f2a0"),
  slowest: 130,
  fastest: 430,
  size: 9,
  seconds: 0.65,
  fall: 260,
};
const PETALS: Burst = {
  ...LEAVES,
  count: 10,
  colors: colors("#ffffff", "#dbe4ff", "#a9bcf2"),
  size: 10,
  fall: 160,
};
const JELLY: Burst = {
  ...LEAVES,
  look: "puff",
  count: 12,
  colors: colors("#d9fbf2", "#8fd8d0", "#f2fffa"),
  size: 13,
};
const SHELL: Burst = {
  ...LEAVES,
  count: 20,
  colors: colors("#f0c596", "#b56f42", "#5b2f26"),
  fastest: 560,
  size: 10,
  fall: 520,
};
/** The burst of a pearl: all its water. */
const SPLASH: Burst = {
  ...WATER_DROPS,
  count: 46,
  colors: [glow("#d8f6ff"), ...colors("#a9e4ff", "#4aa5e0")],
  slowest: 240,
  fastest: 860,
  size: 9,
  seconds: 0.85,
};
const SILK: Burst = {
  look: "spark",
  count: 22,
  colors: colors("#ffffff", "#dff2ff"),
  slowest: 160,
  fastest: 620,
  size: 5,
  seconds: 0.6,
  fall: 240,
};
/** A caught gift and a cleared picture: light blue and white stars. */
const STARS: Burst = {
  look: "star",
  count: 18,
  colors: [glow("#ffffff"), glow("#9fe2ff")],
  slowest: 180,
  fastest: 560,
  size: 11,
  seconds: 0.7,
};
const GOLD_STARS: Burst = {
  ...STARS,
  count: 60,
  colors: [glow("#ffe08a"), glow("#ffffff"), glow("#ffc23a")],
  fastest: 980,
  size: 13,
  seconds: 1.1,
};

const SCRAPS: Record<Plant, Burst> = {
  duckweed: LEAVES,
  bud: PETALS,
  jelly: JELLY,
  snail: SHELL,
  petal: PETALS,
  heart: PETALS,
  pad: LEAVES,
};

/** Starts the effects of an event of the level. Returns its shake. */
export function pearlEffects(event: PearlEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "pond-current":
    case "pearl-edge":
      return 0;
    case "pearl-roll":
      burst({ ...DROPS, count: 14 });
      return 0;
    case "pearl-back":
      burst(DROPS);
      return 0.05;
    case "pearl-push":
      burst({ ...DROPS, count: 5 });
      return 0;
    case "plant-hit":
      burst({ ...SCRAPS[event.plant], count: event.plant === "pad" ? 0 : 5 });
      burst({ ...DROPS, count: 6 });
      return 0.05;
    case "plant-broken":
      burst(SCRAPS[event.plant]);
      burst({ ...DROPS, count: 7 });
      // A long row shakes a little more with each plant.
      return Math.min(0.06 + event.row * 0.015, 0.2) + (event.plant === "snail" ? 0.12 : 0);
    case "snail-bite":
      burst({ ...LEAVES, count: 6, size: 6 });
      return 0;
    case "pearl-burst":
      burst(SPLASH);
      return event.last ? 0.5 : 0.14;
    case "pearl-net":
      burst(SILK);
      return 0.16;
    case "pearl-gift":
      burst(STARS);
      return 0.06;
    case "picture-cleared":
      burst({ ...STARS, count: 46, fastest: 900 });
      return 0.2;
    case "lily-open":
      burst(GOLD_STARS);
      return 0.5;
  }
}
