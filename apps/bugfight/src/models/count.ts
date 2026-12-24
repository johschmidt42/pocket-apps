import { THE_COUNT } from "../content/count.ts";
import { bossDeath, BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
import {
  ANGRY,
  bossEye,
  bossFlash,
  DAZED,
  face,
  FURIOUS,
  mixMood,
  PROUD,
  restMood,
  SURPRISED,
  type Mood,
} from "./boss-face.ts";
import {
  COUNT_ARM,
  COUNT_BACK,
  COUNT_EAR,
  COUNT_FACE,
  COUNT_HAND,
  COUNT_WRAP,
  COUNT_WRIST,
  countPicture,
  countWingPicture,
  type CountFrame,
  type CountLining,
  type CountSide,
} from "./count-wings.ts";
import {
  pair,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
  type PictureName,
} from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, mixPoses, wave, type Pose } from "./pose.ts";

// The Count ("Der Graf"), the second mini boss of chapter 8, seen from above: a horseshoe bat as an old nobleman. His front is
// at -y. His wings are his cape: each one has an arm and a hand that folds at the wrist, with a dusky picture for its back and
// a wine red one for its inside (`count-wings.ts`, `render/count-painter.ts`). Wrapped, two halves of a closed cape with a high
// collar take the place of the wings. In the input, `tilt` is the side of the sweep of his cape (1 right, -1 left), and `wear`
// 1 gives the torn wings of phase 3, when he also lost his monocle. See `THE_COUNT` and `sim/count.ts`.

const LID = "#5a453e";
const BROW = "#d8d0c4";
const BROW_DARK = "#241a1e";
const MAW = "#4a0814";
const TONGUE = "#b03a4c";
const FANG = "#f3ead2";
const GOLD = "#c79a45";
const FOOT = "#7d5f58";

const EYES = 0.6;

const paint = (name: string, picture: PictureName, frame: CountFrame, mirror: 1 | -1): Part => {
  const { width, height, x, y } = countPicture(frame);
  return {
    name,
    shape: { kind: "picture", picture, width, height },
    shapeAt: [mirror * x, y, 0],
    outline: false,
  };
};

const LININGS = ["back", "cape"] as const satisfies readonly CountLining[];

/** The four pictures of a part of a wing: its back and its inside, each one whole and torn. */
function skins(part: "arm" | "hand", side: CountSide): Part[] {
  const mirror = side === "right" ? 1 : -1;
  const frame = part === "arm" ? COUNT_ARM : COUNT_HAND;
  return LININGS.flatMap((lining) =>
    [false, true].map((torn) =>
      paint(
        `${part}-${lining}-${torn ? "torn" : "whole"}-${side}`,
        countWingPicture(part, lining, torn, side),
        frame,
        mirror,
      ),
    ),
  );
}

/** A wing: the arm turns at the shoulder, the hand at the wrist. */
function wing(side: CountSide): Part {
  const mirror = side === "right" ? 1 : -1;
  return {
    name: `arm-${side}`,
    at: [mirror * 8, -4, 2],
    parts: [
      ...skins("arm", side),
      {
        name: `hand-${side}`,
        at: [mirror * COUNT_WRIST.x, COUNT_WRIST.y, 0.6],
        parts: skins("hand", side),
      },
    ],
  };
}

/** The neck: the two halves of the closed cape hang from it. */
const NECK = -14;

function wrap(side: CountSide): Part {
  const mirror = side === "right" ? 1 : -1;
  const part = paint(`wrap-${side}`, `count-wrap-${side}`, COUNT_WRAP, mirror);
  const { x, y } = countPicture(COUNT_WRAP);
  // The right half lies over the left one.
  return { ...part, at: [0, NECK, side === "right" ? 11 : 10], shapeAt: [mirror * x, y - NECK, 0] };
}

function ear(side: CountSide): Part {
  const mirror = side === "right" ? 1 : -1;
  return {
    ...paint(`ear-${side}`, `count-ear-${side}`, COUNT_EAR, mirror),
    at: [mirror * 9, 7, 1.4],
    turn: [0, 0, mirror * -0.42],
  };
}

