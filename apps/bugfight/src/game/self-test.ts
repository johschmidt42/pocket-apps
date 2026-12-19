/**
 * The self-test of the picture (`?selftest`): which part of a picture costs the time on this device? The bot plays the
 * same seconds of the same fight again and again, each time with another part of the work left out. At the end, the game
 * shows a table. The user of the iPad compared many links by eye before (2026-12-19): the counter of the frames shows
 * only a mean, and no two fights are the same.
 */
type StepSettings = {
  name: string;
  /** The layers that the picture does not show, as in `?hide=`. `all`: no picture. */
  hide: readonly string[];
  glow: boolean;
  /** The part of the pixels in each direction. */
  pixels: number;
  /** True: the painted layers of the ground draw one after the other, as before 87.10 (`render/joined-layers.ts`). */
  groundApart: boolean;
};

const FULL: Omit<StepSettings, "name"> = {
  hide: [],
  glow: true,
  pixels: 1,
  groundApart: false,
};

/**
 * The steps in their order. The last one is the first one again: it shows if the device got slower (heat). What is new in
 * a version, here the joined layers of the ground, plays two times in both ways: single values differ by some milliseconds.
 */
const STEPS = [
  { name: "normal", ...FULL },
  { name: "groundApart", ...FULL, groundApart: true },
  { name: "noGround", ...FULL, hide: ["background"] },
  { name: "noFigures", ...FULL, hide: ["enemies", "player"] },
  { name: "noGlow", ...FULL, glow: false },
  { name: "pixels90", ...FULL, pixels: 0.9 },
  { name: "pixels75", ...FULL, pixels: 0.75 },
  { name: "pixels50", ...FULL, pixels: 0.5 },
  { name: "noPicture", ...FULL, hide: ["all"] },
  { name: "groundApartAgain", ...FULL, groundApart: true },
  { name: "normalAgain", ...FULL },
] as const satisfies readonly StepSettings[];

export type SelfTestName = (typeof STEPS)[number]["name"];
export type SelfTestStep = StepSettings & { name: SelfTestName };

/** The bot plays so long before each step, without a picture: then the ants are in their block. */
export const SKIPPED_SECONDS = 6;
/** The first part of a step does not count: the picture changes its size, and the caches fill. */
const SETTLE_MS = 800;
/** The time of a step that counts. */
const MEASURED_MS = 4000;
/** On a screen of 60 Hz, a longer gap means that a frame of the screen had no new picture. */
const LATE_MS = 25;

/**
 * At the end of a step, the game draws pictures one after the other, without the screen (`DrawTime`). The first ones do
 * not count: a tablet lowers the clock of its graphics chip while the game holds 60 pictures per second, and it needs a
 * moment to run at full speed. On the iPad, the same picture took 8 or 15 ms without them (2026-12-19).
 */
const WARM_PICTURES = 40;
const TIMED_PICTURES = 15;
const TIMED_ROUNDS = 3;

/**
 * The time of some pictures that the game draws one after the other, without the screen: per picture, in milliseconds.
 * It counts all the work of a picture: the new places of its things, what goes to the graphics chip, and the drawing.
 */
export type DrawTime = {
  /** Until the graphics chip is done. Over 16.7 ms, the device cannot show 60 pictures per second. */
  done: number;
  /** The part of it in which the JavaScript gives the work to the browser. */
  sent: number;
};

export type SelfTestLine = {
  name: SelfTestName;
  picturesPerSecond: number;
  /** The gaps between two pictures that were too long, and the longest one in milliseconds. */
  late: number;
  longest: number;
  /** The time of the JavaScript of a picture in milliseconds: the mean and the longest one. */
  work: number;
  mostWork: number;
  draw: DrawTime;
};

/** What the user interface shows of the self-test. `step` is null when it is done. */
export type SelfTestInfo = {
  step: SelfTestStep | null;
  /** The number of the running step, from 1, and the number of all steps. */
  number: number;
  steps: number;
  lines: readonly SelfTestLine[];
};

export type SelfTest = {
  info: () => SelfTestInfo;
  /** Notes a picture: the time of its frame and of its JavaScript. Returns true when the step has enough pictures. */
  picture: (now: number, work: number) => boolean;
  /** Ends the step: writes its line and goes to the next one. */
  end: (draw: DrawTime) => void;
};

export function createSelfTest(): SelfTest {
  const lines: SelfTestLine[] = [];
  let start: number | null = null;
  let last: number | null = null;
  let gaps: number[] = [];
  let works: number[] = [];
  const info = (): SelfTestInfo => ({
    step: STEPS[lines.length] ?? null,
    number: Math.min(lines.length + 1, STEPS.length),
    steps: STEPS.length,
    lines: [...lines],
  });
  return {
    info,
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
    end(draw) {
      const { step } = info();
      if (step === null) return;
      const time = sum(gaps);
      lines.push({
        name: step.name,
        picturesPerSecond: time === 0 ? 0 : (gaps.length * 1000) / time,
        late: gaps.filter((gap) => gap > LATE_MS).length,
        longest: Math.max(0, ...gaps),
        work: works.length === 0 ? 0 : sum(works) / works.length,
        mostWork: Math.max(0, ...works),
        draw,
      });
      start = null;
      last = null;
      gaps = [];
      works = [];
    },
  };
}

/** The time of a picture at the full speed of the device: the middle one of some rounds. `time` draws the pictures. */
export function steadyDrawTime(time: (pictures: number) => DrawTime): DrawTime {
  time(WARM_PICTURES);
  const rounds = Array.from({ length: TIMED_ROUNDS }, () => time(TIMED_PICTURES));
  rounds.sort((one, other) => one.done - other.done);
  return rounds[Math.floor(TIMED_ROUNDS / 2)] ?? { done: 0, sent: 0 };
}

function sum(numbers: readonly number[]): number {
  return numbers.reduce((all, one) => all + one, 0);
}
