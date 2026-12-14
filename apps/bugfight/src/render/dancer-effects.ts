import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of the dancers of the pond: the damselflies (`sim/damselflies.ts`) and the mayflies (`sim/mayflies.ts`).
 * `effects.ts` calls it for their events. Their marks, afterimages and skins have views of their own.
 */

const DANCER_EVENTS = [
  "damselfly-dodge",
  "mayfly-moult",
  "skin-tear",
  "mayfly-gather",
  "mayfly-ring",
] as const;

/** An event of the damselflies or of the mayflies. */
export type DancerEvent = Extract<SimEvent, { type: (typeof DANCER_EVENTS)[number] }>;

/** True for an event of the damselflies or of the mayflies. */
export function isDancerEvent(event: SimEvent): event is DancerEvent {
  return DANCER_EVENTS.some((type) => type === event.type);
}

/** A breath goes out: a few light blue sparks at the old place. */
const BREATH: Burst = {
  look: "spark",
  count: 6,
  colors: [new Color(0.75, 1.15, 1.3), new Color(0.5, 1, 1.05)],
  slowest: 90,
  fastest: 260,
  size: 4,
  seconds: 0.3,
};
/** Thin scraps of a skin: they sail down. */
const SCRAPS: Burst = {
  look: "chip",
  count: 7,
  colors: [new Color("#e9fafc"), new Color("#b7d3d8")],
  slowest: 40,
  fastest: 210,
  size: 5,
  seconds: 0.5,
  fall: 160,
};
/** The last mayflies become one light. */
const FLARE: Burst = {
  look: "spark",
  count: 22,
  colors: [new Color(0.95, 1.2, 1.3), new Color(0.7, 1.05, 1.2)],
  slowest: 160,
  fastest: 420,
  size: 5,
  seconds: 0.5,
};

/** Starts the effects of an event of the dancers. Returns its shake. */
export function dancerEffects(event: DancerEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "damselfly-dodge":
      burst(BREATH);
      return 0;
    case "mayfly-moult":
      burst({ ...SCRAPS, count: 3 });
      return 0;
    case "skin-tear":
      burst(SCRAPS);
      return 0;
    case "mayfly-gather":
      burst(FLARE);
      return 0.12;
    case "mayfly-ring":
      burst({ ...FLARE, count: 10, seconds: 0.3 });
      return 0.05;
  }
}
