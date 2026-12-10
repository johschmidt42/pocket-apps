import type { FigureInput, Part } from "./model.ts";
import { addPoses, bothSides, wave, type Pose, type Vec3 } from "./pose.ts";

// The face of a boss: eyes with lids, a glint and a red iris, and brows. Its moods show its anger: content, angry and
// furious. The big caterpillar was the first boss with this face; each next boss uses it, so that the player reads the
// anger of each boss in the same way (the user found the first face of a cry "too happy").

const EYE = "#fffdf2";
const PUPIL = "#14141a";
const GLINT = "#ffffff";
const RAGE = "#e0281c";
const LASH = "#1d1a14";

/**
 * The right eye of a boss: white, with a black pupil and a glint, a red iris that shows in its anger, and a lid. The
 * lid is a half ball in the color of the head (`lid`) over the top of the eye, with a dark line at its edge. A low lid
 * looks sleepy; a slanted lid, low at the inner corner, looks angry. `scale` 1 is the eye of the big caterpillar: 8
 * units wide. Use `pair()` for both eyes, and `face()` for its pose.
 */
export function bossEye(at: Vec3, lid: string, scale = 1): Part {
  const s = (vector: Vec3): Vec3 => [vector[0] * scale, vector[1] * scale, vector[2] * scale];
  return {
    name: "eye-right",
    at,
    turn: [0, 0.3, 0],
    shape: { kind: "sphere", size: s([8, 9.5, 5]) },
    color: EYE,
    surface: "flat",
    parts: [
      {
        name: "iris-right",
        at: s([-1.2, -1.5, 4.1]),
        shape: { kind: "sphere", size: s([4.6, 5.2, 1.4]) },
        color: RAGE,
        surface: "flat",
        outline: false,
      },
      {
        name: "pupil-right",
        at: s([-1.2, -1.5, 4.3]),
        shape: { kind: "sphere", size: s([3.4, 4, 1.8]) },
        color: PUPIL,
        surface: "flat",
        outline: false,
        parts: [
          {
            name: "glint-right",
            at: s([1.1, 1.4, 1.5]),
            shape: { kind: "sphere", size: s([1.1, 1.2, 0.6]) },
            color: GLINT,
            surface: "flat",
            outline: false,
          },
        ],
      },
      {
        name: "lid-right",
        at: s([0, 4.5, 0]),
        shape: { kind: "half", size: s([10.5, 9, 7.6]) },
        shapeTurn: [0, 0, Math.PI / 2],
        color: lid,
        surface: "soft",
        outline: false,
        parts: [
          {
            name: "lash-right",
            at: s([0, 0, 6.6]),
            turn: [0, 0, Math.PI / 2],
            shape: { kind: "capsule", radius: 1.1 * scale, length: 13 * scale },
            color: LASH,
            outline: false,
          },
        ],
      },
    ],
  };
}

/**
 * A mood of the face: `lid` lifts the lids (more is wider open), `slant` turns them (anger: low at the inner corner),
 * `brow` turns the brows and `browDown` lowers them, `eye` is the height of the eyes, `pupil` the size of the pupils,
 * and `rage` the size of the red iris. The lengths are for an eye of `scale` 1.
 */
export type Mood = {
  lid: number;
  slant: number;
  brow: number;
  browDown: number;
  eye: number;
  pupil: number;
  rage: number;
};

/**
 * A threat, at rest: the lids slant down hard to the inner corner (the eye is a wedge), the brows are steep and low in
 * a V, the pupils small. A boss is sure of itself and dangerous. Its anger in phase 2 and 3 adds the red. (The first
 * faces at rest had half-closed or only a little slanted lids: the user found the bosses tired and not dangerous.)
 */
export const PROUD: Mood = {
  lid: -0.9,
  slant: 0.5,
  brow: 0.75,
  browDown: 2.6,
  eye: 1,
  pupil: 0.72,
  rage: 0,
};
/** Dazed: half-closed lids, soft brows. For a boss that falls. */
export const DAZED: Mood = {
  lid: -1.5,
  slant: -0.08,
  brow: -0.15,
  browDown: 0,
  eye: 1,
  pupil: 1,
  rage: 0,
};
/** Angry: slanted lids and steep brows, a little red in the eyes. */
export const ANGRY: Mood = {
  lid: 0,
  slant: 0.42,
  brow: 0.6,
  browDown: 2.5,
  eye: 0.95,
  pupil: 0.85,
  rage: 0.6,
};
/**
 * Surprised: wide open eyes, raised brows, small pupils. For the moment in which a boss sees Seven in its entrance (the
 * big caterpillar, the seed cracker).
 */
