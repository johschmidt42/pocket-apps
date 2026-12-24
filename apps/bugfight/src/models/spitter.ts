import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// A spitting spider ("Speispinne", Scytodes) from above: +y is its head. Its marks: its front body is a high round dome, as
// large as its back body, because the glue is in it. Both are pale, with dark spots and stripes in a pattern. Its legs are thin
// and long, with dark bands: it walks slowly, as on tiptoe.

export const SPITTER_COLORS = {
  pale: "#c09a64",
  light: "#e0bd86",
  spot: "#4b3029",
  brown: "#7c5a45",
  leg: "#b98f5c",
  band: "#5b4034",
  jaw: "#6a4238",
  eye: "#c3352f",
  glint: "#ffe2d2",
  glue: "#e58aa4",
};
const C = SPITTER_COLORS;

/** A thin leg with a dark band at each joint. */
function leg(name: string, at: Vec3, arm: number, bend: number, long: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, arm],
    shape: { kind: "capsule", radius: 1.9, length: long },
    shapeAt: [0, long * 0.55, 0],
    color: C.leg,
    parts: [
      {
        name: `band-${name}-right`,
        at: [0, long * 0.96, 0.4],
        shape: { kind: "sphere", size: [2.4, 3.4, 2.3] },
        color: C.band,
        outline: false,
      },
      {
        name: `shin-${name}-right`,
        at: [0, long * 1.08, 0],
        turn: [0, 0, bend],
        shape: { kind: "capsule", radius: 1.4, length: long * 1.05 },
        shapeAt: [0, long * 0.55, 0],
        color: C.leg,
        parts: [
          {
            name: `ankle-${name}-right`,
            at: [0, long * 0.72, 0.3],
            shape: { kind: "sphere", size: [1.8, 3, 1.8] },
            color: C.band,
            outline: false,
          },
          {
            name: `foot-${name}-right`,
            at: [0, long * 1.1, 0],
            turn: [0, 0, bend * 0.4],
            shape: { kind: "capsule", radius: 0.95, length: 6 },
            shapeAt: [0, 3, 0],
            color: C.band,
          },
        ],
      },
    ],
  };
}

