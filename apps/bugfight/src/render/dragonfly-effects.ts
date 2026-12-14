import { Color } from "three";
import { ARM_START, alongBody } from "../sim/dragonfly-body.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Dragonfly } from "../sim/state.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Emperor Dragonfly (`sim/dragonfly.ts`): much water, the bubbles over the larva, the dry pieces of its
 * skin, and the light on its new wings. `effects.ts` calls it for its events, for a hit on it, and for its fall into the
 * water at its death.
 */

/** An event of the Emperor Dragonfly. */
export type DragonflyEvent = Extract<SimEvent, { type: `dragonfly-${string}` }>;

/** True for an event of the Emperor Dragonfly. */
export function isDragonflyEvent(event: SimEvent): event is DragonflyEvent {
  return event.type.startsWith("dragonfly-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);
const WATER = [new Color("#e8f7f4"), new Color("#a9d6d2"), new Color("#6fb0b0")];

/** Water splashes to all sides. It only shows: it does not hurt, and it has no pink. */
const SPLASH: Burst = {
  look: "dot",
  count: 34,
  colors: WATER,
  slowest: 140,
  fastest: 560,
  size: 8,
  seconds: 0.7,
  fall: 420,
};

/** The mist over a hard splash. */
const MIST: Burst = {
  look: "puff",
  count: 12,
  colors: [new Color("#cfe9e4"), new Color("#9fc9c6")],
  slowest: 40,
  fastest: 240,
  size: 16,
  seconds: 0.6,
  fall: 0,
};

/** A bubble comes up and pops: some small light balls that stand still. */
const BUBBLE: Burst = {
  look: "dot",
  count: 3,
  colors: [new Color("#f1fffb"), new Color("#bfe6e0")],
  slowest: 6,
  fastest: 46,
  size: 9,
  seconds: 0.5,
  fall: -30,
};

/** Dry, clear pieces of the skin of the larva. */
const SKIN: Burst = {
  look: "chip",
  count: 14,
  colors: [new Color("#d9a75a"), new Color("#f0cf8e"), new Color("#a8702f")],
  slowest: 90,
  fastest: 360,
  size: 9,
  seconds: 0.8,
  fall: 240,
};

/** The light on its new wings. */
const SHINE: Burst = {
  look: "spark",
  count: 26,
  colors: [glow("#ffffff"), glow("#b5f4ff"), glow("#d6ffb5")],
  slowest: 120,
  fastest: 520,
  size: 5,
  seconds: 0.6,
};

/** The wind of its wings. */
const WIND: Burst = { ...MIST, count: 14, slowest: 120, fastest: 420, size: 12, seconds: 0.5 };

const DART: Burst = { ...SHINE, count: 10, slowest: 160, fastest: 520, size: 4, seconds: 0.22 };

/** The chips of a hit: the shell of the larva, and the blue and green armor of the dragonfly. */
const LARVA_CHIPS: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#7d8436"), new Color("#c3c169"), new Color("#4c5524")],
  slowest: 120,
  fastest: 380,
  size: 7,
  seconds: 0.45,
  fall: 420,
};
const FLY_CHIPS: Burst = {
  ...LARVA_CHIPS,
  colors: [new Color("#2aa5e8"), new Color("#7fc23a"), new Color("#d8f4f4")],
};

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<DragonflyEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "dragonfly-dive": { bursts: [SPLASH], trauma: 0.1 },
  "dragonfly-bubble": { bursts: [BUBBLE], trauma: 0 },
  "dragonfly-boil": { bursts: [{ ...BUBBLE, count: 14, fastest: 150 }], trauma: 0.15 },
  "dragonfly-surge": {
    bursts: [
      { ...SPLASH, count: 80, fastest: 780, size: 11 },
      { ...MIST, count: 24, fastest: 420 },
    ],
    trauma: 0.5,
  },
  "dragonfly-mask": { bursts: [{ ...SPLASH, count: 14, fastest: 420 }], trauma: 0.22 },
  "dragonfly-clack": { bursts: [SPLASH, MIST], trauma: 0.3 },
  "dragonfly-jet": { bursts: [{ ...SPLASH, count: 46, fastest: 680 }, MIST], trauma: 0.25 },
  "dragonfly-crack": { bursts: [SKIN], trauma: 0.2 },
  "dragonfly-hatch": { bursts: [{ ...SKIN, count: 30, fastest: 520 }, SHINE], trauma: 0.3 },
  "dragonfly-unfold": { bursts: [SHINE], trauma: 0 },
  "dragonfly-lock": { bursts: [], trauma: 0.08 },
  "dragonfly-strike": { bursts: [DART, WIND], trauma: 0.28 },
  "dragonfly-dart": { bursts: [DART], trauma: 0 },
  "dragonfly-perch": { bursts: [{ ...SPLASH, count: 12, fastest: 260 }], trauma: 0.1 },
  "dragonfly-fan": { bursts: [DART], trauma: 0.05 },
  "dragonfly-wind": { bursts: [WIND], trauma: 0.15 },
  "dragonfly-beat": { bursts: [WIND], trauma: 0.1 },
  "dragonfly-skin-hit": { bursts: [{ ...SKIN, count: 5 }], trauma: 0 },
  "dragonfly-skin-torn": { bursts: [{ ...SKIN, count: 44, fastest: 560, size: 12 }], trauma: 0.2 },
};

/** Makes the particles of an event of the Emperor Dragonfly. Returns the shake of the screen. */
export function dragonflyEffects(event: DragonflyEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}

/** The chips of a hit on the body that it has now. */
export function dragonflyChips(larva: boolean): Burst {
  return larva ? LARVA_CHIPS : FLY_CHIPS;
}

/**
 * The place of a hit on the stuck arm: where the stones of Seven, at `x`, cross it. Null while the arm is in, and while
 * Seven is under the body.
 */
export function armHitPlace(boss: Dragonfly, x: number): Point | null {
  if (boss.state !== "stuck") return null;
  const start = alongBody(boss, ARM_START);
  const end = alongBody(boss, ARM_START + boss.arm);
  const wide = end.x - start.x;
  if (Math.abs(x - boss.x) < 60) return null;
  const part = Math.abs(wide) < 1 ? 1 : Math.min(Math.max((x - start.x) / wide, 0), 1);
  return { x: start.x + wide * part, y: start.y + (end.y - start.y) * part };
}

/** At its death, it falls into the water: a high splash in place of the fire of the other bosses. */
export function fallIntoWater(x: number, y: number, particles: Particles): void {
  particles.burst(x, y, { ...SPLASH, count: 150, fastest: 900, size: 12, seconds: 1 });
  particles.burst(x, y, { ...MIST, count: 36, fastest: 460, size: 22, seconds: 0.9 });
  particles.burst(x, y, { ...SHINE, count: 40, fastest: 760 });
}
