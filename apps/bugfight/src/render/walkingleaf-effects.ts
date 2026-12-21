import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of the Walking Leaf (`sim/walkingleaf.ts`): bits of dry leaves in her gusts, dust of the floor in her
 * landing, and bits of shell when a nymph hatches. `effects.ts` calls it for her events.
 */

/** The types of the events of the Walking Leaf. Other events also start with "leaf-": the leaf blades of chapter 1. */
type WalkingLeafType =
  | "leaf-gust"
  | "leaf-found"
  | "leaf-rustle"
  | "leaf-throw"
  | "leaf-egg"
  | "leaf-egg-land"
  | "leaf-hatch"
  | "leaf-lift"
  | "leaf-land";

/** An event of the Walking Leaf. */
export type WalkingLeafEvent = Extract<SimEvent, { type: WalkingLeafType }>;

/** Bits of dry and green leaves. */
const LEAF_BITS: Burst = {
  look: "chip",
  count: 8,
  colors: [new Color("#86a94a"), new Color("#b8935a"), new Color("#7a5a34"), new Color("#b6cf7a")],
  slowest: 90,
  fastest: 360,
  size: 7,
  seconds: 0.6,
  fall: 120,
};

/** Dust of the floor of the greenhouse. */
const DUST: Burst = {
  look: "puff",
  count: 8,
  colors: [new Color("#bfae8a"), new Color("#9c8a66"), new Color("#7d6c4e")],
  slowest: 30,
  fastest: 180,
  size: 12,
  seconds: 0.6,
  fall: 0,
};

/** Bits of the brown shell of an egg. */
const SHELL: Burst = {
  look: "chip",
  count: 7,
  colors: [new Color("#6e4a2a"), new Color("#d8c89a"), new Color("#4e331c")],
  slowest: 80,
  fastest: 260,
  size: 5,
  seconds: 0.45,
  fall: 300,
};

type Show = { bursts: readonly Burst[]; trauma: number };

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<WalkingLeafType, Show> = {
  "leaf-gust": { bursts: [], trauma: 0.04 },
  "leaf-found": {
    bursts: [
      { ...LEAF_BITS, count: 22, fastest: 520, size: 9 },
      { ...DUST, count: 10 },
    ],
    trauma: 0.22,
  },
  "leaf-rustle": { bursts: [{ ...LEAF_BITS, count: 4, fastest: 160 }], trauma: 0 },
  "leaf-throw": { bursts: [{ ...LEAF_BITS, count: 6, fastest: 280 }], trauma: 0.05 },
  "leaf-egg": { bursts: [], trauma: 0 },
  "leaf-egg-land": { bursts: [{ ...DUST, count: 4, size: 7, fastest: 90 }], trauma: 0 },
  "leaf-hatch": { bursts: [SHELL], trauma: 0.03 },
  "leaf-lift": { bursts: [{ ...DUST, count: 12, fastest: 240, size: 14 }], trauma: 0.06 },
  "leaf-land": {
    bursts: [
      { ...DUST, count: 26, fastest: 420, size: 17 },
      { ...LEAF_BITS, count: 16, fastest: 560 },
    ],
    trauma: 0.42,
  },
};

/** True for an event of the Walking Leaf: an event with an entry in `EFFECTS`. */
export function isWalkingLeafEvent(event: SimEvent): event is WalkingLeafEvent {
  return Object.hasOwn(EFFECTS, event.type);
}

/** Starts the effects of an event of the Walking Leaf. Returns its shake. */
export function walkingLeafEffects(event: WalkingLeafEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
