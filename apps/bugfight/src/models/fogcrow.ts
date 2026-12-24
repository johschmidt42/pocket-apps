import { CROW_TREASURE, FOG_CROW } from "../content/fogcrow.ts";
import { bossFlash } from "./boss-face.ts";
import { BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
import { CROW_FRAMES, type CrowFrame } from "./fogcrow-pictures.ts";
import type { Figure, FigureInput, FigurePose, Part, PictureName } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The Fog Crow ("Die Nebelkrähe"), the second mini boss of chapter 9, seen from above: a hooded crow with a gray back, and a
// black head, black wings and a black tail. All parts are painted pictures (`render/fogcrow-painter.ts`). Her front is at
// -y. She has three heads: one from above, and one from each side: then she looks at Seven with one large eye. In the
// input, `tilt` is the side of the head that shows (1: her right side, -1: her left side, 0: from above), `arm` how far
// her neck is stretched (field units), and `earth` the shiny thing in her beak (its number in `CROW_TREASURE`, from 1; 0:
// none). See `FOG_CROW` and `sim/fogcrow.ts`.

const SIZE = FOG_CROW.size;

const PUPIL = "#0b0709";
const GLINT = "#e9e2dc";

const HEAD_Y = -FOG_CROW.body.head / SIZE;
const NECK_Y = -32;

/** A picture with its joint in the joint of the part. */
function picture(name: string, of: PictureName, frame: CrowFrame, mirror = 1): Part {
  return {
    name,
    shape: { kind: "picture", picture: of, width: frame.width, height: frame.height },
    shapeAt: [-mirror * frame.jointX, -frame.jointY, 0],
    outline: false,
  };
}

const flat = (name: string, at: Vec3, size: Vec3, color: string, turn: Vec3 = [0, 0, 0]): Part => ({
  name,
  at,
  turn,
  shape: { kind: "sphere", size },
  color,
  surface: "flat",
  outline: false,
});

/** The wings of one side: the folded one, and the open one with its elbow. */
function wing(side: "right" | "left"): Part[] {
  const mirror = side === "right" ? 1 : -1;
  return [
    {
      name: `open-${side}`,
      at: [mirror * 17, -15, 0.8],
      parts: [
        { ...picture(`arm-${side}`, `crow-arm-${side}`, CROW_FRAMES.arm, mirror), at: [0, 0, 0.2] },
        {
          ...picture(`hand-${side}`, `crow-hand-${side}`, CROW_FRAMES.hand, mirror),
          at: [mirror * 62, -2, 0],
        },
      ],
    },
    {
      ...picture(`wing-${side}`, `crow-wing-${side}`, CROW_FRAMES.wing, mirror),
      at: [mirror * 20, -20, 2.4],
    },
  ];
}

/** Her head from one side: her crown is at -x for the right side. Her beak opens, and her large eye looks at Seven. */
function sideHead(side: "right" | "left"): Part {
  const mirror = side === "right" ? 1 : -1;
  const of = (name: string) => `${name}-${side}`;
  return {
    name: of("face"),
    parts: [
      {
        ...picture(of("lower"), `crow-lower-${side}`, CROW_FRAMES.lower, mirror),
        at: [mirror * 1.5, -14, 0.1],
      },
      {
        ...picture(of("upper"), `crow-upper-${side}`, CROW_FRAMES.upper, mirror),
        at: [mirror * 0.5, -14, 0.3],
      },
      { ...picture(of("skull"), `crow-side-${side}`, CROW_FRAMES.side, mirror), at: [0, 0, 0.5] },
      {
        name: of("eye"),
        at: [mirror * -2.5, -5, 1],
        parts: [
          picture(of("iris"), "crow-iris", CROW_FRAMES.iris),
          {
            name: of("look"),
            at: [0, 0, 1],
            parts: [
              flat(of("pupil"), [0, 0, 0], [2.7, 2.8, 0.2], PUPIL),
              flat(of("glint"), [-1.3, 1.3, 0.3], [0.9, 0.9, 0.2], GLINT),
            ],
          },
          {
            // The heavy lid hangs over the eye from her crown, lower at the beak: she is angry.
            ...picture(of("lid"), `crow-lid-${side}`, CROW_FRAMES.lid, mirror),
            at: [0, 0, 2],
          },
        ],
      },
    ],
  };
}

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        { ...picture("tail", "crow-tail", CROW_FRAMES.tail), at: [0, 28, 0.2] },
        ...wing("right"),
        ...wing("left"),
        { ...picture("back", "crow-back", CROW_FRAMES.back), at: [0, 0, 3] },
        {
          name: "neck",
          at: [0, NECK_Y, 4],
          parts: [
            { ...picture("bare", "crow-bare", CROW_FRAMES.bare), at: [0, -8, 0] },
            {
              name: "head",
              at: [0, HEAD_Y - NECK_Y, 1],
              parts: [
                ...CROW_TREASURE.map((thing): Part => ({
                  ...picture(`held-${thing}`, `crow-thing-${thing}`, CROW_FRAMES.thing),
                  at: [0, -45, -0.4],
                })),
                picture("crown", "crow-head", CROW_FRAMES.top),
                sideHead("right"),
                sideHead("left"),
              ],
            },
          ],
        },
      ],
    },
  ],
};

