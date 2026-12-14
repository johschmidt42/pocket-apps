import { Color } from "three";
import type { BottleThing } from "../content/bottles.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the bottle run (`sim/bottles.ts`): sparks where a stone clinks on thick glass, a rain of splinters when a
 * glass breaks, the cork and the foam of sparkling wine, and paper snippets at the finish. `effects.ts` calls it for the
 * events of the run.
 */

const BOTTLE_EVENTS = [
  "bottle-clink",
  "bottle-break",
  "bottle-knock",
  "bottle-pop",
  "chaser-crash",
] as const;

/** An event of the bottle run that shows an effect. */
export type BottleEvent = Extract<SimEvent, { type: (typeof BOTTLE_EVENTS)[number] }>;

/** True for an event of the bottle run that shows an effect. */
export function isBottleEvent(event: SimEvent): event is BottleEvent {
  return BOTTLE_EVENTS.some((type) => type === event.type);
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** A stone on thick glass: a few white and blue sparks. They say: this does not break. */
const CLINK: Burst = {
  look: "spark",
  count: 4,
  colors: [glow("#ffffff"), glow("#9fdcff")],
  slowest: 180,
  fastest: 420,
  size: 4,
  seconds: 0.22,
};
const DROPS: Burst = {
  look: "dot",
  count: 4,
  colors: [new Color("#fff6dc"), new Color("#eaf6ff")],
  slowest: 60,
  fastest: 260,
  size: 7,
  seconds: 0.4,
};

/** The rain of splinters: clear glass that glints, and more of it for a thick bottle. */
const SPLINTERS: Burst = {
  look: "chip",
  count: 22,
  colors: [new Color("#e9f9ff"), new Color("#a8dcf0"), new Color("#7cb6d6")],
  slowest: 120,
  fastest: 620,
  size: 8,
  seconds: 0.7,
  fall: 420,
};
const GLINTS: Burst = {
  look: "star",
  count: 6,
  colors: [glow("#ffffff"), glow("#c6efff")],
  slowest: 90,
  fastest: 480,
  size: 10,
  seconds: 0.32,
};
const splash = (...colors: string[]): Burst => ({
  look: "dot",
  count: 12,
  colors: colors.map((color) => new Color(color)),
  slowest: 60,
  fastest: 380,
  size: 11,
  seconds: 0.55,
  fall: 240,
});
/** What was in the thing splashes out, and bits of its own color fly. */
const INSIDE: Record<BottleThing, Burst> = {
  glass: splash("#8a1f3f", "#6d1a35"),
  wine: splash("#8a1f3f", "#1f6238", "#2c7a4a"),
  rolling: splash("#8a1f3f", "#1f6238", "#2c7a4a"),
  jar: splash("#8a2a5e", "#6a1f4e"),
  light: splash("#ffb054", "#f4e7c8"),
  sparkling: splash("#f6fbff", "#2c5a30"),
};

/** The cork pops: a white ring, and a cloud of foam. */
const POP: Burst = {
  look: "spark",
  count: 22,
  colors: [glow("#ffffff"), glow("#fff0c4")],
  slowest: 380,
  fastest: 640,
  size: 6,
  seconds: 0.35,
};
const FOAM: Burst = {
  look: "puff",
  count: 12,
  colors: [new Color("#ffffff"), new Color("#e4f1fa")],
  slowest: 60,
  fastest: 330,
  size: 17,
  seconds: 0.7,
};
/** At the finish, paper snippets rain down. */
const SNIPPETS: Burst = {
  look: "chip",
  count: 46,
  colors: [
    new Color("#5fd0e8"),
    new Color("#9be37a"),
    new Color("#b79cff"),
    new Color("#ffffff"),
    new Color("#ff9d5c"),
  ],
  slowest: 160,
  fastest: 760,
  size: 10,
  seconds: 1.7,
  fall: 260,
};

/** A wasp against glass: stars around it. */
const STARS: Burst = {
  look: "star",
  count: 7,
  colors: [new Color("#fffbe0"), new Color("#c6efff")],
  slowest: 160,
  fastest: 440,
  size: 11,
  seconds: 0.5,
};

/** Starts the effects of an event of the bottle run. Returns its shake. */
export function bottleEffects(event: BottleEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "bottle-clink":
      burst(CLINK);
      if (event.foam) burst(DROPS);
      return 0;
    case "bottle-break": {
      const thin = event.thing === "glass";
      burst(thin ? SPLINTERS : { ...SPLINTERS, count: 30, size: 11 });
      burst(GLINTS);
      burst(INSIDE[event.thing]);
      return thin ? 0.05 : 0.14;
    }
    case "bottle-knock":
      burst({ ...GLINTS, count: 10 });
      return 0.2;
    case "bottle-pop":
      burst(POP);
      burst(FOAM);
      if (event.party) burst(SNIPPETS);
      return event.party ? 0.1 : 0.16;
    case "chaser-crash":
      burst(STARS);
      burst({ ...CLINK, count: 8 });
      return 0.08;
  }
}
