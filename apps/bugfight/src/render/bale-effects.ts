import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of the rolling bales (`sim/bales.ts`): a wisp of straw where a stone goes in, a big cloud of straw when a bale
 * bursts, stars where a bale rolls over an enemy. `effects.ts` calls it for their events.
 */
const BALE_EVENTS = [
  "bale-hit",
  "bale-knock",
  "bale-burst",
  "bale-flattened",
  "bale-rolls",
  "bale-gust",
  "bales-calm",
] as const;

export type BaleEvent = Extract<SimEvent, { type: (typeof BALE_EVENTS)[number] }>;

export function isBaleEvent(event: SimEvent): event is BaleEvent {
  return BALE_EVENTS.some((type) => type === event.type);
}

/** Dull straw: it must not look like golden pollen. */
const STRAW = ["#a5864a", "#8a6d3a", "#bf9f60", "#6f5630"].map((color) => new Color(color));
const DUST = ["#b9a27a", "#978260"].map((color) => new Color(color));

const HIT: Burst = {
  look: "chip",
  count: 4,
  colors: STRAW,
  slowest: 60,
  fastest: 260,
  size: 4.5,
  seconds: 0.45,
};
const BURST_STRAW: Burst = {
  look: "chip",
  count: 40,
  colors: STRAW,
  slowest: 90,
  fastest: 620,
  size: 9,
  seconds: 1.1,
};
const BURST_DUST: Burst = {
  look: "puff",
  count: 14,
  colors: DUST,
  slowest: 40,
  fastest: 260,
  size: 22,
  seconds: 0.8,
};
const FLAT_STARS: Burst = {
  look: "star",
  count: 5,
  colors: [new Color("#f3ecd8"), new Color("#cfc3a4")],
  slowest: 200,
  fastest: 460,
  size: 9,
  seconds: 0.45,
};

/** Starts the effects of an event of the bales. Returns its shake. */
export function baleEffects(event: BaleEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "bale-hit":
      burst(HIT);
      return 0;
    case "bale-knock":
      burst({ ...HIT, count: 12, fastest: 340 });
      return 0.12;
    case "bale-burst": {
      const part = event.size === "big" ? 1 : 0.55;
      burst({ ...BURST_STRAW, count: Math.round(BURST_STRAW.count * part) });
      burst({ ...BURST_DUST, count: Math.round(BURST_DUST.count * part) });
      return 0.3 * part;
    }
    case "bale-flattened":
      burst(FLAT_STARS);
      burst({ ...BURST_DUST, count: 5, size: 12 });
      return 0.16;
    // The view shows the dust of the lanes and the bales that come. The end of the storm is a sound.
    case "bale-rolls":
    case "bale-gust":
    case "bales-calm":
      return 0;
  }
}
