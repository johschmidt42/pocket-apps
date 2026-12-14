import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the cellar spiders (`sim/cellarspiders.ts`) and the millipedes (`sim/millipedes.ts`). `effects.ts` calls it
 * for their events. Their silk and their beads have views of their own.
 */

const LONGLEGS_EVENTS = [
  "whirl-start",
  "whirl-ping",
  "loop-throw",
  "loop-land",
  "loop-shut",
  "rope-slap",
  "rope-torn",
  "millipede-roll",
  "millipede-spray",
  "millipede-falls",
] as const;

/** An event of the cellar spiders or of the millipedes. */
export type LonglegsEvent = Extract<SimEvent, { type: (typeof LONGLEGS_EVENTS)[number] }>;

/** True for an event of the cellar spiders or of the millipedes. */
export function isLonglegsEvent(event: SimEvent): event is LonglegsEvent {
  return LONGLEGS_EVENTS.some((type) => type === event.type);
}

const glow = (hex: string, light = GLOW) => new Color(hex).multiplyScalar(light);

/** Bits of silk that sail down. */
const FLUFF: Burst = {
  look: "chip",
  count: 8,
  colors: [new Color("#f3f5fb"), new Color("#cdd6e4")],
  slowest: 40,
  fastest: 190,
  size: 4,
  seconds: 0.55,
  fall: 90,
};
/** A stone flies off a whirl: hard bright sparks. No harm was done. */
const PING: Burst = {
  look: "spark",
  count: 7,
  colors: [glow("#ffffff", 1.8), glow("#bfe2ff", 1.8)],
  slowest: 190,
  fastest: 520,
  size: 4,
  seconds: 0.22,
};
const PING_STAR: Burst = {
  look: "star",
  count: 1,
  colors: [glow("#ffffff", 1.5)],
  slowest: 0,
  fastest: 10,
  size: 17,
  seconds: 0.16,
};
/** Dust from the floor. */
const DUST: Burst = {
  look: "puff",
  count: 6,
  colors: [new Color("#b9ab97"), new Color("#8d8074")],
  slowest: 40,
  fastest: 170,
  size: 13,
  seconds: 0.45,
};
/** The mist of the juice of a millipede. */
const JUICE: Burst = {
  look: "dot",
  count: 6,
  colors: [glow("#ff4f9a", 1.4), new Color("#c98a3a")],
  slowest: 60,
  fastest: 260,
  size: 5,
  seconds: 0.35,
};
/** The black splinters of its shell, with some of its pale rings. */
const SHELL: Burst = {
  look: "chip",
  count: 24,
  colors: [new Color("#3b2c4d"), new Color("#57447a"), new Color("#f0dcae")],
  slowest: 120,
  fastest: 520,
  size: 8,
  seconds: 0.7,
  fall: 420,
};

/** Starts the effects of an event of the cellar spiders or the millipedes. Returns its shake. */
export function longlegsEffects(event: LonglegsEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "whirl-start":
      burst({ ...FLUFF, count: 10 });
      burst({ ...DUST, count: 4 });
      return 0.03;
    case "whirl-ping":
      burst(PING);
      burst(PING_STAR);
      return 0;
    case "loop-throw":
      burst({ ...FLUFF, count: 4 });
      return 0;
    case "loop-land":
      return 0.03;
    case "loop-shut":
      burst({ ...FLUFF, count: 14, fastest: 260 });
      burst(PING_STAR);
      return 0.08;
    case "rope-slap":
      // Along the whole rope, not only in its middle.
      for (const x of [-420, -210, 0, 210, 420]) particles.burst(x, event.y, DUST);
      return 0.14;
    case "rope-torn":
      burst({ ...FLUFF, count: 22, fastest: 320 });
      return 0.08;
    case "millipede-roll":
      burst({ ...DUST, count: 9, fastest: 220 });
      return 0.06;
    case "millipede-spray":
      burst(JUICE);
      return 0;
    case "millipede-falls":
      burst(SHELL);
      return 0.3;
  }
}
