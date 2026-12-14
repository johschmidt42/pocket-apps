// How long the built-in workouts take most people, for the workouts without a time cap and
// without a fixed length. See "The usual duration of a workout" in docs/decisions.md.
import type { Workout } from "./workouts.ts";

/** How long a workout takes most people, in whole minutes. */
export type Duration = {
  from: number;
  to: number;
  /**
   * A time cap as a suggestion: these workouts have no official one. `null`: the workout ends
   * by itself, or the user rests as needed.
   */
  cap: number | null;
};

/** `[from, to, cap]` in minutes. */
type Row = readonly [from: number, to: number, cap: number | null];

/**
 * From the times that users posted on crossfit.com (the middle half of them), or from the
 * guidance on crossfit.com ("murph", "eva-strong"). "hope" has a fixed length.
 */
const POSTED: Readonly<Record<string, Row>> = {
  angie: [19, 25, 30],
  diane: [6, 10, 15],
  elizabeth: [6, 11, 18],
  fran: [5, 10, 12],
  grace: [4, 6, 8],
  helen: [11, 15, 15],
  isabel: [3, 6, 10],
  jackie: [8, 12, 15],
  karen: [8, 10, 12],
  linda: [20, 35, 50],
  nancy: [14, 20, 25],
  annie: [8, 14, 18],
  eva: [40, 50, 55],
  kelly: [25, 35, 40],
  amanda: [7, 12, 18],
  hope: [17, 17, null],
  grettel: [6, 10, 12],
  ingrid: [6, 10, 12],
  murph: [36, 46, 80],
  abbate: [25, 35, 40],
  "eva-strong": [25, 25, 30],
};

/**
 * From przilla.app: its middle levels (3 to 6 of 9) and its time cap. "martin" and "paul" have the
 * names "martin-bell" and "paul-sciullo" there. "pat" is the same workout as "wes".
 */
const PRZILLA: Readonly<Record<string, Row>> = {
  barbara: [35, 40, 50],
  gwen: [12, 20, null],
  marguerita: [20, 30, 35],
  candy: [20, 30, 40],
  maggie: [45, 55, 60],
  ellen: [12, 16, 20],
  andi: [20, 30, 40],
  dt: [8, 12, 15],
  jt: [8, 15, 20],
  michael: [20, 25, 40],
  randy: [5, 8, 10],
  badger: [35, 50, 60],
  josh: [7, 13, 20],
  jason: [25, 30, 40],
  daniel: [16, 25, 35],
  holbrook: [20, 30, 35],
  chad: [55, 70, 90],
  griff: [13, 21, 25],
  ryan: [15, 21, 25],
  whitten: [40, 55, 70],
  glen: [40, 55, 70],
  bull: [50, 65, 75],
  luce: [45, 60, 80],
  "the-seven": [35, 50, 65],
  "mr-joshua": [25, 35, 45],
  jerry: [20, 30, 40],
  nutts: [25, 35, 45],
  bradley: [25, 35, 45],
  coe: [12, 18, 25],
  hammer: [20, 30, 35],
  "tommy-v": [18, 25, 35],
  "lumberjack-20": [40, 70, 90],
  bradshaw: [20, 25, 35],
  adambrown: [20, 35, 45],
  adrian: [16, 22, 30],
  alec: [30, 45, 60],
  alexander: [30, 35, 40],
  andy: [35, 50, 60],
  arnie: [35, 55, 70],
  bell: [9, 14, 18],
  bert: [50, 60, 70],
  "big-sexy": [20, 25, 30],
  blake: [20, 30, 35],
  bowen: [25, 30, 35],
  brehm: [15, 25, 30],
  brenton: [14, 18, 25],
  brian: [16, 25, 30],
  bruck: [35, 40, 50],
  bulger: [35, 40, 50],
  cameron: [30, 40, 45],
  capoot: [40, 55, 65],
  carse: [25, 35, 45],
  "city-100": [20, 40, 55],
  clovis: [105, 140, 165],
  coffey: [25, 30, 35],
  coffland: [25, 30, 40],
  collin: [35, 40, 50],
  crain: [35, 50, 60],
  "dae-han": [20, 25, 35],
  "daniel-ray": [40, 60, 90],
  desforges: [30, 40, 45],
  dobogai: [18, 25, 30],
  donny: [11, 14, 18],
  dork: [19, 25, 30],
  dragon: [65, 80, 100],
  drew: [40, 60, 90],
  dvb: [35, 45, 55],
  emily: [45, 60, 70],
  erin: [20, 25, 35],
  estrada: [30, 45, 65],
  forrest: [35, 45, 50],
  fournier: [16, 22, 25],
  gage: [35, 50, 70],
  gallant: [40, 50, 60],
  garrett: [30, 35, 40],
  gator: [20, 25, 30],
  gavin: [50, 70, 100],
  gaza: [65, 85, 100],
  goose: [30, 40, 45],
  gunny: [60, 110, 150],
  hall: [20, 30, 35],
  hamilton: [40, 50, 60],
  hansen: [30, 40, 50],
  helton: [35, 45, 55],
  hidalgo: [50, 70, 90],
  hildy: [30, 40, 55],
  holleyman: [35, 50, 60],
  hollywood: [35, 45, 55],
  hoover: [35, 55, 75],
  horton: [45, 55, 60],
  "hotshots-19": [50, 55, 60],
  jj: [20, 25, 30],
  "jag-28": [25, 35, 40],
  jared: [50, 65, 75],
  "jonathon-farmer": [25, 40, 50],
  jorge: [20, 30, 40],
  "josh-o": [35, 50, 65],
  josie: [30, 40, 55],
  k27: [35, 65, 105],
  "kelly-brown": [18, 25, 30],
  kerrie: [40, 50, 55],
  klepto: [25, 30, 30],
  kutschbach: [20, 25, 30],
  lee: [25, 30, 35],
  leehan: [13, 16, 20],
  locke: [20, 35, 50],
  loredo: [25, 35, 45],
  lorenzo: [25, 35, 45],
  luke: [25, 40, 50],
  maloney: [25, 35, 40],
  manion: [35, 50, 60],
  marco: [10, 16, 20],
  martin: [30, 35, 45],
  "matt-16": [25, 35, 40],
  maupin: [45, 70, 90],
  "maxim-56": [40, 55, 75],
  maxton: [65, 80, 90],
  mccartney: [40, 50, 60],
  mccluskey: [50, 55, 60],
  meadows: [20, 25, 30],
  monti: [55, 80, 90],
  moon: [13, 20, 30],
  morrison: [25, 40, 45],
  muller: [30, 40, 55],
  ned: [45, 60, 70],
  nick: [25, 35, 40],
  nickman: [40, 50, 60],
  northrup: [15, 19, 20],
  nunez: [30, 55, 80],
  omar: [13, 19, 25],
  "operation-red-wings": [30, 45, 60],
  owen: [30, 40, 55],
  ozzy: [60, 75, 90],
  "partner-weston": [45, 50, 60],
  pat: [35, 50, 70],
  paul: [15, 30, 55],
  "paul-pena": [35, 40, 45],
  pheezy: [20, 25, 25],
  pike: [30, 35, 40],
  pikey: [35, 40, 45],
  pk: [30, 40, 45],
  ralph: [25, 35, 45],
  restrepo: [35, 55, 80],
  rich: [15, 20, 25],
  riley: [55, 80, 100],
  rj: [50, 65, 80],
  roney: [25, 30, 35],
  "ryan-comas": [45, 60, 80],
  "ryan-so": [30, 45, 60],
  santiago: [40, 55, 70],
  schmalls: [35, 50, 60],
  severin: [50, 70, 90],
  sham: [13, 16, 20],
  shawn: [60, 90, 120],
  ship: [30, 40, 45],
  small: [60, 90, 120],
  smykowski: [45, 60, 70],
  spehar: [140, 200, 240],
  strange: [55, 70, 90],
  "swift-1-1": [35, 55, 80],
  t: [20, 25, 30],
  tup: [16, 25, 30],
  terry: [45, 60, 80],
  "the-don": [55, 70, 90],
  "the-lyon": [25, 35, 40],
  "timothy-helton": [75, 120, 165],
  tommyg3x: [18, 30, 40],
  tpt9000: [35, 45, 50],
  tully: [30, 40, 45],
  tumilson: [25, 35, 45],
  wade: [40, 50, 55],
  "war-frank": [35, 50, 60],
  wes: [35, 50, 70],
  white: [25, 35, 40],
  whitt: [25, 30, 40],
  willy: [40, 50, 70],
  wyk: [40, 50, 60],
  yeti: [20, 30, 40],
  zembiec: [25, 40, 50],
  "open-13-5": [4, 8, null],
  "open-14-2": [6, 12, null],
  "open-15-2": [6, 12, null],
  "open-15-5": [13, 19, 25],
};

