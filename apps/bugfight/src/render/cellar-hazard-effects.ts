import { Color } from "three";
import { HAWKMOTH_COLORS } from "../models/hawkmoth.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";
import { WATER_DROPS } from "./water-view.ts";

/**
 * The effects of the two hazard levels of the cellar: the mousetraps (`sim/mousetraps.ts`) and the candles
 * (`sim/candles.ts`). `effects.ts` calls it for their events. Their larger pictures are in `mousetraps-view.ts` and
 * `candles-view.ts`.
 */

const CELLAR_HAZARD_EVENTS = [
  "trap-lands",
  "trap-snap",
  "trap-chain",
  "trap-great",
  "trap-clicks",
  "trap-push",
  "traps-wake",
  "trap-hops",
  "lid-turns",
  "bait-breaks",
  "jar-clink",
  "cricket-chirp",
  "cricket-nibbles",
  "cricket-caught",
  "paw-mark",
  "paw-slam",
  "paw-caught",
  "mouse-squeaks",
  "giant-lands",
  "candle-lit",
  "candle-out",
  "candle-chime",
  "candle-blaze",
  "moths-squeak",
  "draft-warn",
  "draft-blows",
  "vault-drip",
  "vault-drop-hit",
  "vault-spray",
  "vault-splash",
  "great-gust",
  "dark-comes",
  "dark-bites",
] as const;

/** An event of the mousetraps or of the candles. */
export type CellarHazardEvent = Extract<SimEvent, { type: (typeof CELLAR_HAZARD_EVENTS)[number] }>;

/** True for an event of the mousetraps or of the candles. */
export function isCellarHazardEvent(event: SimEvent): event is CellarHazardEvent {
  return CELLAR_HAZARD_EVENTS.some((type) => type === event.type);
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);
const colors = (...hex: string[]) => hex.map((one) => new Color(one));

/** The crumbs of the cheese. */
const CRUMBS: Burst = {
  look: "chip",
  count: 7,
  colors: colors("#ffcb38", "#ffe98a", "#d98a1c"),
  slowest: 140,
  fastest: 430,
  size: 6.5,
  seconds: 0.55,
  fall: 420,
};
const SPLINTERS: Burst = {
  look: "chip",
  count: 4,
  colors: colors("#cf954f", "#9a6230"),
  slowest: 120,
  fastest: 340,
  size: 6,
  seconds: 0.45,
  fall: 420,
};
const DUST: Burst = {
  look: "puff",
  count: 4,
  colors: colors("#cdb9a0", "#a08d7c"),
  slowest: 60,
  fastest: 190,
  size: 13,
  seconds: 0.4,
};
const CLINK: Burst = {
  look: "spark",
  count: 5,
  colors: [glow("#ffe9b0"), glow("#ffffff")],
  slowest: 200,
  fastest: 520,
  size: 4,
  seconds: 0.22,
};
const STARS: Burst = {
  look: "star",
  count: 6,
  colors: colors("#ffd83a", "#fff3b0", "#ffffff"),
  slowest: 140,
  fastest: 440,
  size: 12,
  seconds: 0.6,
};
/** The fire that a wick throws when it begins to burn. */
const FIRE: Burst = {
  look: "spark",
  count: 12,
  colors: [glow("#ffcf5c"), glow("#fff2b8"), glow("#ffa52e")],
  slowest: 90,
  fastest: 380,
  size: 4.5,
  seconds: 0.5,
};
const SMOKE: Burst = {
  look: "puff",
  count: 7,
  colors: colors("#8d8ba4", "#c4c2d6", "#5d5a78"),
  slowest: 20,
  fastest: 95,
  size: 15,
  seconds: 1,
};
const SPRAY: Burst = { ...WATER_DROPS, count: 16, fastest: 420, size: 6.5, seconds: 0.5 };
const SHADE: Burst = {
  look: "puff",
  count: 16,
  colors: colors("#150d2b", "#2b1c4d", "#3f2a66"),
  slowest: 80,
  fastest: 360,
  size: 32,
  seconds: 0.7,
};
const WING_DUST: Burst = {
  look: "dot",
  count: 8,
  colors: colors(HAWKMOTH_COLORS.wingLight, HAWKMOTH_COLORS.skull),
  slowest: 30,
  fastest: 140,
  size: 5,
  seconds: 0.8,
};