const HEAD: Part = {
  name: "head",
  at: [0, -21, 16],
  parts: [
    ear("right"),
    ear("left"),
    { ...paint("face", "count-face", COUNT_FACE, 1), at: [0, 0, 2] },
    {
      // His open mouth: it shows only in a cry. It lies under his lips.
      name: "maw",
      at: [0, -11.6, 2.6],
      shape: { kind: "sphere", size: [5.6, 4.6, 1.2] },
      color: MAW,
      surface: "flat",
      outline: false,
      parts: [
        {
          name: "tongue",
          at: [0, -1.6, 0.9],
          shape: { kind: "sphere", size: [2.6, 2, 0.5] },
          color: TONGUE,
          outline: false,
        },
      ],
    },
    ...pair({
      name: "fang-right",
      at: [3.1, -11.2, 4.4],
      turn: [0, 0, Math.PI - 0.08],
      shape: { kind: "cone", radius: 1.05, length: 5 },
      shapeAt: [0, 2, 0],
      color: FANG,
      surface: "flat",
      outline: false,
    }),
    ...pair(bossEye([6.9, 3.6, 3.4], LID, EYES)),
    ...pair({
      // Thick silver brows over dark ones: they show on his dark face.
      name: "brow-right",
      at: [7.2, 8.4, 9],
      turn: [0, 0, -1.3],
      shape: { kind: "capsule", radius: 1.5, length: 7.4 },
      color: BROW,
      outline: false,
      parts: [
        {
          name: "brow-shade-right",
          at: [1.1, -0.2, -0.8],
          shape: { kind: "capsule", radius: 1.2, length: 7.6 },
          color: BROW_DARK,
          outline: false,
        },
      ],
    }),
    {
      // His monocle, with its thin chain. He loses it in the rage of phase 3.
      name: "monocle",
      at: [-6.9, 3.6, 8.4],
      shape: { kind: "torus", radius: 7, tube: 0.65 },
      color: GOLD,
      outline: false,
      parts: Array.from({ length: 7 }, (_, index): Part => ({
        name: `chain-${String(index)}`,
        at: [-6.6 - index * 0.95, -3.4 - index * 1.9 + 0.12 * index * index, -0.4 * index],
        shape: { kind: "sphere", size: [0.62, 0.62, 0.5] },
        color: GOLD,
        outline: false,
      })),
    },
  ],
};

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...pair({
          // His feet: they hold on to the stone.
          name: "foot-right",
          at: [6, 24, 1],
          turn: [0, 0, -0.2],
          shape: { kind: "capsule", radius: 1.5, length: 7 },
          shapeAt: [0, 3, 0],
          color: FOOT,
          outline: false,
          parts: [-0.5, 0, 0.5].map((turn, index): Part => ({
            name: `claw-${String(index)}-right`,
            at: [0, 7, 0],
            turn: [0, 0, turn],
            shape: { kind: "capsule", radius: 0.6, length: 3 },
            shapeAt: [0, 2, 0],
            color: FANG,
            outline: false,
          })),
        }),
        wing("right"),
        wing("left"),
        { ...paint("back", "count-back", COUNT_BACK, 1), at: [0, 0, 7] },
        wrap("left"),
        wrap("right"),
        HEAD,
      ],
    },
  ],
};

/** A raised wing goes down at its shoulder: else it covers his ears and his back. */
const sinkOf = (lift: number) => -24 * Math.max(lift, 0);

/** How he holds his wings. */
type Wings = {
  /** Up from the floor: 0 flat, 1.2 high. The hand follows with a part of it. */
  lift?: number;
  /** The turn of the arm to the back, and of the hand at the wrist, in radians. */
  arm?: number;
  hand?: number;
};

function wings({ lift = 0, arm = 0, hand = 0 }: Wings): Pose {
  return addPoses(
    bothSides("arm-right", { turn: [0, -lift, arm], move: [0, 0, sinkOf(lift)] }),
    bothSides("hand-right", { turn: [0, -lift * 0.55, hand] }),
  );
}

