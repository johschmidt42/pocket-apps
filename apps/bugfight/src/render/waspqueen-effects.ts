import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the attacks of the wasp queen (`sim/waspqueen.ts`): scraps and dust of gray paper, the white sparks of her
 * blade, and the pink light that shoots out of her cells. `effects.ts` calls it for her events.
 */

/** An event of the wasp queen. */
export type WaspQueenEvent = Extract<SimEvent, { type: `wasp-queen-${string}` }>;

/** True for an event of the wasp queen. */
export function isWaspQueenEvent(event: SimEvent): event is WaspQueenEvent {
  return event.type.startsWith("wasp-queen-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** Gray paper in pieces: it flutters, it does not fall. */
export const PAPER_COLORS = ["#cfc6b6", "#a99f90", "#7f766a", "#e6dfd1"].map(
  (hex) => new Color(hex),
);

const SCRAPS: Burst = {
  look: "chip",
  count: 22,
  colors: PAPER_COLORS,
  slowest: 120,
  fastest: 520,
  size: 10,
  seconds: 0.9,
  fall: 60,
};

const DUST: Burst = {
  look: "puff",
  count: 12,
  colors: [new Color("#8f867a"), new Color("#aaa194")],
  slowest: 40,
  fastest: 240,
  size: 14,
  seconds: 0.8,
  fall: 0,
};

/** The white sparks of steel. */
export const STEEL: Burst = {
  look: "spark",
  count: 16,
  colors: [glow("#ffffff"), glow("#cfe4ff")],
  slowest: 240,
  fastest: 820,
  size: 4.5,
  seconds: 0.3,
};

/** The jet of a cell: pink light and a few scraps of its cap. Many cells burst together: few particles for each. */
const JET: readonly Burst[] = [
  {
    look: "spark",
    count: 5,
    colors: [glow("#ff5a98"), glow("#ffd0e2")],
    slowest: 160,
    fastest: 480,
    size: 5,
    seconds: 0.35,
  },
  { ...SCRAPS, count: 5, size: 9, seconds: 0.7, fastest: 380 },
];

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<WaspQueenEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "wasp-queen-cut": { bursts: [{ ...DUST, count: 6 }], trauma: 0.1 },
  "wasp-queen-emerge": { bursts: [{ ...SCRAPS, count: 34 }, DUST, STEEL], trauma: 0.4 },
  "wasp-queen-salute": { bursts: [], trauma: 0 },
  // Her figure and the lane show it.
  "wasp-queen-guard": { bursts: [], trauma: 0 },
  "wasp-queen-lunge": {
    bursts: [
      { ...STEEL, count: 12 },
      { ...DUST, count: 8 },
    ],
    trauma: 0.3,
  },
  "wasp-queen-feint": { bursts: [], trauma: 0 },
  "wasp-queen-volley": { bursts: [{ ...STEEL, count: 10 }], trauma: 0.15 },
  "wasp-queen-parry": { bursts: [], trauma: 0 },
  "wasp-queen-riposte": { bursts: [STEEL], trauma: 0.15 },
  "wasp-queen-call": { bursts: [{ ...STEEL, count: 8 }], trauma: 0.1 },
  "wasp-queen-build": { bursts: [{ ...SCRAPS, count: 6, size: 7, fastest: 260 }], trauma: 0 },
  "wasp-queen-cell": { bursts: JET, trauma: 0.28 },
  "wasp-queen-thrust": { bursts: [], trauma: 0.1 },
};

/** Starts the effects of an event of the wasp queen. Returns its shake. */
export function waspQueenEffects(event: WaspQueenEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
