import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";
import { STEEL } from "./waspqueen-effects.ts";

/**
 * The effects of the Master Builder (`sim/caddis.ts`): water of its stones, mud of its rolls, chips of its house, silk,
 * and the big bang of its house. `effects.ts` calls it for its events.
 */

/** An event of the Master Builder. */
export type CaddisEvent = Extract<SimEvent, { type: `caddis-${string}` }>;

/** True for an event of the Master Builder. */
export function isCaddisEvent(event: SimEvent): event is CaddisEvent {
  return event.type.startsWith("caddis-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** Chips of its house: pebbles, shells and bark. Also the chips of a hit on it. */
export const CADDIS_CHIPS: Burst = {
  look: "chip",
  count: 9,
  colors: [new Color("#a89c86"), new Color("#c9a877"), new Color("#6b5a48"), new Color("#e0d3b8")],
  slowest: 120,
  fastest: 420,
  size: 8,
  seconds: 0.5,
  fall: 260,
};

/** Water splashes to all sides. It only shows: it does not hurt, and it has no pink. */
const SPLASH: Burst = {
  look: "dot",
  count: 12,
  colors: [new Color("#e8f7f4"), new Color("#a9d6d2"), new Color("#6fb0b0")],
  slowest: 90,
  fastest: 340,
  size: 7,
  seconds: 0.5,
  fall: 420,
};

/** Mud of the ground of the brook: it comes up in soft clouds. */
const MUD: Burst = {
  look: "puff",
  count: 10,
  colors: [new Color("#b7a583"), new Color("#93805f"), new Color("#74664c")],
  slowest: 40,
  fastest: 230,
  size: 12,
  seconds: 0.6,
  fall: 0,
};

/** Scraps of silk: light, slow flakes. */
const SILK: Burst = {
  look: "puff",
  count: 7,
  colors: [new Color("#fbf6e9"), new Color("#ded6c2")],
  slowest: 30,
  fastest: 150,
  size: 6,
  seconds: 0.45,
  fall: 20,
};

/** A hard knock of a stone, a button or glass: short, light sparks. */
const CLINK: Burst = {
  look: "spark",
  count: 7,
  colors: [glow("#ffffff"), glow("#ffe9c4")],
  slowest: 160,
  fastest: 480,
  size: 3.5,
  seconds: 0.2,
};

const FLASH: Burst = { ...CLINK, count: 34, fastest: 1150, size: 6, seconds: 0.36 };

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<CaddisEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "caddis-peek": { bursts: [SPLASH, { ...CADDIS_CHIPS, count: 5 }], trauma: 0.1 },
  "caddis-clack": {
    bursts: [
      { ...CLINK, count: 4 },
      { ...SILK, count: 3 },
    ],
    trauma: 0.04,
  },
  "caddis-off": { bursts: [{ ...CADDIS_CHIPS, count: 14, fastest: 520 }, CLINK], trauma: 0.18 },
  "caddis-twist": { bursts: [{ ...MUD, count: 6 }], trauma: 0.08 },
  "caddis-thread": { bursts: [{ ...SPLASH, count: 6 }], trauma: 0 },
  "caddis-throw": { bursts: [{ ...CLINK, count: 4 }], trauma: 0.05 },
  "caddis-skip": { bursts: [SPLASH], trauma: 0.1 },
  "caddis-roll": { bursts: [{ ...MUD, count: 22, fastest: 360, size: 15 }, SPLASH], trauma: 0.28 },
  "caddis-knock": {
    bursts: [
      { ...MUD, count: 24, fastest: 420, size: 15 },
      { ...CADDIS_CHIPS, count: 20, fastest: 620 },
      { ...SPLASH, count: 20, fastest: 480 },
    ],
    trauma: 0.5,
  },
  "caddis-net": { bursts: [{ ...SILK, count: 12, fastest: 260 }], trauma: 0.05 },
  "caddis-disc": { bursts: [{ ...CLINK, count: 10 }], trauma: 0.1 },
  "caddis-marble": { bursts: [{ ...CLINK, count: 10 }], trauma: 0.1 },
  "caddis-bounce": { bursts: [{ ...CLINK, count: 9 }], trauma: 0.1 },
  "caddis-wreck": { bursts: [{ ...SILK, count: 8 }, CLINK], trauma: 0.14 },
  "caddis-sweep": {
    bursts: [
      { ...SPLASH, count: 16, fastest: 420 },
      { ...MUD, count: 5 },
    ],
    trauma: 0.16,
  },
  "caddis-burst": {
    bursts: [
      { ...CADDIS_CHIPS, count: 80, slowest: 260, fastest: 1250, size: 13, seconds: 1.1 },
      { ...MUD, count: 46, fastest: 620, size: 20, seconds: 0.9 },
      { ...SPLASH, count: 44, fastest: 820, size: 10, seconds: 0.8 },
      { ...SILK, count: 24, fastest: 380, size: 9, seconds: 1 },
      FLASH,
    ],
    trauma: 0.9,
  },
  "caddis-dart": { bursts: [{ ...SPLASH, count: 18, fastest: 460 }], trauma: 0.16 },
  "caddis-kick": { bursts: [{ ...MUD, count: 14, fastest: 340 }, SPLASH], trauma: 0.16 },
  "caddis-hat": { bursts: [CLINK, { ...SPLASH, count: 8 }], trauma: 0.12 },
  "caddis-plonk": { bursts: [{ ...CLINK, count: 22, fastest: 720 }], trauma: 0.4 },
  "caddis-mirror": { bursts: [STEEL], trauma: 0.15 },
  "caddis-whirl": { bursts: [{ ...SPLASH, count: 26, fastest: 520 }, MUD], trauma: 0.24 },
};

/** Starts the effects of an event of the Master Builder. Returns its shake. */
export function caddisEffects(event: CaddisEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