/** Which pictures of his wings show: their back or their wine red inside, whole or torn. */
function skin(input: FigureInput, inside: boolean): Pose {
  const torn = (input.wear ?? 0) >= 1;
  const poses = LININGS.flatMap((lining) =>
    [false, true].flatMap((isTorn) => {
      const shows = isTorn === torn && (lining === "cape") === inside;
      const state = isTorn ? "torn" : "whole";
      return ["arm", "hand"].map((part) =>
        bothSides(`${part}-${lining}-${state}-right`, { grow: shows ? 1 : 0 }),
      );
    }),
  );
  return addPoses(...poses, { monocle: { grow: torn ? 0 : 1 } });
}

/**
 * How far he is wrapped in his cape, from 0 (open wings) to 1 (closed). First the wings fold in, then the two halves of the
 * cape close over each other.
 */
function wrapped(amount: number): Pose {
  const fold = ease(amount / 0.6);
  const close = ease((amount - 0.3) / 0.7);
  return addPoses(
    bothSides("arm-right", {
      turn: [0, -0.5 * fold, 0.9 * fold],
      grow: Math.max(1 - 1.15 * fold, 0),
    }),
    bothSides("hand-right", { turn: [0, 0, 1.7 * fold] }),
    bothSides("wrap-right", {
      turn: [0, 0, -1 * (1 - close)],
      grow: amount < 0.3 ? 0 : [0.55 + 0.45 * close, 0.8 + 0.2 * close, 1],
    }),
  );
}

/** His ears: `turn` moves the right one out and the left one in, `spread` moves both out, `twitch` makes them tremble. */
function ears(time: number, { turn = 0, spread = 0, twitch = 0, grow = 1 } = {}): Pose {
  const shake = twitch * wave(time, 13);
  return bothSides(
    "ear-right",
    { turn: [0, 0, -spread - turn + shake], grow },
    { turn: [0, 0, -spread + turn + shake], grow },
  );
}

/** At rest, his ears turn alone, one after the other, as the ears of a real bat. */
function listening(time: number): Pose {
  return bothSides(
    "ear-right",
    { turn: [0, 0, 0.22 * wave(time, 0.63) + 0.1 * wave(time, 1.9)] },
    { turn: [0, 0, 0.22 * wave(time, 0.51, 0.4) + 0.1 * wave(time, 2.3, 0.2)] },
  );
}

/** The face for a mood, and his mouth: 0 is shut, 1 is wide open. */
function countFace(input: FigureInput, mood: Mood, open = 0): Pose {
  return addPoses(face(input, mood, EYES), {
    maw: { grow: [0.5 + 0.7 * open, Math.max(1.3 * open, 0.001), 1], move: [0, -1.5 * open, 0] },
    ...bothSides("fang-right", { move: [0.4 * open, 0.2 * open, 0], grow: 1 + 0.3 * open }),
  });
}

const shutEyes = (open: number): Pose =>
  bothSides("eye-right", { grow: [1, 0.08 + 0.92 * open, 1] });

/** He breathes. All motions lie on top of it. */
function alive(input: FigureInput, inside = false): Pose {
  const breath = wave(input.time, 0.45);
  return addPoses(skin(input, inside), {
    figure: { grow: THE_COUNT.size },
    back: { grow: [1 + 0.02 * breath, 1 + 0.01 * breath, 1] },
  });
}

const open = wrapped(0);
const closed = wrapped(1);

/** One beat of his wings: 1 at the top. The stroke down is fast, and the hands follow late. */
function beat(time: number, perSecond: number, depth: number, sweep = 0): Pose {
  const at = (late: number) => {
    const t = (((time * perSecond - late) % 1) + 1) % 1;
    return t < 0.36 ? 1 - ease(t / 0.36) : ease((t - 0.36) / 0.64);
  };
  const arm = at(0);
  const hand = at(0.13);
  return addPoses(
    bothSides("arm-right", {
      turn: [0, -depth * (0.1 + arm), sweep - 0.12 * (1 - arm)],
      move: [0, 0, sinkOf(depth * (0.1 + arm))],
    }),
    bothSides("hand-right", {
      turn: [0, depth * 0.35 * (1 - 2 * hand), 0.1 + sweep * 0.8 + 0.34 * hand],
    }),
  );
}

