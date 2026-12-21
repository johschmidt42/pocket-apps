import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of the swarms of the greenhouse (`sim/mealybugs.ts`, `sim/owlbutterflies.ts`): flakes of wax that fly
 * off a mealybug, smoke and embers where the chili burns its wax, a pink splash where it flicks honeydew, dust where
 * it lands; the scales of an owl butterfly that flutters and opens, and dry bark dust or bright scales where a stone
 * hits it. `effects.ts` calls it for their events.
 */

const SWARM_EVENTS = [
  "mealybug-wax",
  "mealybug-warn",
  "mealybug-flick",
  "mealybug-fall",
  "mealybug-land",
  "owl-flutter",
  "owl-open",
  "owl-fan",
  "owl-hit",
] as const;

/** An event of the mealybugs or the owl butterflies. */
export type SwarmEvent = Extract<SimEvent, { type: (typeof SWARM_EVENTS)[number] }>;

/** True for an event of the mealybugs or the owl butterflies. */
export function isSwarmEvent(event: SimEvent): event is SwarmEvent {
  return SWARM_EVENTS.some((type) => type === event.type);
}

/** Flakes of white wax wool: they flutter down slowly. */
const WAX_FLAKES: Burst = {
  look: "chip",
  count: 4,
  colors: [new Color("#ece6dc"), new Color("#d6cec2"), new Color("#f4f0e8")],
  slowest: 60,
  fastest: 200,
  size: 5,
  seconds: 0.6,
  fall: 160,
};
/** The chili burns the wax off: gray smoke rises, with warm embers in it. */
const WAX_SMOKE: Burst = {
  look: "puff",
  count: 7,
  colors: [new Color("#8f8780"), new Color("#a69c92"), new Color("#6f6862")],
  slowest: 20,
  fastest: 90,
  size: 11,
  seconds: 0.8,
  fall: -60,
};
const WAX_EMBERS: Burst = {
  look: "dot",
  count: 6,
  colors: [new Color("#d0603a"), new Color("#e08a4a")],
  slowest: 50,
  fastest: 180,
  size: 3.5,
  seconds: 0.45,
  fall: -40,
};
/** A pink drop of honeydew: it swells (small pink beads), then it splashes away. */
const HONEYDEW: Burst = {
  look: "dot",
  count: 3,
  colors: [new Color("#d98aa2"), new Color("#e6a6b8")],
  slowest: 10,
  fastest: 40,
  size: 3,
  seconds: 0.35,
};
/** The dust of the floor of the greenhouse, where a bug lands. */
const SOIL: Burst = {
  look: "puff",
  count: 6,
  colors: [new Color("#7a6a58"), new Color("#93836e"), new Color("#5f5244")],
  slowest: 20,
  fastest: 110,
  size: 10,
  seconds: 0.55,
};
/** The scales of an owl butterfly: brown as bark, and dull blue gray from its upper side. */
const BARK_DUST: Burst = {
  look: "chip",
  count: 3,
  colors: [new Color("#6b5440"), new Color("#93785a")],
  slowest: 40,
  fastest: 150,
  size: 3.5,
  seconds: 0.5,
  fall: 120,
};
const BLUE_SCALES: Burst = {
  look: "chip",
  count: 4,
  colors: [new Color("#7c8592"), new Color("#5f6a78"), new Color("#d9c9a4")],
  slowest: 60,
  fastest: 220,
  size: 4,
  seconds: 0.55,
  fall: 140,
};

/** Starts the effects of an event of the two kinds. Returns its shake. */
export function swarmEffects(event: SwarmEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "mealybug-wax":
      if (event.burnt) {
        burst(WAX_SMOKE);
        burst(WAX_EMBERS);
        burst({ ...WAX_FLAKES, count: 8 });
        return 0.04;
      }
      // The last flakes fly when the wax is gone.
      burst(event.left === 0 ? { ...WAX_FLAKES, count: 9, fastest: 260 } : WAX_FLAKES);
      return 0;
    case "mealybug-warn":
      burst(HONEYDEW);
      return 0;
    case "mealybug-flick":
      burst({ ...HONEYDEW, count: 4, fastest: 120 });
      return 0;
    case "mealybug-fall":
      burst({ ...WAX_FLAKES, count: 5 });
      return 0;
    case "mealybug-land":
      burst(SOIL);
      return 0.02;
    case "owl-flutter":
      burst({ ...BARK_DUST, count: 4 });
      return 0;
    case "owl-open":
      burst({ ...BLUE_SCALES, count: 7, fastest: 260 });
      return 0;
    case "owl-fan":
      burst({ ...BLUE_SCALES, count: 3 });
      return 0;
    case "owl-hit":
      burst(event.open ? BLUE_SCALES : BARK_DUST);
      return 0;
  }
}
