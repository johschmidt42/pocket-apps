import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the attacks of the stag beetle (`sim/stagbeetle.ts`): splinters and dust of the old wood, sparks of his
 * antlers, sap, and pieces of his armor. `effects.ts` calls it for his events.
 */

/** An event of the stag beetle. */
export type StagEvent = Extract<SimEvent, { type: `stag-${string}` }>;

/** True for an event of the stag beetle. */
export function isStagEvent(event: SimEvent): event is StagEvent {
  return event.type.startsWith("stag-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** Splinters of the old oak: pale wood and dark bark. */
const WOOD_SPLINTERS: Burst = {
  look: "chip",
  count: 24,
  colors: [new Color("#f0d7b0"), new Color("#c9a27a"), new Color("#6b5140"), new Color("#8d6a48")],
  slowest: 140,
  fastest: 560,
  size: 8,
  seconds: 0.7,
  fall: 0,
};

/** The dust of the dry wood: pale brown puffs. */
const WOOD_DUST: Burst = {
  look: "puff",
  count: 22,
  colors: [new Color("#b79b78"), new Color("#9a7f60"), new Color("#d6c09c")],
  slowest: 40,
  fastest: 300,
  size: 13,
  seconds: 0.9,
  fall: 0,
};

/** The antlers clash: hard sparks fly out of their place. */
const CLASH: Burst = {
  look: "spark",
  count: 34,
  colors: [glow("#ffffff"), glow("#ffc2d8"), glow("#ff6a9c")],
  slowest: 320,
  fastest: 980,
  size: 5,
  seconds: 0.32,
};

/** Sap flies off his antlers: thick, dark amber drops. They only show: they do not hurt. */
const SAP_SPLASH: Burst = {
  count: 34,
  colors: [new Color("#b4560f"), new Color("#8a3c08"), new Color("#f0a24a")],
  slowest: 160,
  fastest: 720,
  size: 8,
  seconds: 0.8,
  fall: 500,
};

/** The pieces of a plate of his armor: heavy dark shell with a pale edge. */
const PLATE_PIECES: Burst = {
  look: "chip",
  count: 26,
  colors: [new Color("#3d2a2c"), new Color("#8d7f86"), new Color("#c8713a")],
  slowest: 200,
  fastest: 680,
  size: 13,
  seconds: 0.95,
  fall: 300,
};

/** The flash of a plate that breaks off. */
const PLATE_FLASH: Burst = {
  look: "spark",
  count: 22,
  colors: [glow("#ffffff"), glow("#dfe8f0")],
  slowest: 260,
  fastest: 820,
  size: 5,
  seconds: 0.3,
};

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<StagEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  // His figure and the mark show the opening.
  "stag-open": { bursts: [], trauma: 0 },
  "stag-snap": { bursts: [CLASH, { ...WOOD_DUST, count: 14 }], trauma: 0.5 },
  "stag-stuck": { bursts: [WOOD_SPLINTERS, WOOD_DUST], trauma: 0.35 },
  "stag-toss": { bursts: [{ ...WOOD_SPLINTERS, count: 14 }], trauma: 0.2 },
  "stag-stamp": {
    bursts: [{ ...WOOD_DUST, count: 40, fastest: 420 }, WOOD_SPLINTERS],
    trauma: 0.6,
  },
  "stag-sap": { bursts: [SAP_SPLASH], trauma: 0.15 },
  "stag-wings": { bursts: [WOOD_DUST], trauma: 0.2 },
  "stag-charge": { bursts: [], trauma: 0.3 },
  "stag-land": {
    bursts: [
      { ...WOOD_DUST, count: 30 },
      { ...WOOD_SPLINTERS, count: 10 },
    ],
    trauma: 0.45,
  },
  "stag-plate": { bursts: [PLATE_PIECES, PLATE_FLASH], trauma: 0.5 },
};

/** Starts the effects of an event of the stag beetle. Returns its shake. */
export function stagEffects(event: StagEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
