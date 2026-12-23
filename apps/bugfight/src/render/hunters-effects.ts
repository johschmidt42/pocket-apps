import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { PetalTint } from "../sim/state-hunters.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of the three hunters of the sunflower field: the crab spiders (`sim/crabspiders.ts`), the robber flies
 * (`sim/robberflies.ts`) and the cicadas (`sim/cicadas.ts`). `effects.ts` calls it for their events. The petals, the aim
 * lines and the rings are in `hunters-view.ts`.
 */

const HUNTER_EVENTS = [
  "crabspider-rear",
  "crabspider-leap",
  "crabspider-snap",
  "crabspider-exposed",
  "petal-hit",
  "petal-curl",
  "robberfly-aim",
  "robberfly-lock",
  "robberfly-strike",
  "robberfly-turn",
  "cicada-swell",
  "cicada-sing",
  "cicada-hush",
  "cicada-flee",
] as const;

export type HunterEvent = Extract<SimEvent, { type: (typeof HUNTER_EVENTS)[number] }>;

/** True for an event of the three hunters. */
export function isHunterEvent(event: SimEvent): event is HunterEvent {
  return HUNTER_EVENTS.some((type) => type === event.type);
}

/** The colors of the scraps of a petal: dull yellow, cream, dull rose. */
const SCRAPS: Record<PetalTint, Color[]> = {
  0: [new Color("#d9b04e"), new Color("#a87a2c"), new Color("#ecd08a")],
  1: [new Color("#e6dcb8"), new Color("#ab9566"), new Color("#f0ead2")],
  2: [new Color("#cf8f8c"), new Color("#874c55"), new Color("#e0b3ae")],
};
const scraps = (tint: PetalTint): Burst => ({
  look: "chip",
  count: 3,
  colors: SCRAPS[tint],
  slowest: 50,
  fastest: 190,
  size: 6,
  seconds: 0.6,
  fall: 130,
});
/** Yellow pollen that a leap shakes from the petal. */
const POLLEN: Burst = {
  look: "puff",
  count: 6,
  colors: [new Color("#cfa94c"), new Color("#a07f38")],
  slowest: 40,
  fastest: 170,
  size: 12,
  seconds: 0.5,
};
/** The wind of a fast body. */
const AIR: Burst = {
  look: "puff",
  count: 5,
  colors: [new Color("#b8ab92"), new Color("#8f836d")],
  slowest: 50,
  fastest: 200,
  size: 13,
  seconds: 0.4,
};
/** A song that breaks: soft pink dots. */
const SONG: Burst = {
  look: "dot",
  count: 12,
  colors: [new Color("#d97a94"), new Color("#e8a9b8")],
  slowest: 90,
  fastest: 300,
  size: 5,
  seconds: 0.5,
};

/** Starts the effects of an event of the hunters. Returns its shake. */
export function hunterEffects(event: HunterEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    // The figures and the view show these.
    case "crabspider-rear":
    case "robberfly-aim":
    case "robberfly-lock":
    case "cicada-swell":
    case "cicada-sing":
      return 0;
    case "crabspider-leap":
      burst(POLLEN);
      return 0;
    case "crabspider-snap":
      burst({ ...AIR, count: 4 });
      return 0.08;
    case "crabspider-exposed":
      burst({ ...POLLEN, count: 9, fastest: 240 });
      return 0;
    case "petal-hit":
      burst(scraps(event.tint));
      return 0;
    case "petal-curl":
      burst({ ...scraps(event.tint), count: 12, fastest: 280 });
      return 0;
    case "robberfly-strike":
      burst(AIR);
      return 0;
    case "robberfly-turn":
      burst({ ...AIR, count: 7, fastest: 260 });
      return 0.06;
    case "cicada-hush":
      burst(SONG);
      return 0.05;
    case "cicada-flee":
      burst({ ...AIR, count: 9, fastest: 260 });
      return 0;
  }
}