/**
 * From musclefitprogram.com: its level "Intermediate", and the end of its level "Beginner" as the
 * time cap. Only where the times of przilla.app do not fit the amount of work.
 */
const MUSCLEFIT: Readonly<Record<string, Row>> = {
  lynne: [20, 40, null],
  "barbara-ann": [40, 50, 60],
  lyla: [20, 30, 40],
  lane: [20, 40, null],
  wittman: [20, 30, 40],
  wood: [25, 35, 45],
  del: [25, 35, 50],
  hammy: [65, 85, 90],
  joshie: [30, 35, 50],
  justin: [15, 21, 30],
  kevin: [25, 35, 50],
  larry: [17, 25, 30],
  liam: [30, 40, 55],
  miron: [30, 40, 55],
  "oda-7313": [20, 25, 40],
  rene: [35, 45, 60],
  roy: [25, 35, 50],
  sean: [20, 30, 40],
  servais: [80, 100, 100],
  stephen: [25, 30, 45],
  tj: [18, 25, 35],
  tama: [30, 40, 55],
  taylor: [15, 21, 30],
  thompson: [30, 40, 55],
  tyler: [18, 25, 40],
  walsh: [25, 35, 50],
  weaver: [20, 30, 40],
  weston: [30, 35, 50],
  wilmot: [18, 25, 35],
  woehlke: [30, 40, 55],
  zeus: [30, 40, 55],
  "open-14-5": [16, 25, 35],
  "open-16-5": [16, 25, 35],
};

const DURATIONS: ReadonlyMap<string, Row> = new Map(
  Object.entries({ ...POSTED, ...PRZILLA, ...MUSCLEFIT }),
);

/**
 * The usual duration of a built-in workout without a fixed length. `null` for a workout with a
 * time cap or a fixed length, for an own workout, and for "feeks": no source has a credible time.
 */
export function durationOf(workout: Workout): Duration | null {
  if (workout.category === "own") return null;
  const row = DURATIONS.get(workout.id);
  if (row === undefined) return null;
  const [from, to, cap] = row;
  return { from, to, cap };
}

/** "ca. 5–10 min", or "ca. 17 min" if the duration is always the same. */
export function formatRange({ from, to }: Pick<Duration, "from" | "to">): string {
  const minutes = from === to ? String(from) : `${String(from)}–${String(to)}`;
  return `ca. ${minutes} min`;
}
