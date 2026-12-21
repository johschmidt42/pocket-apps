import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Atlas Moth (`sim/atlasmoth.ts`): dust and dry leaves in the wind of its wings, the fine scales of its
 * wings, the dust of its fall on the floor and the sparks of the hot glass of a lamp. `effects.ts` calls it for its
 * events and for a hit on it. Nothing here is pink: only its clouds of scales hurt, and they are drops of the sim.
 */

/** An event of the Atlas Moth. */
export type AtlasMothEvent = Extract<SimEvent, { type: `atlasmoth-${string}` }>;

/** True for an event of the Atlas Moth. */
export function isAtlasMothEvent(event: SimEvent): event is AtlasMothEvent {
  return event.type.startsWith("atlasmoth-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The fine dust of its wings: light, it hangs in the air. It does not hurt. */
const DUST: Burst = {
  look: "puff",
  count: 16,
  colors: [new Color("#e6d2bc"), new Color("#c9a68a"), new Color("#b98a6e")],
  slowest: 30,
  fastest: 200,
  size: 14,
  seconds: 0.9,
  fall: 0,
};

/** Dry leaves and bits of moss that the wind lifts from the floor. */
const LEAVES: Burst = {
  look: "chip",
  count: 14,
  colors: [new Color("#8a7a3c"), new Color("#b59a52"), new Color("#6a5a2a")],
  slowest: 160,
  fastest: 520,
  size: 7,
  seconds: 0.8,
  fall: 120,
};

/** The dust of the floor when it falls on it. */
const FLOOR_DUST: Burst = {
  look: "puff",
  count: 30,
  colors: [new Color("#b8a888"), new Color("#9a8a6c"), new Color("#d6c8a8")],
  slowest: 120,
  fastest: 480,
  size: 20,
  seconds: 0.9,
  fall: 0,
};

/** The sparks of the hot glass of a lamp. */
const HOT: Burst = {
  look: "spark",
  count: 18,
  colors: [glow("#fff2c8"), glow("#ffd27a"), new Color("#f0b050")],
  slowest: 120,
  fastest: 460,
  size: 4,
  seconds: 0.4,
  fall: 260,
};

/** The chips of a hit on it: its red brown fur and the cream and lilac scales of its wings. */
export const ATLAS_MOTH_CHIPS: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#8c3a22"), new Color("#ecdcb8"), new Color("#c9a0b2")],
  slowest: 110,
  fastest: 360,
  size: 6,
  seconds: 0.5,
  fall: 200,
};

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<AtlasMothEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "atlasmoth-wake": { bursts: [{ ...DUST, count: 10 }], trauma: 0.08 },
  "atlasmoth-lift": { bursts: [{ ...DUST, count: 8, fastest: 120 }], trauma: 0 },
  "atlasmoth-beat": { bursts: [DUST, LEAVES], trauma: 0.18 },
  "atlasmoth-hiss": { bursts: [], trauma: 0 },
  "atlasmoth-strike": { bursts: [{ ...DUST, count: 8 }], trauma: 0.22 },
  "atlasmoth-snap": { bursts: [{ ...LEAVES, count: 6, fastest: 300 }], trauma: 0.1 },
  "atlasmoth-shiver": { bursts: [{ ...DUST, count: 22, size: 16, seconds: 1.2 }], trauma: 0.05 },
  "atlasmoth-shed": { bursts: [{ ...DUST, count: 6 }], trauma: 0 },
  "atlasmoth-slam": { bursts: [FLOOR_DUST, LEAVES], trauma: 0.5 },
  "atlasmoth-aim": { bursts: [], trauma: 0.05 },
  "atlasmoth-dive": { bursts: [{ ...DUST, count: 10 }], trauma: 0.12 },
  "atlasmoth-crash": {
    bursts: [
      { ...FLOOR_DUST, count: 44, fastest: 620 },
      { ...LEAVES, count: 22, fastest: 640 },
    ],
    trauma: 0.6,
  },
  "atlasmoth-lured": { bursts: [], trauma: 0 },
  "atlasmoth-bump": { bursts: [HOT, { ...DUST, count: 10 }], trauma: 0.25 },
};

/** Makes the particles of an event of the Atlas Moth. Returns the shake of the screen. */
export function atlasMothEffects(event: AtlasMothEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
