import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Lord of the Flies (`sim/flylord.ts`): much cream, crumbs of his crown and his collar, and the dust
 * of his wings. `effects.ts` calls it for his events, for a hit on him, and for the rain of cream at his death.
 */

/** An event of the Lord of the Flies. */
export type FlylordEvent = Extract<SimEvent, { type: `flylord-${string}` }>;

/** True for an event of the Lord of the Flies. */
export function isFlylordEvent(event: SimEvent): event is FlylordEvent {
  return event.type.startsWith("flylord-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);
const CREAM_COLORS = [new Color("#fdf1dc"), new Color("#f1dfc0"), new Color("#d9c19a")];

/** Cream splashes to all sides. It only shows: it does not hurt, and it has no pink. */
const SPLASH: Burst = {
  look: "dot",
  count: 40,
  colors: CREAM_COLORS,
  slowest: 120,
  fastest: 620,
  size: 10,
  seconds: 0.75,
  fall: 300,
};

/** The cream that comes up after a choke: a thick flood down the screen. */
const FLOOD: Burst = {
  ...SPLASH,
  count: 90,
  slowest: 60,
  fastest: 460,
  size: 13,
  seconds: 1.1,
  fall: 520,
};

/** The wind of his wings, and the breath of his burp. */
const WIND: Burst = {
  look: "puff",
  count: 16,
  colors: [new Color("#d9d2c4"), new Color("#b8b2a8")],
  slowest: 60,
  fastest: 340,
  size: 12,
  seconds: 0.7,
  fall: 0,
};

const BURP: Burst = {
  ...WIND,
  count: 24,
  colors: [new Color("#b9c97a"), new Color("#93a85c"), new Color("#d4dca0")],
  fastest: 300,
  size: 15,
  seconds: 1,
};

/** His crown breaks: biscuit, icing and cherries. */
const CROWN_PIECES: Burst = {
  look: "chip",
  count: 34,
  colors: [new Color("#b5753c"), new Color("#7c4a22"), new Color("#fbf3e6"), new Color("#c4142c")],
  slowest: 180,
  fastest: 620,
  size: 12,
  seconds: 1.1,
  fall: 420,
};

/** His collar tears: white paper that floats. */
const COLLAR_PIECES: Burst = {
  look: "chip",
  count: 34,
  colors: [new Color("#f4f1ea"), new Color("#d8d3c8")],
  slowest: 100,
  fastest: 480,
  size: 12,
  seconds: 1.3,
  fall: 160,
};

/** The brown shell of a pupa that hatches. */
const SHELL_PIECES: Burst = {
  look: "chip",
  count: 20,
  colors: [new Color("#8a4423"), new Color("#cf8350"), new Color("#4f2413")],
  slowest: 140,
  fastest: 460,
  size: 9,
  seconds: 0.7,
  fall: 300,
};

const DASH_SPARKS: Burst = {
  look: "spark",
  count: 12,
  colors: [glow("#dfeaff"), glow("#8fb8ff")],
  slowest: 160,
  fastest: 560,
  size: 4,
  seconds: 0.25,
};

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<FlylordEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "flylord-land": { bursts: [SPLASH], trauma: 0.35 },
  "flylord-clap": { bursts: [WIND], trauma: 0.1 },
  "flylord-slurp": { bursts: [{ ...SPLASH, count: 8, fastest: 260, size: 7 }], trauma: 0 },
  "flylord-choke": { bursts: [{ ...SPLASH, count: 16, fastest: 380 }], trauma: 0.3 },
  "flylord-spew": { bursts: [FLOOD, SPLASH], trauma: 0.4 },
  "flylord-burp": { bursts: [BURP], trauma: 0.2 },
  "flylord-jump": { bursts: [WIND], trauma: 0.15 },
  "flylord-flop": {
    bursts: [
      { ...SPLASH, count: 70, fastest: 820, size: 12 },
      { ...WIND, count: 24, fastest: 480 },
    ],
    trauma: 0.65,
  },
  "flylord-roll": { bursts: [WIND], trauma: 0.2 },
  "flylord-bounce": { bursts: [{ ...SPLASH, count: 34 }], trauma: 0.5 },
  "flylord-dash": { bursts: [DASH_SPARKS, { ...WIND, count: 6 }], trauma: 0.15 },
  "flylord-spit": { bursts: [{ ...SPLASH, count: 6, fastest: 240, size: 6 }], trauma: 0 },
  "flylord-lob": { bursts: [{ ...SPLASH, count: 10, fastest: 300, size: 8 }], trauma: 0.15 },
  "flylord-splat": { bursts: [{ ...SPLASH, count: 30, fastest: 480 }], trauma: 0.28 },
  "flylord-crown": { bursts: [CROWN_PIECES], trauma: 0.5 },
  "flylord-collar": { bursts: [COLLAR_PIECES], trauma: 0.5 },
  "flylord-knock": { bursts: [{ ...SPLASH, count: 10, fastest: 260 }], trauma: 0.2 },
  "flylord-hatch": { bursts: [SHELL_PIECES], trauma: 0.15 },
};

/** Starts the effects of an event of the Lord of the Flies. Returns its shake. */
export function flylordEffects(event: FlylordEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}

/** A hit on him: the cream flies off his fat body. Thin, some blue chips of his back. */
export function flylordSkin(fat: number): Burst {
  const cream: Burst = { ...SPLASH, count: 7, slowest: 90, fastest: 340, size: 6, seconds: 0.45 };
  if (fat > 0.3) return cream;
  return {
    ...cream,
    look: "chip",
    count: 5,
    colors: [new Color("#1b2f5e"), new Color("#5f93d6"), new Color("#fdf1dc")],
  };
}

/** The places of the rain of cream when he bursts: from his middle, and from some places around it. */
const RAIN = [
  { x: 0, y: 0 },
  { x: -170, y: 60 },
  { x: 170, y: 60 },
  { x: -80, y: 130 },
  { x: 90, y: 140 },
];

/** He bursts as a balloon: cream rains down over the whole field. */
export function creamRain(x: number, y: number, particles: Particles): void {
  for (const at of RAIN) {
    particles.burst(x + at.x, y + at.y, {
      ...FLOOD,
      count: 44,
      slowest: 160,
      fastest: 980,
      size: 14,
      seconds: 2,
      fall: 560,
    });
  }
}
