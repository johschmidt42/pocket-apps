import { mostGuestGrains, type GuestWave } from "./guests.ts";
import type { AntGroup } from "./enemies.ts";
import { FIRST_ANTS } from "./waves.ts";

// The numbers of "The Dripstone Organ" ("Die Tropfsteinorgel"): the first hazard level of chapter 8 (2026-12-23). Hollow
// dripstones lie side by side on the floor of the cave, as the pipes of an organ. Their round mouths point up the field. A
// stone of Seven that hits the mouth of a full pipe makes it sound: a column of air blows out of it and sweeps the enemies
// and their shots away. The pipe needs some seconds to fill again. Drops of water from the roof play a pipe for free, or they
// fill it. Three neighbors one after the other are a chord: a big wave of sound rolls over the whole field, and a crystal at
// the edge starts to shine. Thin dripstones fall from the roof: one that falls into a pipe is a plug, and Seven shoots it out
// of the pipe again. See `sim/organ.ts`. All lengths are in field units, all times in seconds.

/** A pipe: the middle of its mouth, and the radius of the mouth. The longest pipe has the lowest tone. */
export type OrganPipe = { x: number; y: number; radius: number };

/** A drop of water that falls onto the pipe with this number, at the second `at`. */
export type OrganDrop = { at: number; pipe: number };

/** A thin dripstone that falls at the second `at`: onto the place of Seven, or into the pipe with this number. */
export type OrganSpike = { at: number; onto: "seven" | number };

/** The level in a wave: its crowds, its drops of water, its falling dripstones, and the number of its chords. */
export type OrganGroup = {
  crowds: readonly GuestWave[];
  drops: readonly OrganDrop[];
  spikes: readonly OrganSpike[];
};

/** The pipes from the left to the right. They get shorter and thinner, and their tones climb a scale of five tones. */
export const ORGAN_PIPES: readonly OrganPipe[] = [
  { x: -636, y: -128, radius: 62 },
  { x: -420, y: -150, radius: 57 },
  { x: -210, y: -168, radius: 53 },
  { x: 0, y: -184, radius: 49 },
  { x: 208, y: -200, radius: 46 },
  { x: 412, y: -212, radius: 43 },
  { x: 612, y: -224, radius: 40 },
];

/** The crystals at the two edges, in the order in which they start to shine: left and right by turns, from the bottom up. */
export const ORGAN_CRYSTALS = [
  { x: -742, y: -20 },
  { x: 742, y: -88 },
  { x: -756, y: 66 },
  { x: 752, y: 0 },
  { x: -740, y: 148 },
  { x: 738, y: 86 },
  { x: -756, y: 232 },
  { x: 754, y: 172 },
  { x: -736, y: 316 },
  { x: 738, y: 258 },
  { x: -744, y: 398 },
  { x: 748, y: 344 },
] as const;

/** A crowd in columns: its members fly over the pipes, one column over each mouth. */
const choir = (rows: number, more: Partial<AntGroup> = {}): AntGroup => ({
  ...FIRST_ANTS,
  columns: 7,
  rows,
  spacingX: 206,
  spacingY: 78,
  swayDistance: 60,
  ...more,
});

/** A close block over some pipes: it moves from pipe to pipe. */
const flock = (columns: number, rows: number, more: Partial<AntGroup> = {}): AntGroup => ({
  ...FIRST_ANTS,
  columns,
  rows,
  spacingX: 104,
  spacingY: 76,
  swayDistance: 260,
  ...more,
});

