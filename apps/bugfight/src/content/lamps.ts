import { isOneOf } from "@pocket-apps/core/one-of";
import { CELLAR_FORMS, type CellarForm, type SceneForm } from "./scenes.ts";

/**
 * The lamps of the vaulted cellar (chapter 5). A lamp gives a round pool of light on the floor. A stone of Seven that hits
 * it makes it flare up for some seconds: the pool gets twice as large. Then the lamp rests with a small light, until it
 * shines as before. The enemies of the cellar seek the light or flee from it: thus a lamp is a tool of the player. Outside
 * the pools it is darker, but the dark never hides Seven, a shot or a warning (the user's rule: no blinding).
 */
export const LAMP_KINDS = [
  "bulb",
  "candle",
  "stove",
  "lantern",
  "miner",
  "ship",
  "brazier",
  "hall",
] as const;
export type LampKind = (typeof LAMP_KINDS)[number];

/** The lamps of a place. */
export type LampPlan = {
  kind: LampKind;
  /** How dark the floor is outside the light, from 0 (as by day) to 1 (black). */
  dark: number;
  /**
   * The places of the lamps in the arena of a boss, in field units: they come with the ground and stay. Null in a flight:
   * one lamp after the other comes down the field with the ground, at the places of `LAMPS.lanes`.
   */
  places: { x: number; y: number }[] | null;
  /**
   * The lamp has a switch: a ball at the end of a cord, at this place. A stone on the ball switches the lamp on. It is dark
   * before that (`SWITCHED`). Without it, a lamp always shines, and a stone on the lamp makes it flare.
   */
  ball?: { x: number; y: number };
  /**
   * Optional. In a flight, the number of the first lane (`LAMPS.lanes`), so that the lamps of each place hang at other
   * places. With an odd number, left and right change sides.
   */
  first?: number;
  /** Optional. In a flight, the next lamp is this far behind the last one (else `LAMPS.gap`). */
  gap?: number;
};

export const LAMPS = {
  /** The radius of the pool of light, in field units: as it hangs there, in its flare, and in its rest after the flare. */
  radius: 190,
  flareRadius: 390,
  restRadius: 120,
  /** How long a flare and the rest after it last. */
  flareSeconds: 4.5,
  restSeconds: 5,
  /** The time in which the light grows at the start of a flare, and gets small again at its end. */
  growSeconds: 0.22,
  fadeSeconds: 0.7,
  /** A stone at this distance from the middle of a lamp hits it. It flies on. */
  hitRadius: 34,
  /** The burst of a special weapon of the size 1 reaches a lamp at this distance, on top. */
  burstReach: 110,
  /** In a flight, the next lamp is this far behind the last one on the ground. */
  gap: 215,
  /** The places from left to right of one lamp after the other. */
  lanes: [-430, 350, -90, 590, -620, 160, -300, 470],
  /** The lamps go with the floor of the cellar: the speed of its ground (28) times the scale of the scene (1.05). */
  groundSpeed: 29.4,
} as const;

/**
 * A big lamp with a switch (the hall of the Cockroach King): it is dark until a stone hits the ball at its cord. Then its light
 * fills the whole field, for `seconds` at most, if nobody switches it off before. After that, the switch rests.
 */
export const SWITCHED = {
  radius: 2700,
  seconds: 7.5,
  restSeconds: 6.5,
  growSeconds: 0.3,
  fadeSeconds: 0.22,
  /** A stone at this distance from the ball hits it. */
  hitRadius: 46,
  /** The ball swings for this time after a hit. */
  swingSeconds: 1.1,
} as const;

/** Two lamps at the sides and one far up: the middle of the arena is free for the boss, and the cover of the well too. */
export const ARENA_LAMPS = [
  { x: -470, y: 60 },
  { x: 470, y: 60 },
  { x: 0, y: 368 },
];

/** The lamps of each form of the cellar: from the daylight on the stairs to the candles of the old vault. */
export const CELLAR_LAMPS: Record<CellarForm, LampPlan> = {
  stairs: { kind: "bulb", dark: 0.3, places: null },
  pantry: { kind: "bulb", dark: 0.42, places: null, first: 1 },
  wine: { kind: "lantern", dark: 0.5, places: null, first: 2 },
  coal: { kind: "miner", dark: 0.5, places: null, first: 3 },
  boiler: { kind: "stove", dark: 0.46, places: null, first: 4 },
  drain: { kind: "ship", dark: 0.48, places: null, first: 5 },
  vault: { kind: "candle", dark: 0.54, places: null, first: 6 },
  well: { kind: "brazier", dark: 0.44, places: ARENA_LAMPS },
};

/** A wave in this form of a place: the cellar gives it its lamps, unless the wave brings its own ones. */
export function withLamps<T extends { lamps?: LampPlan }>(
  wave: T,
  form: SceneForm | null | undefined,
  boss: boolean,
): T {
  if (wave.lamps !== undefined || form == null || !isOneOf(CELLAR_FORMS, form)) return wave;
  const lamps = CELLAR_LAMPS[form];
  return { ...wave, lamps: boss ? arenaLamps(lamps) : lamps };
}

/** The lamps of a form in the fight with a boss: they stand in the arena. */
export function arenaLamps(plan: LampPlan): LampPlan {
  return plan.places === null ? { ...plan, places: ARENA_LAMPS } : plan;
}
