import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of the two spiders of the cave: the whip spiders (`sim/whipspiders.ts`) and the spitting spiders
 * (`sim/spitters.ts`). `effects.ts` calls it for their events. The legs, the slabs and the ribbons are in
 * `spinners-view.ts`.
 */

const SPINNER_EVENTS = [
  "whip-touch",
  "whip-coil",
  "whip-crack",
  "glue-swell",
  "glue-spit",
  "glue-cut",
  "glue-dry",
] as const;

export type SpinnerEvent = Extract<SimEvent, { type: (typeof SPINNER_EVENTS)[number] }>;

/** True for an event of the two spiders of the cave. */
export function isSpinnerEvent(event: SimEvent): event is SpinnerEvent {
  return SPINNER_EVENTS.some((type) => type === event.type);
}

/** Dust and small splinters of slate. */
const SLATE_DUST: Burst = {
  look: "puff",
  count: 7,
  colors: [new Color("#8d968a"), new Color("#5c655c")],
  slowest: 50,
  fastest: 220,
  size: 13,
  seconds: 0.5,
};
/** Glue that sprays: soft pink drops. */
const GLUE: Burst = {
  look: "dot",
  count: 9,
  colors: [new Color("#e27d9a"), new Color("#b9486b")],
  slowest: 70,
  fastest: 280,
  size: 5,
  seconds: 0.45,
};

/** Starts the effects of an event of the spiders. Returns its shake. */
export function spinnerEffects(event: SpinnerEvent, particles: Particles): number {
  switch (event.type) {
    // The figures and the view show these.
    case "whip-coil":
    case "glue-swell":
    case "glue-dry":
      return 0;
    case "whip-touch":
      particles.burst(event.x, event.y, { ...SLATE_DUST, count: 3 });
      return 0;
    case "whip-crack":
      particles.burst(event.x, event.y, SLATE_DUST);
      return 0.1;
    case "glue-spit":
      particles.burst(event.x, event.y, GLUE);
      return 0.03;
    case "glue-cut":
      particles.burst(event.x, event.y, { ...GLUE, count: 5, fastest: 190 });
      return 0;
  }
}