/** How she looks: how far the lid is open (0 to 1), how wide her beak is open, and how large her pupil is. */
type CrowFace = { lid: number; beak: number; pupil: number };

const COLD: CrowFace = { lid: 0.45, beak: 0, pupil: 1 };
const FIERCE: CrowFace = { lid: 0.62, beak: 0.1, pupil: 0.72 };

/** Her head: the side that shows, her eye, her beak, and the thing in it. */
function headOf(input: FigureInput, face: CrowFace): Pose {
  const side = input.tilt ?? 0;
  const mad = input.mad ?? 0;
  const [lookX, lookY] = input.look;
  // She turns her head in a fast jerk: it is narrow for a moment.
  const turned = 0.55 + 0.45 * ease(input.motionTime / 0.1);
  const blink = (input.time + 0.7) % 3.7 < 0.13;
  const lid = blink ? -1.5 : face.lid + 0.25 * mad;
  const twitch = mad * 0.8 * wave(input.time, 9);
  const beak = Math.max(face.beak, 0.12 * mad * (wave(input.time, 1.3) > 0.7 ? 1 : 0));
  const held = input.earth ?? 0;
  const show = (on: boolean): Vec3 | number => (on ? [turned, 1, 1] : 0);
  return addPoses(
    {
      crown: { grow: show(side === 0) },
      "face-right": { grow: show(side > 0) },
      "face-left": { grow: show(side < 0) },
    },
    bothSides("upper-right", { turn: [0, 0, -0.3 * beak] }),
    bothSides("lower-right", { turn: [0, 0, 0.62 * beak] }),
    bothSides("lid-right", { move: [-4.2 * lid, 0, 0] }),
    {
      "look-right": { move: [lookX * 1.3 + twitch, lookY * 1.3, 0] },
      "look-left": { move: [lookX * 1.3 + twitch, lookY * 1.3, 0] },
    },
    bothSides("pupil-right", { grow: face.pupil * (1 - 0.35 * mad) }),
    Object.fromEntries(
      CROW_TREASURE.map((thing, number) => [
        `held-${thing}`,
        { grow: held === number + 1 ? 1 : 0 },
      ]),
    ),
  );
}

/** Her wings: folded (`open` 0) to wide open (1). `lift` turns them to her head, `bend` bends the outer half back. */
function wingsOf(open: number, lift = 0, bend = 0): Pose {
  const part = clamp(open, 0, 1);
  return addPoses(
    bothSides("open-right", {
      grow: part < 0.06 ? 0 : [0.25 + 0.75 * ease(part), 0.7 + 0.3 * part, 1],
      turn: [0, 0, 0.95 * (1 - ease(part)) - lift],
    }),
    bothSides("hand-right", { turn: [0, 0, 1.15 * (1 - ease(part)) + bend] }),
    bothSides("wing-right", { grow: part < 0.45 ? 1 : 0, turn: [0, 0, -0.5 * part] }),
  );
}

