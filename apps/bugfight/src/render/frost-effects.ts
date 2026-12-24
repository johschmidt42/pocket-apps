import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { FrostEvent } from "../sim/state-frost.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of "The First Frost" (`sim/frost.ts`): crumbs of ice at a stone, splinters where ice breaks and a frozen pest
 * bursts, and embers of a warm thing. `effects.ts` calls it for their events. The ice is in `frost-view.ts`.
 */
export function isFrostEvent(event: SimEvent): event is FrostEvent {
  return event.type.startsWith("frost-");
}

const colors = (...list: string[]) => list.map((color) => new Color(color));
const ICE = colors("#a9b5ad", "#8c9a93", "#c3ccc2");
const MIST = colors("#7d8a84", "#97a39b");
const EMBERS = colors("#e08a4a", "#c8622e", "#f0b070");

const CRUMBS: Burst = {
  ...{ look: "chip", count: 4, colors: ICE, slowest: 60, fastest: 280, size: 4, seconds: 0.4 },
};
const SPLINTERS: Burst = {
  ...{ look: "chip", count: 10, colors: ICE, slowest: 90, fastest: 480, size: 7, seconds: 0.6 },
};
const FOG: Burst = {
  ...{ look: "puff", count: 6, colors: MIST, slowest: 30, fastest: 170, size: 17, seconds: 0.7 },
};
const SPARKS: Burst = {
  ...{ look: "spark", count: 16, colors: EMBERS, slowest: 90, fastest: 520, size: 6, seconds: 0.8 },
};

/** Starts the effects of an event of the frost. Returns its shake. */
export function frostEffects(event: FrostEvent, particles: Particles): number {
  const burst = (look: Burst, part = 1) => {
    particles.burst(event.x, event.y, {
      ...look,
      count: Math.max(Math.round(look.count * part), 1),
    });
  };
  switch (event.type) {
    case "frost-crack":
      burst(CRUMBS);
      return 0;
    case "frost-break": {
      const large = Math.min(event.count, 8) / 8;
      burst(SPLINTERS, 0.8 + large);
      burst(FOG, 0.5 + large);
      return 0.04 + 0.24 * large;
    }
    case "frost-shatter":
      burst(SPLINTERS, 1.2);
      return 0.08;
    case "frost-freeze":
      burst(FOG, 0.5);
      return 0;
    case "frost-free":
      burst(SPLINTERS, 0.8);
      return 0.03;
    case "frost-warm-hit":
      burst(SPARKS, 0.25);
      return 0;
    case "frost-warm-bursts":
      burst(SPARKS, 2);
      burst({ ...FOG, fastest: 420, size: 30 }, 3);
      return 0.45;
    case "frost-bite":
      burst(CRUMBS, 3);
      return 0;
    case "frost-breath":
      burst({ ...FOG, fastest: 600, size: 30 }, 4);
      return 0.2;
    case "frost-thaw":
      burst({ ...SPLINTERS, fastest: 1100, size: 11 }, 4);
      return 0.9;
    // The view shows these, or they are only a sound.
    case "frost-warn":
    case "frost-warm":
    case "frost-sun":
      return 0;
  }
}
