import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The water strider from above: +y is forward (its head). Its marks: a long thin body with a silver hem, two large round
// eyes, short front legs that grip, and four very long legs. Each of them stands in a dimple of the water: the skin of the
// water bends under the foot, but it does not break.

const BACK = "#7b5836";
const STRIPE = "#f0b45c";
const SILVER = "#dfe9e4";
const LEG = "#6a4a35";
const JOINT = "#d9a05a";
const EYE = "#d8432a";
const GLINT = "#fff1e2";
const PUPIL = "#1a0c10";
const DIMPLE = "#0a3640";
const SKIN = "#d6f2ec";

/** The length of its death. */
export const STRIDER_DEATH_SECONDS = 0.95;

/** The dimple in the water under a foot: a dark hollow with a bright rim. */
function dimple(name: string, at: Vec3): Part {
  return {
    name: `dimple-${name}-right`,
    at,
    parts: [
      {
        name: `hollow-${name}-right`,
        at: [0.9, -0.9, -4],
        shape: { kind: "sphere", size: [10.5, 12, 0.5] },
        color: DIMPLE,
        surface: "flat",
        outline: false,
        flash: false,
      },
      {
        name: `skin-${name}-right`,
        at: [0, 0, -5],
        shape: { kind: "sphere", size: [13, 14.5, 0.4] },
        color: SKIN,
        surface: "wing",
        flash: false,
      },
      {
        name: `foot-${name}-right`,
        shape: { kind: "sphere", size: [3, 5, 2] },
        color: LEG,
      },
    ],
  };
}

