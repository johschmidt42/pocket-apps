import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// A crab spider ("Krabbenspinne", Misumena vatia) from above: +y is its head. Its marks: a smooth, very broad back body that
// is widest at its end, a small front body, two pairs of long, strong front legs that it holds wide open in a bow, as the
// claws of a crab, and two pairs of short hind legs. Two dull red bands run along the sides of its back. Its eyes are small
// dark beads that glint. It is built in the yellow of a petal. The view dyes it (`dye` in `render/enemy-looks.ts`).

export const CRAB_SPIDER_COLORS = {
  yellow: "#d8b24a",
  shade: "#b98f35",
  light: "#ead08a",
  band: "#a8505a",
  leg: "#d0a946",
  tip: "#8f6b2c",
  eye: "#3a1416",
  glint: "#fff1e0",
  brow: "#6b4a22",
};
const C = CRAB_SPIDER_COLORS;

/** A front leg: a thick arm out to the side, and a long shin that bends to the front in a bow, with a dark tip. */
function claw(name: string, at: Vec3, arm: number, bend: number, long: number): Part {
  return {
    name: `claw-${name}-right`,
    at,
    turn: [0, 0, arm],
    shape: { kind: "sphere", size: [3.9, long * 0.56, 3.6] },
    shapeAt: [0, long * 0.5, 0],
    color: C.leg,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, long, 0],
        turn: [0, 0, bend],
        shape: { kind: "sphere", size: [2.9, long * 0.5, 2.8] },
        shapeAt: [0, long * 0.44, 0],
        color: C.light,
        parts: [
          {
            name: `hook-${name}-right`,
            at: [0, long * 0.86, 0],
            turn: [0, 0, bend * 0.55],
            shape: { kind: "sphere", size: [1.8, long * 0.24, 1.8] },
            shapeAt: [0, long * 0.2, 0],
            color: C.tip,
          },
        ],
      },
    ],
  };
}

