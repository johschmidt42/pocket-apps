import { isOneOf } from "@pocket-apps/core/one-of";
import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the hunters from under the water: the column of water at the leap of a diving beetle, the spray as it
 * gasps for air, the scraps as a leaf turns out to be a water scorpion, its strike, and a torn leaf. `effects.ts` calls it
 * for their events. The rings on the water come from `water-view.ts`.
 */

const AMBUSH_EVENTS = [
  "beetle-bubbles",
  "beetle-leap",
  "beetle-gasp",
  "scorpion-found",
  "scorpion-raise",
  "scorpion-strike",
  "drift-leaf-torn",
] as const;

/** An event of the hunters from under the water. */
export type AmbushEvent = Extract<SimEvent, { type: (typeof AMBUSH_EVENTS)[number] }>;

/** True for an event of the hunters from under the water. */
export function isAmbushEvent(event: SimEvent): event is AmbushEvent {
  return isOneOf(AMBUSH_EVENTS, event.type);
}

/** The column of water: big drops fly high and wide and fall back. */
const LEAP_WATER: Burst = {
  look: "dot",
  count: 44,
  colors: [new Color("#e8f7f4"), new Color("#a9d6d2"), new Color("#5f9ea0")],
  slowest: 180,
  fastest: 760,
  size: 8,
  seconds: 0.75,
  fall: 900,
};

/** The white foam at its foot. */
const LEAP_FOAM: Burst = {
  look: "puff",
  count: 14,
  colors: [new Color("#eefaf8"), new Color("#bfe0dc")],
  slowest: 60,
  fastest: 300,
  size: 20,
  seconds: 0.45,
  fall: 0,
};

/** The fine spray of its breath. */
const GASP_SPRAY: Burst = {
  look: "puff",
  count: 9,
  colors: [new Color("#f2fcff"), new Color("#c8ecf5")],
  slowest: 30,
  fastest: 170,
  size: 11,
  seconds: 0.5,
  fall: -60,
};

const GASP_SPARKS: Burst = {
  look: "spark",
  count: 12,
  colors: [new Color("#8fe6ff").multiplyScalar(GLOW), new Color("#ffffff")],
  slowest: 120,
  fastest: 330,
  size: 5,
  seconds: 0.4,
};

/** Scraps of a dead leaf. */
const LEAF_SCRAPS: Burst = {
  look: "chip",
  count: 9,
  colors: [new Color("#8c7a40"), new Color("#805a35"), new Color("#573a22")],
  slowest: 50,
  fastest: 260,
  size: 7,
  seconds: 0.55,
  fall: 160,
};

/** The surprise: the leaf was alive. */
const FOUND: Burst = {
  look: "spark",
  count: 18,
  colors: [new Color("#ffffff").multiplyScalar(GLOW), new Color("#ffd95e"), new Color("#ff8a4c")],
  slowest: 220,
  fastest: 620,
  size: 6,
  seconds: 0.36,
};

/** Water that the front legs tear up. */
const STRIKE_WATER: Burst = {
  look: "dot",
  count: 12,
  colors: [new Color("#e8f7f4"), new Color("#a9d6d2")],
  slowest: 90,
  fastest: 380,
  size: 7,
  seconds: 0.4,
  fall: 500,
};

/** The bursts and the shake (trauma) of each event. The view shows the bubbles and the raised legs itself. */
const EFFECTS: Record<AmbushEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "beetle-bubbles": { bursts: [], trauma: 0 },
  "beetle-leap": { bursts: [LEAP_FOAM, LEAP_WATER], trauma: 0.24 },
  "beetle-gasp": { bursts: [GASP_SPRAY, GASP_SPARKS], trauma: 0 },
  "scorpion-found": { bursts: [LEAF_SCRAPS, FOUND], trauma: 0.12 },
  "scorpion-raise": { bursts: [], trauma: 0 },
  "scorpion-strike": { bursts: [STRIKE_WATER], trauma: 0.12 },
  "drift-leaf-torn": { bursts: [LEAF_SCRAPS], trauma: 0 },
};

/** Starts the effects of an event of the hunters from under the water. Returns its shake. */
export function ambushEffects(event: AmbushEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
