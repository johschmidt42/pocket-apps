import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Cockroach King (`sim/roachking.ts`): crumbs and foil, white steam, sparks of his boiler, and the light
 * that goes on. `effects.ts` calls it for his events and for a hit on him.
 */

/** An event of the Cockroach King, or of the switch of his light. */
export type RoachKingEvent = Extract<SimEvent, { type: `roachking-${string}` | "lamp-switch" }>;

/** True for an event of the Cockroach King. */
export function isRoachKingEvent(event: SimEvent): event is RoachKingEvent {
  return event.type.startsWith("roachking-") || event.type === "lamp-switch";
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** White steam and dust of the floor. */
const PUFFS: Burst = {
  look: "puff",
  count: 12,
  colors: [new Color("#d8d4d0"), new Color("#b4b0b4")],
  slowest: 40,
  fastest: 260,
  size: 12,
  seconds: 0.6,
  fall: 0,
};
const DUST: Burst = {
  ...PUFFS,
  colors: [new Color("#8a7f78"), new Color("#6a625f")],
};

/** Crumbs of chips out of his bag. */
const CRUMBS: Burst = {
  look: "chip",
  count: 10,
  colors: [new Color("#dcb274"), new Color("#b98a4a"), new Color("#f0d7a4")],
  slowest: 80,
  fastest: 360,
  size: 6,
  seconds: 0.6,
  fall: 320,
};

/** Shreds of the blue foil of his bag. */
const FOIL: Burst = {
  ...CRUMBS,
  count: 46,
  colors: [new Color("#2c62b8"), new Color("#8fc0f2"), new Color("#b9c4cc"), new Color("#1a3a78")],
  slowest: 140,
  fastest: 640,
  size: 12,
  seconds: 1.2,
  fall: 260,
};

/** Pieces of his shell. */
const SHELL: Burst = {
  ...CRUMBS,
  colors: [new Color("#8a4322"), new Color("#e2955a"), new Color("#3a1a12")],
};

/** Moldy potato. */
const MASH: Burst = {
  look: "dot",
  count: 34,
  colors: [new Color("#c99a63"), new Color("#8fae8a"), new Color("#d5e3cf")],
  slowest: 100,
  fastest: 480,
  size: 9,
  seconds: 0.6,
  fall: 260,
};

/** Hard sparks of iron. */
const SPARKS: Burst = {
  look: "spark",
  count: 26,
  colors: [glow("#ffffff"), glow("#ffd9a0")],
  slowest: 200,
  fastest: 820,
  size: 5,
  seconds: 0.4,
};

/** The light goes on: warm sparks around the ball. */
const CLICK: Burst = { ...SPARKS, count: 18, colors: [glow("#ffe9b0"), glow("#ffce5a")] };
/** The hop of the head. */
const SMALL: Burst = { ...DUST, count: 4, fastest: 120, size: 8, seconds: 0.4 };

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<RoachKingEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "lamp-switch": { bursts: [CLICK], trauma: 0.12 },
  "roachking-wake": { bursts: [DUST, CRUMBS], trauma: 0.2 },
  "roachking-lift": { bursts: [], trauma: 0 },
  "roachking-whip": { bursts: [{ ...PUFFS, count: 14, fastest: 420 }], trauma: 0.22 },
  "roachking-tangle": { bursts: [SMALL], trauma: 0.1 },
  "roachking-throw": { bursts: [CRUMBS], trauma: 0.05 },
  "roachking-bonk": {
    bursts: [SPARKS, { ...CRUMBS, colors: [new Color("#f4ead2")] }],
    trauma: 0.25,
  },
  "roachking-hop": { bursts: [{ ...DUST, count: 7, fastest: 170 }], trauma: 0.08 },
  "roachking-splat": { bursts: [MASH], trauma: 0.25 },
  "roachking-command": { bursts: [], trauma: 0.1 },
  "roachking-squad": { bursts: [SMALL], trauma: 0 },
  "roachking-stamp": { bursts: [DUST, CRUMBS], trauma: 0.35 },
  "roachking-hiss": { bursts: [SMALL], trauma: 0 },
  "roachking-steam": { bursts: [{ ...PUFFS, count: 16, fastest: 380, size: 15 }], trauma: 0.15 },
  "roachking-cower": { bursts: [CRUMBS], trauma: 0.1 },
  "roachking-plop": {
    bursts: [{ ...SHELL, count: 24, fastest: 520, size: 9 }, { ...CRUMBS, count: 24 }, PUFFS],
    trauma: 0.6,
  },
  // His bag tears when his head comes back.
  "roachking-join": { bursts: [FOIL, { ...CRUMBS, count: 30, fastest: 560 }], trauma: 0.6 },
  "roachking-stilt": { bursts: [SMALL], trauma: 0 },
  "roachking-order": { bursts: [], trauma: 0 },
  "roachking-confused": {
    bursts: [{ ...SPARKS, count: 10, colors: [glow("#cfefff")] }],
    trauma: 0.1,
  },
  "roachking-curse": { bursts: [{ ...SMALL, count: 5 }], trauma: 0.05 },
  "roachking-charge": { bursts: [{ ...DUST, count: 18, fastest: 340 }], trauma: 0.2 },
  "roachking-bounce": { bursts: [DUST, SPARKS], trauma: 0.4 },
  "roachking-boiler": {
    bursts: [
      { ...SPARKS, count: 60, fastest: 1100 },
      { ...PUFFS, count: 30, fastest: 520, size: 18 },
      { ...CRUMBS, count: 26, fastest: 560 },
    ],
    trauma: 0.75,
  },
  "roachking-spread": { bursts: [DUST], trauma: 0.1 },
  "roachking-crash": {
    bursts: [
      { ...DUST, count: 30, fastest: 480, size: 16 },
      { ...SHELL, count: 18, fastest: 460 },
    ],
    trauma: 0.6,
  },
};

/** Starts the effects of an event of the Cockroach King. Returns its shake. */
export function roachKingEffects(event: RoachKingEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}

/** A hit on him: in his bag, shreds of foil and crumbs fly off. Later, chips of his brown shell. */
export function roachKingSkin(phase: number): Burst {
  const bits: Burst = { ...CRUMBS, count: 5, size: 5, fastest: 300, seconds: 0.4 };
  if (phase === 3) return { ...bits, colors: SHELL.colors };
  return { ...bits, colors: [new Color("#2c62b8"), new Color("#8fc0f2"), new Color("#dcb274")] };
}
