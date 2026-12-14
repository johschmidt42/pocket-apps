import { Color } from "three";
import type { LumpSize } from "../content/coal.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the coal chute (`sim/coal.ts`): a lump breaks with chips and black dust, a briquette bursts in embers, the
 * veins of pyrite spark, and a fossil wakes in light blue stars. `effects.ts` calls it for the events of the level.
 */

const COAL_EVENTS = [
  "chute-rattle",
  "lump-tip",
  "lump-break",
  "lump-bounce",
  "lump-push",
  "block-crack",
  "briquette-burst",
  "boot-squeak",
  "fossil-free",
  "fossil-wake",
  "load-done",
] as const;

/** An event of the coal chute. */
export type CoalEvent = Extract<SimEvent, { type: (typeof COAL_EVENTS)[number] }>;

/** True for an event of the coal chute. */
export function isCoalEvent(event: SimEvent): event is CoalEvent {
  return COAL_EVENTS.some((type) => type === event.type);
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);
const colors = (...hex: string[]) => hex.map((one) => new Color(one));

/** The chips of the coal: dark, with some light faces. Without them, nobody sees the chips on the dark floor. */
const CHIPS: Burst = {
  look: "chip",
  count: 8,
  colors: colors("#3b4560", "#6d7c9e", "#a9b8d6", "#262c3e"),
  slowest: 110,
  fastest: 420,
  size: 7,
  seconds: 0.6,
  fall: 160,
};
const DUST: Burst = {
  look: "puff",
  count: 5,
  colors: colors("#59617a", "#454c63", "#747d96"),
  slowest: 30,
  fastest: 170,
  size: 16,
  seconds: 0.6,
};
const EMBERS: Burst = {
  look: "spark",
  count: 40,
  colors: [glow("#ffb04a"), glow("#ff7a24"), glow("#ffe0a0")],
  slowest: 260,
  fastest: 860,
  size: 7,
  seconds: 0.6,
};
const FLASHES: Burst = {
  look: "spark",
  count: 22,
  colors: [glow("#f4f7e2"), glow("#dfe8c8"), glow("#ffffff")],
  slowest: 240,
  fastest: 700,
  size: 6,
  seconds: 0.45,
};
/** A fossil and a clean floor: light blue and white stars, as all that helps Seven. */
const STARS: Burst = {
  look: "star",
  count: 16,
  colors: [glow("#ffffff"), glow("#9fe2ff")],
  slowest: 140,
  fastest: 480,
  size: 11,
  seconds: 0.75,
};
const GOLD: Burst = {
  ...STARS,
  count: 14,
  colors: [glow("#ffe08a"), glow("#ffffff"), glow("#ffc23a")],
};
/** The old dust of the boot, and its laces. */
const LEATHER: Burst = {
  ...CHIPS,
  count: 12,
  colors: colors("#8a5a38", "#5c3a24", "#c9a074"),
};

/** How strong the break of a lump of each size is, and how much the picture shakes. */
const BREAKS: Record<LumpSize, { strong: number; shake: number }> = {
  small: { strong: 0.8, shake: 0.02 },
  middle: { strong: 1.4, shake: 0.06 },
  big: { strong: 2.8, shake: 0.15 },
  block: { strong: 9, shake: 0.8 },
};

/** Starts the effects of an event of the coal chute. Returns its shake. */
export function coalEffects(event: CoalEvent, particles: Particles): number {
  const burst = (look: Burst, strong = 1) => {
    particles.burst(event.x, event.y, { ...look, count: Math.round(look.count * strong) });
  };
  switch (event.type) {
    case "chute-rattle":
      burst({ ...DUST, fastest: 260, size: 24, seconds: 1 }, 3);
      burst({ ...CHIPS, fastest: 200 }, 1.2);
      return 0.1;
    case "lump-tip":
      burst(DUST, event.size === "small" ? 0.2 : 0.8);
      return event.size === "block" ? 0.5 : event.size === "big" ? 0.07 : 0;
    case "lump-break": {
      const { strong, shake } = BREAKS[event.size];
      burst({ ...CHIPS, fastest: 420 + 60 * strong }, strong);
      burst({ ...DUST, size: 14 + 3 * strong }, strong);
      if (event.stuff === "pyrite") burst(FLASHES);
      if (event.last) burst(GOLD);
      return shake;
    }
    case "lump-bounce":
      burst({ ...CHIPS, size: 4 }, 0.5);
      burst(DUST, 0.4);
      return 0.03;
    case "lump-push":
      burst({ ...FLASHES, colors: [glow("#cfe2ff"), glow("#ffffff")], size: 4 }, 0.3);
      return 0;
    case "block-crack":
      burst(CHIPS, 6);
      burst({ ...DUST, size: 34, fastest: 420 }, 5);
      return 0.45;
    case "briquette-burst":
      burst(EMBERS);
      burst({ ...DUST, size: 26, fastest: 300 }, 2);
      return event.wild ? 0.4 : 0.28;
    case "boot-squeak":
      burst(LEATHER);
      burst(STARS, 0.7);
      return 0.08;
    case "fossil-free":
      burst(STARS);
      return 0.08;
    case "fossil-wake":
      burst({ ...STARS, slowest: 320, fastest: 1000, size: 9 }, 1.5);
      return event.fossil === "dragonfly" ? 0.45 : 0.22;
    case "load-done":
      burst(event.perfect ? GOLD : STARS, event.perfect ? 1.7 : 0.7);
      return 0;
  }
}
