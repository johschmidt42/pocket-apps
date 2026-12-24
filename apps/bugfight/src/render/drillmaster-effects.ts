import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Drillmaster (`sim/drillmaster.ts`): pale sawdust, splinters of bark, dust, and the hot sparks of his
 * drill. `effects.ts` calls it for its events and for a hit on him. Nothing here is pink: only the drops of the sim hurt.
 */

/** An event of the Drillmaster. */
export type DrillEvent = Extract<SimEvent, { type: `drillmaster-${string}` }>;

/** True for an event of the Drillmaster. */
export function isDrillEvent(event: SimEvent): event is DrillEvent {
  return event.type.startsWith("drillmaster-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** Fine pale sawdust. */
const SAWDUST: Burst = {
  look: "chip",
  count: 9,
  colors: [new Color("#c9a878"), new Color("#a98659"), new Color("#d8bf97")],
  slowest: 40,
  fastest: 240,
  size: 5,
  seconds: 0.55,
  fall: 240,
};

/** Pieces of bark and of fresh wood. */
export const DRILL_WOOD: Burst = {
  look: "chip",
  count: 12,
  colors: [new Color("#6b5a49"), new Color("#b48c5e"), new Color("#463a31")],
  slowest: 120,
  fastest: 480,
  size: 10,
  seconds: 0.8,
  fall: 300,
};

/** The gray brown dust of the site. */
const DUST: Burst = {
  look: "puff",
  count: 9,
  colors: [new Color("#8d7c69"), new Color("#a59280"), new Color("#756655")],
  slowest: 30,
  fastest: 230,
  size: 24,
  seconds: 0.85,
  fall: 0,
};

/** Hot sparks: steel on a stone. */
const SPARKS: Burst = {
  look: "spark",
  count: 16,
  colors: [glow("#ffc27a"), glow("#ff9440"), new Color("#e07a3a")],
  slowest: 160,
  fastest: 560,
  size: 4,
  seconds: 0.4,
  fall: 320,
};

/** Drops of dull resin. */
const RESIN: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#8a4f28"), new Color("#a5673a")],
  slowest: 60,
  fastest: 200,
  size: 6,
  seconds: 0.4,
  fall: 200,
};

/** The chips of a hit on him: black and ochre shell. */
export const DRILL_CHIPS: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#4a413b"), new Color("#a98a47"), new Color("#7d6433")],
  slowest: 110,
  fastest: 360,
  size: 6,
  seconds: 0.5,
  fall: 200,
};

/** The dust of a blast: fast, so that it leaves him clear at once. */
const BLAST_DUST: Burst = {
  ...DUST,
  count: 18,
  slowest: 340,
  fastest: 680,
  size: 26,
  seconds: 0.6,
};

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<DrillEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "drillmaster-lid": { bursts: [SAWDUST], trauma: 0.12 },
  "drillmaster-climb": { bursts: [{ ...DRILL_WOOD, count: 26 }, BLAST_DUST], trauma: 0.45 },
  "drillmaster-dust": { bursts: [{ ...DUST, count: 22, fastest: 320 }, SAWDUST], trauma: 0.08 },
  "drillmaster-drill": { bursts: [{ ...SAWDUST, count: 30, fastest: 420 }], trauma: 0.2 },
  "drillmaster-under": {
    bursts: [
      { ...SAWDUST, count: 22, fastest: 340 },
      { ...DRILL_WOOD, count: 10 },
    ],
    trauma: 0.25,
  },
  "drillmaster-spurt": { bursts: [SAWDUST, { ...DUST, count: 2 }], trauma: 0.05 },
  "drillmaster-sap": { bursts: [RESIN], trauma: 0 },
  "drillmaster-bulge": { bursts: [{ ...DRILL_WOOD, count: 6, fastest: 220 }], trauma: 0.18 },
  "drillmaster-burst": {
    bursts: [{ ...DRILL_WOOD, count: 34, fastest: 640 }, BLAST_DUST],
    trauma: 0.55,
  },
  "drillmaster-clonk": { bursts: [{ ...SPARKS, count: 5, fastest: 260 }], trauma: 0 },
  "drillmaster-jam": { bursts: [SPARKS, { ...DRILL_WOOD, count: 10 }], trauma: 0.6 },
  "drillmaster-stuck": { bursts: [SPARKS, { ...DRILL_WOOD, count: 22 }, DUST], trauma: 0.4 },
  "drillmaster-free": { bursts: [{ ...DRILL_WOOD, count: 8 }], trauma: 0.12 },
  "drillmaster-seam": { bursts: [], trauma: 0.05 },
  "drillmaster-cut": { bursts: [{ ...SAWDUST, count: 20, fastest: 400 }], trauma: 0.4 },
  "drillmaster-split": { bursts: [{ ...DRILL_WOOD, count: 9, fastest: 340 }], trauma: 0.2 },
  "drillmaster-saw": { bursts: [{ ...SAWDUST, count: 18 }], trauma: 0.15 },
  "drillmaster-core": { bursts: [{ ...SAWDUST, count: 22, fastest: 340 }], trauma: 0.22 },
  "drillmaster-knock": { bursts: [{ ...DUST, count: 5 }], trauma: 0.24 },
  "drillmaster-grub": { bursts: [SAWDUST], trauma: 0 },
  "drillmaster-spit": { bursts: [], trauma: 0 },
  "drillmaster-break": { bursts: [{ ...DRILL_WOOD, count: 16 }], trauma: 0.35 },
  "drillmaster-trunks": { bursts: [], trauma: 0.45 },
  "drillmaster-roll": { bursts: [DUST], trauma: 0.2 },
  "drillmaster-rise": { bursts: [DUST], trauma: 0.1 },
  "drillmaster-lock": { bursts: [], trauma: 0 },
  "drillmaster-slam": {
    bursts: [{ ...DRILL_WOOD, count: 28, fastest: 620 }, BLAST_DUST],
    trauma: 0.6,
  },
};

/** Makes the particles of an event of the Drillmaster. Returns the shake of the screen. */
export function drillEffects(event: DrillEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
