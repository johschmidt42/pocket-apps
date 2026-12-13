import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The ball roller ("Matter Pillenwälzer", Sisyphus schaefferi): a small dark beetle with a short, high, egg-shaped back,
// a round neck shield, a flat shovel at its head, and very long bent hind legs. It rolls its ball backwards: its front
// legs walk on the ground, its head is down, and its hind legs push the ball behind it. The player sees it from above: +z
// is up to the camera, the head is at +y, and the ball is at -y. The view turns the figure. No pose moves the top part
// "body".

const COVER = "#39435e";
const COVER_LIGHT = "#8fa3c8";
const SHIELD = "#2b3350";
const HEAD = "#343d5a";
const LEG = "#55618a";
const FEELER = "#b98a6a";
const EYE = "#fffdf2";
const PUPIL = "#14141a";

/** A leg of two parts and a foot. The angles are for the right side: more than 0 turns it back. */
function leg(name: string, at: Vec3, angles: [number, number], lengths: [number, number]): Part {
  const [thigh, shin] = lengths;
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, -angles[0]],
    shape: { kind: "capsule", radius: 2, length: thigh },
    shapeAt: [0, thigh / 2, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, thigh + 1, 0],
        turn: [0, 0, -angles[1]],
        shape: { kind: "capsule", radius: 1.5, length: shin },
        shapeAt: [0, shin / 2, 0],
        color: LEG,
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
        ...pair(leg("front", [8, 13, -2], [0.95, -0.75], [8, 10])),
        ...pair(leg("mid", [11, 2, -2], [1.75, 0.5], [10, 12])),
        // The long hind legs: out to the side, then in a wide bend back to the ball.
        ...pair(leg("rear", [9, -8, 1], [2.05, 0.95], [17, 21])),
        {
          name: "belly",
          at: [0, -5, 0],
          shape: { kind: "sphere", size: [15.5, 17, 10] },
          color: SHIELD,
          shine: 0.6,
        },
        ...pair({
          name: "cover-right",
          at: [6, -6, 3],
          turn: [0, 0, 0.1],
          shape: { kind: "sphere", size: [8.6, 15.5, 9.5] },
          color: COVER,
          shine: 0.9,
          parts: [-2.6, 2.2].map((x, index) => ({
            name: `furrow-${String(index + 1)}-right`,
            at: [x, 0, 9.2 - Math.abs(x) * 0.5],
            shape: { kind: "capsule", radius: 0.5, length: 17 - index * 4 },
            color: COVER_LIGHT,
            surface: "flat",
            outline: false,
          })),
        }),
        {
          name: "neck-shield",
          at: [0, 12.5, 3],
          shape: { kind: "sphere", size: [13.5, 9.5, 8] },
          color: SHIELD,
          shine: 0.9,
        },
        {
          name: "head",
          at: [0, 21.5, 1],
          shape: { kind: "sphere", size: [9, 6.5, 4.5] },
          color: HEAD,
          shine: 0.7,
          parts: [
            {
              // The flat shovel at the front of the head, with two teeth.
              name: "shovel",
              at: [0, 3.2, -0.5],
              shape: { kind: "sphere", size: [7.6, 5, 2.4] },
              color: LEG,
            },
            ...pair({
              name: "tooth-right",
              at: [2.6, 7.6, -0.5],
              shape: { kind: "sphere", size: [1.7, 2.3, 1.6] },
              color: LEG,
            }),
            ...pair({
              name: "eye-right",
              at: [5.4, -0.6, 3.4],
              shape: { kind: "sphere", size: [3.9, 4.2, 3] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.3, 0.6, 2.4],
                  shape: { kind: "sphere", size: [1.9, 2.1, 1] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "feeler-right",
              at: [7.2, 2.6, 0],
              turn: [0, 0, -0.95],
              shape: { kind: "capsule", radius: 0.8, length: 6 },
              shapeAt: [0, 3.5, 0],
              color: FEELER,
              outline: false,
              parts: [
                {
                  name: "club-right",
                  at: [0, 8, 0],
                  shape: { kind: "sphere", size: [2.2, 2.8, 1.8] },
                  color: FEELER,
                },
              ],
            }),
          ],
        },
      ],
    },
  ],
};

