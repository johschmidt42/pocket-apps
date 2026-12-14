import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the things that the workshops of chapter 4 sell: the jump of the fire of the chili stones, the pearls,
 * the lotus leaf, the diving bell and the pods of the touch-me-not. `effects.ts` calls it for their events.
 */

const SHOP_EVENTS = [
  "fire-jump",
  "pearl-shot",
  "lotus-pearl",
  "airbell-burst",
  "pod-burst",
] as const;

export type ShopEvent = Extract<SimEvent, { type: (typeof SHOP_EVENTS)[number] }>;

export function isShopEvent(event: SimEvent): event is ShopEvent {
  return SHOP_EVENTS.some((type) => type === event.type);
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** One flame of the bow on which the fire jumps. */
const JUMP_FLAME: Burst = {
  look: "puff",
  count: 2,
  colors: [glow("#ff7a1a"), glow("#ff3d12"), glow("#ffc24a")],
  slowest: 5,
  fastest: 50,
  size: 8,
  seconds: 0.34,
  fall: -120,
};
/** The bow of the fire: the distance of its flames, and how high it goes (as a part of its way). */
const JUMP = { step: 15, height: 0.22 };

/** Drops of water that roll off the lotus leaf. */
const PEARLS: Burst = {
  look: "dot",
  count: 9,
  colors: [new Color("#eafaff"), new Color("#a6e6ff"), glow("#d9f5ff")],
  slowest: 60,
  fastest: 260,
  size: 5,
  seconds: 0.5,
  fall: 420,
};
/** The bubble of the diving bell bursts. */
const BUBBLE_BITS: Burst = { ...PEARLS, count: 30, slowest: 200, fastest: 640, size: 6 };
/** A small shine at the muzzle for a pearl. */
const PEARL_SHINE: Burst = {
  look: "dot",
  count: 6,
  colors: [glow("#ffffff"), new Color("#d9e6ff"), new Color("#ffe9f6")],
  slowest: 60,
  fastest: 200,
  size: 4,
  seconds: 0.25,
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

/** Starts the effects of an event. `muzzle` is the place where the stones of Seven leave his weapon. Returns its shake. */
export function shopEffects(
  event: ShopEvent,
  particles: Particles,
  muzzle: { x: number; y: number },
): number {
  switch (event.type) {
    case "fire-jump": {
      const wayX = event.x - event.fromX;
      const wayY = event.y - event.fromY;
      const steps = Math.max(Math.round(Math.hypot(wayX, wayY) / JUMP.step), 1);
      for (let step = 0; step <= steps; step++) {
        const part = step / steps;
        const bow = Math.sin(part * Math.PI) * JUMP.height;
        // The bow bends to the side: the fire jumps, it does not fly straight.
        particles.burst(
          event.fromX + wayX * part - wayY * bow,
          event.fromY + wayY * part + wayX * bow,
          JUMP_FLAME,
        );
      }
      return 0;
    }
    case "pearl-shot":
      particles.burst(muzzle.x, muzzle.y, PEARL_SHINE);
      return 0;
    case "lotus-pearl":
      particles.burst(event.x, event.y, PEARLS);
      return 0.08;
    case "airbell-burst":
      particles.burst(event.x, event.y, BUBBLE_BITS);
      return 0.15;
    case "pod-burst":
      particles.burst(event.x, event.y, POD_BITS);
      return Math.min(0.06 + 0.03 * event.chain, 0.2);
  }
}
