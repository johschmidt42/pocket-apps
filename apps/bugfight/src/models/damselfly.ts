import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The damselfly from above (a banded demoiselle): +y is forward (its head). Its marks: a body as thin as a needle of blue
// metal, a head as a dumbbell with an eye at each end, and four broad dark wings that it shuts over its back and opens in a
// flash. The two light blue shines on its chest and its tail are its breaths: each step aside puts one out.

/** The colors of the figure. The afterimage of its step (`render/damselfly-marks-view.ts`) uses them too. */
export const DAMSELFLY_COLORS = {
  body: "#12b5a4",
  ring: "#0b4f7d",
  chest: "#1fd0b4",
  stripe: "#d9ffe9",
  wing: "#3a55d6",
  band: "#1a2268",
  sheen: "#8ccbff",
  eye: "#ff8a3c",
  pupil: "#1a1030",
  leg: "#123a52",
  breath: "#c9f8ff",
  socket: "#0a2f45",
};
const C = DAMSELFLY_COLORS;

export const DAMSELFLY_DEATH_SECONDS = 0.9;

/** The turn of the wings from wide open to shut over the back. */
const SHUT = -1.2;

/** A broad wing with a stalk: the dark band, and a light along its front edge. */
function wing(name: "fore" | "hind", at: Vec3, turn: number, long: number): Part {
  return {
    name: `wing-${name}-right`,
    at,
    turn: [0, 0, turn],
    parts: [
      {
        name: `blade-${name}-right`,
        at: [0, 4, 0],
        shape: { kind: "sphere", size: [long * 0.27, long * 0.5, 0.7] },
        shapeAt: [0, long * 0.5, 0],
        color: C.wing,
        shine: 0,
        parts: [
          {
            name: `band-${name}-right`,
            at: [0, long * 0.62, 0.8],
            shape: { kind: "sphere", size: [long * 0.235, long * 0.3, 0.5] },
            color: C.band,
            outline: false,
            shine: 0,
          },
          {
            // The light that runs along the wing: metal, not glass.
            name: `sheen-${name}-right`,
            at: [-long * 0.11, long * 0.5, 1.6],
            turn: [0, 0, 0.1],
            shape: { kind: "sphere", size: [long * 0.035, long * 0.3, 0.3] },
            color: C.sheen,
            surface: "flat",
            outline: false,
          },
        ],
      },
    ],
  };
}

function leg(name: string, at: Vec3, turn: number, knee: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 1.2, length: 9 },
    shapeAt: [0, 5, 0],
    color: C.leg,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 10, 0],
        turn: [0, 0, knee],
        shape: { kind: "capsule", radius: 0.9, length: 9 },
        shapeAt: [0, 5, 0],
        color: C.leg,
      },
    ],
  };
}

/** A breath: a light blue shine in a dark socket. `number`: 1 goes out last. */
function breath(number: 1 | 2, at: Vec3, size: number): Part {
  return {
    name: `socket-${String(number)}`,
    at,
    shape: { kind: "sphere", size: [size + 1.6, size + 1.6, 1] },
    color: C.socket,
    outline: false,
    parts: [
      {
        name: `breath-${String(number)}`,
        at: [0, 0, 1],
        shape: { kind: "sphere", size: [size, size, 1.6] },
        color: C.breath,
        surface: "flat",
        outline: false,
        flash: false,
      },
    ],
  };
}

