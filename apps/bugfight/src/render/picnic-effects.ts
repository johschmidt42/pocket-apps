import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the two hazard levels of the picnic: the fly swatter (`sim/swatter.ts`) lets crumbs and dust fly, and a
 * kernel of the popcorn (`sim/popcorn.ts`) pops with sparks and white flakes. `effects.ts` calls it for their events.
 */

const PICNIC_EVENTS = [
  "swat-mark",
  "swat-slam",
  "swat-sweep",
  "swat-broken",
  "fly-squashed",
  "pan-rattle",
  "kernel-jump",
  "kernel-split",
  "kernel-pop",
  "big-chain",
  "muffin-burnt",
  "kernel-out",
  "muffin-saved",
] as const;

/** An event of the fly swatter or of the popcorn. */
export type PicnicEvent = Extract<SimEvent, { type: (typeof PICNIC_EVENTS)[number] }>;

/** True for an event of the fly swatter or of the popcorn. */
export function isPicnicEvent(event: SimEvent): event is PicnicEvent {
  return PICNIC_EVENTS.some((type) => type === event.type);
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);
const colors = (...hex: string[]) => hex.map((one) => new Color(one));

const DUST: Burst = {
  look: "puff",
  count: 22,
  colors: colors("#eef2fb", "#c9d3ea", "#ffffff"),
  slowest: 220,
  fastest: 620,
  size: 22,
  seconds: 0.55,
};
/** The crumbs of the cake jump up from the cloth. */
const CRUMBS: Burst = {
  look: "chip",
  count: 34,
  colors: colors("#e0b27c", "#a8683c", "#fff2da", "#6d3d22"),
  slowest: 260,
  fastest: 900,
  size: 8,
  seconds: 0.8,
  fall: 700,
};
/** A squashed fly: a wing and a few drops of cream. */
const SQUASH: Burst = {
  look: "star",
  count: 7,
  colors: colors("#fff6e4", "#dfeaf2", "#9fb2c4"),
  slowest: 160,
  fastest: 420,
  size: 9,
  seconds: 0.5,
};
/** The handle breaks: splinters of red plastic. */
const PLASTIC: Burst = {
  look: "chip",
  count: 40,
  colors: colors("#ff7a5c", "#e03a2e", "#a01c22"),
  slowest: 220,
  fastest: 980,
  size: 13,
  seconds: 1,
  fall: 500,
};
const OIL: Burst = {
  look: "spark",
  count: 5,
  colors: [glow("#ff8a3c"), glow("#ff5a1c")],
  slowest: 120,
  fastest: 420,
  size: 5,
  seconds: 0.4,
};
const FLAKES: Burst = {
  look: "puff",
  count: 6,
  colors: colors("#ffffff", "#fff3dc", "#f1dfc0"),
  slowest: 140,
  fastest: 420,
  size: 12,
  seconds: 0.45,
};
const POP_SPARKS: Burst = { ...OIL, count: 8, slowest: 300, fastest: 640, seconds: 0.35 };
const ASH: Burst = {
  look: "puff",
  count: 14,
  colors: colors("#3a2e36", "#1c1419", "#6b5a60"),
  slowest: 60,
  fastest: 260,
  size: 20,
  seconds: 0.9,
};
/** A saved muffin: white and pale blue stars. */
const THANKS: Burst = {
  look: "star",
  count: 12,
  colors: colors("#ffffff", "#bfe9ff"),
  slowest: 160,
  fastest: 420,
  size: 10,
  seconds: 0.7,
};
const CHAIN_RING: Burst = {
  look: "spark",
  count: 40,
  colors: [glow("#ffffff"), glow("#ffc9a0")],
  slowest: 560,
  fastest: 820,
  size: 7,
  seconds: 0.5,
};

/** Starts the effects of an event of the fly swatter or the popcorn. Returns its shake. */
export function picnicEffects(event: PicnicEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "swat-mark":
    case "swat-sweep":
      return 0;
    case "swat-slam":
      burst(DUST);
      burst(CRUMBS);
      return event.last ? 0.85 : event.tool === "paper" ? 0.55 : 0.48;
    case "swat-broken":
      burst(PLASTIC);
      return 0.85;
    case "fly-squashed":
      burst(SQUASH);
      return 0.1;
    case "pan-rattle":
      burst({ ...OIL, count: 22, fastest: 520 });
      return 0.16;
    case "kernel-jump":
      burst(OIL);
      return 0;
    case "kernel-split":
      burst({ ...POP_SPARKS, count: 12 });
      return 0.05;
    case "kernel-pop": {
      const strong = { small: 1, split: 1.2, big: 2.2, giant: 7 }[event.size];
      burst({ ...FLAKES, count: Math.round(FLAKES.count * strong) });
      burst({ ...POP_SPARKS, count: Math.round(POP_SPARKS.count * strong) });
      return { small: 0.07, split: 0.09, big: 0.3, giant: 0.9 }[event.size];
    }
    case "big-chain":
      burst(CHAIN_RING);
      return 0.2;
    case "muffin-burnt":
      burst(ASH);
      burst({ ...POP_SPARKS, count: 14 });
      return 0.32;
    case "kernel-out":
      burst({ ...ASH, count: 5, size: 13 });
      return 0.03;
    case "muffin-saved":
      burst(THANKS);
      return 0;
  }
}
