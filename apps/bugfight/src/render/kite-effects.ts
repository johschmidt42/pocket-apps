import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { KiteEvent } from "../sim/state-kite.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of "The Kite" (`sim/kite.ts`): scraps of paper at a stone, stars where the tail hits, dust of a moth, and
 * threads of a bow. `effects.ts` calls it for their events. The kite and its tail are in `kite-view.ts`.
 */
export function isKiteEvent(event: SimEvent): event is KiteEvent {
  return event.type.startsWith("kite-");
}

const colors = (...list: string[]) => list.map((color) => new Color(color));
const PAPER = colors("#a8523f", "#5f8276", "#c4a98a");
const DUST = colors("#a39178", "#7d6c57");
const STARS = colors("#e8dcc0", "#d0a48c");

const SCRAPS: Burst = {
  ...{ look: "chip", count: 3, colors: PAPER, slowest: 60, fastest: 260, size: 4, seconds: 0.4 },
};
const HIT: Burst = {
  ...{ look: "star", count: 4, colors: STARS, slowest: 160, fastest: 460, size: 9, seconds: 0.35 },
};
const PUFF: Burst = {
  ...{ look: "puff", count: 6, colors: DUST, slowest: 40, fastest: 200, size: 13, seconds: 0.5 },
};

/** Starts the effects of an event of the kite. Returns its shake. */
export function kiteEffects(event: KiteEvent, particles: Particles): number {
  const burst = (look: Burst, part = 1) => {
    particles.burst(event.x, event.y, {
      ...look,
      count: Math.max(Math.round(look.count * part), 1),
    });
  };
  switch (event.type) {
    case "kite-push":
      burst(SCRAPS);
      return 0;
    case "kite-hit":
      burst(HIT, event.killed ? 1.5 : 0.75);
      return event.killed ? 0.05 : 0.02;
    case "kite-crack":
      burst(PUFF, 2);
      return 0.16;
    case "kite-loop":
      burst({ ...PUFF, fastest: 420 }, 2.5);
      return 0.12;
    case "kite-moth-hit":
      burst(PUFF, 0.5);
      return 0;
    case "kite-moth-dies":
      burst(PUFF, 1.6);
      burst(HIT, 1.5);
      return 0.06;
    case "kite-bow-eaten":
      burst(SCRAPS, 4);
      return 0.05;
    case "kite-bow-sewn":
    case "kite-bow-pays":
      burst(HIT, 2.5);
      return 0;
    case "kite-breaks":
      burst({ ...SCRAPS, fastest: 520 }, 6);
      return 0.3;
    // The view shows these, or they are only a sound.
    case "kite-warn":
    case "kite-gust":
    case "kite-moth-sits":
      return 0;
  }
}
