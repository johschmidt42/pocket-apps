import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Thorn King (`sim/thornking.ts`): the leaves that fly up where he moves, the spray of his sneeze, the
 * pieces of his husks, and the stars after the hit of the rake. `effects.ts` calls it for his events. The shakes are short.
 */

/** An event of the Thorn King. */
export type ThornKingEvent = Extract<SimEvent, { type: `thornking-${string}` }>;

/** True for an event of the Thorn King. */
export function isThornKingEvent(event: SimEvent): event is ThornKingEvent {
  return event.type.startsWith("thornking-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** Dry leaves: dull rust and brown. */
const LEAVES: Burst = {
  look: "chip",
  count: 30,
  colors: [new Color("#7a4a24"), new Color("#6e3018"), new Color("#8a6434"), new Color("#4a2c1a")],
  slowest: 90,
  fastest: 620,
  size: 13,
  seconds: 1.1,
  fall: 160,
};
/** The dust of old leaves and dry earth. */
const DUST: Burst = {
  look: "puff",
  count: 18,
  colors: [new Color("#5a4434"), new Color("#7a6048"), new Color("#403026")],
  slowest: 40,
  fastest: 330,
  size: 17,
  seconds: 0.9,
};
/** The wet spray of a sneeze. */
const SPRAY: Burst = {
  look: "puff",
  count: 12,
  colors: [new Color("#93a08c"), new Color("#7c8a74")],
  slowest: 60,
  fastest: 420,
  size: 9,
  seconds: 0.4,
};
/** The shell and the spines of a husk. */
const HUSK: Burst = {
  look: "chip",
  count: 16,
  colors: [new Color("#6b6a34"), new Color("#4a4a26"), new Color("#5a2a16")],
  slowest: 120,
  fastest: 560,
  size: 7,
  seconds: 0.6,
  fall: 260,
};
/** Stars after a knock on his head. */
const STARS: Burst = {
  look: "spark",
  count: 22,
  colors: [glow("#ffffff"), glow("#ffe2b0"), glow("#ffb070")],
  slowest: 260,
  fastest: 820,
  size: 5,
  seconds: 0.4,
};

const less = (burst: Burst, part: number): Burst => ({
  ...burst,
  count: Math.max(Math.round(burst.count * part), 1),
});

/** Shows the effects of one of his events. Returns how much the camera shakes (0: not at all). */
export function thornKingEffects(event: ThornKingEvent, particles: Particles): number {
  const { x, y } = event;
  switch (event.type) {
    case "thornking-snore":
      particles.burst(x, y - 90, less(DUST, 0.25));
      return 0;
    case "thornking-lift":
      particles.burst(x, y, less(LEAVES, 0.8));
      particles.burst(x, y, less(DUST, 0.6));
      return 0.2;
    case "thornking-crawl":
      particles.burst(x, y, less(LEAVES, 0.35));
      return 0;
    case "thornking-tickled":
      particles.burst(x, y, LEAVES);
      particles.burst(x, y, { ...SPRAY, count: 22 });
      particles.burst(x, y, less(STARS, 0.5));
      return 0.4;
    case "thornking-sneeze":
      particles.burst(x, y, SPRAY);
      return 0.14;
    case "thornking-throw":
      particles.burst(x, y, less(LEAVES, 0.2));
      return 0.05;
    case "thornking-husk":
      particles.burst(x, y, HUSK);
      return 0.08;
    case "thornking-pop":
      particles.burst(x, y, less(HUSK, 0.8));
      return 0;
    case "thornking-roll":
      particles.burst(x, y, less(LEAVES, 0.5));
      particles.burst(x, y, less(DUST, 0.5));
      return 0.15;
    case "thornking-bounce":
      particles.burst(x, y, less(DUST, 0.8));
      particles.burst(x, y, less(LEAVES, 0.4));
      return 0.32;
    case "thornking-rake":
      particles.burst(x, y, less(LEAVES, 0.4));
      return 0.1;
    case "thornking-whack":
      particles.burst(x, y, STARS);
      particles.burst(x, y, less(LEAVES, 0.7));
      return 0.5;
    case "thornking-flip":
      particles.burst(x, y, DUST);
      particles.burst(x, y, LEAVES);
      return 0.55;
    case "thornking-sink":
      particles.burst(x, y, LEAVES);
      particles.burst(x, y, less(DUST, 0.6));
      return 0.25;
    case "thornking-wake":
      particles.burst(x, y, less(LEAVES, 0.22));
      return 0;
    case "thornking-stop":
      particles.burst(x, y, LEAVES);
      particles.burst(x, y, STARS);
      return 0.45;
    case "thornking-burst":
      particles.burst(x, y, { ...LEAVES, count: 60, fastest: 900 });
      particles.burst(x, y, DUST);
      return 0.55;
    case "thornking-fling":
      particles.burst(x, y, less(LEAVES, 0.3));
      return 0.06;
    case "thornking-tremble":
      particles.burst(x, y, less(LEAVES, 0.3));
      return 0.2;
    case "thornking-heave":
    case "thornking-wave":
      return 0.06;
    // These have only a sound, or his figure and `thornking-marks-view.ts` show them.
    case "thornking-curl":
    case "thornking-gust":
    case "thornking-hunt":
    case "thornking-lock":
    case "thornking-notice":
    case "thornking-pant":
    case "thornking-shiver":
    case "thornking-sniff":
    case "thornking-spines":
    case "thornking-uncurl":
      return 0;
  }
}
