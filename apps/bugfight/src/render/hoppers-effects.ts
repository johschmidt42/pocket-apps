import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of the locusts and the click beetles (`sim/locusts.ts`, `sim/clickbeetles.ts`): bits of straw where a flock
 * comes in, chewed leaf where a locust spits, dust where a click beetle crashes and lands, and the snap of its click.
 * `effects.ts` calls it for their events. The shades and the marks on the floor are in `hoppers-view.ts`.
 */

const HOPPER_EVENTS = [
  "locusts-warn",
  "locusts-come",
  "locust-land",
  "locust-spit",
  "locust-leave",
  "click-aim",
  "click-dive",
  "click-crash",
  "click-topple",
  "click-back",
  "click-tick",
  "click-snap",
] as const;

/** An event of the locusts or the click beetles. */
export type HopperEvent = Extract<SimEvent, { type: (typeof HOPPER_EVENTS)[number] }>;

/** True for an event of the locusts or the click beetles. */
export function isHopperEvent(event: SimEvent): event is HopperEvent {
  return HOPPER_EVENTS.some((type) => type === event.type);
}

/** Bits of straw and dry leaf that the wings of a flock blow up. */
const STRAW: Burst = {
  look: "chip",
  count: 9,
  colors: [new Color("#d9b45a"), new Color("#b98a3c"), new Color("#8f9a4a")],
  slowest: 80,
  fastest: 320,
  size: 4,
  seconds: 0.8,
  fall: 120,
};
/** Green bits of the leaf that a locust chews. */
const LEAF_BITS: Burst = {
  look: "chip",
  count: 4,
  colors: [new Color("#7a9a3e"), new Color("#9ab356"), new Color("#5c7a2e")],
  slowest: 30,
  fastest: 120,
  size: 3.4,
  seconds: 0.45,
  fall: 160,
};
/** The dry dust of the field. */
const DUST: Burst = {
  look: "puff",
  count: 6,
  colors: [new Color("#b39a72"), new Color("#c9b48c"), new Color("#94805c")],
  slowest: 20,
  fastest: 130,
  size: 10,
  seconds: 0.55,
};
/** Clods that a click beetle throws up when it crashes. */
const CLODS: Burst = {
  look: "chip",
  count: 9,
  colors: [new Color("#6e5434"), new Color("#8a6c46"), new Color("#4e3a24")],
  slowest: 90,
  fastest: 330,
  size: 5,
  seconds: 0.6,
  fall: 420,
};
/** The two small ticks of the bend: a few pale specks at its hinge. */
const TICK_SPECKS: Burst = {
  look: "dot",
  count: 5,
  colors: [new Color("#f0d9a4"), new Color("#d9b06a")],
  slowest: 40,
  fastest: 130,
  size: 3,
  seconds: 0.3,
};
/** The click: a hard ring of pale sparks, all with nearly the same speed. */
const SNAP: Burst = {
  look: "dot",
  count: 26,
  colors: [new Color("#f7e3b0"), new Color("#e8b866"), new Color("#c98a4a")],
  slowest: 380,
  fastest: 430,
  size: 4,
  seconds: 0.34,
};

/** Starts the effects of an event of the two kinds. Returns its shake. */
export function hopperEffects(event: HopperEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "locusts-warn":
      burst({ ...STRAW, count: 5, fastest: 200 });
      return 0;
    case "locusts-come":
      burst({ ...STRAW, count: 16 });
      return 0.05;
    case "locust-land":
      burst({ ...DUST, count: 3, size: 7, fastest: 80 });
      return 0;
    case "locust-spit":
      burst(LEAF_BITS);
      return 0;
    case "locust-leave":
      burst({ ...DUST, count: 2, size: 6 });
      return 0;
    case "click-aim":
      burst({ ...TICK_SPECKS, count: 4 });
      return 0;
    case "click-dive":
      burst({ ...DUST, count: 3 });
      return 0;
    case "click-crash":
      burst(CLODS);
      burst({ ...DUST, count: 9, fastest: 190 });
      return 0.2;
    case "click-topple":
      burst({ ...SNAP, count: 12 });
      return 0.1;
    case "click-back":
      burst(DUST);
      return 0.07;
    case "click-tick":
      burst(TICK_SPECKS);
      return 0;
    case "click-snap":
      burst(SNAP);
      burst({ ...DUST, count: 9, fastest: 210 });
      return 0.28;
  }
}