/** The segments of its long tail, each one with a dark ring at its end. */
const SEGMENTS = [0, 1, 2, 3, 4];

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [3, 11, -3], -0.6, 0.5)),
        ...pair(leg("mid", [4, 7, -3], -1.15, 0.7)),
        ...pair(leg("rear", [4, 2, -3], -2.3, 0.4)),
        ...pair(wing("hind", [4, 0, 4], -1.85, 50)),
        ...pair(wing("fore", [4, 6, 5], -1.2, 54)),
        {
          name: "tail",
          at: [0, -4, 0],
          parts: [
            ...SEGMENTS.map((index): Part => ({
              name: `segment-${String(index)}`,
              at: [0, -6 - index * 10.4, 1],
              shape: { kind: "capsule", radius: 3.5 - index * 0.2, length: 7 },
              color: C.body,
              shine: 0.9,
              parts: [
                {
                  name: `ring-${String(index)}`,
                  at: [0, -4.6, 0.2],
                  shape: { kind: "sphere", size: [3.8 - index * 0.2, 1.7, 3.8 - index * 0.2] },
                  color: C.ring,
                  outline: false,
                },
              ],
            })),
            {
              name: "clasp",
              at: [0, -56, 1],
              shape: { kind: "sphere", size: [3.6, 5.4, 3.2] },
              color: C.ring,
              shine: 0.9,
            },
          ],
        },
        {
          name: "chest",
          at: [0, 5, 4],
          shape: { kind: "sphere", size: [8.4, 13, 6.4] },
          color: C.chest,
          shine: 0.9,
          parts: [
            ...pair({
              name: "stripe-right",
              at: [4.2, 0.5, 5.2],
              turn: [0, 0, 0.12],
              shape: { kind: "capsule", radius: 0.9, length: 12 },
              color: C.stripe,
              outline: false,
            }),
            breath(2, [0, 5.2, 6.6], 4.2),
            breath(1, [0, -5.2, 6.6], 4.2),
          ],
        },
        {
          // The head is a dumbbell: each eye sits at its own end.
          name: "head",
          at: [0, 21, 3],
          shape: { kind: "sphere", size: [9, 4.6, 4.6] },
          color: C.chest,
          parts: [
            ...pair({
              name: "eye-right",
              at: [10, 0.6, 1.4],
              shape: { kind: "sphere", size: [6, 6.6, 5.4] },
              color: C.eye,
              shine: 0.9,
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.6, 2.2, 4.6],
                  shape: { kind: "sphere", size: [2.3, 2.8, 0.8] },
                  color: C.pupil,
                  surface: "flat",
                  outline: false,
                },
                {
                  name: "glint-right",
                  at: [-2, 3.8, 5],
                  shape: { kind: "sphere", size: [1.1, 1.1, 0.6] },
                  color: "#fff6ea",
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "brow-right",
              at: [7.4, 6.2, 5],
              turn: [0, 0, -1.2],
              shape: { kind: "capsule", radius: 1, length: 6 },
              color: C.pupil,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** The wings: `shut` from 0 (wide open) to 1 (shut over its back), and the twist that shows their beat. */
function wings(shut: number, twist: number): Pose {
  return addPoses(
    bothSides("wing-fore-right", { turn: [0, twist, SHUT * shut] }),
    bothSides("wing-hind-right", { turn: [0, -twist, SHUT * 0.62 * shut] }),
  );
}

/** The shines of the breaths that it has left. They pulse, so that the eye finds them. */
function breaths(left: number, time: number): Pose {
  const pulse = 1 + 0.16 * wave(time, 1.6);
  return {
    "breath-1": { grow: left >= 1 ? pulse : 0 },
    "breath-2": { grow: left >= 2 ? pulse : 0 },
  };
}

/** It hangs in the air: its wings flicker, and now and then they open in a flash: the signal to the others. */
function hang(time: number): Pose {
  const round = time % 1.7;
  const signal = keys(
    [
      [0, 0.8],
      [0.1, 0],
      [0.46, 0],
      [0.68, 0.8],
    ],
    round,
  );
  return addPoses(
    {
      torso: { move: [wave(time, 0.7) * 1.2, wave(time, 1.1) * 1.8, 0] },
      tail: { turn: [0, 0, wave(time, 0.9) * 0.07] },
      head: { turn: [0, 0, wave(time, 0.45) * 0.16] },
    },
    wings(signal + 0.12 * wave(time, 9), wave(time, 9) * 0.5),
  );
}

/** A jerk: long and thin, its wings shut behind it. */
function jerk(t: number): Pose {
  const long = keys(
    [
      [0, 0],
      [0.04, 0.2],
      [0.16, 0.05],
      [0.24, 0],
    ],
    t,
  );
  return addPoses(
    { torso: { grow: [1 - long * 0.6, 1 + long, 1] } },
    wings(0.9 - ease(t / 0.22) * 0.5, wave(t, 14) * 0.5),
  );
}

/** Out of breath: its wings beat heavily, its tail hangs, its body pumps, and its eyes are wide. */
function winded(time: number, t: number): Pose {
  const pump = wave(time, 3.4);
  const sink = keys(
    [
      [0, 0],
      [0.14, 1],
    ],
    t,
  );
  return addPoses(
    {
      torso: {
        move: [wave(time, 6.8) * 1.4, (-6 - pump * 3) * sink, 0],
        grow: [1 + 0.07 * pump, 1 - 0.06 * pump, 1],
      },
      chest: { grow: [1 + 0.16 * pump, 1 + 0.08 * pump, 1] },
      tail: { turn: [0, 0, wave(time, 1.7) * 0.28 * sink] },
      head: { move: [0, -2 * sink, 0], turn: [0, 0, wave(time, 1.7, 0.3) * 0.18] },
    },
    bothSides("eye-right", { grow: 1 + 0.16 * sink }),
    bothSides("pupil-right", { grow: 1 - 0.4 * sink }),
    bothSides("brow-right", { turn: [0, 0, 0.9 * sink], move: [0, 1.6 * sink, 0] }),
    bothSides("leg-front-right", { turn: [0, 0, 0.3 * sink] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.3 * sink] }),
    wings(0.26 + 0.24 * pump, pump * 0.75),
  );
}

/** In the wheel: its body bends into the circle, and its wings stand wide. It blinks faster before its dart. */
function circle(time: number, t: number): FigurePose {
  const up = ease(t / 0.4);
  return {
    parts: addPoses(
      {
        tail: { turn: [0, 0, 0.3 * up] },
        torso: { grow: [1 + 0.06 * up, 1 + 0.04 * up, 1] },
      },
      wings(0.1 + 0.1 * wave(time, 11), wave(time, 11) * 0.55),
      bothSides("brow-right", { move: [0, -1.4 * up, 0] }),
    ),
    flash: Math.max(wave(t * t * 1.1 + t, 1), 0) * 0.45 * ease((t - 0.4) / 0.4),
  };
}

/** The dart: as an arrow, its wings shut, its tail straight. */
function dart(time: number, t: number): Pose {
  const long = 0.1 + 0.2 * (1 - ease(t / 0.35));
  return addPoses(
    { torso: { grow: [1 - long * 0.6, 1 + long, 1] } },
    wings(0.8 + 0.06 * wave(time, 16), wave(time, 16) * 0.35),
    bothSides("brow-right", { move: [0, -1.4, 0] }),
  );
}

/** Its wings break off and twirl away as two seeds of a maple, and its body spins down into the water. */
function death(t: number): FigurePose {
  const part = ease(t / DAMSELFLY_DEATH_SECONDS);
  const size = keys(
    [
      [0, 1],
      [0.07, 1.25],
      [0.2, 1],
      [DAMSELFLY_DEATH_SECONDS - 0.3, 0.75],
      [DAMSELFLY_DEATH_SECONDS, 0],
    ],
    t,
  );
  const off = ease((t - 0.06) / 0.6);
  return {
    parts: addPoses(
      {
        torso: { turn: [0, 0, 5.5 * part], grow: size },
        tail: { turn: [0, 0, 0.9 * part], grow: [1, 1 - 0.35 * part, 1] },
      },
      bothSides("wing-fore-right", {
        move: [52 * off, 26 * off, 0],
        turn: [0, t * 15, t * 9],
        grow: 1 - 0.4 * off,
      }),
      bothSides("wing-hind-right", {
        move: [40 * off, -34 * off, 0],
        turn: [0, t * 13, -t * 8],
        grow: 1 - 0.4 * off,
      }),
      breaths(0, t),
    ),
    flash: 1 - ease(t / 0.16),
  };
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  const left = input.breath ?? (input.motion === "winded" ? 0 : 2);
  const shines = breaths(left, time);
  const withShines = (parts: Pose, flash = 0): FigurePose => ({
    parts: addPoses(parts, shines),
    flash,
  });
  switch (input.motion) {
    case "jerk":
      return withShines(jerk(t));
    case "dodge":
      // A flash of its wings, and it is gone.
      return withShines(
        addPoses(
          { torso: { grow: [1.3 - 0.3 * ease(t / 0.12), 0.86 + 0.14 * ease(t / 0.12), 1] } },
          wings(0, wave(t, 18) * 0.4),
        ),
        0.4 * (1 - ease(t / 0.1)),
      );
    case "winded":
      return withShines(winded(time, t));
    case "wheel": {
      const { parts, flash } = circle(time, t);
      return withShines(parts, flash);
    }
    case "dart":
      return withShines(dart(time, t));
    case "hit": {
      const squash = 1 - ease(t / 0.22);
      return withShines(
        addPoses(left <= 0 ? winded(time, 1) : hang(time), {
          torso: { grow: [1 + 0.18 * squash, 1 - 0.12 * squash, 1], turn: [0, 0, 0.14 * squash] },
        }),
        squash,
      );
    }
    case "death":
      return death(t);
    default:
      return withShines(hang(time));
  }
}

export const damselfly: Figure = {
  name: "damselfly",
  label: "Prachtlibelle",
  spec: { root, shine: 0.6 },
  motions: [
    { name: "hover", label: "Stehen und Blinken", seconds: null },
    { name: "jerk", label: "Ruck", seconds: null },
    { name: "dodge", label: "Ausweichen", seconds: null },
    { name: "winded", label: "Außer Atem", seconds: null },
    { name: "wheel", label: "Rad", seconds: null },
    { name: "dart", label: "Pfeilflug", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.22 },
    { name: "death", label: "Tod", seconds: DAMSELFLY_DEATH_SECONDS },
  ],
  pose,
};
