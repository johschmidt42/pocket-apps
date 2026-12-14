import { Color } from "three";
import { BELLY_BURST_SECONDS } from "../models/giantmosquito.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the attacks of the giant mosquito (`sim/giantmosquito.ts`): drops of the black water, the silver scales of
 * her wings, mist, and the red juice of her belly. `effects.ts` calls it for her events and for her death.
 */

/** An event of the giant mosquito. */
export type GiantMosquitoEvent = Extract<SimEvent, { type: `giant-mosquito-${string}` }>;

/** True for an event of the giant mosquito. */
export function isGiantMosquitoEvent(event: SimEvent): event is GiantMosquitoEvent {
  return event.type.startsWith("giant-mosquito-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The water that jumps up where she strikes: cold drops. */
const WATER: Burst = {
  look: "spark",
  count: 16,
  colors: [new Color("#e8f2ff"), new Color("#9fb8e0"), new Color("#6f8cc0")],
  slowest: 140,
  fastest: 520,
  size: 6,
  seconds: 0.5,
  fall: 620,
};

/** The silver scales of her wings: they flutter away. */
const SCALES: Burst = {
  look: "chip",
  count: 14,
  colors: [new Color("#dfe7f5"), new Color("#8f9cba"), new Color("#b9cbe6")],
  slowest: 60,
  fastest: 320,
  size: 6,
  seconds: 1,
  fall: 50,
};

const STEEL: Burst = {
  look: "spark",
  count: 12,
  colors: [glow("#ffffff"), glow("#d9e6ff")],
  slowest: 240,
  fastest: 760,
  size: 4.5,
  seconds: 0.3,
};

const MIST: Burst = {
  look: "puff",
  count: 26,
  colors: [new Color("#5b6c8c"), new Color("#7d90b0"), new Color("#465672")],
  slowest: 60,
  fastest: 340,
  size: 22,
  seconds: 1,
  fall: 0,
};

/** The flesh of a leaf of a water lily. */
const LEAF: Burst = {
  look: "chip",
  count: 14,
  colors: [new Color("#4f8a55"), new Color("#7fb56f"), new Color("#2f5c3c")],
  slowest: 100,
  fastest: 420,
  size: 8,
  seconds: 0.8,
  fall: 320,
};

/** The red light that she drank: as bright berry juice. */
const JUICE: Burst = {
  look: "dot",
  count: 60,
  colors: [glow("#ff2a3f"), new Color("#ff4b55"), new Color("#e0132f"), glow("#ff9a8a")],
  slowest: 120,
  fastest: 760,
  size: 9,
  seconds: 1.2,
  fall: 420,
};
/** A star of the firework: all its drops fly with nearly the same speed. */
const JUICE_STAR: Burst = {
  ...JUICE,
  look: "spark",
  count: 44,
  slowest: 560,
  fastest: 620,
  size: 7,
  seconds: 0.85,
  fall: 200,
};

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<GiantMosquitoEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "giant-mosquito-image": { bursts: [], trauma: 0 },
  "giant-mosquito-descend": { bursts: [{ ...SCALES, count: 20 }], trauma: 0.1 },
  "giant-mosquito-aim": { bursts: [], trauma: 0 },
  "giant-mosquito-stab": { bursts: [WATER, { ...STEEL, count: 6 }], trauma: 0.24 },
  "giant-mosquito-stuck": { bursts: [LEAF, STEEL], trauma: 0.34 },
  "giant-mosquito-free": { bursts: [LEAF, WATER], trauma: 0.2 },
  "giant-mosquito-open": { bursts: [], trauma: 0 },
  "giant-mosquito-needles": { bursts: [STEEL], trauma: 0.18 },
  "giant-mosquito-glide": { bursts: [{ ...SCALES, count: 8 }], trauma: 0 },
  "giant-mosquito-raft": { bursts: [{ ...WATER, count: 8 }], trauma: 0 },
  "giant-mosquito-hatch": { bursts: [WATER], trauma: 0.1 },
  "giant-mosquito-fly": { bursts: [{ ...WATER, count: 7, fastest: 300 }], trauma: 0 },
  "giant-mosquito-dart": { bursts: [], trauma: 0 },
  "giant-mosquito-raise": { bursts: [], trauma: 0 },
  "giant-mosquito-slap": { bursts: [{ ...WATER, count: 5 }], trauma: 0.26 },
  "giant-mosquito-breathe": { bursts: [], trauma: 0 },
  "giant-mosquito-tone": { bursts: [{ ...SCALES, count: 4 }], trauma: 0.05 },
  "giant-mosquito-mist": { bursts: [MIST, { ...MIST, fastest: 620 }], trauma: 0.1 },
  "giant-mosquito-swap": { bursts: [], trauma: 0 },
  "giant-mosquito-found": { bursts: [{ ...STEEL, count: 20 }, SCALES], trauma: 0.35 },
  "giant-mosquito-drink": { bursts: [], trauma: 0 },
  "giant-mosquito-sip": { bursts: [{ ...WATER, count: 10, fastest: 260 }], trauma: 0.08 },
  "giant-mosquito-spill": {
    bursts: [
      { ...JUICE, count: 46 },
      { ...JUICE_STAR, count: 26 },
    ],
    trauma: 0.45,
  },
  "giant-mosquito-thread": { bursts: [], trauma: 0 },
  "giant-mosquito-tired": { bursts: [{ ...SCALES, count: 8 }], trauma: 0 },
};

/** A stitch of her seams: few drops, because many come one after the other. */
const STITCH: Burst = { ...WATER, count: 5, fastest: 340 };

/** Starts the effects of an event of the giant mosquito. Returns its shake. */
export function giantMosquitoEffects(event: GiantMosquitoEvent, particles: Particles): number {
  if (event.type === "giant-mosquito-stab" && event.kind === "stitch") {
    particles.burst(event.x, event.y, STITCH);
    return 0.12;
  }
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  if (event.type === "giant-mosquito-slap")
    for (const part of [0.35, 0.65, 0.95])
      particles.burst(
        event.x + (event.toX - event.x) * part,
        event.y + (event.toY - event.y) * part,
        { ...WATER, count: 7 },
      );
  return trauma;
}

/** Her belly is this far over the place of her death. */
const BELLY_UP = 80;

/** The firework of her juice: after how many seconds of her death, where, and what. */
const FOUNTAIN: readonly { at: number; x: number; y: number; bursts: readonly Burst[] }[] = [
  {
    at: BELLY_BURST_SECONDS,
    x: 0,
    y: BELLY_UP,
    bursts: [
      { ...JUICE, count: 130, fastest: 1000 },
      { ...JUICE_STAR, count: 70, slowest: 900, fastest: 960 },
    ],
  },
  { at: BELLY_BURST_SECONDS + 0.16, x: -190, y: BELLY_UP + 90, bursts: [JUICE_STAR] },
  { at: BELLY_BURST_SECONDS + 0.28, x: 210, y: BELLY_UP + 50, bursts: [JUICE_STAR] },
  { at: BELLY_BURST_SECONDS + 0.42, x: 30, y: BELLY_UP + 170, bursts: [JUICE_STAR] },
];

/**
 * Her death from `before` to `now` (seconds since it began): her belly bursts as a firework of bright juice. Then it is
 * still: at the end, only a few drops jump up where she sank. Returns the shake.
 */
export function mosquitoDeath(
  { x, y }: { x: number; y: number },
  before: number,
  now: number,
  end: number,
  particles: Particles,
): number {
  let trauma = now < BELLY_BURST_SECONDS ? 0.15 + (0.4 * now) / BELLY_BURST_SECONDS : 0;
  for (const star of FOUNTAIN) {
    if (before >= star.at || now < star.at) continue;
    for (const burst of star.bursts) particles.burst(x + star.x, y + star.y, burst);
    trauma = star.at === BELLY_BURST_SECONDS ? 0.8 : 0.35;
  }
  if (before < end && now >= end) particles.burst(x, y, { ...WATER, count: 24 });
  return trauma;
}
