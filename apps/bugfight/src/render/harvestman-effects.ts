import { Color } from "three";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { LEG, LEG_CREAM, LEG_DARK } from "../models/harvestman.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the attacks of the harvestman (`sim/harvestman.ts`): dust of its feet, the wind of its sweep, drops of
 * its stink, and splinters of a leg that breaks off. `effects.ts` calls it for its events.
 */

/** An event of the harvestman. */
export type HarvestmanEvent = Extract<SimEvent, { type: `harvestman-${string}` }>;

/** True for an event of the harvestman. */
export function isHarvestmanEvent(event: SimEvent): event is HarvestmanEvent {
  return event.type.startsWith("harvestman-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** Dust of a foot that comes down. */
const DUST: Burst = {
  look: "puff",
  count: 7,
  colors: [new Color("#cdb491"), new Color("#a88d6a"), new Color("#7d6850")],
  slowest: 40,
  fastest: 190,
  size: 9,
  seconds: 0.5,
  fall: 0,
};

/** Crumbs and blades that jump up. */
const CRUMBS: Burst = {
  look: "chip",
  count: 10,
  colors: [new Color("#d9b27a"), new Color("#8a6238"), new Color("#6f8a3f")],
  slowest: 120,
  fastest: 430,
  size: 7,
  seconds: 0.55,
  fall: 300,
};

/** Small drops of stink that only show. */
const STINK: Burst = {
  look: "spark",
  count: 6,
  colors: [glow("#ff2e88"), glow("#ff8fbe")],
  slowest: 60,
  fastest: 260,
  size: 4,
  seconds: 0.25,
};

/** A leg breaks off: splinters and a flash. */
const SPLINTERS: Burst = {
  look: "chip",
  count: 26,
  colors: [new Color(LEG), new Color(LEG_CREAM), new Color(LEG_DARK)],
  slowest: 160,
  fastest: 640,
  size: 10,
  seconds: 0.8,
  fall: 260,
};
const FLASH: Burst = {
  look: "spark",
  count: 16,
  colors: [glow("#ffffff"), glow("#ffd9b0")],
  slowest: 220,
  fastest: 760,
  size: 4.5,
  seconds: 0.26,
};

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<HarvestmanEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "harvestman-wake": { bursts: [], trauma: 0.25 },
  "harvestman-step": { bursts: [DUST], trauma: 0.14 },
  "harvestman-stamp": {
    bursts: [{ ...DUST, count: 18, fastest: 330, size: 12 }, CRUMBS],
    trauma: 0.36,
  },
  "harvestman-sweep": { bursts: [{ ...DUST, count: 12, fastest: 260 }], trauma: 0.2 },
  "harvestman-plunge": {
    bursts: [
      { ...DUST, count: 38, fastest: 480, size: 15, seconds: 0.8 },
      { ...CRUMBS, count: 30, fastest: 680 },
    ],
    trauma: 0.6,
  },
  "harvestman-squirt": { bursts: [STINK], trauma: 0 },
  "harvestman-break": { bursts: [SPLINTERS, FLASH], trauma: 0.45 },
  "harvestman-twitch": { bursts: [{ ...DUST, count: 5 }], trauma: 0 },
};

/** Starts the effects of an event of the harvestman. Returns its shake. */
export function harvestmanEffects(event: HarvestmanEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}

/** Its legs lie on the ground. With the burst of its body, they burst one after the other, this much later. */
const NEXT_SECONDS = 0.04;

/**
 * The time from the death of the harvestman to the burst of each of its feet, by the ids of the feet. In the sim, all of
 * them die with it in one tick. Empty without its death.
 */
export function footBursts(events: readonly SimEvent[]): ReadonlyMap<number, number> {
  const deaths = events.filter((event) => event.type === "enemy-died");
  if (!deaths.some(({ kind }) => kind === "harvestman")) return new Map();
  const feet = deaths.filter(({ kind }) => kind === "harvestmanfoot");
  return new Map(feet.map(({ id }, index) => [id, BOSS_DEATH.blastSeconds + index * NEXT_SECONDS]));
}