/** A long leg: the hip, the thigh, the knee with its pale joint, the shin, and the foot in its dimple. */
function longLeg(
  name: string,
  at: Vec3,
  hip: number,
  thigh: number,
  knee: number,
  shin: number,
): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, hip],
    shape: { kind: "capsule", radius: 3, length: thigh },
    shapeAt: [0, thigh / 2, 0],
    color: LEG,
    parts: [
      {
        name: `joint-${name}-right`,
        at: [0, thigh, 0.6],
        shape: { kind: "sphere", size: [4, 4, 3.4] },
        color: JOINT,
      },
      {
        name: `shin-${name}-right`,
        at: [0, thigh, 0],
        turn: [0, 0, knee],
        shape: { kind: "capsule", radius: 2.3, length: shin },
        shapeAt: [0, shin / 2, 0],
        color: LEG,
        parts: [dimple(name, [0, shin, 0])],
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
        ...pair(longLeg("mid", [5, 6, 0], -0.95, 42, -0.42, 34)),
        ...pair(longLeg("rear", [4.6, -3, 0], -2.05, 44, -0.42, 36)),
        {
          name: "abdomen",
          at: [0, -4, 0],
          parts: [
            {
              // The silver hem: fine hair that keeps the water away.
              name: "hem",
              at: [0, -15, -1],
              shape: { kind: "sphere", size: [10.4, 22.5, 4] },
              color: SILVER,
            },
            {
              name: "back",
              at: [0, -14, 1],
              shape: { kind: "sphere", size: [7.8, 20, 5.4] },
              color: BACK,
            },
            ...[0, 1, 2].map((ring): Part => ({
              name: `ring-${String(ring)}`,
              at: [0, -8 - ring * 6.5, 5.3 - ring * 0.5],
              shape: { kind: "capsule", radius: 1.1, length: 8.4 - ring },
              shapeTurn: [0, 0, Math.PI / 2],
              color: STRIPE,
              outline: false,
            })),
            ...pair({
              name: "spike-right",
              at: [4.6, -33, 0],
              turn: [0, 0, 2.85],
              shape: { kind: "cone", radius: 1.3, length: 6 },
              shapeAt: [0, 2, 0],
              color: BACK,
            }),
          ],
        },
        {
          name: "chest",
          at: [0, 5, 1],
          shape: { kind: "sphere", size: [9, 12.5, 6.6] },
          color: BACK,
          parts: [
            {
              name: "keel",
              at: [0, -1, 5.2],
              shape: { kind: "capsule", radius: 1.6, length: 13 },
              color: STRIPE,
              outline: false,
            },
          ],
        },
        ...pair({
          name: "arm-right",
          at: [5.2, 13, 0],
          turn: [0, 0, -0.75],
          shape: { kind: "capsule", radius: 2.6, length: 11 },
          shapeAt: [0, 6, 0],
          color: LEG,
          parts: [
            {
              name: "hand-right",
              at: [0, 12, 0],
              turn: [0, 0, 1.15],
              shape: { kind: "capsule", radius: 2.1, length: 10 },
              shapeAt: [0, 5.5, 0],
              color: JOINT,
            },
          ],
        }),
        {
          name: "head",
          at: [0, 20, 1.5],
          shape: { kind: "sphere", size: [7.4, 7, 6] },
          color: BACK,
          parts: [
            {
              // The beak with which it drinks from its prey.
              name: "beak",
              at: [0, 6.5, -1],
              shape: { kind: "cone", radius: 1.5, length: 8 },
              color: LEG,
            },
            ...pair({
              name: "eye-right",
              at: [6.6, 1.6, 2],
              shape: { kind: "sphere", size: [5.4, 5.8, 4.6] },
              color: EYE,
              shine: 0.9,
              parts: [
                {
                  name: "pupil-right",
                  at: [0.2, 2, 3.8],
                  shape: { kind: "sphere", size: [2, 2.5, 0.8] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
                {
                  name: "glint-right",
                  at: [-1.4, 3.4, 4],
                  shape: { kind: "sphere", size: [1.1, 1.1, 0.6] },
                  color: GLINT,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "feeler-right",
              at: [2.4, 5.4, 1],
              turn: [0, 0, -0.6],
              shape: { kind: "capsule", radius: 1.1, length: 12 },
              shapeAt: [0, 6.5, 0],
              color: LEG,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** All four dimples grow or shrink: the foot presses the water, or it is in the air. */
function dimples(size: number): Pose {
  return {
    ...bothSides("hollow-mid-right", { grow: size }),
    ...bothSides("hollow-rear-right", { grow: size }),
    ...bothSides("skin-mid-right", { grow: size }),
    ...bothSides("skin-rear-right", { grow: size }),
  };
}

/** It stands: it rocks on its four legs, and its feelers feel the waves. */
function stand(time: number): Pose {
  const rock = wave(time, 0.8);
  return addPoses(
    { torso: { move: [0, rock * 1.3, 0] }, abdomen: { turn: [0, 0, wave(time, 0.5) * 0.04] } },
    dimples(1 + 0.07 * wave(time, 0.8, 0.25)),
    bothSides("feeler-right", { turn: [0, 0, wave(time, 1.7) * 0.2] }),
    bothSides("leg-mid-right", { turn: [0, 0, -rock * 0.012] }),
    bothSides("leg-rear-right", { turn: [0, 0, rock * 0.012] }),
  );
}

/** One stroke of the middle legs as oars: the body shoots forward, long and thin. */
function row(time: number, t: number): Pose {
  const pull = keys(
    [
      [0, 0.35],
      [0.09, -0.55],
      [0.3, -0.2],
      [0.5, 0],
    ],
    t,
  );
  const long = keys(
    [
      [0, 0],
      [0.06, 0.22],
      [0.32, 0],
    ],
    t,
  );
  return addPoses(
    stand(time),
    { torso: { grow: [1 - long * 0.5, 1 + long, 1] } },
    bothSides("leg-mid-right", { turn: [0, 0, pull] }),
    bothSides("leg-rear-right", { turn: [0, 0, -Math.abs(pull) * 0.35] }),
    bothSides("arm-right", { turn: [0, 0, 0.35] }),
  );
}

/** The front legs go up and wide, and the body winds up on its legs. It blinks faster and faster. */
function raise(time: number, t: number): FigurePose {
  const up = ease(t / 0.28);
  return {
    parts: addPoses(
      stand(time),
      {
        torso: {
          move: [wave(t, 13) * 0.8 * up, -4 * up, 0],
          grow: [1 + 0.1 * up, 1 - 0.08 * up, 1],
        },
        head: { grow: 1 + 0.1 * up },
      },
      bothSides("arm-right", { turn: [0, 0, -0.75 * up], grow: 1 + 0.25 * up }),
      bothSides("hand-right", { turn: [0, 0, -0.7 * up] }),
      bothSides("eye-right", { grow: 1 + 0.2 * up }),
      dimples(1 + 0.35 * up),
    ),
    flash: Math.max(wave(t * t * 1.6 + t * 1.8, 1), 0) * 0.55,
  };
}

/** The knock: both front legs slam on the water, and the body springs up. */
function knock(time: number, t: number): Pose {
  const down = keys(
    [
      [0, -0.75],
      [0.06, 0.85],
      [0.18, 0.6],
      [0.4, 0],
    ],
    t,
  );
  const spring = keys(
    [
      [0, -0.1],
      [0.07, 0.24],
      [0.2, -0.08],
      [0.36, 0],
    ],
    t,
  );
  return addPoses(
    stand(time),
    { torso: { grow: [1 - spring * 0.5, 1 + spring, 1], move: [0, spring * 26, 0] } },
    bothSides("arm-right", { turn: [0, 0, down] }),
    bothSides("hand-right", { turn: [0, 0, -Math.max(down, 0) * 0.9] }),
    dimples(1 + Math.max(spring, 0) * 3),
  );
}

/** It crouches low: all legs pull in, then it springs. */
function crouch(time: number, t: number): FigurePose {
  const low = ease(t / 0.4);
  return {
    parts: addPoses(
      stand(time),
      {
        torso: {
          grow: [1 + 0.2 * low, 1 - 0.2 * low, 1],
          move: [wave(t, 16) * 1.2 * low, -8 * low, 0],
        },
      },
      bothSides("leg-mid-right", { turn: [0, 0, 0.35 * low] }),
      bothSides("shin-mid-right", { turn: [0, 0, -0.75 * low] }),
      bothSides("leg-rear-right", { turn: [0, 0, -0.3 * low] }),
      bothSides("shin-rear-right", { turn: [0, 0, 0.7 * low] }),
      bothSides("eye-right", { grow: 1 + 0.25 * low }),
      dimples(1 + 0.6 * low),
    ),
    flash: Math.max(wave(t * t * 2 + t * 2, 1), 0) * 0.75,
  };
}

/** In the air: the legs stretch back and wide, the dimples are gone. */
const LEAP: Pose = addPoses(
  { torso: { grow: [0.92, 1.16, 1] } },
  bothSides("leg-mid-right", { turn: [0, 0, 0.5] }),
  bothSides("leg-rear-right", { turn: [0, 0, -0.45] }),
  bothSides("arm-right", { turn: [0, 0, 0.5], grow: 1.2 }),
  dimples(0),
);

function land(time: number, t: number): Pose {
  const squash = keys(
    [
      [0, 0.32],
      [0.14, -0.1],
      [0.3, 0.04],
      [0.45, 0],
    ],
    t,
  );
  const pant = wave(t, 2.6) * 0.05;
  return addPoses(
    stand(time),
    { torso: { grow: [1 + squash + pant, 1 - squash * 0.7, 1] }, abdomen: { grow: 1 + pant } },
    dimples(1 + Math.max(squash, 0) * 2),
  );
}

/** Its legs fold up over it as an umbrella in the wind. It turns on its back and drifts away. */
function death(t: number): FigurePose {
  const size = keys(
    [
      [0, 1],
      [0.08, 1.22],
      [0.2, 1],
      [STRIDER_DEATH_SECONDS - 0.25, 0.9],
      [STRIDER_DEATH_SECONDS, 0],
    ],
    t,
  );
  const fold = ease((t - 0.08) / 0.35);
  const twitch = wave(t, 8) * 0.14 * (1 - ease(t / STRIDER_DEATH_SECONDS));
  return {
    parts: addPoses(
      {
        torso: {
          turn: [0, 0, t * 2.6],
          grow: [size * (1 - 0.35 * fold * Math.abs(Math.cos(t * 5))), size, size],
        },
      },
      bothSides("leg-mid-right", { turn: [0, 0, 0.85 * fold + twitch] }),
      bothSides("shin-mid-right", { turn: [0, 0, 1.9 * fold] }),
      bothSides("leg-rear-right", { turn: [0, 0, -0.95 * fold - twitch] }),
      bothSides("shin-rear-right", { turn: [0, 0, -1.9 * fold] }),
      bothSides("arm-right", { turn: [0, 0, 0.9 * fold] }),
      dimples(1 - ease(t / 0.2)),
    ),
    flash: 1 - ease(t / 0.15),
  };
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "row":
      return { parts: row(time, t), flash: 0 };
    case "lift":
      return raise(time, t);
    case "knock":
      return { parts: knock(time, t), flash: 0 };
    case "crouch":
      return crouch(time, t);
    case "leap":
      return { parts: LEAP, flash: 0 };
    case "land":
      return { parts: land(time, t), flash: 0 };
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(stand(time), {
          torso: { turn: [0, 0, 0.12 * squash], grow: [1 + 0.14 * squash, 1 - 0.1 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death":
      return death(t);
    default:
      return { parts: stand(time), flash: 0 };
  }
}

export const strider: Figure = {
  name: "strider",
  label: "Wasserläufer",
  spec: { root, shine: 0.35 },
  motions: [
    { name: "hover", label: "Stehen", seconds: null },
    { name: "row", label: "Gleiten", seconds: 0.5 },
    { name: "lift", label: "Ausholen", seconds: null },
    { name: "knock", label: "Klopfen", seconds: 0.4 },
    { name: "crouch", label: "Ducken", seconds: null },
    { name: "leap", label: "Sprung", seconds: null },
    { name: "land", label: "Landung", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: STRIDER_DEATH_SECONDS },
  ],
  pose,
};
