import type { LevelId } from "../content/campaign.ts";
import type { FrameLimit } from "../content/frame-limits.ts";

/**
 * The self-test of the picture (the benchmark in the settings, or `?selftest`): how fast is each part of the game on this
 * device? The bot plays some seconds of levels from all chapters: waves, hazards and bosses, each in its own place. At the
 * end, the game shows a table. Up to 87.10, it played one fight in the garden and left out parts of the picture. That
 * showed that the number of the pixels is the limit of the iPad (`PERFORMANCE.md`). But one fight does not stand for the
 * game (the user, 2026-12-19).
 */
type Fight = {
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

/** About how long a test of these fights takes, in seconds. A step also needs a moment to play up to its start. */
export function secondsOfTest(levels: readonly LevelId[]): number {
  const step = (SETTLE_MS + MEASURED_MS) / 1000 + 0.3;
  return fightsOf(levels).length * TESTED_PIXELS.length * step;
}

/** Each fight plays once with each of these parts of the pixels in each direction. */
export const TESTED_PIXELS = [1, 0.9] as const;

export type SelfTestStep = Fight & { pixels: number };

/** The seed of the fights: they are the same on each device and in each version that does not change their levels. */
export const TEST_SEED = 7;
/** The first part of a step does not count: the place paints itself, the picture changes its size, and the caches fill. */
const SETTLE_MS = 1200;
/** The time of a step that counts. */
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

/** What the self-test measured in one step. */
export type SelfTestResult = {
  pixels: number;
  picturesPerSecond: number;
  /** The gaps between two pictures that were too long, and the longest one in milliseconds. */
  late: number;
  longest: number;
  /** The time of the JavaScript of a picture in milliseconds: the mean and the longest one. */
  work: number;
  mostWork: number;
};

/** A fight of the table. `results` has one entry for each entry of `TESTED_PIXELS`. */
export type SelfTestLine = { level: LevelId; results: readonly SelfTestResult[] };

/** What the user interface shows of the self-test. `step` is null when it is done. */
export type SelfTestInfo = {
  step: SelfTestStep | null;
  /** The number of the running fight, from 1, and the number of all fights. */
  number: number;
  fights: number;
  /** The limit of the frame rate: the setting of the player. The fights do not change it. */
  limit: FrameLimit;
  /** The fights that are done. */
  lines: readonly SelfTestLine[];
};

export type SelfTest = {
  info: () => SelfTestInfo;
  /** Notes a picture: the time of its frame and of its JavaScript. Returns true when the step has enough pictures. */
  picture: (now: number, work: number) => boolean;
  /** Ends the step: writes its result and goes to the next one. */
  end: () => void;
};

export function createSelfTest(
  limit: FrameLimit = "60",
  levels: readonly LevelId[] = ALL_FIGHTS,
): SelfTest {
  const fights = fightsOf(levels);
  const lines: SelfTestLine[] = [];
  let results: SelfTestResult[] = [];
  let start: number | null = null;
  let last: number | null = null;
  let gaps: number[] = [];
  let works: number[] = [];
  const stepNow = (): SelfTestStep | null => {
    const fight = fights[lines.length];
    const pixels = TESTED_PIXELS[results.length];
    return fight === undefined || pixels === undefined ? null : { ...fight, pixels };
  };
  return {
    info: () => ({
      step: stepNow(),
      number: Math.min(lines.length + 1, fights.length),
      fights: fights.length,
      limit,
      lines: [...lines],
    }),
    picture(now, work) {
      start ??= now;
      if (now - start < SETTLE_MS) return false;
      if (last !== null) {
        gaps.push(now - last);
        works.push(work);
      }
      last = now;
      return now - start >= SETTLE_MS + MEASURED_MS;
    },
    end() {
      const step = stepNow();
      if (step === null) return;
      const time = sum(gaps);
      const late = normalGap(gaps, limit) * LATE_GAP;
      results.push({
        pixels: step.pixels,
        picturesPerSecond: time === 0 ? 0 : (gaps.length * 1000) / time,
        late: gaps.filter((gap) => gap > late).length,
        longest: Math.max(0, ...gaps),
        work: works.length === 0 ? 0 : sum(works) / works.length,
        mostWork: Math.max(0, ...works),
      });
      if (results.length === TESTED_PIXELS.length) {
        lines.push({ level: step.level, results });
        results = [];
      }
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
