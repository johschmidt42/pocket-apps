import type { LevelId } from "../content/campaign.ts";
import type { FrameLimit } from "../content/frame-limits.ts";
import type { ResolutionChoice } from "../content/graphics.ts";

/**
 * The self-test of the picture (the benchmark in the settings, or `?selftest`): how fast is each part of the game on this
 * device? The bot plays some seconds of levels from all chapters: waves, hazards and bosses, each in its own place. At the
 * end, the game shows a table. Up to 87.10, it played one fight in the garden and left out parts of the picture. That
 * showed that the number of the pixels is the limit of the iPad (`PERFORMANCE.md`). But one fight does not stand for the
 * game (the user, 2026-12-19).
 */
export type Fight = {
  level: LevelId;
  /** The bot plays so many seconds of the level first, without a picture: then the field is full. */
  seconds: number;
};

/**
 * The fights in their order. Most of them take the most time of the graphics chip in their chapter (measured for all
 * levels on a Mac, 2026-12-19: `PERFORMANCE.md`).
 */
export const FIGHTS: readonly Fight[] = [
  { level: "before-storm", seconds: 3 },
  { level: "toolbox", seconds: 33 },
  { level: "crumbling-roof", seconds: 3 },
  { level: "flood", seconds: 54 },
  { level: "queen", seconds: 30 },
  { level: "forest-edge", seconds: 3 },
  { level: "giant-centipede", seconds: 24 },
  { level: "paper-nest", seconds: 3 },
  { level: "wasp-queen", seconds: 33 },
  { level: "thunderstorm", seconds: 30 },
  { level: "giant-mosquito", seconds: 33 },
  { level: "boiler-room", seconds: 8 },
  { level: "candlelight", seconds: 26 },
  { level: "roach-king", seconds: 42 },
  // Chapter 6 (not measured yet): the columns of the fungus gnats, and the end boss.
  { level: "seed-trays", seconds: 3 },
  { level: "praying-mantis", seconds: 40 },
  // Chapter 7 (not measured yet): a river of locusts, the large machine, and the end boss.
  { level: "morning-dew", seconds: 3 },
  { level: "the-harvester", seconds: 45 },
  { level: "green-knight", seconds: 40 },
  // Chapters 8 and 9 (not measured yet): the largest boss of each, and a level with many small figures.
  { level: "great-weaver", seconds: 40 },
  { level: "ivy-wall", seconds: 3 },
  { level: "thorn-king", seconds: 40 },
];

/** The levels of all fights, in their order. */
export const ALL_FIGHTS: readonly LevelId[] = FIGHTS.map(({ level }) => level);

/**
 * The fights of a test: the chosen ones, in the order of `FIGHTS`. With all of them, the first one comes again at the end:
 * it shows if the device got slower (heat).
 */
function fightsOf(levels: readonly LevelId[]): readonly Fight[] {
  const chosen = FIGHTS.filter(({ level }) => levels.includes(level));
  return chosen.length < FIGHTS.length ? chosen : [...chosen, ...chosen.slice(0, 1)];
}

/**
 * The settings of the player that the test uses: it shows how fast the game is for them. Up to 88.0, each fight played
 * with 100 % and with 90 % of the pixels. The user then wanted to test the resolution "Auto" (2026-12-19).
 */
export type SelfTestSettings = { limit: FrameLimit; resolution: ResolutionChoice; glow: boolean };

/** About how long a test of these fights takes, in seconds. A fight also needs a moment to play up to its start. */
export function secondsOfTest(levels: readonly LevelId[], resolution: ResolutionChoice): number {
  return fightsOf(levels).length * ((SETTLE_MS[resolution] + MEASURED_MS) / 1000 + 0.3);
}

/** The seed of the fights: they are the same on each device and in each version that does not change their levels. */
export const TEST_SEED = 7;
/**
 * The first part of a fight does not count: the place paints itself, the picture changes its size, and the caches fill.
 * "Auto" also needs time to find its pixels: about two seconds for each step (`render/resolution.ts`).
 */
