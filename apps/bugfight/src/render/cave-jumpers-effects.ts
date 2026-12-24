import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of the springtails, the cave crickets and the trapdoor spiders (`sim/springtails.ts`, `sim/cavecrickets.ts`,
 * `sim/trapdoors.ts`): dust and crumbs of the floor of the cave, and small sparks at a bump. `group-effects.ts` calls it for
 * their events. The lids, the threads and the feelers are in `cave-jumpers-view.ts`.
 */

const CAVE_JUMPER_EVENTS = [
  "springtail-crouch",
  "springtail-flip",
  "springtail-land",
  "springtail-bump",
  "cavecricket-found",
  "cavecricket-crouch",
  "cavecricket-leap",
  "cavecricket-land",
  "trapdoor-dig",
  "trapdoor-trip",
  "trapdoor-tremble",
  "trapdoor-open",
  "trapdoor-snap",
  "trapdoor-shoot",
  "trapdoor-close",
] as const;

/** An event of the three kinds. */
export type CaveJumperEvent = Extract<SimEvent, { type: (typeof CAVE_JUMPER_EVENTS)[number] }>;

/** True for an event of the three kinds. */
export function isCaveJumperEvent(event: SimEvent): event is CaveJumperEvent {
  return CAVE_JUMPER_EVENTS.some((type) => type === event.type);
}

/** The pale dust of the cave. */
const CAVE_DUST: Burst = {
  look: "puff",
  count: 5,
  colors: [new Color("#8b8578"), new Color("#a39b8a"), new Color("#6d685e")],
  slowest: 20,
  fastest: 120,
  size: 9,
  seconds: 0.5,
};
/** Crumbs of earth of a lid. */
const EARTH: Burst = {
  look: "chip",
  count: 8,
  colors: [new Color("#6e5d4c"), new Color("#8c7862"), new Color("#4a3e34")],
  slowest: 60,
  fastest: 260,
  size: 4.4,
  seconds: 0.6,
  fall: 380,
};
/** A bump of two springtails: a small ring of warm specks. */
const BUMP: Burst = {
  look: "dot",
  count: 7,
  colors: [new Color("#ffe2a0"), new Color("#f0b85c"), new Color("#d5e07a")],
  slowest: 130,
  fastest: 210,
  size: 3.4,
  seconds: 0.26,
};
/** Seven touched a feeler or a thread: pink specks fly off. */
const FOUND: Burst = {
  look: "dot",
  count: 9,
  colors: [new Color("#ff9ab8"), new Color("#ffc2a8")],
  slowest: 60,
  fastest: 170,
  size: 3.4,
  seconds: 0.4,
};

/** Starts the effects of an event of the three kinds. Returns its shake. */
export function caveJumperEffects(event: CaveJumperEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "springtail-crouch":
      burst({ ...FOUND, count: 4 });
      return 0;
    case "springtail-flip":
      // Many of them flip at the same time: only a little dust. A chain of the player also sparks.
      burst(event.wild ? { ...BUMP, count: 3 } : { ...CAVE_DUST, count: 2, size: 7 });
      return 0;
    case "springtail-land":
      burst({ ...CAVE_DUST, count: 2, size: 6, fastest: 70 });
      return 0;
    case "springtail-bump":
      burst(BUMP);
      return 0.015;
    case "cavecricket-found":
      burst(FOUND);
      return 0;
    case "cavecricket-crouch":
      burst({ ...CAVE_DUST, count: 3 });
      return 0;
    case "cavecricket-leap":
      burst(CAVE_DUST);
      return 0.03;
    case "cavecricket-land":
      burst({ ...CAVE_DUST, count: 8, fastest: 190 });
      burst({ ...EARTH, count: 6 });
      return 0.13;
    case "trapdoor-dig":
      burst({ ...EARTH, count: 9, fastest: 170 });
      burst({ ...CAVE_DUST, count: 6 });
      return 0;
    case "trapdoor-trip":
      burst(FOUND);
      burst({ ...EARTH, count: 4, fastest: 130 });
      return 0;
    case "trapdoor-tremble":
      burst({ ...EARTH, count: 5, fastest: 130 });
      return 0;
    case "trapdoor-open":
      burst({ ...EARTH, count: 13, fastest: 340 });
      burst({ ...CAVE_DUST, count: 7, fastest: 180 });
      return 0.1;
    case "trapdoor-snap":
      burst({ ...CAVE_DUST, count: 9, fastest: 200 });
      return 0.16;
    case "trapdoor-shoot":
      burst({ ...FOUND, count: 5 });
      return 0;
    case "trapdoor-close":
      burst({ ...CAVE_DUST, count: 5, fastest: 150 });
      return 0.04;
  }
}
