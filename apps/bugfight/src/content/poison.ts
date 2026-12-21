import type { EnemyKindName } from "./enemies.ts";
import { mostGuestGrains, type GuestWave } from "./guests.ts";
import { WAVES } from "./waves.ts";

// The numbers of "Pest Control" ("Schädlingsbekämpfung"): the first hazard level of chapter 6, in the tomato house
// (2026-12-21, an idea of the user from the first plan: "The gardener sprays poison: clouds to dodge"). The hand of the
// gardener holds a sprayer with a brass nozzle. The nozzle slides along a rail at the top or at a side edge of the field,
// warns, and sprays clouds of poison into the field. The clouds drift slowly and fade. A cloud hurts Seven, and it kills
// the pests in it. Seven leads the pests into the clouds: a pest that the poison kills gives two times its pollen. See
// `sim/poison.ts`. All lengths are in field units, all times in seconds.

/**
 * The kinds that the poison kills: the pests of the tomato house. Only these kinds come as guests in the level. The new
 * pests of chapter 6 (the whiteflies and the fungus gnats) go into this list when they are built.
 */
export const POISON_PESTS = [
  "aphid",
  "fruitfly",
  "mosquito",
  "housefly",
] as const satisfies readonly EnemyKindName[];

/** The rail of a nozzle: along the top edge (it sprays down), or along the left or the right edge (it sprays across). */
export type Rail = "top" | "left" | "right";

/**
 * How a nozzle sprays:
 * - "puff": one cloud, straight out.
 * - "fan": three clouds in a fan.
 * - "wide": five clouds in a wide fan.
 * - "burst": three clouds straight out, one after the other: a long line.
 * - "sweep": the nozzle moves along its rail to `to` while it sprays: a curtain of clouds.
 */
export type SprayPattern = "puff" | "fan" | "wide" | "burst" | "sweep";

/**
 * One spray of a nozzle. At `at`, the warning starts at `place` on `rail` (the x on the top rail, the y on a side rail).
 * `hand`: the first or the second sprayer (the second one comes only in the finale).
 */
export type Puff = {
  at: number;
  hand: 0 | 1;
  rail: Rail;
  place: number;
  pattern: SprayPattern;
  /** Only for "sweep": the place where the sweep ends. */
  to?: number;
};

export type PoisonGroup = { puffs: readonly Puff[]; guests: readonly GuestWave[] };

/** A spray of the first or the second sprayer. */
const spray = (
  hand: 0 | 1,
  at: number,
  rail: Rail,
  place: number,
  pattern: SprayPattern,
  to?: number,
): Puff =>
  to === undefined ? { at, hand, rail, place, pattern } : { at, hand, rail, place, pattern, to };

const first = (at: number, rail: Rail, place: number, pattern: SprayPattern, to?: number) =>
  spray(0, at, rail, place, pattern, to);
const second = (at: number, rail: Rail, place: number, pattern: SprayPattern, to?: number) =>
  spray(1, at, rail, place, pattern, to);

/** A row of aphids at this height. */
const aphids = (count: number, top: number) => ({ aphids: { count, top, width: 0.8 } });