/** He hangs in his cape and sleeps: only his ears twitch. */
function rest(input: FigureInput): Pose {
  const sway = wave(input.time, 0.3);
  return addPoses(
    alive(input),
    closed,
    countFace(input, DAZED),
    shutEyes(0),
    ears(input.time, { spread: 0.25 + 0.05 * wave(input.time, 0.9) }),
    { body: { turn: [0, 0, 0.035 * sway] } },
  );
}

/** One ear turns to Seven, then the other one. One eye opens, then both, with a look full of scorn. */
function wake(input: FigureInput): Pose {
  const t = input.motionTime;
  const first = ease((t - 0.1) / 0.18);
  const second = ease((t - 0.45) / 0.18);
  const oneEye = ease((t - 0.75) / 0.2);
  const both = ease((t - 1.15) / 0.18);
  return addPoses(
    alive(input),
    closed,
    countFace(input, mixMood(DAZED, PROUD, both)),
    ears(input.time, { twitch: 0.05 * second }),
    { "ear-right": { turn: [0, 0, 0.6 * first - 0.25], grow: 1 + 0.14 * first } },
    { "ear-left": { turn: [0, 0, 0.25 - 0.6 * second], grow: 1 + 0.14 * second } },
    { "eye-right": { grow: [1, 0.08 + 0.92 * oneEye, 1] } },
    { "eye-left": { grow: [1, 0.08 + 0.92 * both, 1] } },
    { head: { turn: [0, 0, 0.12 * oneEye * (1 - both)], move: [0, -2.5 * both, 0] } },
  );
}

/** He throws his cape open, wine red, and bows as a nobleman before a duel. */
function unfurl(input: FigureInput): Pose {
  const t = input.motionTime;
  const free = ease(t / 0.3);
  const bow = keys(
    [
      [0.25, 0],
      [0.5, 1],
      [0.75, 1],
      [1, 0],
    ],
    t,
  );
  return addPoses(
    alive(input, true),
    mixPoses(closed, open, free),
    countFace(input, mixMood(PROUD, ANGRY, bow), 0.15),
    wings({ lift: 0.5 * (1 - free) + 0.1 * bow, arm: -0.2 * free + 0.5 * bow, hand: 0.45 * bow }),
    ears(input.time, { spread: 0.5 * bow }),
    { head: { move: [0, -4 * bow, -2 * bow], grow: 1 + 0.06 * bow } },
  );
}

/** His flight: deep soft beats. His ears never rest. */
function hover(input: FigureInput, perSecond = THE_COUNT.hover.beatsPerSecond, depth = 0.62): Pose {
  return addPoses(
    alive(input),
    open,
    countFace(input, restMood(input)),
    beat(input.time, perSecond, depth),
    listening(input.time),
    { body: { grow: 1 + 0.02 * wave(input.time, perSecond) } },
  );
}

/** He breathes in: his chest swells, his wings go up, and his ears spread wide. */
function inhale(input: FigureInput): Pose {
  const up = ease(input.motionTime / 0.45);
  return addPoses(
    alive(input),
    open,
    countFace(input, mixMood(restMood(input), FURIOUS, up), 0.25 * up),
    wings({ lift: 0.55 * up, arm: 0.22 * up, hand: 0.35 * up }),
    ears(input.time, { spread: 0.35 * up, twitch: 0.05 * up, grow: 1 + 0.12 * up }),
    {
      back: { grow: [1 + 0.16 * up, 1 + 0.05 * up, 1] },
      head: { move: [0, 3.5 * up, 0], grow: 1 - 0.03 * up },
    },
  );
}