/** The crowds of the level: the ONE place to change its enemies. A crowd waits while an enemy of its kinds still lives. */
export const ORGAN_CROWDS: GuestWave[] = [
  { at: 1, wave: { ants: choir(4, { entry: "cascade" }) }, grains: 4 },
  { at: 9, wave: { hoverflies: choir(3, { entry: "sides", motion: "dive" }) }, grains: 4 },
  { at: 16, wave: { fungusgnats: { count: 22, top: 340 } }, grains: 4 },
  {
    at: 23,
    wave: { ants: flock(9, 4, { entry: "spiral", motion: "orbit", formation: "ring" }) },
    grains: 4,
  },
  { at: 30, wave: { kamikazes: choir(2, { entry: "swoop" }) }, grains: 3 },
  { at: 34, wave: { mosquitoes: { squads: 3, top: 330 } }, grains: 3 },
  { at: 40, wave: { fireants: choir(4, { entry: "pincer", motion: "split" }) }, grains: 5 },
  { at: 47, wave: { hoverflies: flock(9, 3, { entry: "carousel", motion: "sweep" }) }, grains: 4 },
  { at: 54, wave: { fungusgnats: { count: 26, top: 340 } }, grains: 4 },
  // The full house: the largest crowds, while the last crystals still wait.
  { at: 61, wave: { ants: choir(5, { entry: "fountain", motion: "dive" }) }, grains: 5 },
  { at: 63, wave: { kamikazes: choir(2, { entry: "helix" }) }, grains: 3 },
];

export const ORGAN = {
  /** The clock of the level runs this many times faster while the field is empty. */
  emptyClock: 3.5,
  pipes: ORGAN_PIPES,
  /** A pipe is full again after this time. At the start, the pipes fill one after the other, from the left. */
  fillSeconds: 5.6,
  startSeconds: { first: 0.4, each: 0.22 },
  /** A stone this much farther out than the edge of a mouth still hits it. */
  rim: 8,

  /** The air of a pipe: it is this much wider than the mouth, its front rises with `speed`, and it lasts for `seconds`. */
  blow: { wider: 26, speed: 2300, seconds: 0.62, damage: 190 },
  /** The pipe shoots a plug out: the air is harder and the plug kills all in its way. */
  cannon: 700,
  /**
   * A chord: three neighbors sound one after the other, and between two tones are at most `gap` seconds. The wave starts
   * behind the pipes and rolls up the field in `seconds`. It takes all shots with it.
   */
  chord: { gap: 1.5, seconds: 1.15, from: -260, to: 520, deep: 90, damage: 120, rest: 1.2 },
  crystals: ORGAN_CRYSTALS,

  /** A drop of water: it falls for `fall` seconds, and a ring shows where. In a pipe that is not full yet, it fills it. */
  drop: { fall: 1.5 },
  drops: [
    ...[5, 1, 3, 6, 0, 4, 2, 5, 3, 1, 6, 4, 0, 2].map((pipe, index) => ({
      at: 4.5 + index * 4.7,
      pipe,
    })),
  ] satisfies OrganDrop[],

  /** A thin dripstone: its shade grows for `warn` seconds, then it lands and breaks. It hurts in `radius`. */
  spike: { warn: 1.35, radius: 58, plug: 110 },
  spikes: [
    { at: 12, onto: "seven" },
    { at: 19, onto: 3 },
    { at: 26, onto: "seven" },
    { at: 27.2, onto: "seven" },
    { at: 33, onto: 1 },
    { at: 37, onto: "seven" },
    { at: 43, onto: 5 },
    { at: 44, onto: 2 },
    { at: 49, onto: "seven" },
    { at: 50, onto: "seven" },
    { at: 51, onto: "seven" },
    { at: 57, onto: 4 },
    { at: 59, onto: 0 },
    { at: 65, onto: "seven" },
    { at: 66.2, onto: "seven" },
  ] satisfies OrganSpike[],

  crowds: ORGAN_CROWDS,
  /** A guest that dies this soon after the air hit it is a kill of the organ: two times its pollen. */
  sweepKill: 1.6,
  pollen: { crystal: 2, full: 8, end: 6 },
  /** The last piece: the pipes play up the scale, one each `step` seconds, and then all together. */
  finale: { step: 0.17, all: 1.5, seconds: 3.9 },
  hintSeconds: 7,
  noteSeconds: 3.5,
} as const;

/** All pollen of the level: two times the share of each guest, the crystals, the full light and the end. */
export const ORGAN_POLLEN =
  mostGuestGrains(ORGAN.crowds) +
  ORGAN.crystals.length * ORGAN.pollen.crystal +
  ORGAN.pollen.full +
  ORGAN.pollen.end;
