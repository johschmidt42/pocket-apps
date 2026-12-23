import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Green Knight (`sim/greenknight.ts`): the dust and the seeds of the disc when he lands, the sparks of old
 * iron, the pieces of a plate, and petals of his crest. `effects.ts` calls it for his events. The shakes are short.
 */

/** An event of the Green Knight. */
export type GreenKnightEvent = Extract<SimEvent, { type: `greenknight-${string}` }>;

/** True for an event of the Green Knight. */
export function isGreenKnightEvent(event: SimEvent): event is GreenKnightEvent {
  return event.type.startsWith("greenknight-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The dust of the disc: dry pollen dust and chaff, dull and brown. */
const DUST: Burst = {
  look: "puff",
  count: 22,
  colors: [new Color("#8a6a48"), new Color("#a98a5e"), new Color("#6a4c34")],
  slowest: 50,
  fastest: 380,
  size: 15,
  seconds: 0.85,
};
/** Dark bits of the disc. */
const CHAFF: Burst = {
  look: "chip",
  count: 26,
  colors: [new Color("#3c2a22"), new Color("#6a4c34"), new Color("#c9b48c")],
  slowest: 140,
  fastest: 640,
  size: 7,
  seconds: 0.8,
  fall: 300,
};
/** Old iron on iron: hard sparks. */
const SPARKS: Burst = {
  look: "spark",
  count: 20,
  colors: [glow("#ffffff"), glow("#ffe2b0"), glow("#ffa95c")],
  slowest: 240,
  fastest: 860,
  size: 4.4,
  seconds: 0.32,
};
/** Pieces of a plate: dark green iron and dull old gold. */
const IRON: Burst = {
  look: "chip",
  count: 24,
  colors: [new Color("#46543a"), new Color("#76856a"), new Color("#7d6430")],
  slowest: 160,
  fastest: 680,
  size: 11,
  seconds: 0.95,
  fall: 320,
};
/** Dry petals of his crest. */
const PETALS: Burst = {
  look: "chip",
  count: 9,
  colors: [new Color("#8a5a2a"), new Color("#6b4320"), new Color("#a67a42")],
  slowest: 40,
  fastest: 260,
  size: 10,
  seconds: 1.3,
  fall: 60,
};

const less = (burst: Burst, part: number): Burst => ({
  ...burst,
  count: Math.max(Math.round(burst.count * part), 1),
});

/** Shows the effects of one of his events. Returns how much the camera shakes (0: not at all). */
export function greenKnightEffects(event: GreenKnightEvent, particles: Particles): number {
  const { x, y } = event;
  switch (event.type) {
    case "greenknight-land":
      particles.burst(x, y, DUST);
      particles.burst(x, y, CHAFF);
      return 0.5;
    case "greenknight-fall":
      particles.burst(x, y, DUST);
      particles.burst(x, y, less(CHAFF, 0.7));
      particles.burst(x, y, PETALS);
      return 0.45;
    case "greenknight-ride":
      particles.burst(x, y, less(DUST, 0.8));
      particles.burst(x, y, less(CHAFF, 0.4));
      return 0.22;
    case "greenknight-trip":
      particles.burst(x, y, CHAFF);
      particles.burst(x, y, less(SPARKS, 0.6));
      return 0.3;
    case "greenknight-leap":
      particles.burst(x, y, less(DUST, 0.7));
      return 0.15;
    case "greenknight-hop":
    case "greenknight-step":
      particles.burst(x, y, less(DUST, 0.3));
      return 0;
    case "greenknight-parry":
      particles.burst(x, y, { ...SPARKS, count: 34, fastest: 1000 });
      particles.burst(x, y, less(IRON, 0.4));
      return 0.35;
    case "greenknight-crack":
      particles.burst(x, y, less(SPARKS, 0.5));
      particles.burst(x, y, less(IRON, 0.3));
      return 0;
    case "greenknight-plate":
      particles.burst(x, y, IRON);
      particles.burst(x, y, SPARKS);
      if (event.plate === "helm") particles.burst(x, y, PETALS);
      return 0.4;
    case "greenknight-shield":
      particles.burst(x, y, { ...IRON, count: 40, fastest: 820 });
      particles.burst(x, y, SPARKS);
      return 0.45;
    case "greenknight-ricochet":
      particles.burst(x, y, less(SPARKS, 0.8));
      return 0.12;
    case "greenknight-squire":
      particles.burst(x, y, less(DUST, 0.2));
      return 0;
    case "greenknight-swing":
      return 0.1;
    // These have only a sound, or `greenknight-marks-view.ts` draws them.
    case "greenknight-call":
    case "greenknight-catch":
    case "greenknight-chirp":
    case "greenknight-crouch":
    case "greenknight-kneel":
    case "greenknight-level":
    case "greenknight-lock":
    case "greenknight-notice":
    case "greenknight-return":
    case "greenknight-salute":
    case "greenknight-shadow":
    case "greenknight-stop":
    case "greenknight-throw":
    case "greenknight-wind":
      return 0;
  }
}
