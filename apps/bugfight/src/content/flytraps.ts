import { isOneOf } from "@pocket-apps/core/one-of";
import { GREENHOUSE_FORMS, type GreenhouseForm, type SceneForm } from "./scenes.ts";

/**
 * The Venus flytraps of the greenhouse (chapter 6): a tool of the player, as the lamps are in the cellar. A flytrap stands
 * in a clay pot at an edge of the field, and its open head reaches into the field. A stone that hits the open head makes it
 * snap shut. It catches each enemy in its jaws: a normal enemy dies (a kill of the player), a very tough one takes much
 * damage, and a boss is safe. Enemy shots in the jaws are gone. Then the trap digests for some seconds and opens slowly
 * again. Seven sets a trap off too when he flies over its open head (the user, 2026-12-23: "Das macht die Umgebung etwas
 * gefährlicher"): it trembles for a moment, a mark shows where it bites, and then it snaps. If he is still there, he loses a
 * spot. In the level "Feeding Time", a hungry one also bites at its area by itself (`content/feeding.ts`). All lengths are in field units, all times in seconds.
 */

/** The size of a trap: "plain" in the levels with waves, "big" in "Feeding Time". */
export const FLYTRAP_SIZES = ["plain", "big"] as const;
export type FlytrapSize = (typeof FLYTRAP_SIZES)[number];

/** The numbers of a trap of one size. */
export type FlytrapBody = {
  /** A stone at this distance from the middle of the open head hits it. */
  hitRadius: number;
  /** The snap catches each enemy whose body is in this circle around the head. */
  jawRadius: number;
  /** The length of the stalk from the middle of the pot to the middle of the head. */
  reach: number;
  /** The head bends this far at most toward an enemy near it. In "Feeding Time", it lunges this far when it snaps. */
  lunge: number;
  /** The scale of its pictures. */
  scale: number;
};

export const FLYTRAP = {
  sizes: {
    plain: { hitRadius: 44, jawRadius: 112, reach: 112, lunge: 26, scale: 1 },
    big: { hitRadius: 58, jawRadius: 140, reach: 150, lunge: 120, scale: 1.4 },
  } satisfies Record<FlytrapSize, FlytrapBody>,
  /** Seven flew over the open head: it trembles for this time before it bites. He has time to get away. */
  touchSeconds: 0.5,
  /** The lobes close in this time: then the trap catches what is in its jaws. */
  snapSeconds: 0.15,
  /** It stays shut for this time. A caught enemy wriggles in it for the first part, then the trap digests. */
  shutSeconds: 6,
  wriggleSeconds: 1.6,
  /** Then it opens slowly in this time. A stone on a trap that is shut or opens bounces off. */
  openSeconds: 1.3,
  /** A trap feels enemies this far from the edge of its jaws: its head bends toward the nearest one. */
  feelReach: 120,
  /** The head follows its aim this fast (a part of the way in each second). */
  bendRate: 5,
  /**
   * An enemy with at most these hit points (of its kind, without the toughness of the level) dies in the snap. A tougher
   * one loses this part of its hit points.
   */
  swallowHitPoints: 60,
  toughBite: 0.45,
  /** The burst of a special weapon of the size 1 reaches an open head at this distance, on top. */
  burstReach: 110,
  /** A pot stands this far out of the side edge: only its inner half shows. */
  potOut: 26,
  /**
   * In a flight, the traps come with the floor: the speed of the floor of the greenhouse (26) times the scale of the scene
   * (1.05). The next trap is `gap` behind the last one.
   */
  groundSpeed: 27.3,
  gap: 300,
  /**
   * The lanes of the traps in a flight, one after the other: the side (-1 left, 1 right), the length of the stalk as a part
   * of `reach`, and the slant of the stalk (radians, up is positive).
   */
  lanes: [
    { side: -1, long: 1, slant: 0.2 },
    { side: 1, long: 0.85, slant: -0.15 },
    { side: 1, long: 1.1, slant: 0.3 },
    { side: -1, long: 0.9, slant: -0.25 },
    { side: 1, long: 1, slant: 0.05 },
    { side: -1, long: 1.15, slant: 0.35 },
    { side: -1, long: 0.85, slant: -0.1 },
    { side: 1, long: 0.95, slant: 0.25 },
  ],
} as const;

/** A trap at a fixed place: the middle of its pot, and the turn of its stalk into the field (0 is to the right). */
export type FlytrapPlace = { x: number; y: number; turn: number };

/** The flytraps of a place. */
export type FlytrapPlan = {
  /** The fixed places of the traps, or null: in a flight, the traps come with the floor at the lanes (`FLYTRAP.lanes`). */
  places: readonly FlytrapPlace[] | null;
  size: FlytrapSize;
  /** Optional. In a flight, the number of the first lane: each form has its own order. */
  first?: number;
  /** Optional. In a flight, the next trap comes this far behind the last one (else `FLYTRAP.gap`). */
  gap?: number;
  /** Optional. The traps get hungry and bite by themselves ("Feeding Time"): the numbers are in `FEEDING`. */
  hungry?: boolean;
};

/** The flytraps of each form of the greenhouse with waves. The glass dome of the mantis has none. */
export const GREENHOUSE_FLYTRAPS: Record<Exclude<GreenhouseForm, "dome">, FlytrapPlan> = {
  potting: { places: null, size: "plain" },
  tomatoes: { places: null, size: "plain", first: 1 },
  orchids: { places: null, size: "plain", first: 2, gap: 320 },
  cacti: { places: null, size: "plain", first: 3 },
  palmhouse: { places: null, size: "plain", first: 4, gap: 280 },
  // The bog bench of the carnivorous plants: more traps than in the other houses.
  carnivores: { places: null, size: "plain", first: 5, gap: 250 },
};

/** The flytraps of a form, or undefined: other places, and the glass dome, have none. */
export function flytrapsOf(form: SceneForm | null | undefined): FlytrapPlan | undefined {
  if (form == null || !isOneOf(GREENHOUSE_FORMS, form) || form === "dome") return undefined;
  return GREENHOUSE_FLYTRAPS[form];
}

/**
 * A wave in this form of a place: the greenhouse gives it its flytraps, unless the wave brings its own ones. A boss fight
 * has none: its arena is free for the boss.
 */
export function withFlytraps<T extends { flytraps?: FlytrapPlan }>(
  wave: T,
  form: SceneForm | null | undefined,
  boss: boolean,
): T {
  const flytraps = flytrapsOf(form);
  if (wave.flytraps !== undefined || boss || flytraps === undefined) return wave;
  return { ...wave, flytraps };
}
