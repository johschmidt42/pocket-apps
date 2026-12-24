import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Fog Crow (`sim/fogcrow.ts`): the wet earth of her blows and of her landing, the down that flies off her,
 * and the sparks of her shiny things. `effects.ts` calls it for her events and for a hit on her. Her loose feathers are in
 * `fogcrow-marks-view.ts`.
 */

/** An event of the Fog Crow. */
export type FogCrowEvent = Extract<SimEvent, { type: `fogcrow-${string}` }>;

/** True for an event of the Fog Crow. */
export function isFogCrowEvent(event: SimEvent): event is FogCrowEvent {
  return event.type.startsWith("fogcrow-");
}

/** Crumbs of dark wet earth. */
const EARTH: Burst = {
  look: "chip",
  count: 22,
  colors: [new Color("#3b2c22"), new Color("#57432f"), new Color("#2a211c")],
  slowest: 140,
  fastest: 520,
  size: 9,
  seconds: 0.8,
  fall: 420,
};

/** The fog that her weight pushes away: gray and thin. */
const MIST: Burst = {
  look: "puff",
  count: 16,
  colors: [new Color("#6f6e70"), new Color("#7f7d7c"), new Color("#5d5c61")],
  slowest: 120,
  fastest: 420,
  size: 24,
  seconds: 0.9,
  fall: 0,
};

/** The down that a hit knocks off her: small gray and black flakes that sink slowly. */
export const CROW_DOWN: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#2b2633"), new Color("#6f6965"), new Color("#918a85")],
  slowest: 90,
  fastest: 320,
  size: 8,
  seconds: 0.8,
  fall: 60,
};

/** The sparks of metal. */
const SPARKS: Burst = {
  look: "spark",
  count: 9,
  colors: [new Color("#e8e4dc").multiplyScalar(GLOW), new Color("#b9b2a6").multiplyScalar(GLOW)],
  slowest: 200,
  fastest: 620,
  size: 5,
  seconds: 0.35,
  fall: 200,
};

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<FogCrowEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "fogcrow-glide": { bursts: [], trauma: 0.1 },
  "fogcrow-takeoff": { bursts: [MIST, { ...CROW_DOWN, count: 12 }], trauma: 0.2 },
  "fogcrow-fall": { bursts: [], trauma: 0.1 },
  "fogcrow-thud": {
    bursts: [
      { ...EARTH, count: 44, fastest: 760, size: 12, seconds: 1 },
      { ...MIST, count: 30, fastest: 720, size: 30 },
    ],
    trauma: 0.75,
  },
  "fogcrow-hop": { bursts: [{ ...MIST, count: 8 }], trauma: 0.08 },
  "fogcrow-land": {
    bursts: [
      { ...MIST, count: 12 },
      { ...EARTH, count: 10 },
    ],
    trauma: 0.28,
  },
  "fogcrow-aim": { bursts: [], trauma: 0 },
  "fogcrow-peck": { bursts: [EARTH, { ...MIST, count: 8, fastest: 260 }], trauma: 0.42 },
  "fogcrow-pick": { bursts: [{ ...EARTH, count: 5, fastest: 200 }], trauma: 0 },
  "fogcrow-toss": { bursts: [], trauma: 0.05 },
  "fogcrow-bounce": { bursts: [SPARKS], trauma: 0.08 },
  "fogcrow-clink": { bursts: [{ ...SPARKS, count: 3, fastest: 380 }], trauma: 0 },
  "fogcrow-clonk": {
    bursts: [
      { ...SPARKS, count: 26 },
      { ...CROW_DOWN, count: 18 },
    ],
    trauma: 0.5,
  },
  "fogcrow-crave": { bursts: [{ ...SPARKS, count: 14, fastest: 300 }], trauma: 0.1 },
  "fogcrow-spread": { bursts: [{ ...MIST, count: 14 }], trauma: 0.1 },
  "fogcrow-beat": { bursts: [{ ...MIST, count: 14, fastest: 640 }], trauma: 0.24 },
  "fogcrow-call": { bursts: [], trauma: 0.2 },
  "fogcrow-lane": { bursts: [], trauma: 0 },
  "fogcrow-bird": { bursts: [], trauma: 0.12 },
};

/** Makes the particles of an event of the Fog Crow. Returns the shake of the screen. */
export function fogCrowEffects(event: FogCrowEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
