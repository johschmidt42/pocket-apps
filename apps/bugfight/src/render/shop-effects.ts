import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the things that the workshops of the chapters 4 and 5 sell: the flare of the chili, the hard
 * resin, the pearls, the diving bell, the pods of the touch-me-not, the bounces of the champagne cork and of the rubber ring. `effects.ts` calls it for their events.
 */

const SHOP_EVENTS = [
  "fire-flare",
  "resin-hard",
  "airbell-burst",
  "scarab-saved",
  "pod-burst",
  "cork-bounce",
  "rubber-bounce",
] as const;

export type ShopEvent = Extract<SimEvent, { type: (typeof SHOP_EVENTS)[number] }>;

export function isShopEvent(event: SimEvent): event is ShopEvent {
  return SHOP_EVENTS.some((type) => type === event.type);
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The flare at the end of a chili fire (its last step): a tall flame and hot sparks. */
const FLARE_FLAME: Burst = {
  look: "puff",
  count: 12,
  colors: [glow("#ff7a1a"), glow("#ff3d12"), glow("#ffc24a")],
  slowest: 30,
  fastest: 190,
  size: 17,
  seconds: 0.42,
  fall: -260,
};
const FLARE_SPARKS: Burst = {
  look: "dot",
  count: 10,
  colors: [glow("#ffd97a"), glow("#ff9a3a")],
  slowest: 150,
  fastest: 420,
  size: 5,
  seconds: 0.4,
};
/** Chips of amber when the resin on an enemy gets hard. */
const AMBER_CHIPS: Burst = {
  look: "dot",
  count: 9,
  colors: [glow("#ffd978"), new Color("#f2a52a"), new Color("#c87a14")],
  slowest: 60,
  fastest: 220,
  size: 6,
  seconds: 0.35,
};

/** The bubble of the diving bell bursts. */
const BUBBLE_BITS: Burst = {
  look: "dot",
  count: 30,
  colors: [new Color("#eafaff"), new Color("#a6e6ff"), glow("#d9f5ff")],
  slowest: 200,
  fastest: 640,
  size: 6,
  seconds: 0.5,
  fall: 420,
};
/** Juice and crumbs of a pod that bursts. */
const POD_BITS: Burst = {
  look: "dot",
  count: 8,
  colors: [new Color("#cfe87a"), new Color("#f4fbb0"), new Color("#8dbb33")],
  slowest: 80,
  fastest: 330,
  size: 5,
  seconds: 0.32,
};

/** The foam and the golden drops where the cork hits an enemy. */
const CORK_FOAM: Burst = {
  look: "puff",
  count: 6,
  colors: [new Color("#ffffff"), new Color("#fff3cf")],
  slowest: 40,
  fastest: 220,
  size: 14,
  seconds: 0.32,
};
const CORK_DROPS: Burst = {
  look: "dot",
  count: 9,
  colors: [glow("#ffd75a"), new Color("#ffe9a0")],
  slowest: 160,
  fastest: 460,
  size: 5,
  seconds: 0.4,
  fall: 380,
};
/** The scarab amulet saves Seven: warm gold light around him, and sparks of gold and turquoise that fly far. */
const SCARAB_LIGHT: Burst = {
  look: "puff",
  count: 22,
  colors: [glow("#ffd23a"), glow("#ffb020")],
  slowest: 60,
  fastest: 260,
  size: 26,
  seconds: 0.7,
};
const SCARAB_SPARKS: Burst = {
  look: "dot",
  count: 46,
  colors: [glow("#ffe27a"), glow("#3fe0cf")],
  slowest: 180,
  fastest: 620,
  size: 6,
  seconds: 0.9,
};

/** A small shine where the rubber ring sends a stone back. */
const RUBBER_SHINE: Burst = {
  look: "dot",
  count: 4,
  colors: [glow("#ff8a5c"), new Color("#ffd2bd")],
  slowest: 60,
  fastest: 190,
  size: 4,
  seconds: 0.25,
};

/** Starts the effects of an event. Returns its shake. */
export function shopEffects(event: ShopEvent, particles: Particles): number {
  switch (event.type) {
    case "fire-flare":
      particles.burst(event.x, event.y, FLARE_FLAME);
      particles.burst(event.x, event.y, FLARE_SPARKS);
      return 0.05;
    case "resin-hard":
      particles.burst(event.x, event.y, AMBER_CHIPS);
      return 0;
    case "airbell-burst":
      particles.burst(event.x, event.y, BUBBLE_BITS);
      return 0.15;
    case "scarab-saved":
      particles.burst(event.x, event.y, SCARAB_LIGHT);
      particles.burst(event.x, event.y, SCARAB_SPARKS);
      return 0.2;
    case "pod-burst":
      particles.burst(event.x, event.y, POD_BITS);
      return 0.09;
    case "cork-bounce":
      particles.burst(event.x, event.y, CORK_DROPS);
      if (!event.hit) return 0.03;
      particles.burst(event.x, event.y, CORK_FOAM);
      return 0.1;
    case "rubber-bounce":
      particles.burst(event.x, event.y, RUBBER_SHINE);
      return 0;
  }
}
