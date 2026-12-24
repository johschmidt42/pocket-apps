import type { AntGroup } from "./enemies.ts";
import { mostGuestGrains, type GuestWave } from "./guests.ts";
import { FIRST_ANTS } from "./waves.ts";

// The numbers of "The Echo" ("Das Echo"): the third hazard level of chapter 8 (2026-12-23). Seven flies over a black lake in
// the dark. Only near him is a little light. Each stone that hits a thing makes a ring of light: it runs outward and shows
// for a moment what is there. Rocks come with the way, and enemies sneak near. A crystal that a stone hits keeps the light
// for some seconds, and its own ring lights the crystals near it. Under the water, the blind olm hunts: its waves warn, and
// it eats what is on its way, also the enemies. It is fair: the eyes of an enemy and the glint of a wet rock show in time.
// See `sim/echo-lake.ts`. All lengths are in field units, all times in seconds.

const CRYSTAL = 42;

export type EchoRowThing = { what: "rock" | "crystal"; x: number; radius: number };
/** The things that come together at the second `at`. */
export type EchoRow = { at: number; things: readonly EchoRowThing[] };
/** The olm comes at the second `at` from this side, at the height of Seven or at its own `height`. */
export type EchoOlmPlan = { at: number; from: 1 | -1; height?: number };
export type EchoGroup = {
  rows: readonly EchoRow[];
  olms: readonly EchoOlmPlan[];
  crowds: readonly GuestWave[];
};

/** The rocks and the crystals of the way: the ONE place to change them. Between two rocks is always room for Seven. */
export const ECHO_ROWS: readonly EchoRow[] = [
  {
    at: 1.5,
    things: [
      { what: "crystal", x: -240, radius: CRYSTAL },
      { what: "crystal", x: 260, radius: CRYSTAL },
    ],
  },
  {
    at: 4.5,
    things: [
      { what: "rock", x: -520, radius: 80 },
      { what: "crystal", x: -60, radius: CRYSTAL },
      { what: "rock", x: 470, radius: 70 },
    ],
  },
  {
    at: 7.6,
    things: [
      { what: "rock", x: 60, radius: 85 },
      { what: "crystal", x: -420, radius: CRYSTAL },
      { what: "crystal", x: 560, radius: CRYSTAL },
    ],
  },
  {
    at: 10.7,
    things: [
      { what: "rock", x: -640, radius: 90 },
      { what: "rock", x: -260, radius: 60 },
      { what: "crystal", x: 180, radius: CRYSTAL },
      { what: "rock", x: 640, radius: 75 },
    ],
  },
  {
    at: 13.8,
    things: [
      { what: "crystal", x: -560, radius: CRYSTAL },
      { what: "rock", x: -120, radius: 75 },
      { what: "rock", x: 330, radius: 90 },
    ],
  },
  {
    at: 16.9,
    things: [
      { what: "crystal", x: -300, radius: CRYSTAL },
      { what: "crystal", x: -60, radius: CRYSTAL },
      { what: "crystal", x: 200, radius: CRYSTAL },
      { what: "rock", x: 600, radius: 85 },
    ],
  },
  {
    at: 20,
    things: [
      { what: "rock", x: -460, radius: 90 },
      { what: "rock", x: 120, radius: 70 },
      { what: "crystal", x: 520, radius: CRYSTAL },
    ],
  },
  {
    at: 23.1,
    things: [
      { what: "crystal", x: -640, radius: CRYSTAL },
      { what: "rock", x: -220, radius: 65 },
      { what: "crystal", x: 40, radius: CRYSTAL },
      { what: "rock", x: 420, radius: 80 },
    ],
  },
  {
    at: 26.2,
    things: [
      { what: "rock", x: -600, radius: 75 },
      { what: "crystal", x: -340, radius: CRYSTAL },
      { what: "rock", x: 20, radius: 95 },
      { what: "crystal", x: 380, radius: CRYSTAL },
      { what: "rock", x: 690, radius: 60 },
    ],
  },
  {
    at: 29.3,
    things: [
      { what: "crystal", x: -140, radius: CRYSTAL },
      { what: "rock", x: 240, radius: 75 },
      { what: "crystal", x: 640, radius: CRYSTAL },
    ],
  },
  {
    at: 32.4,
    things: [
      { what: "rock", x: -380, radius: 95 },
      { what: "crystal", x: 60, radius: CRYSTAL },
      { what: "rock", x: 520, radius: 85 },
    ],
  },
  {
    at: 35.5,
    things: [
      { what: "crystal", x: -620, radius: CRYSTAL },
      { what: "crystal", x: -380, radius: CRYSTAL },
      { what: "crystal", x: -130, radius: CRYSTAL },
      { what: "rock", x: 180, radius: 80 },
      { what: "rock", x: 660, radius: 70 },
    ],
  },
  {
    at: 38.6,
    things: [
      { what: "rock", x: -560, radius: 85 },
      { what: "rock", x: -60, radius: 80 },
      { what: "crystal", x: 330, radius: CRYSTAL },
    ],
  },
  {
    at: 41.7,
    things: [
      { what: "crystal", x: -420, radius: CRYSTAL },
      { what: "rock", x: -200, radius: 60 },
      { what: "crystal", x: 140, radius: CRYSTAL },
      { what: "rock", x: 440, radius: 90 },
    ],
  },
  {
    at: 44.8,
    things: [
      { what: "rock", x: -680, radius: 70 },
      { what: "crystal", x: -240, radius: CRYSTAL },
      { what: "rock", x: 60, radius: 75 },
      { what: "crystal", x: 580, radius: CRYSTAL },
    ],
  },
  {
    at: 47.9,
    things: [
      { what: "rock", x: -420, radius: 90 },
      { what: "crystal", x: -40, radius: CRYSTAL },
      { what: "crystal", x: 210, radius: CRYSTAL },
      { what: "crystal", x: 450, radius: CRYSTAL },
      { what: "rock", x: 700, radius: 65 },
    ],
  },
  {
    at: 51,
    things: [
      { what: "crystal", x: -600, radius: CRYSTAL },
      { what: "rock", x: -160, radius: 85 },
      { what: "rock", x: 300, radius: 80 },
    ],
  },
  {
    at: 54.1,
    things: [
      { what: "rock", x: -620, radius: 80 },
      { what: "crystal", x: -320, radius: CRYSTAL },
      { what: "rock", x: 20, radius: 70 },
      { what: "crystal", x: 360, radius: CRYSTAL },
      { what: "rock", x: 620, radius: 85 },
    ],
  },
  {
    at: 57.2,
    things: [
      { what: "crystal", x: -120, radius: CRYSTAL },
      { what: "crystal", x: 130, radius: CRYSTAL },
      { what: "rock", x: 420, radius: 75 },
      { what: "rock", x: -440, radius: 75 },
    ],
  },
];

