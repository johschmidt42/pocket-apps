import { isOneOf } from "@pocket-apps/core/one-of";
import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the flies of the picnic: the puff of the jump of a house fly, the sparks of a cloud of fruit flies that
 * warns, the burst of an egg cluster in the air, its splat on the ground, and the wet pop of a greenbottle. `effects.ts`
 * calls it for their events.
 */

const FLY_EVENTS = [
  "fly-jump",
  "swarm-form",
  "swarm-warn",
  "swarm-strike",
  "egg-drop",
  "egg-burst",
] as const;

/** An event of the flies. */
export type FlyEvent = Extract<SimEvent, { type: (typeof FLY_EVENTS)[number] }>;

/** True for an event of the flies. */
export function isFlyEvent(event: SimEvent): event is FlyEvent {
  return isOneOf(FLY_EVENTS, event.type);
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The place that a house fly left: a small pale puff. */
const JUMP_PUFF: Burst = {
  look: "puff",
  count: 6,
  colors: [new Color("#f2f5f7"), new Color("#cfd8de")],
  slowest: 20,
  fastest: 130,
  size: 8,
  seconds: 0.35,
  fall: 0,
};

/** Threads of slime as the cluster leaves the bay. */
const DROP_SLIME: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#e6dcae"), new Color("#c4d66a")],
  slowest: 30,
  fastest: 150,
  size: 4,
  seconds: 0.4,
  fall: 300,
};

/** The burst of a cluster in the air: light sparks in the blue and the white of what helps Seven. */
const EGG_FLASH: Burst = {
  look: "spark",
  count: 30,
  colors: [glow("#ffffff"), glow("#bfe9ff"), glow("#fff3c4")],
  slowest: 260,
  fastest: 760,
  size: 6,
  seconds: 0.36,
};

/** And bits of eggs that fly wide. */
const EGG_BITS: Burst = {
  look: "chip",
  count: 20,
  colors: [new Color("#f6efd8"), new Color("#e3d5ae"), new Color("#cfe08a")],
  slowest: 140,
  fastest: 520,
  size: 9,
  seconds: 0.6,
  fall: 420,
};

const EGG_PUFF: Burst = {
  look: "puff",
  count: 12,
  colors: [new Color("#fdf9e8"), new Color("#e9f0c8")],
  slowest: 60,
  fastest: 320,
  size: 20,
  seconds: 0.4,
  fall: 0,
};

/** A greenbottle pops: big wet drops of green and gold fly out and fall. */
export const GREEN_SPLASH: Burst = {
  look: "dot",
  count: 42,
  colors: [new Color("#59d66a"), new Color("#b8e04a"), new Color("#1f9a58"), new Color("#eaf7a8")],
  slowest: 120,
  fastest: 780,
  size: 13,
  seconds: 0.85,
  fall: 640,
};

/** The cluster bursts on the ground: a low splat. The pieces that fly up are shots of the sim. */
export const EGG_SPLAT: Burst = {
  look: "dot",
  count: 12,
  colors: [new Color("#f6efd8"), new Color("#ff8ab8"), new Color("#e3d5ae")],
  slowest: 60,
  fastest: 300,
  size: 8,
  seconds: 0.4,
  fall: 200,
};

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<FlyEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "fly-jump": { bursts: [JUMP_PUFF], trauma: 0 },
  // The cloud itself shows its shape and blinks (`fruitflies-view.ts`).
  "swarm-form": { bursts: [], trauma: 0 },
  "swarm-warn": { bursts: [], trauma: 0 },
  "swarm-strike": { bursts: [], trauma: 0.16 },
  "egg-drop": { bursts: [DROP_SLIME], trauma: 0 },
  "egg-burst": { bursts: [EGG_PUFF, EGG_BITS, EGG_FLASH], trauma: 0.2 },
};

/** Starts the effects of an event of the flies. Returns its shake. */
export function flyEffects(event: FlyEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