/** All that never stops: her breath, her neck, and a small jerk of her body after a hit. `bare`: how bare her neck is. */
function alive(input: FigureInput, bare = 0): Pose {
  const hurt = input.hurt ?? 0;
  const breath = wave(input.time, 0.42);
  return {
    figure: { grow: SIZE, move: [0, 9 * hurt, 0] },
    body: { grow: [1 + 0.012 * breath, 1 + 0.008 * breath, 1] },
    neck: { move: [0, -(input.arm ?? 0) / SIZE, 0] },
    head: { turn: [0, 0, 0.09 * hurt * wave(input.time, 11)] },
    tail: { turn: [0, 0, 0.03 * wave(input.time, 0.23)] },
    bare: { grow: bare },
  };
}

/** She sits and watches Seven: small, sudden jerks of her head. */
function watch(input: FigureInput): Pose {
  const beat = Math.floor(input.time * 1.4);
  const jerk = Math.sin(beat * 12.9898) * 0.13;
  const before = Math.sin((beat - 1) * 12.9898) * 0.13;
  const now = before + (jerk - before) * ease(((input.time * 1.4) % 1) / 0.16);
  return addPoses(alive(input), wingsOf(0), headOf(input, COLD), { head: { turn: [0, 0, now] } });
}

/** Her cry: her neck is stretched, her beak wide open, her wings half open, and she shakes. */
function scream(input: FigureInput, seconds: number, rage: boolean): Pose {
  const t = input.motionTime;
  const up = keys(
    [
      [0, 0],
      [0.18, -0.4],
      [0.36, 1],
      [seconds - 0.4, 1],
      [seconds, 0],
    ],
    t,
  );
  const loud = Math.max(up, 0);
  const shake = wave(input.time, 17) * loud;
  const caws = 0.72 + 0.28 * wave(t, rage ? 3.4 : 2.1);
  return addPoses(
    alive(input),
    wingsOf((rage ? 0.95 : 0.7) * loud, 0.1 * loud + 0.05 * shake),
    headOf(input, { lid: 0.8, beak: loud * caws, pupil: 0.55 }),
    {
      neck: { move: [0.4 * shake, -5 * up, 0] },
      head: { grow: 1 + 0.08 * loud },
      tail: { grow: [1 + 0.35 * loud, 1, 1] },
    },
  );
}

/** She flies: slow, heavy beats of her wings. */
function fly(input: FigureInput, perSecond: number): Pose {
  const beat = wave(input.time, perSecond);
  return addPoses(
    alive(input),
    wingsOf(1, 0.12 + 0.16 * beat, 0.2 - 0.2 * beat),
    headOf(input, FIERCE),
    { tail: { grow: [1.2, 1, 1] } },
  );
}

/** A hop: her wings open a little. */
function hop(input: FigureInput): Pose {
  const part = clamp(input.motionTime / FOG_CROW.hopSeconds, 0, 1);
  const up = Math.sin(part * Math.PI);
  return addPoses(alive(input), wingsOf(0.62 * up, 0.1), headOf(input, FIERCE), {
    body: { grow: [1 - 0.05 * up, 1 + 0.05 * up, 1] },
  });
}

/** She aims with her beak: her head goes back, her tail goes up and down. */
function aim(input: FigureInput): Pose {
  const tense = ease(input.motionTime / 0.4);
  return addPoses(alive(input), wingsOf(0), headOf(input, FIERCE), {
    head: { turn: [0, 0, 0.03 * wave(input.time, 6) * tense] },
    tail: { grow: [1 + 0.18 * tense, 1, 1], turn: [0, 0, 0.06 * wave(input.time, 3) * tense] },
    body: { grow: [1 + 0.03 * tense, 1 - 0.03 * tense, 1] },
  });
}

