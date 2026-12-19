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
  /** False: no displays on top of the picture, and no work of React. */
  displays: boolean;
  sounds: boolean;
};

const FULL: Omit<StepSettings, "name"> = {
  hide: [],
  glow: true,
  pixels: 1,
  displays: true,
  sounds: true,
};

const FIGURES = ["enemies", "player"];

/** The steps in their order. The last one is the first one again: it shows if the device got slower (heat). */
const STEPS = [
  { name: "normal", ...FULL },
  { name: "noDisplays", ...FULL, displays: false },
  { name: "noSounds", ...FULL, sounds: false },
  { name: "noGlow", ...FULL, glow: false },
  { name: "noFigures", ...FULL, hide: FIGURES },
  { name: "noGround", ...FULL, hide: ["background"] },
  { name: "noShots", ...FULL, hide: ["seeds", "shots", "particles", "effects"] },
  { name: "pixels75", ...FULL, pixels: 0.75 },
  { name: "pixels50", ...FULL, pixels: 0.5 },
  { name: "pixels50NoFigures", ...FULL, pixels: 0.5, hide: FIGURES },
  { name: "noPicture", ...FULL, hide: ["all"] },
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

/** At the end of a step, the game draws so many pictures one after the other, without the screen (`DrawTime`). */
export const TIMED_PICTURES = 20;

/** The time of some pictures that the game draws one after the other, without the screen: per picture, in milliseconds. */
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

function sum(numbers: readonly number[]): number {
  return numbers.reduce((all, one) => all + one, 0);
}
