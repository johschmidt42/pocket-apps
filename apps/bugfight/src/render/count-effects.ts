import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of the Count (`sim/count.ts`): the wind of his cape, dust of the cave floor, the warm scales of the moths,
 * splinters of dripstone and tufts of his silver fur. `effects.ts` calls it for his events and for a hit on him.
 */

/** An event of the Count. */
export type CountEvent = Extract<SimEvent, { type: `count-${string}` }>;

/** True for an event of the Count. */
export function isCountEvent(event: SimEvent): event is CountEvent {
  return event.type.startsWith("count-");
}

/** The dust of the cave floor. */
const DUST: Burst = {
  look: "puff",
  count: 16,
  colors: [new Color("#8f8494"), new Color("#6d6474"), new Color("#aaa0a6")],
  slowest: 60,
  fastest: 320,
  size: 17,
  seconds: 0.8,
  fall: 0,
};

/** The wind of his cape: thin lilac grey air. */
const WIND: Burst = {
  look: "puff",
  count: 12,
  colors: [new Color("#a08fae"), new Color("#7d6c8c")],
  slowest: 90,
  fastest: 300,
  size: 12,
  seconds: 0.5,
  fall: 0,
};

/** The breath of his cry. */
const BREATH: Burst = {
  look: "puff",
  count: 7,
  colors: [new Color("#d6c8ec"), new Color("#a996c8")],
  slowest: 40,
  fastest: 160,
  size: 9,
  seconds: 0.4,
  fall: 0,
};

/** The warm scales of a herald moth. */
const SCALES: Burst = {
  look: "puff",
  count: 20,
  colors: [new Color("#d98a52"), new Color("#b5643a"), new Color("#ecc7a0")],
  slowest: 40,
  fastest: 230,
  size: 11,
  seconds: 1,
  fall: 0,
};

/** Splinters of dripstone. */
const STONE: Burst = {
  look: "chip",
  count: 34,
  colors: [new Color("#a59888"), new Color("#776c66"), new Color("#c8bba8")],
  slowest: 180,
  fastest: 680,
  size: 10,
  seconds: 0.9,
  fall: 260,
};

/** Tufts of fur from his collar. */
const FUR: Burst = {
  look: "chip",
  count: 10,
  colors: [new Color("#d8d2ca"), new Color("#9c928c")],
  slowest: 60,
  fastest: 260,
  size: 6,
  seconds: 0.9,
  fall: 30,
};

/** The chips of a hit on him: silver and brown fur, and wine red silk. */
export const COUNT_CHIPS: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#cfc6bb"), new Color("#8a7468"), new Color("#94243a")],
  slowest: 110,
  fastest: 360,
  size: 6,
  seconds: 0.5,
  fall: 160,
};

/** The bursts and the shake (trauma) of each event. */
const EFFECTS: Record<CountEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "count-wake": { bursts: [{ ...DUST, count: 8 }], trauma: 0.05 },
  "count-unfurl": { bursts: [{ ...WIND, count: 22, fastest: 520 }, FUR], trauma: 0.25 },
  "count-ping": { bursts: [BREATH], trauma: 0.08 },
  "count-hush": { bursts: [{ ...SCALES, count: 6 }], trauma: 0 },
  "count-echo": { bursts: [], trauma: 0.06 },
  "count-fooled": { bursts: [{ ...SCALES, count: 12 }], trauma: 0 },
  "count-puzzled": { bursts: [], trauma: 0 },
  "count-dive": { bursts: [WIND], trauma: 0.15 },
  "count-claw": { bursts: [DUST, { ...STONE, count: 10 }], trauma: 0.28 },
  "count-spit": { bursts: [], trauma: 0 },
  "count-wrap": { bursts: [{ ...WIND, count: 8 }], trauma: 0 },
  "count-sweep": { bursts: [{ ...WIND, count: 20, fastest: 560 }], trauma: 0.18 },
  "count-leave": { bursts: [WIND], trauma: 0.05 },
  "count-shadow": { bursts: [], trauma: 0 },
  "count-swoop": { bursts: [], trauma: 0.22 },
  "count-track": { bursts: [], trauma: 0 },
  "count-lunge": { bursts: [WIND], trauma: 0.14 },
  "count-call": { bursts: [BREATH], trauma: 0.06 },
  "count-colony": { bursts: [], trauma: 0.16 },
  "count-fall": { bursts: [], trauma: 0.05 },
  "count-slam": { bursts: [{ ...DUST, count: 40, fastest: 640, size: 24 }, STONE], trauma: 0.6 },
  "count-sneeze": { bursts: [{ ...SCALES, count: 30, fastest: 420 }], trauma: 0.12 },
  "count-crash": {
    bursts: [
      { ...STONE, count: 52, fastest: 820, size: 13 },
      { ...DUST, count: 34, fastest: 520, size: 24 },
      { ...FUR, count: 18 },
    ],
    trauma: 0.7,
  },
  "count-snack": { bursts: [{ ...SCALES, count: 8 }], trauma: 0.05 },
};

/** Makes the particles of an event of the Count. Returns the shake of the screen. */
export function countEffects(event: CountEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