export const SURPRISED: Mood = {
  lid: 3,
  slant: -0.12,
  brow: -0.25,
  browDown: -2.5,
  eye: 1.12,
  pupil: 0.5,
  rage: 0,
};
/** Furious, in a cry: steep lids and brows, small pupils in red eyes. */
export const FURIOUS: Mood = {
  lid: 0.5,
  slant: 0.55,
  brow: 0.8,
  browDown: 3,
  eye: 1.05,
  pupil: 0.6,
  rage: 1,
};

/** The mood at rest: proud, or angry in its second and third phase (`angry` in the input). */
export function restMood(input: FigureInput): Mood {
  return input.angry === true ? ANGRY : PROUD;
}

/**
 * The flash of a boss: the flash of its motion, or the flash of a hit (`hurt`: much on its weak spot, a little else,
 * so that it keeps its colors in a long fire), or the shine of a shot that bounced off (`blocked`).
 */
export function bossFlash(flash: number, input: FigureInput): number {
  const hurt = input.hurt ?? 0;
  return Math.max(flash, hurt * hurt * 0.45, (input.blocked ?? 0) * 0.3);
}

/** A mood between two moods. */
export function mixMood(from: Mood, to: Mood, amount: number): Mood {
  const mix = (key: keyof Mood) => from[key] + (to[key] - from[key]) * amount;
  return {
    lid: mix("lid"),
    slant: mix("slant"),
    brow: mix("brow"),
    browDown: mix("browDown"),
    eye: mix("eye"),
    pupil: mix("pupil"),
    rage: mix("rage"),
  };
}

/**
 * The madness of a boss in its last phase (`mad` in the input, 0 to 1), on top of each mood: its right eye wide open
 * under a high brow, its left eye shut a little under a low brow, small pupils that twitch. The user and Claude chose
 * it for the last phase: first a boss is proud, then angry, at the end it loses its mind.
 */
const MADNESS = {
  /** The lid of the wide eye goes up this far, the lid of the shut eye down this far. */
  wideLid: 3.4,
  shutLid: -1.8,
  /** The brow of the wide eye goes up and turns round, the brow of the shut eye goes down. */
  wideBrowUp: 4.2,
  wideBrowTurn: -0.9,
  shutBrowDown: 1,
  /** The pupils shrink to this part, and twitch this far, this often in a second. */
  pupil: 0.5,
  twitch: 0.9,
  twitchPerSecond: 11,
};

/**
 * The pose of the face for a mood: the eyes of `bossEye()` and the brows (the parts "brow-right" and "brow-left"). The
 * pupils look at Seven, and it blinks from time to time. In its last phase, its madness comes on top (`MADNESS`).
 */
export function face(input: FigureInput, mood: Mood, scale = 1): Pose {
  const [lookX, lookY] = input.look;
  const blink = (input.time + 1.3) % 4.2 < 0.12;
  const mad = input.mad ?? 0;
  const twitchX = wave(input.time, MADNESS.twitchPerSecond) * MADNESS.twitch * mad;
  const twitchY = wave(input.time, MADNESS.twitchPerSecond * 1.37, 0.3) * MADNESS.twitch * mad;
  const lid = (open: number) => ({
    turn: [0, 0, mood.slant * (1 - 0.5 * mad)] satisfies Vec3,
    move: [0, (blink ? -9 : mood.lid + open * mad) * scale, 0] satisfies Vec3,
  });
  const pupil = {
    move: [(lookX * 2 + twitchX) * scale, (lookY * 2 + twitchY) * scale, 0] satisfies Vec3,
  };
  const pupilGrow = mood.pupil * (1 - (1 - MADNESS.pupil) * mad);
  return addPoses(
    bothSides("lid-right", lid(MADNESS.wideLid), lid(MADNESS.shutLid)),
    bothSides(
      "brow-right",
      {
        turn: [0, 0, mood.brow + MADNESS.wideBrowTurn * mad],
        move: [0, (-mood.browDown + MADNESS.wideBrowUp * mad) * scale, 0],
      },
      {
        turn: [0, 0, mood.brow],
        move: [0, (-mood.browDown - MADNESS.shutBrowDown * mad) * scale, 0],
      },
    ),
    bothSides("eye-right", { grow: [1, mood.eye, 1] }),
    bothSides("pupil-right", { ...pupil, grow: pupilGrow }),
    bothSides("iris-right", { ...pupil, grow: mood.rage }),
  );
}
