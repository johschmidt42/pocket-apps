import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// A robber fly ("Raubfliege", Asilidae) from above: +y is its head. Its marks: a slim body with a high, round chest and a
// very long tail that gets thin to its tip, with gold brown bands; two big eyes with a deep notch between them; a stiff
// cream beard under them, and a black dagger of a mouth in the beard; long, strong legs with bristles; two narrow, smoky
// wings that lie back along the tail.

export const ROBBER_FLY_COLORS = {
  chest: "#7d6b53",
  chestLight: "#a08a68",
  stripe: "#3b3026",
  tail: "#4c3d30",
  band: "#bd9150",
  eye: "#7a2f22",
  eyeLight: "#b4553a",
  beard: "#e9d9b2",
  dagger: "#1d1714",
  leg: "#5a4029",
  shin: "#a8713a",
  bristle: "#2a211b",
  wing: "#d9cdb6",
  vein: "#6d5c49",
};
const C = ROBBER_FLY_COLORS;

/** Short bristles along a leg: each one stands off to the outside. */
const bristles = (name: string, places: number[]): Part[] =>
  places.map((y, index) => ({
    name: `${name}-bristle-${String(index)}-right`,
    at: [1, y, 0.4],
    turn: [0, 0, -0.9],
    shape: { kind: "capsule", radius: 0.42, length: 3.6 },
    shapeAt: [0, 1.8, 0],
    color: C.bristle,
    outline: false,
  }));

/** A leg of three parts, with a dark thigh and a gold brown shin. */
function leg(name: string, at: Vec3, thigh: number, knee: number, long: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, thigh],
    shape: { kind: "sphere", size: [2.3, long * 0.56, 2.2] },
    shapeAt: [0, long * 0.5, 0],
    color: C.leg,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, long, 0],
        turn: [0, 0, knee],
        shape: { kind: "capsule", radius: 1.35, length: long * 0.9 },
        shapeAt: [0, long * 0.46, 0],
        color: C.shin,
        parts: [
          ...bristles(name, [long * 0.3, long * 0.7]),
          {
            name: `foot-${name}-right`,
            at: [0, long * 0.95, 0],
            turn: [0, 0, knee * 0.4],
            shape: { kind: "capsule", radius: 0.95, length: long * 0.34 },
            shapeAt: [0, long * 0.18, 0],
            color: C.bristle,
          },
        ],
      },
    ],
  };
}

/** The tail: seven segments, each one on the one before it, so that the tail bends. */
function tail(index: number): Part {
  const wide = 8.2 - index * 1.02;
  const long = 7.2 - index * 0.32;
  const last = index === 6;
  return {
    name: `tail-${String(index)}`,
    at: [0, index === 0 ? -7 : -(long * 1.16), index === 0 ? 0 : -0.1],
    shape: { kind: "sphere", size: [wide, long, wide * 0.92] },
    shapeAt: [0, -long * 0.6, 0],
    color: C.tail,
    parts: [
      {
        name: `band-${String(index)}`,
        at: [0, -long * 1.02, wide * 0.2],
        shape: { kind: "sphere", size: [wide * 0.9, 1.7, wide * 0.78] },
        color: C.band,
        outline: false,
      },
      ...(last
        ? [
            {
              name: "tail-tip",
              at: [0, -long * 1.5, 0],
              shape: { kind: "sphere", size: [1.1, 4.4, 1.1] },
              color: C.dagger,
            } satisfies Part,
          ]
        : [tail(index + 1)]),
    ],
  };
}

const vein = (name: string, x: number, y: number, turn: number, long: number): Part => ({
  name,
  at: [x, y, 0.5],
  turn: [0, 0, turn],
  shape: { kind: "capsule", radius: 0.4, length: long },
  color: C.vein,
  outline: false,
});

const wing: Part = {
  name: "wing-right",
  at: [6.5, 6, 7],
  turn: [0, 0, -2.72],
  shape: { kind: "sphere", size: [6.4, 23, 0.5] },
  shapeAt: [0, 23, 0],
  color: C.wing,
  surface: "wing",
  parts: [
    vein("vein-edge-right", -5.2, 21, 0.06, 32),
    vein("vein-mid-right", -1, 24, -0.03, 36),
    vein("vein-side-right", 2.6, 27, -0.12, 24),
    vein("vein-cross-right", 0.6, 30, 1.1, 5),
  ],
};

