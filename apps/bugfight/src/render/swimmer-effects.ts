import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { WATER_DROPS } from "./water-view.ts";

/**
 * The effects of the swimmers of the pond: the whirligig beetles (`sim/whirligigs.ts`) and the water striders
 * (`sim/striders.ts`). `effects.ts` calls it for their events. Their rings, foam and spouts have views of their own.
 */

const SWIMMER_EVENTS = [
  "whirligig-spin",
  "whirligig-throw",
  "whirligig-dive",
  "strider-tap",
  "spout",
] as const;

/** An event of the whirligig beetles or of the water striders. */
export type SwimmerEvent = Extract<SimEvent, { type: (typeof SWIMMER_EVENTS)[number] }>;

/** True for an event of the whirligig beetles or of the water striders. */
export function isSwimmerEvent(event: SimEvent): event is SwimmerEvent {
  return SWIMMER_EVENTS.some((type) => type === event.type);
}

/** The small drops of a dive, a knock and a throw. */
const SPRINKLE: Burst = { ...WATER_DROPS, count: 8, fastest: 300, size: 5, seconds: 0.4 };
/** The mist over a spout. */
const MIST: Burst = {
  look: "puff",
  count: 4,
  colors: [new Color("#e8f7f4"), new Color("#a9d6d2")],
  slowest: 40,
  fastest: 170,
  size: 20,
  seconds: 0.5,
};

/** Starts the effects of an event of the swimmers. Returns its shake. */
export function swimmerEffects(event: SwimmerEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "whirligig-spin":
      return 0;
    case "whirligig-throw":
      burst({ ...SPRINKLE, count: 14, fastest: 420 });
      return 0.04;
    case "whirligig-dive":
      burst({ ...SPRINKLE, count: 6 + 3 * Math.min(event.count, 8) });
      return 0.03;
    case "strider-tap":
      burst(SPRINKLE);
      return event.hurts ? 0.2 : 0.04;
    case "spout":
      burst({ ...WATER_DROPS, count: Math.round(9 * event.size ** 2) });
      if (event.size > 1) burst(MIST);
      return event.size > 1 ? 0.18 : 0.05;
  }
}