/** Her beak hammers down: her whole body is behind it. */
function peck(input: FigureInput): Pose {
  const t = input.motionTime;
  const hit = keys(
    [
      [0, 0],
      [FOG_CROW.peck.strikeSeconds, 1],
      [FOG_CROW.peck.strikeSeconds + 0.12, 0.4],
    ],
    t,
  );
  return addPoses(alive(input), wingsOf(0.3 * hit), headOf(input, FIERCE), {
    head: { grow: [1 + 0.06 * hit, 1 - 0.07 * hit, 1] },
    body: { grow: [1 - 0.04 * hit, 1 + 0.05 * hit, 1] },
    tail: { grow: [1 + 0.3 * hit, 1, 1] },
  });
}

/** She holds a shiny thing, turns it in her beak, and then she throws it with a swing of her head. */
function toss(input: FigureInput): Pose {
  const swing = keys(
    [
      [0, 0],
      [0.1, -0.38],
      [FOG_CROW.toss.releaseSeconds, 0.3],
      [FOG_CROW.toss.tossSeconds, 0],
    ],
    input.motionTime,
  );
  return addPoses(alive(input), wingsOf(0), headOf(input, FIERCE), {
    head: { turn: [0, 0, swing] },
    neck: { turn: [0, 0, swing * 0.4] },
  });
}

/** She opens her wings for the gale: wide over the whole field. They tremble at the end. */
function spread(input: FigureInput): Pose {
  const part = ease(input.motionTime / (FOG_CROW.gale.spreadSeconds * 0.75));
  const tremble = 0.02 * wave(input.time, 12) * part;
  return addPoses(alive(input), wingsOf(part, 0.24 * part + tremble), headOf(input, FIERCE), {
    tail: { grow: [1 + 0.5 * part, 1, 1] },
    body: { grow: 1 + 0.03 * part },
  });
}

/** One beat of the gale: up slowly, down hard. */
function beat(input: FigureInput): Pose {
  const part = (input.motionTime / FOG_CROW.gale.beatSeconds) % 1;
  const down = keys(
    [
      [0, 0],
      [0.22, -0.25],
      [0.42, 1],
      [1, 0],
    ],
    part,
  );
  return addPoses(
    alive(input),
    wingsOf(1, 0.24 + 0.34 * down, -0.32 * down),
    headOf(input, { ...FIERCE, beak: 0.5 * Math.max(down, 0) }),
    {
      body: { move: [0, 3 * down, 0], grow: [1 + 0.04 * down, 1 - 0.03 * down, 1] },
      tail: { grow: [1.5, 1, 1] },
    },
  );
}

/** A shiny thing: she bows over it with her head to the side, her pupil is wide, and her neck is bare. */
function crave(input: FigureInput): Pose {
  const bow = ease(input.motionTime / FOG_CROW.lure.turnSeconds);
  const jerk = 0.1 * Math.sign(wave(input.time, 1.1)) * bow;
  return addPoses(
    alive(input, bow * (1 + 0.05 * wave(input.time, 2.2))),
    wingsOf(0),
    headOf(input, { lid: 1, beak: 0.16 + 0.12 * wave(input.time, 2.6), pupil: 1.45 }),
    {
      head: { turn: [0, 0, jerk], move: [0, -2 * bow, 0] },
      bare: { move: [0, 0, 2] },
      tail: { turn: [0, 0, 0.12 * wave(input.time, 1.8)] },
    },
  );
}

/** She calls her flock: her beak points up at the sky, and she caws three times. */
function call(input: FigureInput): Pose {
  const caw = Math.max(wave(input.motionTime, 3 / FOG_CROW.flock.callSeconds, -0.1), 0);
  return addPoses(
    alive(input),
    wingsOf(0.3 * caw),
    headOf(input, { lid: 0.7, beak: caw, pupil: 0.6 }),
    { neck: { move: [0, -4 * caw, 0] }, head: { grow: 1 + 0.07 * caw } },
  );
}

