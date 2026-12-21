import { Color } from "three";
import { FROGHOPPER_COLORS } from "../models/froghopper.ts";
import { FUNGUS_GNAT_COLORS } from "../models/fungusgnat.ts";
import { WHITEFLY_COLORS } from "../models/whitefly.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of the pests of the greenhouse: the fungus gnats (`sim/fungusgnats.ts`), the whiteflies
 * (`sim/whiteflies.ts`) and the froghoppers (`sim/froghoppers.ts`). `effects.ts` calls it for their events. The soil, the
 * shades and the foam are in `pests-view.ts`.
 */

const PEST_EVENTS = [
  "gnat-column",
  "gnat-crumbs",
  "gnat-rise",
  "gnat-dive",
  "whitefly-split",
  "whitefly-join",
  "whitefly-sink",
  "honeydew-drop",
  "hopper-crouch",
  "hopper-leap",
  "hopper-land",
  "hopper-spit",
  "foam-puff",
  "foam-catch",
  "foam-burst",
] as const;

export type PestEvent = Extract<SimEvent, { type: (typeof PEST_EVENTS)[number] }>;

/** True for an event of the pests. */
export function isPestEvent(event: SimEvent): event is PestEvent {
  return PEST_EVENTS.some((type) => type === event.type);
}

/** Crumbs of soil: they jump up and fall back. */
const CRUMBS: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color(FUNGUS_GNAT_COLORS.soil), new Color("#3f2b1d"), new Color("#7a5a3c")],
  slowest: 70,
  fastest: 210,
  size: 4.5,
  seconds: 0.45,
  fall: 520,
};
/** A puff of dry soil. */
const SOIL_DUST: Burst = {
  look: "puff",
  count: 5,
  colors: [new Color("#7a5a3c"), new Color("#5a3f2a")],
  slowest: 40,
  fastest: 140,
  size: 15,
  seconds: 0.5,
};
/** The white wax of the wings of the whiteflies. */
const WAX: Burst = {
  look: "puff",
  count: 7,
  colors: [new Color(WHITEFLY_COLORS.wax), new Color(WHITEFLY_COLORS.waxShade)],
  slowest: 60,
  fastest: 240,
  size: 11,
  seconds: 0.6,
};
/** Bits of foam. */
const FOAM: Burst = {
  look: "dot",
  count: 8,
  colors: [new Color(FROGHOPPER_COLORS.foam), new Color("#d9d6cb")],
  slowest: 60,
  fastest: 230,
  size: 5,
  seconds: 0.5,
  fall: 160,
};
/** Dust under a landing. */
const LAND_DUST: Burst = {
  look: "puff",
  count: 4,
  colors: [new Color("#8d7a5c"), new Color("#6d5d45")],
  slowest: 50,
  fastest: 150,
  size: 13,
  seconds: 0.45,
};

/** Starts the effects of an event of the pests. Returns its shake. */
export function pestEffects(event: PestEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "gnat-column":
      burst(SOIL_DUST);
      return 0;
    case "gnat-crumbs":
      burst(CRUMBS);
      return 0;
    case "gnat-rise":
      burst({ ...CRUMBS, count: 3, fastest: 160 });
      return 0;
    // The figures show the dive, the crouch and the spit; the view of the drops shows the honeydew and the spit.
    case "gnat-dive":
    case "hopper-crouch":
    case "hopper-spit":
    case "honeydew-drop":
      return 0;
    case "whitefly-split":
      burst(WAX);
      return 0;
    case "whitefly-join":
      burst({ ...WAX, count: 4, fastest: 150 });
      return 0;
    case "whitefly-sink":
      burst({ ...WAX, count: 5, fastest: 120 });
      return 0;
    case "hopper-leap":
      burst({ ...LAND_DUST, count: 3 });
      return 0;
    case "hopper-land":
      burst(event.pounce ? { ...LAND_DUST, count: 9, fastest: 260, size: 16 } : LAND_DUST);
      return event.pounce ? 0.12 : 0;
    case "foam-puff":
      burst({ ...FOAM, count: 5, fastest: 150 });
      return 0;
    case "foam-catch":
      burst({ ...FOAM, count: 4, fastest: 140, size: 4 });
      return 0;
    case "foam-burst":
      burst({ ...FOAM, count: 12, fastest: 280 });
      return 0;
  }
}
