import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";
import { WATER_DROPS } from "./water-view.ts";

/**
 * The effects of the two hazard levels of the pond: the frog (`sim/frog.ts`) and the thunderstorm (`sim/storm.ts`).
 * `effects.ts` calls it for their events. Their larger pictures are in `frog-view.ts` and `storm-view.ts`.
 */

const POND_EVENTS = [
  "frog-come",
  "frog-dive",
  "frog-open",
  "frog-close",
  "frog-spot",
  "frog-tongue",
  "frog-gulp",
  "frog-croak",
  "frog-dazed",
  "frog-ouch",
  "midge-caught",
  "midges-fly",
  "nut-clink",
  "cattails-rise",
  "cattail-glow",
  "storm-strike",
  "cleg-zapped",
  "storm-gust",
] as const;

/** An event of the frog or of the thunderstorm. */
export type PondEvent = Extract<SimEvent, { type: (typeof POND_EVENTS)[number] }>;

/** True for an event of the frog or of the thunderstorm. */
export function isPondEvent(event: SimEvent): event is PondEvent {
  return POND_EVENTS.some((type) => type === event.type);
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);
const colors = (...hex: string[]) => hex.map((one) => new Color(one));

const SPRAY: Burst = { ...WATER_DROPS, count: 40, fastest: 760, size: 9, seconds: 0.8 };
const MIST: Burst = {
  look: "puff",
  count: 12,
  colors: colors("#e8f7f4", "#a9d6d2"),
  slowest: 60,
  fastest: 300,
  size: 30,
  seconds: 0.7,
};
/** The tongue smacks on the water at its goal. */
const SMACK: Burst = {
  look: "star",
  count: 9,
  colors: colors("#ff9cb8", "#ffffff", "#f25c88"),
  slowest: 180,
  fastest: 460,
  size: 11,
  seconds: 0.35,
};
const STARS: Burst = {
  look: "star",
  count: 16,
  colors: colors("#ffd83a", "#fff3b0", "#ffffff"),
  slowest: 160,
  fastest: 520,
  size: 13,
  seconds: 0.8,
};
const CLINK: Burst = {
  look: "spark",
  count: 5,
  colors: [glow("#ffe9b0"), glow("#ffffff")],
  slowest: 200,
  fastest: 520,
  size: 4,
  seconds: 0.22,
};
const CRUMBS: Burst = {
  look: "chip",
  count: 14,
  colors: colors("#4b3344", "#8a6379", "#f2d9c4"),
  slowest: 160,
  fastest: 520,
  size: 8,
  seconds: 0.6,
  fall: 500,
};
const BOLT: Burst = {
  look: "spark",
  count: 14,
  colors: [glow("#ffffff"), glow("#c9a6ff"), glow("#ff8fd0")],
  slowest: 260,
  fastest: 820,
  size: 5,
  seconds: 0.35,
};
const ASH: Burst = {
  look: "puff",
  count: 6,
  colors: colors("#2a2038", "#5a4d70", "#8f83a6"),
  slowest: 40,
  fastest: 170,
  size: 15,
  seconds: 0.8,
};

/** Starts the effects of an event of the frog or of the thunderstorm. Returns its shake. */
export function pondEffects(event: PondEvent, particles: Particles): number {
  if (event.type === "storm-gust") return 0.06;
  const burst = (...looks: Burst[]) => {
    for (const look of looks) particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "frog-come":
      burst(SPRAY, MIST);
      return 0.3;
    case "frog-dive":
      burst(SPRAY, MIST);
      return 0.2;
    case "frog-open":
    case "frog-close":
    case "frog-spot":
    case "midges-fly":
    case "cattails-rise":
    case "cattail-glow":
      return 0;
    case "frog-tongue":
      burst(SMACK);
      return 0.16;
    case "frog-gulp":
      return 0.05;
    case "frog-croak":
      burst({ ...MIST, count: 5 });
      return 0.14;
    case "frog-dazed":
      burst(STARS);
      return 0.2;
    case "frog-ouch":
      burst(CRUMBS, STARS);
      return 0.2;
    case "midge-caught":
      burst({ ...SMACK, count: 4, size: 8 });
      return event.lured ? 0.04 : 0;
    case "nut-clink":
      burst(CLINK);
      return 0;
    case "storm-strike":
      return event.finale ? 0.75 : 0.2 + 0.015 * Math.min(event.count, 10);
    case "cleg-zapped":
      burst(BOLT, ASH);
      return 0.06;
  }
}
