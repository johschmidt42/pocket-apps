import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the attacks of the giant centipede (`sim/centipede.ts`): dead leaves and earth that fly up, the sparks
 * of its claws, drops of venom, and pieces of its armor. `effects.ts` calls it for its events.
 */

/** An event of the giant centipede. */
export type CentipedeEvent = Extract<SimEvent, { type: `centipede-${string}` }>;

/** True for an event of the giant centipede. */
export function isCentipedeEvent(event: SimEvent): event is CentipedeEvent {
  return event.type.startsWith("centipede-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** Dead leaves fly up: brown pieces. */
const LITTER: Burst = {
  look: "chip",
  count: 26,
  colors: [new Color("#b07a4c"), new Color("#80502c"), new Color("#a4603c"), new Color("#66533f")],
  slowest: 120,
  fastest: 520,
  size: 11,
  seconds: 0.85,
  fall: 0,
};

/** Dark earth and dust. */
const EARTH: Burst = {
  look: "puff",
  count: 20,
  colors: [new Color("#5a4030"), new Color("#3c2a1e"), new Color("#7d6450")],
  slowest: 40,
  fastest: 300,
  size: 13,
  seconds: 0.8,
  fall: 0,
};

/** Small drops of venom that only show. */
const VENOM_SPRAY: Burst = {
  look: "spark",
  count: 9,
  colors: [glow("#ff2e88"), glow("#ff8fbe")],
  slowest: 80,
  fastest: 380,
  size: 4,
  seconds: 0.28,
};

/** Its claws clash: hard sparks. */
const CLASH: Burst = {
  look: "spark",
  count: 30,
  colors: [glow("#ffffff"), glow("#ffc2d8"), glow("#ff6a9c")],
  slowest: 300,
  fastest: 900,
  size: 5,
  seconds: 0.3,
};

/** The last segment breaks off: pieces of its red-brown plate. */
const PLATE_PIECES: Burst = {
  look: "chip",
  count: 20,
  colors: [new Color("#97301a"), new Color("#4a130c"), new Color("#d56a26")],
  slowest: 180,
  fastest: 620,
  size: 11,
  seconds: 0.85,
  fall: 260,
};

/** The flash of the break. */
const PLATE_FLASH: Burst = {
  look: "spark",
  count: 14,
  colors: [glow("#ffffff"), glow("#ffd0e0")],
  slowest: 220,
  fastest: 700,
  size: 4.5,
  seconds: 0.26,
};

/** At its death, its body stays stiff for this time. Then one segment bursts after the other, from its tail to its head. */
const STIFF_SECONDS = 0.3;
const NEXT_SECONDS = 0.1;

/**
 * The time from the death of the giant centipede to the burst of each of its segments, by the ids of the segments. In
 * the sim, all of them die with it in one tick. Empty without its death: a segment that breaks off bursts at once.
 */
export function segmentBursts(events: readonly SimEvent[]): ReadonlyMap<number, number> {
  const deaths = events.filter((event) => event.type === "enemy-died");
  if (!deaths.some(({ kind }) => kind === "centipede")) return new Map();
  // The events come in the order of the segments, from its neck to its tail.
  const body = deaths.filter(({ kind }) => kind === "centipedesegment").reverse();
  return new Map(body.map(({ id }, index) => [id, STIFF_SECONDS + index * NEXT_SECONDS]));
}

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<CentipedeEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "centipede-uncurl": { bursts: [LITTER, EARTH], trauma: 0.35 },
  "centipede-run": { bursts: [{ ...LITTER, count: 12 }], trauma: 0.15 },
  "centipede-spit": { bursts: [VENOM_SPRAY], trauma: 0 },
  "centipede-bite": { bursts: [CLASH], trauma: 0.4 },
  "centipede-dig": { bursts: [LITTER, EARTH], trauma: 0.25 },
  // The mark shows it.
  "centipede-lurk": { bursts: [], trauma: 0 },
  "centipede-burst": {
    bursts: [
      { ...LITTER, count: 44, fastest: 760 },
      { ...EARTH, count: 34, fastest: 460 },
      { ...VENOM_SPRAY, count: 20, fastest: 620 },
    ],
    trauma: 0.6,
  },
  "centipede-spine": { bursts: [{ ...VENOM_SPRAY, count: 4 }], trauma: 0 },
  "centipede-break": { bursts: [PLATE_PIECES, PLATE_FLASH], trauma: 0.4 },
};

/** Starts the effects of an event of the giant centipede. Returns its shake. */
export function centipedeEffects(event: CentipedeEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}
