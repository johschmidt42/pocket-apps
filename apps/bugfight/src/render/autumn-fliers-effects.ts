import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of the red admirals, the acorn weevils and the winter moths (`sim/admirals.ts`, `sim/acornweevils.ts`,
 * `sim/ice-stars.ts`, `sim/wintermoths.ts`): plum colored bubbles, wing dust, crumbs of earth, bits of an acorn, splinters of
 * dull ice. `group-effects.ts` calls it for their events. The stars and the rings are in `autumn-fliers-view.ts`.
 */

const AUTUMN_FLIER_EVENTS = [
  "admiral-puff",
  "admiral-hiccup",
  "admiral-whizz",
  "admiral-bump",
  "weevil-land",
  "weevil-bore",
  "weevil-spin",
  "weevil-stuck",
  "weevil-free",
  "weevilacorn-aim",
  "weevilacorn-roll",
  "weevilacorn-bounce",
  "weevilacorn-hit",
  "weevilacorn-bowl",
  "weevilacorn-break",
  "icestar-new",
  "icestar-warn",
  "icestar-burst",
  "icestar-break",
  "wintermoth-call",
  "wintermoth-pair",
] as const;

/** An event of the three kinds. */
export type AutumnFlierEvent = Extract<SimEvent, { type: (typeof AUTUMN_FLIER_EVENTS)[number] }>;

/** True for an event of the three kinds. */
export function isAutumnFlierEvent(event: SimEvent): event is AutumnFlierEvent {
  return AUTUMN_FLIER_EVENTS.some((type) => type === event.type);
}

/** The bubbles of a drunk butterfly: the juice of the plums. */
const BUBBLES: Burst = {
  look: "dot",
  count: 6,
  colors: [new Color("#a4567a"), new Color("#c48a9c"), new Color("#7d4a68")],
  slowest: 30,
  fastest: 130,
  size: 4.6,
  seconds: 0.6,
  fall: -120,
};
/** The air that goes out of it. */
const AIR: Burst = {
  look: "puff",
  count: 7,
  colors: [new Color("#a08a7c"), new Color("#8a7468")],
  slowest: 60,
  fastest: 240,
  size: 10,
  seconds: 0.4,
};
/** Wing scales in black and fire red. */
const SCALES: Burst = {
  look: "chip",
  count: 9,
  colors: [new Color("#d65a2c"), new Color("#3b2a26"), new Color("#86705e")],
  slowest: 60,
  fastest: 230,
  size: 4,
  seconds: 0.6,
  fall: 120,
};
/** Crumbs of the autumn ground. */
const EARTH: Burst = {
  look: "chip",
  count: 7,
  colors: [new Color("#6e4f36"), new Color("#8c6a4a"), new Color("#4a3424")],
  slowest: 60,
  fastest: 240,
  size: 4.4,
  seconds: 0.5,
  fall: 420,
};
const DUST: Burst = {
  look: "puff",
  count: 5,
  colors: [new Color("#8a7058"), new Color("#a48a6e")],
  slowest: 20,
  fastest: 120,
  size: 9,
  seconds: 0.5,
};
/** Bits of the shell of an acorn. */
const NUT: Burst = {
  look: "chip",
  count: 4,
  colors: [new Color("#8f9140"), new Color("#bdbb62"), new Color("#7a6a4e")],
  slowest: 80,
  fastest: 260,
  size: 4.4,
  seconds: 0.45,
  fall: 420,
};
/** Splinters of dull ice. */
const ICE: Burst = {
  look: "chip",
  count: 12,
  colors: [new Color("#9aa8a6"), new Color("#b6c0bb"), new Color("#7c8a8a")],
  slowest: 120,
  fastest: 380,
  size: 5,
  seconds: 0.4,
};
const FROST: Burst = {
  look: "dot",
  count: 5,
  colors: [new Color("#a3adaa"), new Color("#838f8e")],
  slowest: 10,
  fastest: 60,
  size: 2.8,
  seconds: 0.8,
  fall: 40,
};
/** A warning: a few pink specks. */
const WARNING: Burst = {
  look: "dot",
  count: 4,
  colors: [new Color("#ff9ab8"), new Color("#ffb4a8")],
  slowest: 50,
  fastest: 150,
  size: 3.2,
  seconds: 0.35,
};

/** Starts the effects of an event of the three kinds. Returns its shake. */
export function autumnFlierEffects(event: AutumnFlierEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "admiral-puff":
      burst({ ...BUBBLES, count: 3 });
      return 0;
    case "admiral-hiccup":
      burst(BUBBLES);
      burst({ ...AIR, count: 3 });
      return 0.02;
    case "admiral-whizz":
      burst(AIR);
      return 0.02;
    case "admiral-bump":
      burst(SCALES);
      burst({ ...BUBBLES, count: 4 });
      return 0.05;
    case "weevil-land":
      burst({ ...DUST, count: 3 });
      return 0;
    case "weevil-bore":
      burst({ ...EARTH, count: 5, fastest: 150 });
      return 0;
    case "weevil-spin":
      burst(EARTH);
      return 0.02;
    case "weevil-stuck":
      burst({ ...DUST, count: 6 });
      return 0;
    case "weevil-free":
      burst({ ...EARTH, count: 13, fastest: 340 });
      return 0.05;
    case "weevilacorn-aim":
      burst(WARNING);
      return 0;
    case "weevilacorn-roll":
      burst(DUST);
      return 0.02;
    case "weevilacorn-bounce":
      burst(DUST);
      burst(NUT);
      return 0.08;
    case "weevilacorn-hit":
      burst({ ...NUT, count: 2 });
      return 0;
    case "weevilacorn-bowl":
      burst({ ...NUT, count: 6 });
      burst({ ...DUST, count: 6 });
      return 0.12;
    case "weevilacorn-break":
      burst({ ...NUT, count: 22, fastest: 420, size: 7, seconds: 0.7 });
      burst({ ...DUST, count: 7 });
      return 0.16;
    case "icestar-new":
      burst(FROST);
      return 0;
    case "icestar-warn":
      burst({ ...WARNING, count: 3 });
      return 0;
    case "icestar-burst":
      burst({ ...ICE, count: event.big ? 14 : 8, fastest: 200 });
      return event.big ? 0.05 : 0.02;
    case "icestar-break":
      // The splinters fly as far as they hurt.
      burst({ ...ICE, count: Math.round(6 + event.reach / 12), fastest: event.reach / 0.3 });
      burst({ ...FROST, count: 4 });
      return 0.02;
    case "wintermoth-call":
      burst({ ...FROST, count: 3 });
      return 0;
    case "wintermoth-pair":
      burst({ ...FROST, count: 10, fastest: 130 });
      return 0;
  }
}