/** A short hind leg that holds the petal. */
function holder(name: string, at: Vec3, arm: number, bend: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, arm],
    shape: { kind: "capsule", radius: 2, length: 9 },
    shapeAt: [0, 5, 0],
    color: C.leg,
    parts: [
      {
        name: `foot-${name}-right`,
        at: [0, 11, 0],
        turn: [0, 0, bend],
        shape: { kind: "capsule", radius: 1.4, length: 8 },
        shapeAt: [0, 4, 0],
        color: C.light,
      },
    ],
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(holder("three", [8, 3, -2], -1.9, -0.5)),
        ...pair(holder("four", [7, 0, -2], -2.5, 0.5)),
        ...pair(claw("two", [8, 9, -1], -1.5, 1.2, 21)),
        ...pair(claw("one", [6, 14, 0], -1.0, 1.25, 25)),
        {
          name: "belly",
          at: [0, 0, 1],
          parts: [
            {
              name: "belly-front",
              at: [0, -9, 0],
              shape: { kind: "sphere", size: [16, 13, 9.5] },
              color: C.yellow,
            },
            {
              name: "belly-back",
              at: [0, -19, 0.5],
              shape: { kind: "sphere", size: [25, 14.5, 10.5] },
              color: C.yellow,
              parts: [
                // Two pale chevrons in the middle of its back.
                ...[4, -3].flatMap((y, index) =>
                  pair({
                    name: `chevron-${String(index)}-right`,
                    at: [3.6 + index * 0.6, y, 9.6 - index * 0.2],
                    turn: [0, 0.2, 0.95],
                    shape: { kind: "sphere", size: [1.5, 5 + index, 1.1] },
                    color: C.light,
                    outline: false,
                  }),
                ),
                ...pair({
                  name: "band-right",
                  at: [18.6, 2.6, 6.2],
                  turn: [0, 0.75, 0.28],
                  shape: { kind: "sphere", size: [2.6, 9, 1.8] },
                  color: C.band,
                  outline: false,
                  // It keeps its color when the view dyes the body.
                  shines: true,
                }),
                ...pair({
                  name: "dot-front-right",
                  at: [9.6, 7.4, 7.6],
                  shape: { kind: "sphere", size: [1.3, 1.3, 0.9] },
                  color: C.shade,
                  outline: false,
                }),
                ...pair({
                  name: "dot-back-right",
                  at: [12, -1.2, 9],
                  shape: { kind: "sphere", size: [1.6, 1.6, 0.9] },
                  color: C.shade,
                  outline: false,
                }),
              ],
            },
          ],
        },
        {
          name: "chest",
          at: [0, 9, 2],
          shape: { kind: "sphere", size: [12, 11.5, 8] },
          color: C.yellow,
          parts: [
            // The two dark sides of its front body, and its two short jaws.
            ...pair({
              name: "chest-side-right",
              at: [6.6, -1.6, 5.4],
              turn: [0, 0.6, 0.16],
              shape: { kind: "sphere", size: [2.6, 7, 1.6] },
              color: C.shade,
              outline: false,
            }),
            ...pair({
              name: "jaw-right",
              at: [2.5, 10.4, 2.4],
              turn: [0, 0, 0.12],
              shape: { kind: "sphere", size: [2.4, 4.2, 2.6] },
              color: C.shade,
            }),
            ...pair({
              name: "eye-right",
              at: [4.4, 8, 5],
              shape: { kind: "sphere", size: [2.8, 2.9, 2.6] },
              color: C.eye,
              shine: 0.9,
              shines: true,
              parts: [
                {
                  name: "glint-right",
                  at: [-0.6, 1, 2.3],
                  shape: { kind: "sphere", size: [1.25, 1.25, 0.7] },
                  color: C.glint,
                  surface: "flat",
                  outline: false,
                  shines: true,
                },
              ],
            }),
            ...pair({
              name: "small-eye-right",
              at: [8.4, 5.6, 4.4],
              shape: { kind: "sphere", size: [1.6, 1.6, 1.5] },
              color: C.eye,
              shine: 0.9,
              shines: true,
              outline: false,
            }),
            ...pair({
              // A dark brow: low at the middle, an angry look.
              name: "brow-right",
              at: [4.8, 5.2, 7],
              turn: [0, 0, 0.5],
              shape: { kind: "sphere", size: [3.6, 1.1, 1] },
              color: C.brow,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** It lurks: it breathes slowly, and one claw moves a little. */
function lurking(time: number): Pose {
  return addPoses(
    { belly: { grow: 1 + wave(time, 0.6) * 0.022 } },
    bothSides(
      "claw-one-right",
      { turn: [0, 0, wave(time, 0.5) * 0.05] },
      { turn: [0, 0, wave(time, 0.43, 0.4) * 0.05] },
    ),
    bothSides(
      "shin-two-right",
      { turn: [0, 0, wave(time, 0.7, 0.2) * 0.06] },
      { turn: [0, 0, wave(time, 0.6, 0.7) * 0.06] },
    ),
  );
}

/** It rears: the claws go up and wide open, the body pulls back, and it trembles. `far` from 0 to 1. */
function rearing(time: number, far: number): Pose {
  const shake = wave(time, 17) * 0.05 * far;
  return addPoses(
    {
      torso: { move: [0, -6 * far, 0], grow: [1 + 0.08 * far, 1 - 0.06 * far, 1 + 0.1 * far] },
    },
    bothSides("claw-one-right", { turn: [0, 0, -0.42 * far + shake], grow: 1 + 0.16 * far }),
    bothSides("shin-one-right", { turn: [0, 0, -0.55 * far] }),
    bothSides("claw-two-right", { turn: [0, 0, -0.2 * far - shake], grow: 1 + 0.1 * far }),
    bothSides("shin-two-right", { turn: [0, 0, -0.4 * far] }),
    bothSides("eye-right", { grow: 1 + 0.35 * far }),
    bothSides("brow-right", { turn: [0, 0, 0.25 * far] }),
  );
}

/** In its leap: long, the claws stretched to the front, the hind legs behind it. */
function leaping(): Pose {
  return addPoses(
    { torso: { grow: [0.9, 1.14, 1] } },
    bothSides("claw-one-right", { turn: [0, 0, 0.62] }),
    bothSides("shin-one-right", { turn: [0, 0, -0.75] }),
    bothSides("claw-two-right", { turn: [0, 0, 0.8] }),
    bothSides("shin-two-right", { turn: [0, 0, -0.75] }),
    bothSides("leg-three-right", { turn: [0, 0, -0.7] }),
    bothSides("leg-four-right", { turn: [0, 0, -0.35] }),
    bothSides("eye-right", { grow: 1.3 }),
  );
}

/** The claws clap together in front of its head, two times. */
function snapping(t: number): Pose {
  const shut = keys(
    [
      [0, 0],
      [0.07, 1],
      [0.17, 0.2],
      [0.25, 1],
      [0.42, 0.2],
    ],
    t,
  );
  return addPoses(
    bothSides("claw-one-right", { turn: [0, 0, 0.1 + 0.42 * shut] }),
    bothSides("shin-one-right", { turn: [0, 0, 0.35 * shut] }),
    bothSides("claw-two-right", { turn: [0, 0, 0.35 * shut] }),
    bothSides("shin-two-right", { turn: [0, 0, 0.3 * shut] }),
    { torso: { grow: [1 + 0.05 * shut, 1 - 0.05 * shut, 1] } },
  );
}

/** Up its thread: the legs reach and pull in turns. */
function reeling(time: number): Pose {
  const pull = wave(time, 4.5);
  return addPoses(
    bothSides(
      "claw-one-right",
      { turn: [0, 0, 0.55 + pull * 0.3] },
      { turn: [0, 0, 0.55 - pull * 0.3] },
    ),
    bothSides(
      "claw-two-right",
      { turn: [0, 0, 0.35 - pull * 0.3] },
      { turn: [0, 0, 0.35 + pull * 0.3] },
    ),
    { belly: { turn: [0, 0, pull * 0.05] } },
  );
}

/** It hangs in the open: the legs row in the air. */
function helpless(time: number): Pose {
  return addPoses(
    { torso: { turn: [0, 0, wave(time, 0.9) * 0.22], grow: 0.98 + 0.03 * wave(time, 3) } },
    bothSides(
      "claw-one-right",
      { turn: [0, 0, wave(time, 3.1) * 0.4] },
      { turn: [0, 0, wave(time, 2.7, 0.4) * 0.4] },
    ),
    bothSides(
      "claw-two-right",
      { turn: [0, 0, wave(time, 3.6, 0.5) * 0.4] },
      { turn: [0, 0, wave(time, 3.3, 0.1) * 0.4] },
    ),
    bothSides(
      "leg-four-right",
      { turn: [0, 0, wave(time, 4) * 0.4] },
      { turn: [0, 0, wave(time, 3.7, 0.3) * 0.4] },
    ),
    bothSides("brow-right", { turn: [0, 0, -0.9], move: [0, 1.2, 0] }),
    bothSides("eye-right", { grow: 1.25 }),
  );
}

function motionPose(input: FigureInput): Pose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "rear":
      return addPoses(lurking(time), rearing(time, ease(t / 0.22)));
    case "leap":
      return leaping();
    case "snap":
      return snapping(t);
    case "reel":
      return reeling(time);
    case "dangle":
      return helpless(time);
    default:
      return lurking(time);
  }
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  // It is small in its parts: the figure is a little larger than its hit area.
  const size: Pose = { body: { grow: 1.12 } };
  if (input.motion === "hit") {
    const dent = 1 - ease(t / 0.2);
    return {
      parts: addPoses(size, lurking(time), {
        torso: { grow: [1 + 0.12 * dent, 1 - 0.12 * dent, 1], turn: [0, 0, 0.14 * dent] },
      }),
      flash: dent * 0.75,
    };
  }
  if (input.motion === "death") {
    // It turns on its back, its legs curl in over it as a dry flower, and it shrinks.
    const curl = ease(t / 0.3);
    const small = keys(
      [
        [0, 1],
        [0.1, 1.18],
        [0.5, 0.95],
        [0.8, 0],
      ],
      t,
    );
    return {
      parts: addPoses(
        size,
        { torso: { turn: [0, Math.PI * curl, t * 1.6], grow: Math.max(small, 0.001) } },
        bothSides("claw-one-right", { turn: [0, 0, 0.7 * curl] }),
        bothSides("shin-one-right", { turn: [0, 0, 1.2 * curl] }),
        bothSides("claw-two-right", { turn: [0, 0, 0.8 * curl] }),
        bothSides("shin-two-right", { turn: [0, 0, 1.3 * curl] }),
      ),
      flash: 1 - ease(t / 0.12),
    };
  }
  const blink = input.motion === "rear" ? clamp(wave(t, 5), 0, 1) * 0.22 : 0;
  return { parts: addPoses(size, motionPose(input)), flash: blink };
}

export const crabspider: Figure = {
  name: "crabspider",
  label: "Krabbenspinne",
  spec: { root, shine: 0.22 },
  motions: [
    { name: "lurk", label: "Lauern", seconds: null },
    { name: "rear", label: "Drohen", seconds: null },
    { name: "leap", label: "Springen", seconds: null },
    { name: "snap", label: "Zuschnappen", seconds: null },
    { name: "reel", label: "Klettern", seconds: null },
    { name: "dangle", label: "Hilflos hängen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.8 },
  ],
  pose,
};
