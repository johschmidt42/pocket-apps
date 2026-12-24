import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Blind Watchman (`sim/watchman.ts`): the gray dust of the cave, the glitter and the splinters of his
 * crystals, and the sparks of his hard head. Nothing here is pink: only the drops of the sim hurt.
 */

/** An event of the Blind Watchman. */
export type WatchmanEvent = Extract<SimEvent, { type: `watchman-${string}` }>;

/** True for an event of the Blind Watchman. */
export function isWatchmanEvent(event: SimEvent): event is WatchmanEvent {
  return event.type.startsWith("watchman-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The dust of the floor of the cave. */
const DUST: Burst = {
  look: "puff",
  count: 14,
  colors: [new Color("#6d7470"), new Color("#545c59"), new Color("#8b8f86")],
  slowest: 50,
  fastest: 280,
  size: 22,
  seconds: 0.8,
  fall: 0,
};

/** Small pieces of crystal: they glitter and hurt nobody. */
const GLITTER: Burst = {
  look: "spark",
  count: 12,
  colors: [glow("#c9efe0"), new Color("#9cc4b6"), new Color("#e4f4ec")],
  slowest: 60,
  fastest: 320,
  size: 3.5,
  seconds: 0.6,
  fall: 120,
};

/** Large pieces of a crystal that breaks. */
export const CRYSTAL_CHIPS: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#8fb8ab"), new Color("#c4ddd2"), new Color("#4f7d73")],
  slowest: 100,
  fastest: 340,
  size: 7,
  seconds: 0.5,
  fall: 200,
};

/** The chips of a hit on him: amber glass. */
export const WATCHMAN_CHIPS: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#c47a3c"), new Color("#e6b884"), new Color("#7a3d1c")],
  slowest: 110,
  fastest: 360,
  size: 6,
  seconds: 0.5,
  fall: 200,
};

const NOTHING = { bursts: [], trauma: 0 };

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<WatchmanEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "watchman-wake": { bursts: [{ ...DUST, count: 24, fastest: 380 }], trauma: 0.25 },
  "watchman-tap": { bursts: [{ ...DUST, count: 6 }], trauma: 0.1 },
  "watchman-ring": { bursts: [GLITTER], trauma: 0.04 },
  "watchman-listen": NOTHING,
  "watchman-lock": NOTHING,
  "watchman-charge": { bursts: [{ ...DUST, count: 20, fastest: 380 }], trauma: 0.18 },
  "watchman-brake": { bursts: [{ ...DUST, count: 20, fastest: 420 }], trauma: 0.25 },
  "watchman-bump": {
    bursts: [
      { ...GLITTER, count: 22, fastest: 520 },
      { ...DUST, count: 8 },
    ],
    trauma: 0.4,
  },
  "watchman-shatter": {
    bursts: [
      { ...CRYSTAL_CHIPS, count: 34, fastest: 640, size: 11, seconds: 0.9 },
      { ...GLITTER, count: 34, fastest: 760, seconds: 0.9 },
      DUST,
    ],
    trauma: 0.65,
  },
  "watchman-pulse": { bursts: [{ ...GLITTER, count: 16, fastest: 420 }], trauma: 0.12 },
  "watchman-answer": { bursts: [{ ...GLITTER, count: 8 }], trauma: 0.04 },
  "watchman-feint": { bursts: [DUST], trauma: 0.14 },
  "watchman-kick": { bursts: [{ ...DUST, count: 5 }], trauma: 0.05 },
  "watchman-stunned": { bursts: [{ ...DUST, count: 26, fastest: 480, size: 26 }], trauma: 0.5 },
  "watchman-stomp": { bursts: [{ ...DUST, count: 9, fastest: 360 }], trauma: 0.3 },
  "watchman-grope": NOTHING,
  "watchman-sweep": { bursts: [{ ...DUST, count: 5 }], trauma: 0 },
  "watchman-rear": NOTHING,
  "watchman-echo": { bursts: [{ ...DUST, count: 13, fastest: 460 }], trauma: 0.4 },
  "watchman-found": NOTHING,
  "watchman-burst": { bursts: [CRYSTAL_CHIPS, { ...DUST, count: 10 }], trauma: 0.2 },
  "watchman-rampage": { bursts: [{ ...DUST, count: 20, fastest: 420 }], trauma: 0.35 },
  "watchman-sprout": { bursts: [{ ...DUST, count: 8 }], trauma: 0.05 },
  "watchman-grown": { bursts: [{ ...GLITTER, count: 8 }], trauma: 0 },
};

/** Makes the particles of an event of the Blind Watchman. Returns the shake of the screen. */
export function watchmanEffects(event: WatchmanEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