export const POISON = {
  /**
   * Five parts, each denser than the one before: the lesson with single puffs onto a row of aphids; the fans and the
   * bursts from the sides against the mosquitoes; the curtains against the fruit flies; long curtains from all rails;
   * and the finale with two sprayers. Most sprays go low through the field: there the pests attack Seven.
   */
  puffs: [
    first(2, "top", -320, "puff"),
    first(4.6, "top", 320, "puff"),
    first(7.2, "left", -200, "fan"),
    first(9.6, "right", -120, "fan"),
    first(12.2, "left", -300, "burst"),
    first(14.6, "right", -60, "fan"),
    first(17, "top", -300, "fan"),
    first(19.4, "left", 20, "wide"),
    first(21.8, "right", -280, "burst"),
    first(24.2, "top", 300, "sweep", -300),
    first(27.4, "right", -200, "wide"),
    first(29.8, "left", -340, "sweep", 0),
    first(32.4, "top", 450, "fan"),
    first(34.8, "right", 0, "sweep", -340),
    first(37.2, "left", -150, "wide"),
    first(39.6, "top", -400, "burst"),
    first(42.2, "left", 40, "sweep", -320),
    first(44.6, "right", -260, "fan"),
    first(46.8, "top", 0, "wide"),
    first(49, "right", 60, "sweep", -320),
    first(51.4, "left", -220, "wide"),
    first(53.4, "top", -600, "sweep", 600),
    // The finale: the gardener takes a second sprayer.
    first(55.6, "left", -120, "wide"),
    second(56.8, "right", -240, "fan"),
    first(58.2, "left", -320, "burst"),
    second(59.4, "right", 20, "wide"),
    first(60.8, "top", -350, "fan"),
    second(62, "top", 350, "fan"),
    first(63.2, "left", 0, "sweep", -320),
    second(64.4, "right", -320, "sweep", 0),
    first(65.8, "left", -200, "wide"),
    second(67, "right", -150, "wide"),
  ] satisfies Puff[],
  /** The pests come in small waves, each with its share of the pollen. */
  guests: [
    { at: 0.4, wave: aphids(10, 130), grains: 5 },
    { at: 10.5, wave: { mosquitoes: { squads: 3, top: 300 } }, grains: 6 },
    { at: 25.5, wave: { fruitflies: { count: 36, top: 190 } }, grains: 6 },
    { at: 33.5, wave: aphids(8, 150), grains: 3 },
    { at: 41.5, wave: WAVES.houseflies, grains: 5 },
    { at: 47.5, wave: { mosquitoes: { squads: 4, top: 300 } }, grains: 6 },
    { at: 54.5, wave: { fruitflies: { count: 30, top: 190 } }, grains: 5 },
    { at: 60, wave: aphids(12, 140), grains: 4 },
    { at: 62, wave: { mosquitoes: { squads: 3, top: 320 } }, grains: 5 },
  ] satisfies GuestWave[],

  /** The nozzle shakes and drips for this time before it sprays. A pale mark on the floor shows the way of each cloud. */
  warn: 0.9,
  /** The nozzle slides along its rail at this speed. To change its rail, it goes out of the field and comes back in. */
  rail: { speed: 950, outSeconds: 0.35 },
  /** A sweep lasts this time, with a cloud each `gap`. A burst has its clouds `gap` apart. */
  sweep: { seconds: 1.2, gap: 0.2 },
  burstGap: 0.32,
  /** The angles of the clouds of a fan and of a wide fan, in radians from straight out. */
  fan: [-0.45, 0, 0.45],
  wide: [-0.8, -0.4, 0, 0.4, 0.8],
  cloud: {
    /** The speed of a new cloud out of the nozzle, for each pattern. The air of the greenhouse slows it. */
    speed: { puff: 560, fan: 500, wide: 450, burst: 600, sweep: 380 },
    drag: 1.5,
    /** Then it drifts slowly in the air of the greenhouse. */
    drift: { x: 6, y: -15 },
    /** Its radius at the start and at the end: it spreads. */
    radius: { start: 34, end: 108, seconds: 1.4 },
    /** It lives this long. It thickens at its start, and it fades in its last seconds. */
    life: 6.6,
    thicken: 0.25,
    fade: 2.2,
    /** It hurts Seven while it is thicker than this, in this part of its radius. */
    harm: 0.35,
    harmPart: 0.7,
    /**
     * It kills a pest while it is thicker than this, in this part of its radius, and only when it is slower than
     * `settled`: the jet out of the nozzle blows past the pests, and the mist kills them.
     */
    kill: 0.2,
    killPart: 0.9,
    settled: 160,
  },
  /** At the end, all clouds fade in this time. The last picture lasts this long. */
  clear: 1.4,
  endSeconds: 2.4,
  /** The grains when the last pest is gone. */
  pollen: { end: 10 },
  /** The hints: at the start, and when the second sprayer comes. */
  hintSeconds: 6,
  secondHint: 4,
};

/** All pollen of the level: two times the share of each guest (a pest that the poison kills), and the end. */
export const POISON_POLLEN = mostGuestGrains(POISON.guests) + POISON.pollen.end;
