import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The sparks, the splinters and the shake of the harvester (`sim/harvester.ts`). `effects.ts` calls it for its events. The
 * dust, the steam, the straw and the smoke are in `harvester-air.ts`.
 */

export type HarvesterEvent = Extract<SimEvent, { type: `harvester-${string}` }>;

export function isHarvesterEvent(event: SimEvent): event is HarvesterEvent {
  return event.type.startsWith("harvester-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);
const colors = (...hex: string[]) => hex.map((one) => new Color(one));

const EARTH: Burst = {
  look: "chip",
  count: 4,
  colors: colors("#5d3f22", "#7a5630", "#a08050"),
  slowest: 90,
  fastest: 320,
  size: 7,
  seconds: 0.5,
  fall: 480,
};
const METAL: Burst = {
  look: "spark",
  count: 26,
  colors: [glow("#ffc868"), glow("#fff0c4"), glow("#ff9a3c")],
  slowest: 260,
  fastest: 900,
  size: 5,
  seconds: 0.5,
};
const SCRAP: Burst = {
  look: "chip",
  count: 12,
  colors: colors("#7c2c1c", "#8f8676", "#4a3a2c", "#b98a3c"),
  slowest: 180,
  fastest: 680,
  size: 9,
  seconds: 0.9,
  fall: 520,
};
const DUST: Burst = {
  look: "puff",
  count: 6,
  colors: colors("#c2a878", "#a48a5c"),
  slowest: 50,
  fastest: 220,
  size: 16,
  seconds: 0.55,
};
const CHAFF: Burst = {
  look: "chip",
  count: 2,
  colors: colors("#d8bd78", "#b1935a"),
  slowest: 30,
  fastest: 130,
  size: 5,
  seconds: 0.45,
  fall: 260,
};

/** Starts the effects of an event of the harvester. Returns its shake. */
export function harvesterEffects(event: HarvesterEvent, particles: Particles): number {
  const { x, y } = event;
  const burst = (...looks: Burst[]) => {
    for (const look of looks) particles.burst(x, y, look);
  };
  switch (event.type) {
    // Their pictures are in `harvester-view.ts`, or they have only a sound.
    case "harvester-squirts":
    case "harvester-wiper-warns":
    case "harvester-pipe-rattles":
    case "harvester-pipe-coughs":
    case "harvester-disc-warns":
    case "harvester-head-warns":
      return 0;
    case "harvester-rumbles":
      return 0.45;
    case "harvester-comes":
      return 0.3;
    case "harvester-hoots":
      return 0.35;
    case "harvester-clod-hit":
      burst(EARTH);
      return 0;
    case "harvester-clod-breaks":
      burst({ ...EARTH, count: 26, fastest: 560, size: 11, seconds: 0.7 }, DUST);
      return 0.12;
    case "harvester-jams":
      burst(METAL, SCRAP);
      return 0.55;
    case "harvester-breaks":
      burst(METAL, SCRAP);
      for (const place of [-620, -310, 0, 310, 620]) {
        particles.burst(place, y, { ...SCRAP, count: 14, fastest: 900 });
        particles.burst(place, y, METAL);
      }
      return 0.95;
    case "harvester-clinks":
      burst({ ...METAL, count: 8, fastest: 480 });
      return 0.05;
    case "harvester-tosses":
      burst(DUST, { ...CHAFF, count: 8, fastest: 420 });
      return 0.06;
    case "harvester-head-bursts":
      burst(DUST);
      return 0.05;
    case "harvester-takes":
      burst(DUST, { ...CHAFF, count: 8, fastest: 380 });
      return 0.08;
    case "harvester-wipes":
      return 0.12;
    case "harvester-pours":
      burst({ ...CHAFF, count: 10 });
      return 0.04;
    case "harvester-blows":
      return 0.22;
    case "harvester-spreads":
      burst({ ...CHAFF, count: 14, fastest: 360 });
      return 0.08;
    case "harvester-dust":
      burst(CHAFF);
      return 0;
    case "harvester-bolt-pops":
      burst({ ...METAL, count: 7, fastest: 460 }, { ...SCRAP, count: 4 });
      return 0.03;
    case "harvester-fuse-hit":
      burst({ ...METAL, count: 3, fastest: 420, seconds: 0.25 });
      return 0;
    case "harvester-fuse-blows":
      burst({ ...METAL, count: 44, fastest: 1050, seconds: 0.7 }, { ...SCRAP, count: 22 }, DUST);
      return 0.6;
    case "harvester-coughs":
      burst({ ...DUST, count: 14, fastest: 420, size: 26 });
      return 0.8;
    case "harvester-stands":
      return 0.9;
    case "harvester-rains":
      burst({ ...CHAFF, count: 12, fastest: 420, seconds: 0.8 });
      return 0.06;
  }
}