const SETTLE_MS: Record<ResolutionChoice, number> = { auto: 6000, full: 1200, half: 1200 };
/** The time of a fight that counts. */
const MEASURED_MS = 4000;
/** A gap that is so many times as long as the normal one means that a frame of the screen had no new picture. */
const LATE_GAP = 1.5;
/** The gap between two pictures at 60 pictures per second, in milliseconds. */
const GAP_AT_60 = 1000 / 60;

/**
 * The normal gap between two pictures. Without a limit, the screen sets it (8.3 ms at 120 Hz). The browser does not tell
 * the rate of the screen: the short gaps of the step show it. On a device that never reaches the rate of its screen,
 * they show the rate that it reaches: then only the pictures per second tell how slow it is.
 */
function normalGap(gaps: readonly number[], limit: FrameLimit): number {
  if (limit === "60") return GAP_AT_60;
  const short = gaps.toSorted((one, other) => one - other)[Math.floor(gaps.length / 10)];
  return Math.min(short ?? GAP_AT_60, GAP_AT_60);
}

/** A line of the table: what the self-test measured in one fight. */
export type SelfTestLine = {
  level: LevelId;
  /** The part of the pixels in each direction that the picture had at the end. */
  pixels: number;
  picturesPerSecond: number;
  /** The gaps between two pictures that were too long, and the longest one in milliseconds. */
  late: number;
  longest: number;
  /** The time of the JavaScript of a picture in milliseconds: the mean and the longest one. */
  work: number;
  mostWork: number;
};

/** What the user interface shows of the self-test. `step` is null when it is done. */
export type SelfTestInfo = {
  step: Fight | null;
  /** The number of the running fight, from 1, and the number of all fights. */
  number: number;
  fights: number;
  settings: SelfTestSettings;
  /** The fights that are done. */
  lines: readonly SelfTestLine[];
};

export type SelfTest = {
  info: () => SelfTestInfo;
  /** Notes a picture: the time of its frame and of its JavaScript. Returns true when the fight has enough pictures. */
  picture: (now: number, work: number) => boolean;
  /** Ends the fight: writes its line and goes to the next one. `pixels` is the part that the picture draws now. */
  end: (pixels: number) => void;
};

export function createSelfTest(
  settings: SelfTestSettings,
  levels: readonly LevelId[] = ALL_FIGHTS,
): SelfTest {
  const fights = fightsOf(levels);
  const lines: SelfTestLine[] = [];
  const settle = SETTLE_MS[settings.resolution];
  let start: number | null = null;
  let last: number | null = null;
  let gaps: number[] = [];
  let works: number[] = [];
  /** With a longer time to settle, the fight starts earlier: the time that counts stays about the same one. */
  const stepNow = (): Fight | null => {
    const fight = fights[lines.length];
    if (fight === undefined) return null;
    return { ...fight, seconds: Math.max(fight.seconds - (settle - SETTLE_MS.full) / 1000, 0) };
  };
  return {
    info: () => ({
      step: stepNow(),
      number: Math.min(lines.length + 1, fights.length),
      fights: fights.length,
      settings,
      lines: [...lines],
    }),
    picture(now, work) {
      start ??= now;
      if (now - start < settle) return false;
      if (last !== null) {
        gaps.push(now - last);
        works.push(work);
      }
      last = now;
      return now - start >= settle + MEASURED_MS;
    },
    end(pixels) {
      const step = stepNow();
      if (step === null) return;
      const time = sum(gaps);
      const late = normalGap(gaps, settings.limit) * LATE_GAP;
      lines.push({
        level: step.level,
        pixels,
        picturesPerSecond: time === 0 ? 0 : (gaps.length * 1000) / time,
        late: gaps.filter((gap) => gap > late).length,
        longest: Math.max(0, ...gaps),
        work: works.length === 0 ? 0 : sum(works) / works.length,
        mostWork: Math.max(0, ...works),
      });
      start = null;
      last = null;
      gaps = [];
      works = [];
    },
  };
}

function sum(numbers: readonly number[]): number {
  return numbers.reduce((all, one) => all + one, 0);
}
