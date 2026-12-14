import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Deathwatch (`sim/deathwatch.ts`): dust and splinters of old oak, wine, sparks of the iron, and the big
 * bang of its barrel. `effects.ts` calls it for its events.
 */

/** An event of the Deathwatch. */
export type DeathwatchEvent = Extract<SimEvent, { type: `deathwatch-${string}` }>;

/** True for an event of the Deathwatch. */
export function isDeathwatchEvent(event: SimEvent): event is DeathwatchEvent {
  return event.type.startsWith("deathwatch-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** Chips of oak. Also the chips of a hit on the barrel. */
export const OAK_CHIPS: Burst = {
  look: "chip",
  count: 9,
  colors: [new Color("#c79a66"), new Color("#e8c798"), new Color("#7c5130"), new Color("#a8753f")],
  slowest: 120,
  fastest: 420,
  size: 8,
  seconds: 0.5,
  fall: 260,
};

/** Dust of old wood: soft, light clouds. */
const DUST: Burst = {
  look: "puff",
  count: 7,
  colors: [new Color("#d9c09a"), new Color("#b4946a"), new Color("#8f7150")],
  slowest: 30,
  fastest: 170,
  size: 11,
  seconds: 0.55,
  fall: 0,
};

/** Wine splashes. It only shows: it has no pink, and it does not hurt. */
const WINE: Burst = {
  look: "dot",
  count: 12,
  colors: [new Color("#7d1426"), new Color("#4d0a17"), new Color("#a8323f")],
  slowest: 90,
  fastest: 380,
  size: 7,
  seconds: 0.5,
  fall: 420,
};

/** A hard knock on iron: short, light sparks. */
const CLINK: Burst = {
  look: "spark",
  count: 7,
  colors: [glow("#ffffff"), glow("#ffe9c4")],
  slowest: 160,
  fastest: 480,
  size: 3.5,
  seconds: 0.2,
};

type Show = { bursts: readonly Burst[]; trauma: number };

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<Exclude<DeathwatchEvent["type"], "deathwatch-knock">, Show> = {
  "deathwatch-answer": { bursts: [{ ...DUST, count: 10 }], trauma: 0.05 },
  "deathwatch-out": {
    bursts: [
      { ...OAK_CHIPS, count: 30, fastest: 760, size: 11, seconds: 0.7 },
      { ...DUST, count: 20, fastest: 360, size: 16 },
    ],
    trauma: 0.4,
  },
  "deathwatch-spit": { bursts: [{ ...OAK_CHIPS, count: 6 }], trauma: 0.08 },
  "deathwatch-stave": {
    bursts: [
      { ...OAK_CHIPS, count: 20, fastest: 620, size: 11 },
      { ...DUST, count: 8 },
      { ...WINE, count: 5 },
    ],
    trauma: 0.2,
  },
  "deathwatch-cork": {
    bursts: [
      { ...WINE, count: 34, fastest: 720, size: 9 },
      { ...CLINK, count: 14, fastest: 720 },
    ],
    trauma: 0.4,
  },
  "deathwatch-bounce": {
    bursts: [
      { ...DUST, count: 7 },
      { ...CLINK, count: 6 },
    ],
    trauma: 0.14,
  },
  "deathwatch-spout": { bursts: [{ ...WINE, count: 18 }], trauma: 0.12 },
  "deathwatch-burst": {
    bursts: [
      { ...OAK_CHIPS, count: 80, slowest: 260, fastest: 1250, size: 13, seconds: 1.1 },
      { ...DUST, count: 44, fastest: 620, size: 22, seconds: 0.9 },
      { ...WINE, count: 60, fastest: 900, size: 11, seconds: 0.8 },
      { ...CLINK, count: 34, fastest: 1150, size: 6, seconds: 0.36 },
    ],
    trauma: 0.9,
  },
  "deathwatch-thud": { bursts: [{ ...DUST, count: 30, fastest: 560, size: 17 }], trauma: 0.45 },
  "deathwatch-tick": { bursts: [{ ...DUST, count: 4, size: 8 }], trauma: 0.07 },
  "deathwatch-strike": {
    bursts: [
      { ...DUST, count: 22, fastest: 420, size: 15 },
      { ...OAK_CHIPS, count: 14, fastest: 560 },
    ],
    trauma: 0.36,
  },
  "deathwatch-tear": {
    bursts: [
      { ...OAK_CHIPS, count: 46, fastest: 950, size: 12, seconds: 0.9 },
      { ...DUST, count: 24, fastest: 420, size: 16 },
    ],
    trauma: 0.5,
  },
  "deathwatch-ram": { bursts: [{ ...DUST, count: 12, fastest: 260 }], trauma: 0.16 },
  "deathwatch-crash": {
    bursts: [
      { ...DUST, count: 30, fastest: 480, size: 17 },
      { ...OAK_CHIPS, count: 18, fastest: 620 },
    ],
    trauma: 0.55,
  },
  "deathwatch-swing": { bursts: [], trauma: 0.05 },
  "deathwatch-chime": { bursts: [{ ...CLINK, count: 10 }], trauma: 0.1 },
  "deathwatch-dead": { bursts: [{ ...DUST, count: 26, fastest: 380, size: 16 }], trauma: 0.34 },
  "deathwatch-twitch": { bursts: [{ ...DUST, count: 4, size: 7 }], trauma: 0 },
  "deathwatch-wake": { bursts: [{ ...OAK_CHIPS, count: 18, fastest: 620 }], trauma: 0.4 },
};

/** A knock: more dust and more splinters for each one of the three. */
function knockShow(power: number): Show {
  return {
    bursts: [
      { ...DUST, count: 3 + 4 * power, fastest: 110 + 60 * power, size: 8 + 2 * power },
      { ...OAK_CHIPS, count: 2 * power, size: 5 + 1.5 * power },
    ],
    trauma: 0.05 + 0.05 * power,
  };
}

/** Starts the effects of an event of the Deathwatch. Returns its shake. */
export function deathwatchEffects(event: DeathwatchEvent, particles: Particles): number {
  const { bursts, trauma } =
    event.type === "deathwatch-knock" ? knockShow(event.power) : EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