/** The beard: stiff hairs in a fan in front of the face. */
const beard: Part[] = [0.35, 1.7, 3.2, 4.6].flatMap((x, index) =>
  pair({
    name: `beard-${String(index)}-right`,
    at: [x, 3.6, 1.4 + (index % 2) * 1.2],
    turn: [0.25, 0, -x * 0.13],
    shape: { kind: "capsule", radius: 0.95, length: 5.4 - index * 0.7 },
    shapeAt: [0, 2.6, 0],
    color: C.beard,
    outline: index === 3,
  }),
);

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [6, 12, -4], -0.75, 0.75, 14)),
        ...pair(leg("mid", [8, 6, -4], -1.45, 0.5, 15)),
        ...pair(leg("hind", [7, -1, -4], -2.35, -0.35, 18)),
        tail(0),
        ...pair(wing),
        {
          name: "chest",
          at: [0, 4, 1.5],
          shape: { kind: "sphere", size: [10.6, 12.4, 10.5] },
          color: C.chest,
          parts: [
            {
              name: "chest-light",
              at: [0, 1.4, 8.6],
              shape: { kind: "sphere", size: [5.8, 7.4, 2.3] },
              color: C.chestLight,
              outline: false,
            },
            {
              name: "stripe",
              at: [0, 0.8, 10.6],
              shape: { kind: "sphere", size: [1.3, 7.8, 0.9] },
              color: C.stripe,
              outline: false,
            },
            ...pair({
              name: "stripe-right",
              at: [5, 0, 8.9],
              turn: [0, 0.5, 0.1],
              shape: { kind: "sphere", size: [1.2, 5.8, 0.9] },
              color: C.stripe,
              outline: false,
            }),
            ...[7, 0, -6].flatMap((y, index) =>
              pair({
                name: `chest-bristle-${String(index)}-right`,
                at: [8, y, 5],
                turn: [0, 0.4, -1.9 + index * -0.25],
                shape: { kind: "capsule", radius: 0.5, length: 4.6 },
                shapeAt: [0, 2.6, 0],
                color: C.bristle,
                outline: false,
              }),
            ),
          ],
        },
        {
          name: "head",
          at: [0, 19.5, 1.5],
          shape: { kind: "sphere", size: [7.6, 4.6, 5.6] },
          color: C.chest,
          parts: [
            {
              name: "dagger",
              at: [0, 5, 0],
              shape: { kind: "sphere", size: [1.5, 7.4, 1.5] },
              shapeAt: [0, 4.6, 0],
              color: C.dagger,
              shine: 0.6,
            },
            ...beard,
            ...pair({
              name: "eye-right",
              at: [6.6, 0.9, 1.8],
              turn: [0, 0, -0.2],
              shape: { kind: "sphere", size: [5, 6, 5.6] },
              color: C.eye,
              shine: 0.8,
              shines: true,
              parts: [
                {
                  name: "eye-light-right",
                  at: [-0.8, 1.6, 4],
                  shape: { kind: "sphere", size: [2.6, 3, 1.7] },
                  color: C.eyeLight,
                  outline: false,
                  shines: true,
                },
              ],
            }),
            ...pair({
              name: "feeler-right",
              at: [1.8, 2, 5],
              turn: [0, 0, -0.45],
              shape: { kind: "capsule", radius: 0.6, length: 6.5 },
              shapeAt: [0, 3.4, 0],
              color: C.dagger,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** The beat of the wings: they spread by `wide` radians, and tremble fast. */
function beating(time: number, wide: number): Pose {
  return bothSides("wing-right", {
    turn: [0, 0.3 * wave(time, 21), wide + 0.16 * wave(time, 27)],
  });
}

/** The bend of the tail to a side. */
function bendTail(side: number): Pose {
  const pose: Pose = {};
  for (let index = 1; index < 7; index++)
    pose[`tail-${String(index)}`] = { turn: [0, 0, side * (0.4 + index * 0.12)] };
  return pose;
}

/** It hovers: the legs hang, the tail sways slowly. */
function hovering(time: number): Pose {
  return addPoses(
    beating(time, 0.95),
    bendTail(wave(time, 0.55) * 0.1),
    { head: { turn: [0, 0, wave(time, 0.35) * 0.12] } },
    bothSides(
      "leg-hind-right",
      { turn: [0, 0, wave(time, 0.8) * 0.06] },
      { turn: [0, 0, wave(time, 0.7, 0.4) * 0.06] },
    ),
  );
}

/** It aims: the body pulls back, the legs open as a basket, the beard stands up. `far` from 0 to 1. */
function aiming(time: number, far: number): Pose {
  return addPoses(
    beating(time, 0.95 + 0.25 * far),
    { torso: { move: [0, -5 * far, 0], grow: [1 + 0.06 * far, 1 - 0.06 * far, 1] } },
    bothSides("leg-front-right", { turn: [0, 0, 0.3 * far], grow: 1 + 0.12 * far }),
    bothSides("shin-front-right", { turn: [0, 0, 0.35 * far] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.45 * far] }),
    bothSides("eye-right", { grow: 1 + 0.12 * far }),
    ...[0, 1, 2, 3].map((index) =>
      bothSides(`beard-${String(index)}-right`, { grow: [1, 1 + 0.35 * far, 1] }),
    ),
  );
}

/** The arrow: long and thin, the wings back, the front legs stretched to the prey. */
function arrow(time: number): Pose {
  return addPoses(
    beating(time, 0.25),
    { torso: { grow: [0.8, 1.26, 1] } },
    bothSides("leg-front-right", { turn: [0, 0, 0.62] }),
    bothSides("shin-front-right", { turn: [0, 0, -0.6] }),
    bothSides("leg-mid-right", { turn: [0, 0, -1.3] }),
    bothSides("shin-mid-right", { turn: [0, 0, -0.5] }),
    bothSides("leg-hind-right", { turn: [0, 0, -0.65] }),
    bothSides("shin-hind-right", { turn: [0, 0, 0.35] }),
  );
}

/** It missed: it brakes with wide wings, reels, and its tail swings around. */
function braking(time: number, t: number): Pose {
  const reel = Math.exp(-t * 1.1);
  return addPoses(
    bothSides("wing-right", { turn: [0, 0.35 * wave(time, 11), 1.25] }),
    bendTail(wave(t, 1.4) * 0.42 * reel),
    {
      torso: {
        turn: [0, 0, wave(t, 1.4, 0.2) * 0.4 * reel],
        grow: [1 + 0.1 * reel, 1 - 0.12 * reel, 1],
      },
      head: { turn: [0, 0, wave(t, 2.1) * 0.35 * reel] },
    },
    bothSides("leg-front-right", { turn: [0, 0, -0.4] }),
    bothSides("leg-hind-right", { turn: [0, 0, 0.5 + 0.15 * wave(time, 2)] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  const size: Pose = { body: { grow: 1.24 } };
  switch (input.motion) {
    case "aim":
      return {
        parts: addPoses(size, aiming(time, ease(t / 0.35)), { head: { turn: [0, 0, 0] } }),
        flash: 0,
      };
    case "lock":
      return {
        parts: addPoses(size, aiming(time, 1), {
          torso: { move: [wave(t, 24) * 0.9, -5 * ease(t / 0.2), 0] },
        }),
        flash: 0.28 * (0.5 + 0.5 * wave(t, 8)),
      };
    case "strike":
      return { parts: addPoses(size, arrow(time)), flash: 0 };
    case "brake":
      return { parts: addPoses(size, braking(time, t)), flash: 0 };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(size, hovering(time), {
          torso: { grow: [1 + 0.14 * dent, 1 - 0.12 * dent, 1], turn: [0, 0, 0.2 * dent] },
        }),
        flash: dent * 0.75,
      };
    }
    case "death": {
      // It spins down with stiff legs, and its tail curls up.
      const small = keys(
        [
          [0, 1],
          [0.1, 1.15],
          [0.45, 0.95],
          [0.75, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          size,
          bendTail(0.75 * ease(t / 0.35)),
          bothSides("wing-right", { turn: [0, 0, 1.1] }),
          bothSides("leg-front-right", { turn: [0, 0, 0.5 * ease(t / 0.3)] }),
          { torso: { turn: [0, 0, t * 11], grow: Math.max(small, 0.001) } },
        ),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: addPoses(size, hovering(time)), flash: 0 };
  }
}

export const robberfly: Figure = {
  name: "robberfly",
  label: "Raubfliege",
  spec: { root, shine: 0.2 },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "aim", label: "Zielen", seconds: null },
    { name: "lock", label: "Ziel fest", seconds: null },
    { name: "strike", label: "Angriff", seconds: null },
    { name: "brake", label: "Wenden", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.75 },
  ],
  pose,
};