/** He cries, then he holds still: only his ears move. */
function cry(input: FigureInput): Pose {
  const t = input.motionTime;
  const out = 1 - ease((t - 0.18) / 0.35);
  const { time } = input;
  return addPoses(
    alive(input),
    open,
    countFace(input, FURIOUS, 0.95 * out),
    wings({ lift: 0.1 + 0.05 * wave(time, 2), arm: -0.12, hand: 0.06 }),
    ears(time, { spread: 0.1, turn: 0.25 * wave(time, 1.7) * (1 - out), grow: 1.16 }),
    {
      head: { move: [0.5 * out * wave(time, 21), -4 * out, 0], grow: 1 + 0.08 * out },
      back: { grow: [1 + 0.05 * out, 1, 1] },
    },
  );
}

/** He heard something: his ears snap to it, and he pulls his wings back for the strike. */
function point(input: FigureInput): Pose {
  const back = ease(input.motionTime / 0.16);
  const { time } = input;
  return addPoses(
    alive(input),
    open,
    countFace(input, FURIOUS, 0.35),
    wings({ lift: 0.35 * back, arm: 0.42 * back, hand: 0.75 * back }),
    ears(time, { spread: -0.24 * back, twitch: 0.06, grow: 1.16 }),
    { body: { move: [0.5 * wave(time, 17) * back, 3 * back, 0], grow: 1 + 0.03 * back } },
  );
}

/** His dive: his wings lie back close, his claws are in front. */
function dive(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    open,
    countFace(input, FURIOUS, 0.8),
    wings({ lift: 0.2, arm: 0.66, hand: 0.95 }),
    ears(input.time, { spread: 0.3 }),
    { body: { grow: [0.95, 1.08, 1] } },
  );
}

/** The swoop: his wings are wide and sharp, he banks into the curve. */
function swoop(input: FigureInput): Pose {
  const { time } = input;
  return addPoses(
    alive(input),
    open,
    countFace(input, FURIOUS, 0.6),
    wings({ lift: 0.06, arm: 0.16, hand: 0.4 + 0.05 * wave(time, 3) }),
    ears(time, { spread: 0.35 }),
    { body: { turn: [0, 0.16, 0], grow: 1.04 } },
  );
}

/** He heard nothing. He tilts his head, and his ears search in all directions. */
function puzzled(input: FigureInput): Pose {
  const { time } = input;
  const tilt = ease(input.motionTime / 0.25);
  return addPoses(
    hover(input, 1.1, 0.5),
    countFace(input, mixMood(SURPRISED, ANGRY, 0.25), 0.1),
    ears(time, { turn: 0.5 * wave(time, 1.4), grow: 1.1 }),
    { head: { turn: [0, 0, 0.3 * tilt * wave(input.motionTime, 0.55, 0.12)] } },
  );
}

/** He wraps himself in his cape. Then only his eyes glow over the collar. */
function shroud(input: FigureInput): Pose {
  const close = clamp(input.motionTime / THE_COUNT.cape.wrapSeconds, 0, 1);
  return addPoses(
    alive(input),
    mixPoses(open, closed, close),
    countFace(input, restMood(input)),
    ears(input.time, { spread: 0.3 * close, twitch: 0.02 }),
    {
      body: {
        turn: [0, 0, 0.06 * wave(input.time, 0.8) * close],
        grow: 1 + 0.05 * wave(input.time, 1.6) * close,
      },
    },
  );
}

/** He throws his cape open from one side to the other one: the wine red lining flies. */
function sweep(input: FigureInput): Pose {
  const { sweepSeconds } = THE_COUNT.cape;
  const side = input.tilt ?? 1;
  const part = ease(input.motionTime / sweepSeconds);
  const free = ease(input.motionTime / 0.14);
  // The arm on the first side is out first, the other one follows.
  const lead = ease(part * 2);
  const late = ease(part * 2 - 0.8);
  const right = side > 0 ? late : lead;
  const left = side > 0 ? lead : late;
  const arm = (out: number) => ({ turn: [0, -0.7 * (1 - out), 0.8 - 1.05 * out] as const });
  const hand = (out: number) => ({ turn: [0, 0, 0.9 - 1.05 * out] as const });
  const twist = side * (0.32 - 0.64 * part);
  return addPoses(
    alive(input, true),
    mixPoses(closed, open, free),
    countFace(input, FURIOUS, 0.7),
    {
      "arm-right": { turn: [...arm(right).turn] },
      "arm-left": { turn: [0, -arm(left).turn[1], -arm(left).turn[2]] },
      "hand-right": { turn: [...hand(right).turn] },
      "hand-left": { turn: [0, 0, -hand(left).turn[2]] },
      body: { turn: [0, 0, twist], grow: 1 + 0.06 * Math.sin(part * Math.PI) },
    },
    ears(input.time, { spread: 0.45 }),
  );
}

