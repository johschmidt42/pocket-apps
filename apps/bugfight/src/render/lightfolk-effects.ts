import { Color } from "three";
import { MEAL_MOTH_COLORS } from "../models/mealmoth.ts";
import { SILVERFISH_COLORS } from "../models/silverfish.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of the meal moths (`sim/moth-flocks.ts`) and of the silverfish (`sim/shoals.ts`). `effects.ts` calls it for
 * their events. The dust, the lanes and the wakes are in their views.
 */

const LIGHTFOLK_EVENTS = [
  "moth-lure",
  "moth-gather",
  "moth-line",
  "silverfish-glint",
  "silverfish-rush",
  "silverfish-flee",
  "silverfish-scales",
] as const;

export type LightfolkEvent = Extract<SimEvent, { type: (typeof LIGHTFOLK_EVENTS)[number] }>;

/** True for an event of the meal moths or of the silverfish. */
export function isLightfolkEvent(event: SimEvent): event is LightfolkEvent {
  return LIGHTFOLK_EVENTS.some((type) => type === event.type);
}

/** The dust of the wings of a flock. */
const DUST: Burst = {
  look: "puff",
  count: 6,
  colors: [new Color(MEAL_MOTH_COLORS.dust), new Color(MEAL_MOTH_COLORS.furShade)],
  slowest: 60,
  fastest: 210,
  size: 17,
  seconds: 0.55,
};
/** Silver that flies: the scales of a silverfish. */
const SCALES: Burst = {
  look: "chip",
  count: 16,
  colors: [new Color(SILVERFISH_COLORS.silver), new Color(SILVERFISH_COLORS.light)],
  slowest: 110,
  fastest: 420,
  size: 5.5,
  seconds: 0.7,
  fall: 260,
};
/** The glitter of silver in a joint. */
const GLITTER: Burst = {
  look: "spark",
  count: 9,
  colors: [new Color(1.3, 1.45, 1.7), new Color(1.1, 1.25, 1.5)],
  slowest: 90,
  fastest: 330,
  size: 4,
  seconds: 0.35,
};

/** Starts the effects of an event of the two. Returns its shake. */
export function lightfolkEffects(event: LightfolkEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "moth-lure":
      burst({ ...DUST, count: 4 + Math.min(event.count, 10), fastest: 300 });
      return 0;
    case "moth-gather":
      burst(DUST);
      return 0;
    case "moth-line":
      burst({ ...DUST, count: 10, fastest: 320 });
      return 0.05;
    case "silverfish-glint":
      burst(GLITTER);
      return 0;
    case "silverfish-rush":
      burst({ ...GLITTER, count: 16, fastest: 460 });
      return 0.06;
    case "silverfish-flee":
      burst({ ...GLITTER, count: 12 });
      return 0;
    case "silverfish-scales":
      burst(SCALES);
      return 0.04;
  }
}
