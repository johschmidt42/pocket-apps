import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Black Biker (`sim/blackbiker.ts`): the dust of the dry ground behind its wheels, sawdust and
 * splinters of the old post, the smoke of its exhaust and the sparks of its hard head. `effects.ts` calls it for its events
 * and for a hit on it. Nothing here is pink: only the drops of the sim hurt.
 */

/** An event of the Black Biker. */
export type BikerEvent = Extract<SimEvent, { type: `blackbiker-${string}` }>;

/** True for an event of the Black Biker. */
export function isBikerEvent(event: SimEvent): event is BikerEvent {
  return event.type.startsWith("blackbiker-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The dust of the dry ground. */
const DUST: Burst = {
  look: "puff",
  count: 12,
  colors: [new Color("#cdb68c"), new Color("#b59d74"), new Color("#e0cda6")],
  slowest: 40,
  fastest: 260,
  size: 20,
  seconds: 0.8,
  fall: 0,
};

/** The gray violet smoke of its exhaust. */
const SMOKE: Burst = {
  look: "puff",
  count: 9,
  colors: [new Color("#6b6478"), new Color("#4b4558"), new Color("#8a8296")],
  slowest: 20,
  fastest: 170,
  size: 22,
  seconds: 0.9,
  fall: -40,
};

/** Fine pale sawdust that falls out of a hole. */
const SAWDUST: Burst = {
  look: "chip",
  count: 11,
  colors: [new Color("#e8cf9c"), new Color("#d2b27a"), new Color("#f3e2ba")],
  slowest: 20,
  fastest: 170,
  size: 6,
  seconds: 0.55,
  fall: 320,
};

/** Pieces of the old gray wood: the post. */
export const BIKER_WOOD: Burst = {
  look: "chip",
  count: 4,
  colors: [new Color("#8d8577"), new Color("#c9a071"), new Color("#5d5549")],
  slowest: 90,
  fastest: 330,
  size: 7,
  seconds: 0.5,
  fall: 260,
};

/** The sparks of its forehead of steel. */
const SPARKS: Burst = {
  look: "spark",
  count: 22,
  colors: [glow("#fff2c8"), glow("#ffd27a"), new Color("#f0b050")],
  slowest: 160,
  fastest: 620,
  size: 4,
  seconds: 0.4,
  fall: 300,
};

/** The chips of a hit on it: black fur and violet lacquer. */
export const BIKER_CHIPS: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#2b2438"), new Color("#6a5c96"), new Color("#a79cc6")],
  slowest: 110,
  fastest: 360,
  size: 6,
  seconds: 0.5,
  fall: 200,
};

const CRASH_DUST: Burst = {
  ...DUST,
  count: 26,
  slowest: 220,
  fastest: 660,
  size: 24,
  seconds: 0.8,
};

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<BikerEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "blackbiker-pass": { bursts: [], trauma: 0.14 },
  "blackbiker-brake": { bursts: [{ ...DUST, count: 18 }], trauma: 0.2 },
  "blackbiker-rev": { bursts: [SMOKE], trauma: 0.1 },
  "blackbiker-go": { bursts: [{ ...DUST, count: 20, fastest: 380 }, SMOKE], trauma: 0.22 },
  "blackbiker-drift": { bursts: [{ ...BIKER_WOOD, count: 5 }], trauma: 0.1 },
  "blackbiker-spray": { bursts: [], trauma: 0 },
  "blackbiker-leap": { bursts: [{ ...BIKER_WOOD, count: 8 }], trauma: 0.08 },
  "blackbiker-skid": { bursts: [{ ...DUST, count: 24, fastest: 420 }, SPARKS], trauma: 0.3 },
  "blackbiker-crash": { bursts: [CRASH_DUST, { ...BIKER_CHIPS, count: 14 }], trauma: 0.6 },
  "blackbiker-aim": { bursts: [], trauma: 0.05 },
  "blackbiker-bonk": {
    bursts: [SPARKS, { ...BIKER_WOOD, count: 30, fastest: 620, size: 10, seconds: 0.9 }],
    trauma: 0.7,
  },
  "blackbiker-gust": { bursts: [], trauma: 0.05 },
  "blackbiker-gnaw": { bursts: [{ ...SAWDUST, count: 16, fastest: 220 }], trauma: 0.1 },
  "blackbiker-sawdust": { bursts: [SAWDUST], trauma: 0 },
  "blackbiker-inside": { bursts: [{ ...SAWDUST, count: 20, fastest: 260 }], trauma: 0.08 },
  "blackbiker-peek": {
    bursts: [
      { ...SAWDUST, count: 24, fastest: 320 },
      { ...BIKER_WOOD, count: 8 },
    ],
    trauma: 0.2,
  },
  "blackbiker-plug": { bursts: [{ ...SAWDUST, count: 10, fastest: 240 }], trauma: 0.1 },
  "blackbiker-spit": { bursts: [{ ...SAWDUST, count: 10, fastest: 240 }], trauma: 0.06 },
  "blackbiker-post": { bursts: [CRASH_DUST], trauma: 0.35 },
  "blackbiker-whistle": { bursts: [], trauma: 0 },
  "blackbiker-gang": { bursts: [DUST], trauma: 0.15 },
  "blackbiker-bee-shot": { bursts: [], trauma: 0 },
  "blackbiker-dart": { bursts: [{ ...DUST, count: 6 }], trauma: 0 },
};

/** Makes the particles of an event of the Black Biker. Returns the shake of the screen. */
export function bikerEffects(event: BikerEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
