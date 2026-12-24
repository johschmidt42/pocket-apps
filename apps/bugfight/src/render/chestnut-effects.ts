import { Color } from "three";
import type { NutKind } from "../content/chestnuts.ts";
import type { SimEvent } from "../sim/events.ts";
import type { ChestnutEvent } from "../sim/state-chestnuts.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of "Chestnut Rain" (`sim/chestnuts.ts`): crumbs where a stone hits a nut, dust where one lands, pieces of
 * husk, and stars where a nut hits a pest. `effects.ts` calls it for their events. The nuts and the leaves are in
 * `chestnuts-view.ts`.
 */
export function isChestnutEvent(event: SimEvent): event is ChestnutEvent {
  return event.type.startsWith("chestnuts-");
}

const colors = (...list: string[]) => list.map((color) => new Color(color));
const HUSK = colors("#5f6b2c", "#75803a", "#48521f", "#8a8f55");
const SHELL = colors("#5c2c16", "#7a3d20", "#8f5a34");
const DUST = colors("#8d7a5c", "#6f5f47");
const STARS = colors("#e8dcc0", "#c4b08a");

const CRUMBS: Burst = {
  ...{ look: "chip", count: 5, colors: SHELL, slowest: 70, fastest: 300, size: 4.5, seconds: 0.4 },
};
const HUSK_BITS: Burst = {
  ...{ look: "chip", count: 18, colors: HUSK, slowest: 90, fastest: 460, size: 7, seconds: 0.7 },
};
const LANDS: Burst = {
  ...{ look: "puff", count: 9, colors: DUST, slowest: 40, fastest: 240, size: 17, seconds: 0.6 },
};
const HIT_STARS: Burst = {
  ...{ look: "star", count: 4, colors: STARS, slowest: 160, fastest: 420, size: 9, seconds: 0.4 },
};

/** How large the effects of a nut are. */
const SIZES: Record<NutKind, number> = { husk: 1, chestnut: 0.6, acorn: 0.3, twig: 1.1 };

const bitsOf = (nut: NutKind) => (nut === "husk" ? HUSK_BITS : { ...HUSK_BITS, colors: SHELL });

/** Starts the effects of an event of the chestnut rain. Returns its shake. */
export function chestnutEffects(event: ChestnutEvent, particles: Particles): number {
  const burst = (look: Burst, part = 1) => {
    particles.burst(event.x, event.y, {
      ...look,
      count: Math.max(Math.round(look.count * part), 1),
    });
  };
  switch (event.type) {
    case "chestnuts-hit":
      burst(event.nut === "husk" ? { ...CRUMBS, colors: HUSK } : CRUMBS);
      return 0;
    case "chestnuts-push":
      burst(CRUMBS, 0.6);
      return 0;
    case "chestnuts-burst":
      burst(bitsOf(event.nut), SIZES[event.nut] * 1.4);
      return 0.16 * SIZES[event.nut];
    case "chestnuts-land":
      burst(LANDS, SIZES[event.nut]);
      burst(bitsOf(event.nut), SIZES[event.nut] * 0.5);
      return 0.2 * SIZES[event.nut];
    case "chestnuts-struck":
      burst(HIT_STARS);
      return 0.06;
    case "chestnuts-knock":
      burst(CRUMBS, 0.6);
      return 0.04;
    case "chestnuts-giant-lands":
      burst(LANDS, 5);
      burst({ ...LANDS, fastest: 700, size: 30 }, 3);
      return 0.8;
    case "chestnuts-giant-hit":
      burst({ ...CRUMBS, colors: HUSK });
      return 0;
    case "chestnuts-giant-cracks":
      burst({ ...HUSK_BITS, fastest: 900, size: 14, seconds: 1.2 }, 4);
      burst({ ...HIT_STARS, fastest: 800, size: 16 }, 4);
      burst(LANDS, 3);
      return 1;
    // The view shows these, or they are only a sound.
    case "chestnuts-gust":
    case "chestnuts-fall":
    case "chestnuts-spring":
    case "chestnuts-giant":
    case "chestnuts-giant-shoots":
    case "chestnuts-goal":
    case "chestnuts-calm":
      return 0;
  }
}
