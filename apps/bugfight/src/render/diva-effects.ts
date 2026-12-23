import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Diva (`sim/diva.ts`): petals and seeds when the bud opens and when she lands, the dust of her breath,
 * the pieces of a broken drum, and the pieces of her old shell. `effects.ts` calls it for her events and for a hit on her.
 */

/** An event of the Diva. */
export type DivaEvent = Extract<SimEvent, { type: `diva-${string}` }>;

/** True for an event of the Diva. */
export function isDivaEvent(event: SimEvent): event is DivaEvent {
  return event.type.startsWith("diva-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** Bits of dull petals. */
const PETALS: Burst = {
  look: "chip",
  count: 18,
  colors: [new Color("#c9962e"), new Color("#a8761f"), new Color("#dcb458")],
  slowest: 120,
  fastest: 460,
  size: 9,
  seconds: 0.9,
  fall: 140,
};

/** The brown dust of the heart of a blossom. */
const DUST: Burst = {
  look: "puff",
  count: 14,
  colors: [new Color("#b59a62"), new Color("#8a6a3c"), new Color("#d8c493")],
  slowest: 60,
  fastest: 300,
  size: 17,
  seconds: 0.8,
  fall: 0,
};

/** The sour spit of a false note: small green gold drops. */
const SPIT: Burst = {
  look: "chip",
  count: 12,
  colors: [new Color("#a9b85a"), new Color("#d6d79a")],
  slowest: 140,
  fastest: 420,
  size: 6,
  seconds: 0.5,
  fall: 420,
};

/** The gold pieces of a broken drum. */
const DRUM: Burst = {
  look: "chip",
  count: 26,
  colors: [glow("#ffe7ae"), new Color("#b48d3e"), new Color("#7d5f28")],
  slowest: 180,
  fastest: 680,
  size: 9,
  seconds: 0.9,
  fall: 260,
};

/** The pieces of her old shell. */
const SHELL: Burst = {
  look: "chip",
  count: 40,
  colors: [new Color("#6d5a34"), new Color("#2c4a37"), new Color("#9a8350")],
  slowest: 200,
  fastest: 760,
  size: 13,
  seconds: 1.1,
  fall: 180,
};

/** The chips of a hit on her: her dark green shell and old gold. */
export const DIVA_CHIPS: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#2c4a37"), new Color("#b48d3e"), new Color("#416249")],
  slowest: 110,
  fastest: 360,
  size: 6,
  seconds: 0.5,
  fall: 200,
};

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<DivaEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "diva-bud": { bursts: [{ ...DUST, count: 18 }, PETALS], trauma: 0.2 },
  "diva-tune": { bursts: [], trauma: 0 },
  "diva-beat": { bursts: [], trauma: 0.05 },
  "diva-false": { bursts: [SPIT, { ...DUST, count: 8 }], trauma: 0.3 },
  "diva-drum": { bursts: [DRUM, DUST], trauma: 0.5 },
  "diva-breath": { bursts: [{ ...PETALS, count: 6, fastest: 200 }], trauma: 0 },
  "diva-note": { bursts: [], trauma: 0.45 },
  "diva-choke": { bursts: [SPIT, { ...PETALS, count: 8 }], trauma: 0.3 },
  "diva-call": { bursts: [], trauma: 0.05 },
  "diva-choir": { bursts: [], trauma: 0 },
  "diva-lift": {
    bursts: [
      { ...DUST, count: 10 },
      { ...PETALS, count: 6 },
    ],
    trauma: 0.12,
  },
  "diva-land": { bursts: [DUST, PETALS], trauma: 0.35 },
  "diva-aim": { bursts: [], trauma: 0.05 },
  "diva-dive": { bursts: [{ ...PETALS, count: 10 }], trauma: 0.2 },
  "diva-dizzy": {
    bursts: [
      { ...DUST, count: 22 },
      { ...PETALS, count: 26, fastest: 600 },
    ],
    trauma: 0.5,
  },
  "diva-moult": { bursts: [SHELL, { ...DUST, count: 20 }], trauma: 0.55 },
};

/** Makes the particles of an event of the Diva. Returns the shake of the screen. */
export function divaEffects(event: DivaEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