/** A dark spot on a body. */
const spot = (name: string, at: Vec3, turn: number, size: Vec3): Part => ({
  name,
  at,
  turn: [0, 0, turn],
  shape: { kind: "sphere", size },
  color: C.spot,
  outline: false,
});

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("one", [6, 13, -2], -0.62, 0.55, 23)),
        ...pair(leg("two", [9, 9, -2], -1.2, 0.35, 20)),
        ...pair(leg("three", [9, 4, -2], -1.85, -0.35, 18)),
        ...pair(leg("four", [7, 0, -2], -2.5, -0.3, 22)),
        {
          name: "belly",
          at: [0, -4, 0],
          shape: { kind: "sphere", size: [14.5, 16, 11] },
          shapeAt: [0, -12, 0],
          color: C.pale,
          parts: [
            ...[0, 1, 2, 3].flatMap((index) =>
              pair(
                spot(
                  `belly-bar-${String(index)}-right`,
                  [5.4 - index * 0.7, -4 - index * 5.4, 9.5 - Math.abs(index - 1.4) * 1.2],
                  1.15,
                  [1.6, 4.6 - index * 0.6, 1.1],
                ),
              ),
            ),
            ...pair(spot("belly-dot-front-right", [11, -8.4, 5.9], 0.2, [1.5, 2.4, 1])),
            ...pair(spot("belly-dot-back-right", [10.4, -15.6, 5.8], -0.3, [1.6, 2.2, 1])),
          ],
        },
        {
          name: "dome",
          at: [0, 9.5, 3],
          shape: { kind: "sphere", size: [15.5, 15.5, 14] },
          color: C.pale,
          parts: [
            {
              name: "dome-top",
              at: [-1.5, 1.5, 10],
              shape: { kind: "sphere", size: [8, 8.4, 4.4] },
              color: C.light,
              outline: false,
            },
            // The pattern of the dome: two bows, as a lyre, and spots around them.
            ...pair(spot("lyre-front-right", [3.6, 5.6, 12.6], -0.42, [1.5, 4.6, 1])),
            ...pair(spot("lyre-back-right", [5.2, -2.6, 12.4], 0.36, [1.6, 5, 1])),
            ...pair(spot("dome-dot-front-right", [9.8, 6.4, 8.4], 0.7, [1.7, 2.6, 1.2])),
            ...pair(spot("dome-dot-side-right", [12, -0.6, 7.6], 0, [1.6, 2.9, 1.2])),
            ...pair(spot("dome-dot-back-right", [8.8, -8.2, 8], -0.7, [1.8, 2.7, 1.2])),
            ...pair({
              name: "jaw-right",
              at: [3.3, 14.6, -1],
              turn: [0, 0, 0.1],
              shape: { kind: "sphere", size: [3.1, 5.4, 3.4] },
              color: C.jaw,
              parts: [
                {
                  // The drop of glue at its fang.
                  name: "glue-right",
                  at: [-0.6, 5, 0.6],
                  shape: { kind: "sphere", size: [2.2, 2.4, 2.2] },
                  color: C.glue,
                  shine: 0.9,
                  shines: true,
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "eye-right",
              at: [4.4, 11, 7.2],
              shape: { kind: "sphere", size: [2.7, 2.6, 2.3] },
              color: C.eye,
              shine: 0.9,
              shines: true,
              parts: [
                {
                  name: "glint-right",
                  at: [-0.6, 0.9, 1.9],
                  shape: { kind: "sphere", size: [1, 1, 0.6] },
                  color: C.glint,
                  surface: "flat",
                  outline: false,
                  shines: true,
                },
              ],
            }),
            ...pair({
              name: "small-eye-right",
              at: [8.6, 9.4, 6.4],
              shape: { kind: "sphere", size: [1.6, 1.6, 1.4] },
              color: C.eye,
              shine: 0.9,
              shines: true,
              outline: false,
            }),
            ...pair({
              name: "brow-right",
              at: [5, 9.2, 9.8],
              turn: [0, 0, 0.52],
              shape: { kind: "sphere", size: [4.3, 1.3, 1.1] },
              color: C.spot,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

const LEGS = ["one", "two", "three", "four"] as const;

/** On tiptoe over the rope: the legs reach and pull in turns. */
function walking(time: number): Pose {
  const step = (index: number, side: number) => wave(time, 1.5, index * 0.25 + side * 0.5) * 0.2;
  return addPoses(
    {
      belly: { turn: [0, 0, 0.05 * wave(time, 1.5)] },
      dome: { grow: 1 + 0.015 * wave(time, 0.8) },
    },
    ...LEGS.map((name, index) =>
      bothSides(
        `leg-${name}-right`,
        { turn: [0, 0, step(index, 0)] },
        { turn: [0, 0, step(index, 1)] },
      ),
    ),
  );
}

/** Its dome swells and trembles, the glue comes to its fangs. `far` from 0 to 1. */
function swelling(time: number, far: number): Pose {
  const shake = wave(time, 13) * 0.05 * far;
  return addPoses(
    {
      dome: { grow: [1 + 0.27 * far + shake, 1 + 0.23 * far - shake, 1 + 0.25 * far] },
      belly: { grow: 1 - 0.08 * far },
      torso: { move: [0, -4 * far, 0] },
    },
    bothSides("leg-one-right", { turn: [0, 0, -0.2 * far] }),
    bothSides("jaw-right", { turn: [0, 0, -0.34 * far], grow: 1 + 0.2 * far }),
    bothSides("glue-right", { grow: 1 + 1.1 * far }),
    bothSides("eye-right", { grow: 1 + 0.25 * far }),
  );
}

/** Its head shakes fast from side to side while the glue flies. */
function spitting(t: number): Pose {
  const left = 1 - ease(t / 0.4);
  return addPoses(
    {
      torso: { move: [0, -7 * left, 0] },
      dome: {
        turn: [0, 0, Math.sin(t * 62) * 0.3 * left],
        grow: [1 - 0.12 * left, 1 + 0.12 * left, 1],
      },
    },
    bothSides("jaw-right", { turn: [0, 0, -0.5 * left], grow: 1 + 0.25 * left }),
    bothSides("glue-right", { grow: Math.max(1 - left, 0.01) }),
  );
}

function motionPose(input: FigureInput): Pose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "swell":
      return swelling(time, ease(t / 0.6));
    case "spit":
      return spitting(t);
    case "rest":
      return { dome: { grow: 0.93 + 0.03 * wave(time, 1.4) } };
    default:
      return walking(time);
  }
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  if (input.motion === "hit") {
    const dent = 1 - ease(t / 0.2);
    return {
      parts: addPoses(walking(time), {
        torso: { turn: [0, 0, 0.12 * dent] },
        dome: { grow: [1 + 0.12 * dent, 1 - 0.12 * dent, 1] },
      }),
      flash: dent * 0.75,
    };
  }
  if (input.motion === "death") {
    // Its dome runs out: it gets flat, the legs curl in.
    const curl = ease(t / 0.35);
    const small = keys(
      [
        [0, 1],
        [0.12, 1.2],
        [0.5, 0.92],
        [0.85, 0],
      ],
      t,
    );
    return {
      parts: addPoses(
        {
          torso: { turn: [0, 0, t * 1.4], grow: Math.max(small, 0.001) },
          dome: { grow: [1 + 0.2 * curl, 1 + 0.2 * curl, 1 - 0.5 * curl] },
        },
        ...LEGS.flatMap((name) => [
          bothSides(`leg-${name}-right`, { turn: [0, 0, 0.3 * curl] }),
          bothSides(`shin-${name}-right`, { turn: [0, 0, 1.9 * curl] }),
        ]),
      ),
      flash: 1 - ease(t / 0.12),
    };
  }
  return {
    parts: motionPose(input),
    flash: input.motion === "swell" ? Math.max(wave(t, 4.5), 0) * 0.2 : 0,
  };
}

export const spitter: Figure = {
  name: "spitter",
  label: "Speispinne",
  spec: { root, shine: 0.32 },
  motions: [
    { name: "walk", label: "Auf dem Seil", seconds: null },
    { name: "swell", label: "Anschwellen", seconds: null },
    { name: "spit", label: "Speien", seconds: 0.45 },
    { name: "rest", label: "Verschnaufen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.85 },
  ],
  pose,
};