/** The fireworks of the giant trap: crumbs of cheese and stars over the whole field. */
function fireworks(particles: Particles, x: number, y: number): void {
  const places = 9;
  particles.burst(x, y, { ...CRUMBS, count: 46, fastest: 980, size: 10, seconds: 1 });
  particles.burst(x, y, { ...STARS, count: 20, fastest: 720 });
  for (let index = 0; index < places; index++) {
    const turn = (index / places) * 2 * Math.PI;
    const at = { x: Math.cos(turn) * 520, y: 130 + Math.sin(turn) * 190 };
    particles.burst(at.x, at.y, { ...CRUMBS, count: 14, fastest: 560, seconds: 0.8 });
    particles.burst(at.x, at.y, STARS);
  }
}

/** Starts the effects of an event of the two levels. Returns its shake. */
export function cellarHazardEffects(event: CellarHazardEvent, particles: Particles): number {
  const burst = (...looks: Burst[]) => {
    if (!("x" in event)) return;
    for (const look of looks) particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "draft-warn":
    case "draft-blows":
    case "dark-comes":
    case "trap-chain":
    case "lid-turns":
    case "cricket-chirp":
    case "paw-mark":
    case "mouse-squeaks":
    case "trap-clicks":
    case "candle-chime":
    case "vault-drip":
      return 0;
    case "great-gust":
      return 0.3;
    case "trap-great":
      burst({ ...CRUMBS, count: 24, fastest: 760, size: 9, seconds: 0.9 });
      burst({ ...STARS, count: 12, fastest: 620 });
      return 0.2;
    case "trap-push":
      burst({ ...SPLINTERS, count: 2 }, { ...CLINK, count: 3 });
      return 0.02;
    case "paw-slam":
      burst({ ...DUST, count: 26, fastest: 620, size: 24, seconds: 0.6 });
      return 0.5;
    case "giant-lands":
      burst({ ...DUST, count: 20, fastest: 480, size: 20, seconds: 0.55 }, CLINK);
      return 0.4;
    case "paw-caught":
      fireworks(particles, event.x, event.y);
      return 0.8;
    case "trap-lands":
      burst(DUST);
      return 0.04;
    case "trap-snap":
      burst(CRUMBS, SPLINTERS, CLINK);
      return 0.05;
    case "traps-wake":
      return 0.12;
    case "trap-hops":
      burst({ ...DUST, count: 3 });
      return 0.02;
    case "bait-breaks":
      burst(CRUMBS);
      return 0.03;
    case "jar-clink":
      burst(CLINK);
      return 0.02;
    case "cricket-nibbles":
      burst({ ...CRUMBS, count: 4, fastest: 200 });
      return 0;
    case "cricket-caught":
      burst(STARS, SPLINTERS);
      return 0.04;
    case "candle-lit":
      burst(FIRE);
      return 0.03;
    case "candle-out":
      burst(SMOKE);
      return 0.06;
    case "candle-blaze":
      burst({ ...FIRE, count: 60, fastest: 900, seconds: 1 }, STARS);
      return 0.25;
    case "moths-squeak":
      burst(WING_DUST);
      return 0;
    case "vault-drop-hit":
      burst({ ...SPRAY, count: 5 });
      return 0;
    case "vault-spray":
      burst(SPRAY);
      return 0.03;
    case "vault-splash":
      burst({ ...SPRAY, count: 26, fastest: 560 });
      return 0.12;
    case "dark-bites":
      burst(SHADE);
      return 0.5;
  }
}