/**
 * Her death: she does not burst as an insect. The last hit throws her back, she crashes with open wings, she gets up, and
 * she flees over Seven with wild beats of her wings. The last explosion of her feathers covers her.
 */
function die(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const crash = keys(
    [
      [0, 0],
      [0.32, 1],
      [0.85, 1],
      [1.1, 0],
    ],
    t,
  );
  const flee = ease((t - 1.1) / 0.7);
  const wild = wave(t, 5.5);
  const gone = t >= BOSS_DEATH_MOTION_SECONDS - 0.1;
  const shake = 0.6 + crash;
  return {
    parts: addPoses(
      alive(input),
      wingsOf(
        1,
        0.14 - 0.5 * crash + 0.34 * wild * (0.25 + flee),
        0.5 * crash - 0.25 * wild * flee,
      ),
      headOf(input, { lid: 1, beak: 0.55 + 0.45 * wave(t, 4.3), pupil: 0.5 }),
      {
        figure: {
          move: [
            shake * 4 * wave(t, 21),
            shake * 3 * wave(t, 17, 0.3) + 40 * crash - 130 * flee,
            0,
          ],
          turn: [0, 0, 0.24 * crash + 0.1 * wild * flee],
          grow: gone ? 0 : 1 - 0.1 * crash + 0.24 * flee,
        },
        head: { turn: [0, 0, 0.5 * crash] },
        tail: { grow: [1.5, 1, 1], turn: [0, 0, -0.3 * crash] },
      },
    ),
    flash: gone ? 1 : 0.25 * (1 - ease(t / 0.25)) + (wave(t, 3 + 5 * t) > 0.72 ? 0.05 : 0),
  };
}

function poseOf(input: FigureInput): Pose {
  switch (input.motion) {
    case "roar":
      return scream(input, FOG_CROW.roarSeconds, false);
    case "rage":
      return scream(input, FOG_CROW.rageSeconds, true);
    case "crowfly":
      return fly(input, 1.1);
    case "crowfall":
      return fly(input, 3);
    case "crowhop":
      return hop(input);
    case "crowaim":
      return aim(input);
    case "crowpeck":
      return peck(input);
    case "crowtoss":
      return toss(input);
    case "crowspread":
      return spread(input);
    case "crowbeat":
      return beat(input);
    case "crowcrave":
      return crave(input);
    case "crowcall":
      return call(input);
    default:
      return watch(input);
  }
}

function pose(input: FigureInput): FigurePose {
  if (input.motion === "death") return die(input);
  // Her feathers are dark, and she is large: a full flash makes a pale ghost of her.
  return { parts: poseOf(input), flash: 0.09 * bossFlash(0, input) };
}

export const fogCrow: Figure = {
  name: "fogcrow",
  label: "Nebelkrähe",
  spec: { root, shine: 0 },
  motions: [
    { name: "crowwatch", label: "Lauern", seconds: null },
    { name: "roar", label: "Schrei", seconds: FOG_CROW.roarSeconds },
    { name: "rage", label: "Wutschrei", seconds: FOG_CROW.rageSeconds },
    { name: "crowfly", label: "Fliegen", seconds: null },
    { name: "crowfall", label: "Herabstoßen", seconds: null },
    { name: "crowhop", label: "Hüpfen", seconds: FOG_CROW.hopSeconds },
    { name: "crowaim", label: "Zielen", seconds: null },
    { name: "crowpeck", label: "Hacken", seconds: null },
    { name: "crowtoss", label: "Werfen", seconds: FOG_CROW.toss.tossSeconds },
    { name: "crowspread", label: "Flügel öffnen", seconds: null },
    { name: "crowbeat", label: "Flügelschlag", seconds: null },
    { name: "crowcrave", label: "Glitzerding!", seconds: null },
    { name: "crowcall", label: "Schwarm rufen", seconds: FOG_CROW.flock.callSeconds },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