/** The steps of the front and the middle legs. `steps` is the number of steps in a second. */
function walk(time: number, steps: number): Pose {
  const step = (phase: number, size: number) => ({
    turn: [0, 0, wave(time, steps, phase) * size] satisfies Vec3,
  });
  return addPoses(
    { torso: { turn: [0, 0, wave(time, steps) * 0.06] } },
    bothSides("leg-front-right", step(0, 0.4), step(0.5, -0.4)),
    bothSides("leg-mid-right", step(0.5, 0.34), step(0, -0.34)),
    bothSides("feeler-right", step(0.2, 0.14), step(0.6, 0.14)),
  );
}

/** The hind legs walk on the ball: by turns one reaches far back and the other one pulls in. */
function pedal(time: number, steps: number): Pose {
  const kick = (phase: number) => wave(time, steps, phase);
  const thigh = (phase: number) => ({
    turn: [0, 0, -0.16 + kick(phase) * 0.24] satisfies Vec3,
  });
  const shin = (phase: number) => ({ turn: [0, 0, -0.1 - kick(phase) * 0.3] satisfies Vec3 });
  return addPoses(
    bothSides("leg-rear-right", thigh(0), thigh(0.5)),
    bothSides("shin-rear-right", shin(0), shin(0.5)),
  );
}

/** All legs kick in the air. */
function kick(time: number): Pose {
  const legs = ["front", "mid", "rear"].flatMap((name, index) => [
    bothSides(
      `leg-${name}-right`,
      { turn: [0, 0, wave(time, 5, index * 0.3) * 0.5] },
      { turn: [0, 0, wave(time, 5, index * 0.3 + 0.5) * 0.5] },
    ),
  ]);
  return addPoses(...legs);
}

/** The pupils look to a side and up (each from -1 to 1). */
function look(x: number, y: number): Pose {
  return {
    "pupil-right": { move: [x * 1.5, y * 1.6, 0] },
    "pupil-left": { move: [x * 1.5, y * 1.6, 0] },
  };
}

/** The seconds of the motion "death": the flight, the bounce on its back, and the end. */
export const ROLLER_DEATH_SECONDS = 1.15;

function pose(input: FigureInput): FigurePose {
  const { time } = input;
  const t = input.motionTime;
  switch (input.motion) {
    case "startled": {
      // Where is the ball? It hops and looks to both sides.
      const hop = Math.abs(wave(time, 2.2));
      return {
        parts: addPoses(look(wave(time, 1.6), 0.2), {
          torso: { grow: 1 + 0.09 * hop },
          "eye-right": { grow: 1.2 },
          "eye-left": { grow: 1.2 },
        }),
        flash: 0,
      };
    }
    case "run":
      return { parts: addPoses(walk(time, 4.2), pedal(time, 4.2), look(0, 0.9)), flash: 0 };
    case "hit": {
      const squash = 1 - ease(t / 0.22);
      return {
        parts: addPoses(walk(time, 4), {
          torso: { grow: [1 + 0.16 * squash, 1 - 0.14 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // The ball throws it up: it flies, it spins, it bounces on its back with its legs in the air, and it is gone in the
      // leaves.
      const high = keys(
        [
          [0, 0],
          [0.28, 1],
          [0.58, 0],
          [0.72, 0.18],
          [0.86, 0],
        ],
        t,
      );
      const size = keys(
        [
          [0.9, 1],
          [ROLLER_DEATH_SECONDS, 0],
        ],
        t,
      );
      const spin = 1 - (1 - Math.min(t / 0.75, 1)) ** 2;
      return {
        parts: addPoses(kick(time), look(wave(time, 3), wave(time, 3, 0.25)), {
          torso: { turn: [0, Math.PI * 3 * spin, 5 * spin], grow: (1 + 0.6 * high) * size },
        }),
        flash: 0.5 * (1 - ease(t / 0.12)),
      };
    }
    default:
      // It rolls its ball: the front legs walk back, and the hind legs walk on the ball. It looks back over its shoulder.
      return {
        parts: addPoses(walk(time, 2.6), pedal(time, 2.6), look(wave(time, 0.31), -0.9)),
        flash: 0,
      };
  }
}

export const roller: Figure = {
  name: "roller",
  label: "Pillenwälzer",
  spec: { root, shine: 0.6 },
  motions: [
    { name: "push", label: "Rollen", seconds: null },
    { name: "run", label: "Laufen", seconds: null },
    { name: "startled", label: "Erschrecken", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.22 },
    { name: "death", label: "Umgerollt", seconds: ROLLER_DEATH_SECONDS },
  ],
  pose,
};
