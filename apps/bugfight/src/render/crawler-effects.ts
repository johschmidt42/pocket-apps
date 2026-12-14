import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { GameState } from "../sim/state.ts";
import { puffsIn, type Burst, type Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the woodlice and the cockroaches (`sim/woodlice.ts`, `sim/cockroaches.ts`): sparks and dust where two
 * balls clash, more of them for each clash of the chain; dust of the floor where a cockroach squeezes out; and the dust
 * behind all that runs at Seven. `effects.ts` calls it for their events.
 */

const CRAWLER_EVENTS = [
  "woodlouse-curl",
  "woodlouse-push",
  "woodlouse-clack",
  "woodlouse-tick",
  "woodlouse-open",
  "cockroach-squeeze",
  "cockroach-panic",
  "cockroach-rush",
  "cockroach-headless",
  "cockroach-bump",
] as const;

/** An event of the woodlice or the cockroaches. */
export type CrawlerEvent = Extract<SimEvent, { type: (typeof CRAWLER_EVENTS)[number] }>;

/** True for an event of the woodlice or the cockroaches. */
export function isCrawlerEvent(event: SimEvent): event is CrawlerEvent {
  return CRAWLER_EVENTS.some((type) => type === event.type);
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The dust of the cellar floor. */
const DUST: Burst = {
  look: "puff",
  count: 5,
  colors: [new Color("#8c8391"), new Color("#6e6675"), new Color("#a89fa6")],
  slowest: 20,
  fastest: 120,
  size: 9,
  seconds: 0.45,
};
/** Blue white sparks: shell on shell. */
const CLACK_SPARKS: Burst = {
  look: "spark",
  count: 5,
  colors: [glow("#ffffff"), glow("#bfe0ff")],
  slowest: 180,
  fastest: 560,
  size: 4,
  seconds: 0.3,
};
/** From the fifth clash of a chain on, some stars are golden: it pays. */
const CHAIN_STARS: Burst = {
  look: "star",
  count: 3,
  colors: [glow("#ffd23a"), glow("#fff0b0")],
  slowest: 160,
  fastest: 420,
  size: 8,
  seconds: 0.5,
};
const PUSH_SPARKS: Burst = { ...CLACK_SPARKS, count: 3, fastest: 380, size: 3.2, seconds: 0.22 };
/** Pieces of the joint of the floor. */
const JOINT_BITS: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#57505f"), new Color("#7b7280")],
  slowest: 60,
  fastest: 220,
  size: 5,
  seconds: 0.45,
  fall: 260,
};
/** Drops of sweat of a cockroach in panic. */
const SWEAT: Burst = {
  look: "dot",
  count: 5,
  colors: [new Color("#bfe9ff"), new Color("#e8f8ff")],
  slowest: 120,
  fastest: 280,
  size: 4.5,
  seconds: 0.4,
  fall: 240,
};
/** The head pops off with stars, as a cork. */
const POP_STARS: Burst = {
  look: "star",
  count: 7,
  colors: [new Color("#e8f2ff"), new Color("#9fc4ee")],
  slowest: 160,
  fastest: 440,
  size: 9,
  seconds: 0.5,
};

/** From this clash of a chain on, the view shows its number with golden stars. */
const GOLDEN_FROM = 5;

/** Starts the effects of an event of the two kinds. Returns its shake. */
export function crawlerEffects(event: CrawlerEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "woodlouse-curl":
    case "woodlouse-open":
      burst({ ...DUST, count: 2 });
      return 0;
    case "woodlouse-push":
      burst(PUSH_SPARKS);
      return 0;
    case "woodlouse-clack": {
      const long = Math.min(event.count, 14);
      burst({ ...CLACK_SPARKS, count: 4 + Math.round(long / 2) });
      if (event.count >= GOLDEN_FROM) burst({ ...CHAIN_STARS, count: event.grains > 0 ? 12 : 2 });
      return event.grains > 0 ? 0.2 : 0.02 * Math.min(event.count, 6);
    }
    case "woodlouse-tick":
      if (event.speed > 220) burst({ ...DUST, count: 3 });
      return 0;
    case "cockroach-squeeze":
      burst(DUST);
      burst(JOINT_BITS);
      return 0;
    case "cockroach-panic":
      burst(SWEAT);
      return 0;
    case "cockroach-rush":
      burst({ ...DUST, count: 8, fastest: 200 });
      return 0.04;
    case "cockroach-headless":
      burst(POP_STARS);
      return 0.06;
    case "cockroach-bump":
      burst({ ...POP_STARS, count: 3, fastest: 260, size: 6 });
      return 0;
  }
}

const TRAIL: Burst = { ...DUST, count: 1, slowest: 4, fastest: 34, size: 7, seconds: 0.4 };
const TRAIL_PER_SECOND = 24;

/** The dust behind a ball that winds up or rolls at Seven, and behind a cockroach that rushes. */
export function crawlerTrails(
  state: GameState,
  particles: Particles,
  time: number,
  seconds: number,
): void {
  const puffs = puffsIn(time, seconds, TRAIL_PER_SECOND);
  if (puffs === 0) return;
  for (const enemy of state.enemies) {
    const attacks =
      (enemy.kind === "woodlouse" &&
        (enemy.state === "winding" || (enemy.state === "rolling" && enemy.bowling))) ||
      (enemy.kind === "cockroach" && enemy.state === "rushing");
    if (!attacks) continue;
    particles.burst(enemy.x - enemy.aimX * 20, enemy.y - enemy.aimY * 20, {
      ...TRAIL,
      count: puffs,
    });
  }
}