/** His cape is wide open, and he laughs: his chest is bare. */
function bared(input: FigureInput): Pose {
  const { time } = input;
  const laugh = Math.max(wave(time, 5.5), 0);
  return addPoses(
    alive(input, true),
    open,
    countFace(input, mixMood(PROUD, FURIOUS, 0.5), 0.35 + 0.35 * laugh),
    wings({ lift: 0.06, arm: -0.24, hand: -0.12 + 0.04 * wave(time, 1.4) }),
    listening(time),
    { head: { move: [0, 1.4 * laugh, 0], turn: [0, 0, 0.05 * wave(time, 1.1)] } },
  );
}

/** Fast strong beats: he climbs. */
function climb(input: FigureInput): Pose {
  return addPoses(hover(input, 3.4, 0.85), countFace(input, FURIOUS, 0.3));
}

/** Out of breath: his wings hang, his tongue shows. */
function pant(input: FigureInput): Pose {
  const { time } = input;
  const puff = Math.max(wave(time, 2.4), 0);
  return addPoses(
    hover(input, 2.2, 0.35),
    countFace(input, DAZED, 0.45 + 0.35 * puff),
    wings({ arm: 0.22, hand: 0.3 }),
    ears(time, { spread: 0.55 }),
    { back: { grow: [1 + 0.1 * puff, 1 + 0.03 * puff, 1] }, head: { move: [0, -2 * puff, 0] } },
  );
}

/** He calls his family: his head is up, and he beats time with his wings. */
function call(input: FigureInput): Pose {
  const { time } = input;
  const shout = Math.max(wave(input.motionTime, 2.4), 0);
  return addPoses(
    alive(input, true),
    open,
    countFace(input, FURIOUS, 0.4 + 0.6 * shout),
    wings({ lift: 0.45 * (1 - shout), arm: -0.1, hand: 0.35 * (1 - shout) }),
    ears(time, { spread: 0.2 }),
    { head: { move: [0, 3 * shout, 0], grow: 1 + 0.06 * shout } },
  );
}

/** Up at the roof, near the camera: he hangs in his cape, large and still, and listens. */
function hang(input: FigureInput): Pose {
  const { time } = input;
  const { inhaleSeconds } = THE_COUNT.sound;
  const shout = keys(
    [
      [inhaleSeconds - 0.08, 0],
      [inhaleSeconds, 1],
      [inhaleSeconds + 0.4, 0],
    ],
    input.motionTime,
  );
  return addPoses(
    alive(input),
    mixPoses(open, closed, ease(input.motionTime / 0.3)),
    countFace(input, FURIOUS, shout),
    ears(time, { turn: 0.3 * wave(time, 1.5), twitch: 0.03, grow: 1.14 }),
    { body: { turn: [0, 0, 0.05 * wave(time, 0.7)] }, head: { grow: 1 + 0.06 * shout } },
  );
}

/** He heard his victim: he lets go in a moment. His shroud trembles. */
function loosen(input: FigureInput): Pose {
  const { time } = input;
  return addPoses(
    alive(input),
    closed,
    countFace(input, FURIOUS, 0.4),
    ears(time, { spread: -0.2, twitch: 0.05, grow: 1.14 }),
    { body: { turn: [0, 0, 0.05 * wave(time, 9)], grow: 1 - 0.06 * ease(input.motionTime / 0.4) } },
  );
}

/** He falls as a spear: closed, and he turns around himself. */
function plunge(input: FigureInput): Pose {
  return addPoses(alive(input), closed, countFace(input, FURIOUS, 0.9), {
    body: { turn: [0, 0, 0.5 * wave(input.motionTime, 2.6)], grow: [0.94, 1.08, 1] },
  });
}