export const ECHO_OLMS: readonly EchoOlmPlan[] = [
  { at: 15, from: -1 },
  // This one hunts the enemies: the player sees how it eats them.
  { at: 21, from: 1, height: 250 },
  { at: 28, from: 1 },
  { at: 40, from: -1 },
  { at: 46, from: 1, height: 230 },
  { at: 51, from: 1 },
  { at: 58, from: -1 },
];

const crowd = (columns: number, rows: number, more: Partial<AntGroup>): AntGroup => ({
  ...FIRST_ANTS,
  ...{ columns, rows, spacingX: 130, spacingY: 78, swayDistance: 160 },
  ...more,
});

/** The enemies that sneak near in the dark. */
export const ECHO_CROWDS: readonly GuestWave[] = [
  { at: 6, wave: { ants: crowd(6, 2, { entry: "sides" }) }, grains: 3 },
  { at: 14, wave: { hoverflies: crowd(7, 2, { entry: "fountain" }) }, grains: 3 },
  { at: 23, wave: { fungusgnats: { count: 10, top: 330 } }, grains: 3 },
  { at: 32, wave: { ants: crowd(8, 3, { entry: "snake", formation: "wedge" }) }, grains: 4 },
  { at: 42, wave: { fireants: crowd(7, 2, { entry: "rain" }) }, grains: 3 },
  { at: 50, wave: { hoverflies: crowd(8, 3, { entry: "sides" }) }, grains: 4 },
];

export const ECHO_LAKE = {
  /** The clock runs this many times faster while nothing is in the field. */
  emptyClock: 4,
  /** The way comes toward Seven with this speed. */
  speed: 98,
  /** It gets dark in this time at the start, and light again at the end. */
  dusk: 2.6,
  dawn: 1.4,

  /** A ring of light: it runs with `speed` to its reach, and what it passed stays visible for `after` seconds. */
  ring: { speed: 1050, stone: 380, crystal: 640, after: 0.9, most: 9, apart: 130, soon: 0.16 },
  /** The ring of a crystal lights the crystals that are this near. A crystal keeps the light for `seconds`. */
  crystal: { chain: 330, seconds: 6, light: 300 },
  /** The light around Seven. */
  halo: 275,
  /** The eyes of an enemy and the glint of a rock show when Seven is this near. */
  eyes: 460,
  glint: 430,
  /** A rock hurts Seven in this part of its radius. */
  solid: 0.84,

  /** The olm: the water ripples along its line for `warn` seconds, then it swims through. */
  olm: { warn: 1.8, speed: 980, long: 430, wide: 56, damage: 5000 },

  goal: 22,
  pollen: { crystal: 2, goal: 10, end: 8 },
  end: { seconds: 3.8, pay: 1.2 },
  hintSeconds: 6.5,
  noteSeconds: 3.5,
} as const;

/** All pollen of the level: two times the share of each guest, the crystals, the goal and the end. */
export const ECHO_POLLEN =
  mostGuestGrains(ECHO_CROWDS) +
  ECHO_ROWS.flatMap(({ things }) => things).filter(({ what }) => what === "crystal").length *
    ECHO_LAKE.pollen.crystal +
  ECHO_LAKE.pollen.goal +
  ECHO_LAKE.pollen.end;