/** He landed: his cape lies wide on the floor around him, and he shakes his head. */
function kneel(input: FigureInput): Pose {
  const t = input.motionTime;
  const bang = Math.exp(-t * 7);
  const out = ease(t / 0.18);
  return addPoses(
    alive(input, true),
    mixPoses(closed, open, out),
    countFace(input, mixMood(ANGRY, DAZED, ease((t - 0.2) / 0.3)), 0.25),
    wings({ lift: -0.05, arm: 0.12 + 0.05 * wave(t, 0.9), hand: 0.2 }),
    ears(input.time, { spread: 0.5 }),
    {
      body: { grow: [1 + 0.16 * bang, 1 - 0.12 * bang, 1] },
      head: { turn: [0, 0, 0.16 * wave(t, 2.1) * ease((t - 0.2) / 0.3)] },
    },
  );
}

/** Dust in his nose: he sneezes, and his wings beat without a plan. */
function reel(input: FigureInput): Pose {
  const { time } = input;
  const sneeze = Math.max(wave(input.motionTime, 4), 0);
  return addPoses(
    alive(input),
    open,
    countFace(input, SURPRISED, 0.3 + 0.7 * sneeze),
    bothSides("eye-right", { grow: [1, 1 - 0.8 * sneeze, 1] }),
    bothSides(
      "arm-right",
      { turn: [0, -0.5 * wave(time, 5), 0.5 * wave(time, 3.1)] },
      { turn: [0, -0.5 * wave(time, 4.3, 0.3), 0.5 * wave(time, 3.7, 0.4)] },
    ),
    bothSides("hand-right", { turn: [0, 0, 0.5 + 0.4 * wave(time, 4.1)] }),
    ears(time, { turn: 0.6 * wave(time, 3), spread: 0.4 }),
    { head: { move: [0, -3 * sneeze, 0], grow: 1 + 0.1 * sneeze } },
  );
}

/** He hit the pillar: one wing lies bent under him, his ears hang, his head circles. */
function stunned(input: FigureInput): Pose {
  const t = input.motionTime;
  const bang = Math.exp(-t * 5);
  return addPoses(
    alive(input),
    open,
    countFace(input, DAZED, 0.22),
    bothSides(
      "arm-right",
      { turn: [0, 0.05, 0.2 + 0.03 * wave(t, 0.8)] },
      { turn: [0, -0.3, 0.75 + 0.04 * wave(t, 1.1)] },
    ),
    bothSides("hand-right", { turn: [0, 0, 0.35] }, { turn: [0, 0, 1.05] }),
    ears(input.time, { spread: 0.75, turn: 0.1 * wave(t, 1.2) }),
    {
      body: { grow: [1 + 0.2 * bang, 1 - 0.16 * bang, 1] },
      head: {
        turn: [0, 0, 0.2 * wave(t, 0.75)],
        move: [1.6 * wave(t, 0.75), 1.2 * wave(t, 0.75, 0.25), 0],
      },
    },
  );
}

/** His cry: his cape is wide open, wine red, his head flies up, and he shakes. */
function scream(input: FigureInput, seconds: number, beats: boolean): Pose {
  const t = input.motionTime;
  const up = keys(
    [
      [0, 0],
      [0.25, 1],
      [seconds - 0.35, 1],
      [seconds, 0],
    ],
    t,
  );
  const shake = wave(input.time, 16) * up;
  const flap = beats ? 0.5 * Math.max(wave(t, 2.1), 0) * up : 0;
  return addPoses(
    alive(input, true),
    open,
    countFace(input, mixMood(restMood(input), FURIOUS, up), up),
    wings({ lift: flap + 0.03 * shake, arm: -0.24 * up, hand: -0.1 * up + 0.02 * shake }),
    ears(input.time, { spread: 0.45 * up, twitch: 0.08 * up, grow: 1 + 0.14 * up }),
    {
      body: { grow: 1 + 0.08 * up, move: [0.7 * shake, 1.5 * up, 0] },
      head: { grow: 1 + 0.12 * up, move: [0, -2 * up, 0] },
    },
  );
}

/**
 * His death: he grips his cape and wraps himself in it one last time, but the light breaks out of it. The view lets the bats
 * fly out of him (`render/count-marks-view.ts`).
 */
function dying(input: FigureInput): Pose {
  const part = ease((input.motionTime - 0.2) / 1.1);
  const { time } = input;
  return addPoses(
    alive(input, true),
    mixPoses(open, closed, 0.55 * part),
    countFace(input, mixMood(SURPRISED, FURIOUS, 0.4), 1),
    wings({ lift: 0.3 * Math.max(wave(time, 6), 0), arm: -0.3 * (1 - part) }),
    ears(time, { spread: 0.5, twitch: 0.2 }),
    { head: { turn: [0, 0, 0.25 * wave(time, 2.2)] } },
  );
}

function poseOf(input: FigureInput): Pose {
  switch (input.motion) {
    case "count-rest":
      return rest(input);
    case "count-wake":
      return wake(input);
    case "count-unfurl":
      return unfurl(input);
    case "roar":
      return scream(input, THE_COUNT.roarSeconds, false);
    case "rage":
      return scream(input, THE_COUNT.rageSeconds, true);
    case "count-inhale":
      return inhale(input);
    case "count-cry":
      return cry(input);
    case "count-point":
      return point(input);
    case "count-dive":
      return dive(input);
    case "count-puzzled":
      return puzzled(input);
    case "count-shroud":
      return shroud(input);
    case "count-sweep":
      return sweep(input);
    case "count-bared":
      return bared(input);
    case "count-climb":
      return climb(input);
    case "count-swoop":
      return swoop(input);
    case "count-pant":
      return pant(input);
    case "count-call":
      return call(input);
    case "count-hang":
      return hang(input);
    case "count-loosen":
      return loosen(input);
    case "count-plunge":
      return plunge(input);
    case "count-kneel":
      return kneel(input);
    case "count-reel":
      return reel(input);
    case "count-stunned":
      return stunned(input);
    default:
      return hover(input);
  }
}

function pose(input: FigureInput): FigurePose {
  if (input.motion === "death") return bossDeath(input, dying(input));
  return { parts: poseOf(input), flash: bossFlash(0, input) };
}

export const count: Figure = {
  name: "count",
  label: "Graf",
  spec: { root, shine: 0.2 },
  motions: [
    { name: "hover", label: "Fliegen", seconds: null },
    { name: "count-rest", label: "Hängen", seconds: null },
    { name: "count-wake", label: "Aufwachen", seconds: THE_COUNT.entrance.noticeSeconds },
    { name: "count-unfurl", label: "Umhang auf", seconds: THE_COUNT.entrance.riseSeconds },
    { name: "roar", label: "Schrei", seconds: THE_COUNT.roarSeconds },
    { name: "rage", label: "Wutschrei", seconds: THE_COUNT.rageSeconds },
    { name: "count-inhale", label: "Einatmen", seconds: null },
    { name: "count-cry", label: "Ruf", seconds: null },
    { name: "count-point", label: "Gehört", seconds: null },
    { name: "count-dive", label: "Sturzflug", seconds: null },
    { name: "count-puzzled", label: "Ratlos", seconds: null },
    { name: "count-shroud", label: "Umhang zu", seconds: null },
    { name: "count-sweep", label: "Schwung", seconds: null },
    { name: "count-bared", label: "Lachen", seconds: null },
    { name: "count-climb", label: "Aufsteigen", seconds: null },
    { name: "count-swoop", label: "Durchfegen", seconds: null },
    { name: "count-pant", label: "Außer Atem", seconds: null },
    { name: "count-call", label: "Rufen", seconds: null },
    { name: "count-hang", label: "An der Decke", seconds: null },
    { name: "count-loosen", label: "Loslassen", seconds: null },
    { name: "count-plunge", label: "Fallen", seconds: null },
    { name: "count-kneel", label: "Gelandet", seconds: null },
    { name: "count-reel", label: "Niesen", seconds: null },
    { name: "count-stunned", label: "Benommen", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
