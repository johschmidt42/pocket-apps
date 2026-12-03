import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The stink bug: a broad, flat bug with the shape of a shield, seen from above as the mosquito. +z is up to the
// camera, and +y is its head. The view turns the figure to its head. No pose moves the top part "body". The poses move
// "torso" and the parts under it.
//
// The look follows a photo of a stink bug from above (the user's wish): a small, narrow head with dark eyes and long
// antennae with light rings; a broad front shield with round shoulders; a big triangle in the middle of the back with
// a light tip; leathery wing covers that end in a grey-brown membrane at the back; the edge of the body with light
// and dark bands; ochre all over, with dark speckles; ochre legs with dark ends.

const OCHRE = "#a07c3c";
/** The covers are a little darker than the shield, and the triangle is lighter: it stands out between them. */
const DARK_OCHRE = "#8a6530";
const LIGHT_OCHRE = "#cbab60";
const SPECK = "#3b2a16";
const CREAM = "#efe0a6";
const DARK = "#2a1d14";
const MEMBRANE = "#8a7f6c";
const LEG = "#b8944a";
/** The color of the stink: its glands glow in it. The clouds and the bombs have it too. */
const STINK = "#d6e04a";
const EYE = "#5a1f16";
const GLINT = "#fff6e0";

/** A leg in one part, with a dark end. A positive angle points out to the right. */
function leg(name: string, at: Vec3, turn: number, length: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 0.75, length },
    shapeAt: [0, length / 2 + 0.8, 0],
    color: LEG,
    parts: [
      {
        name: `foot-${name}-right`,
        at: [0, length + 1.4, 0],
        shape: { kind: "capsule", radius: 0.6, length: 1.4 },
        color: DARK,
        outline: false,
      },
    ],
  };
}

/** A light band at the edge of the body. Between the bands, the dark body shows. */
function edge(number: number, y: number, x: number): Part {
  return {
    name: `edge-${String(number)}-right`,
    at: [x, y, 1.2],
    shape: { kind: "sphere", size: [1.9, 1.7, 1.2] },
    color: CREAM,
    outline: false,
  };
}

/** A dark speckle: the bug is ochre with many small dark points. */
function speck(number: number, at: Vec3, size = 0.55): Part {
  return {
    name: `speck-${String(number)}-right`,
    at,
    shape: { kind: "sphere", size: [size, size, 0.4] },
    color: SPECK,
    surface: "flat",
    outline: false,
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [6.5, 8, -1.5], -0.75, 7)),
        ...pair(leg("mid", [7.5, 1, -1.5], -1.75, 7.5)),
        ...pair(leg("rear", [7, -6, -1.5], -2.35, 9)),
        ...pair({
          // The thin wing under the cover. It lies back and flickers a little when the bug flies.
          name: "wing-right",
          at: [5, 2, 1.2],
          turn: [0, 0, -2.75],
          shape: { kind: "sphere", size: [2.6, 8, 0.4] },
          shapeAt: [0, 7.5, 0],
          color: MEMBRANE,
          surface: "wing",
        }),
        {
          // The flat back part under the covers: its edge with the light bands shows at the sides.
          name: "abdomen",
          at: [0, -3.5, 0.2],
          shape: { kind: "sphere", size: [12, 13, 2.6] },
          color: DARK,
        },
        ...pair(edge(1, 2.5, 11.6)),
        ...pair(edge(2, -2.5, 11.4)),
        ...pair(edge(3, -7.5, 10.2)),
        ...pair(edge(4, -12, 7.6)),
        ...pair({
          // A scent gland at the side of the body. It glows when the bug pumps itself up.
          name: "gland-right",
          at: [9.5, 3.5, 1.6],
          shape: { kind: "sphere", size: [2.4, 2.4, 1.4] },
          color: STINK,
          surface: "flat",
          outline: false,
        }),
        {
          // The thin membrane at the end of the covers: they overlap there, grey-brown.
          name: "membrane",
          at: [0, -13.5, 2.2],
          shape: { kind: "sphere", size: [7.6, 4.6, 0.8] },
          color: MEMBRANE,
          outline: false,
        },
        ...pair({
          // The leathery wing cover, ochre with dark speckles.
          name: "cover-right",
          at: [2.4, 4, 2.4],
          turn: [0, 0, -0.18],
          shape: { kind: "sphere", size: [6.4, 13.5, 2.4] },
          shapeAt: [4.4, -6.5, 0],
          color: DARK_OCHRE,
          parts: [
            speck(1, [7.4, -2.5, 2.2]),
            speck(2, [5.2, -7, 2.3]),
            speck(3, [8, -9.5, 1.8], 0.45),
            speck(4, [3.6, -12, 2], 0.45),
          ],
        }),
        {
          // The big triangle in the middle of the back. Its tip points back and is light.
          name: "scutellum",
          at: [0, 3, 3.4],
          turn: [0, 0, Math.PI],
          shape: { kind: "cone", radius: 6.4, length: 17 },
          color: LIGHT_OCHRE,
          outline: false,
          parts: [
            {
              // The light tip of the triangle.
              name: "crest",
              at: [0, 7, 1.2],
              shape: { kind: "sphere", size: [2, 2.4, 1.2] },
              color: CREAM,
              surface: "flat",
              outline: false,
            },
            ...pair({
              // Two light spots at the base of the triangle.
              name: "badge-right",
              at: [3.6, -6.8, 1.8],
              shape: { kind: "sphere", size: [1.2, 1.2, 0.8] },
              color: CREAM,
              surface: "flat",
              outline: false,
            }),
            ...pair(speck(5, [1.6, -2, 2])),
          ],
        },
        {
          // The broad front shield. It is widest at its back, at the round shoulders.
          name: "shield",
          at: [0, 8.5, 2.4],
          shape: { kind: "sphere", size: [10.5, 5.4, 2.5] },
          color: OCHRE,
          parts: [
            ...pair({
              // A round shoulder.
              name: "shoulder-right",
              at: [9.8, -1.6, -0.1],
              shape: { kind: "sphere", size: [4.2, 3.4, 2.2] },
              color: OCHRE,
            }),
            ...pair(speck(6, [4.5, 0.8, 2.2])),
            ...pair(speck(7, [7.8, -1.2, 1.8], 0.45)),
            {
              // A light line in the middle, from the head to the triangle.
              name: "stripe",
              at: [0, 0, 2.3],
              shape: { kind: "sphere", size: [0.8, 4.4, 0.4] },
              color: CREAM,
              surface: "flat",
              outline: false,
            },
          ],
        },
        {
          // The small, narrow head in front of the shield.
          name: "head",
          at: [0, 15, 1.8],
          shape: { kind: "sphere", size: [3.4, 4.6, 2.2] },
          color: OCHRE,
          parts: [
            ...pair({
              // A small dark eye at the back corner of the head.
              name: "eye-right",
              at: [3, -1.2, 0.8],
              shape: { kind: "sphere", size: [1.6, 1.7, 1.6] },
              color: EYE,
              parts: [
                {
                  // A glint of light in the eye.
                  name: "pupil-right",
                  at: [-0.2, 0.5, 1.2],
                  shape: { kind: "sphere", size: [0.55, 0.6, 0.3] },
                  color: GLINT,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair(speck(8, [1, 1.6, 2], 0.45)),
            ...pair({
              // A long antenna in parts: dark, with light rings between them.
              name: "antenna-right",
              at: [1.6, 4, 0.6],
              turn: [0, 0, -0.55],
              shape: { kind: "capsule", radius: 0.5, length: 5 },
              shapeAt: [0, 3, 0],
              color: DARK,
              parts: [
                {
                  name: "ring-right",
                  at: [0, 6.2, 0],
                  shape: { kind: "sphere", size: [0.9, 0.9, 0.9] },
                  color: CREAM,
                  surface: "flat",
                  outline: false,
                },
                {
                  name: "antenna-tip-right",
                  at: [0, 6.4, 0],
                  turn: [0, 0, 0.35],
                  shape: { kind: "capsule", radius: 0.5, length: 7 },
                  shapeAt: [0, 4, 0],
                  color: DARK,
                  parts: [
                    {
                      name: "ring-2-right",
                      at: [0, 4, 0],
                      shape: { kind: "sphere", size: [0.85, 0.85, 0.85] },
                      color: CREAM,
                      surface: "flat",
                      outline: false,
                    },
                  ],
                },
              ],
            }),
          ],
        },
      ],
    },
  ],
};

/**
 * The bug is this much bigger than its parts. All poses build on `hover()`, which gives this size. The user asked for
 * 25 % more than the first 1.8.
 */
const SIZE = 2.25;

/**
 * The heavy flight: the body bobs and rolls slowly, the thin wings flicker, the antennae and the legs swing. It
 * closes its eyes for a moment, about each 4.3 seconds.
 */
function hover(input: FigureInput): Pose {
  const { time } = input;
  const blink = (time + 0.9) % 4.3 < 0.12 ? 0.15 : 1;
  return addPoses(
    {
      torso: {
        move: [0, wave(time, 0.9) * 0.8, 0],
        turn: [0, wave(time, 0.45) * 0.08, input.lean[0] * -0.15],
        grow: SIZE,
      },
      // The triangle is a cone. Flat, it looks like a plate of the shield.
      scutellum: { grow: [1, 1, 0.3] },
      "gland-right": { grow: 0 },
      "gland-left": { grow: 0 },
    },
    bothSides("wing-right", { turn: [0, wave(time, 24) * 0.3, wave(time, 24, 0.25) * 0.08] }),
    bothSides("eye-right", { grow: [1, blink, 1] }),
    bothSides("pupil-right", { move: [input.look[0] * 0.6, input.look[1] * 0.6, 0] }),
    bothSides(
      "antenna-right",
      { turn: [0, 0, wave(time, 0.8) * 0.12] },
      {
        turn: [0, 0, wave(time, 0.8, 0.4) * 0.12],
      },
    ),
    bothSides("antenna-tip-right", { turn: [0, 0, wave(time, 1.1, 0.2) * 0.18] }),
    bothSides("leg-front-right", { turn: [0, 0, wave(time, 0.7) * 0.1] }),
    bothSides("leg-rear-right", { turn: [0, 0, wave(time, 0.7, 0.5) * 0.1] }),
  );
}

/** It pumps itself up: `amount` goes from 0 (normal) to 1 (full of stink, ready for the bomb). */
function pumped(amount: number): Pose {
  return addPoses(
    {
      abdomen: { grow: [1 + 0.12 * amount, 1 + 0.08 * amount, 1 + 0.5 * amount] },
      scutellum: { move: [0, 0, 1.2 * amount] },
      shield: { grow: [1 + 0.05 * amount, 1, 1 + 0.2 * amount] },
    },
    bothSides("gland-right", { grow: 1.6 * amount }),
    // The covers lift and open a little.
    bothSides("cover-right", { turn: [0, 0.25 * amount, -0.06 * amount] }),
    bothSides("edge-1-right", { move: [0.8 * amount, 0, 0] }),
    bothSides("edge-2-right", { move: [1 * amount, 0, 0] }),
    bothSides("edge-3-right", { move: [0.8 * amount, 0, 0] }),
    bothSides("edge-4-right", { move: [0.6 * amount, 0, 0] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "charge": {
      // It swells, trembles harder and harder, and blinks faster: the bomb comes.
      const amount = ease(Math.min(t / 0.7, 1));
      const on = wave(t, 3 + 9 * amount, 0.25) > 0 ? 1 : 0;
      return {
        parts: addPoses(hover(input), pumped(amount), {
          torso: { move: [wave(input.time, 17) * 0.7 * amount, 0, 0] },
        }),
        flash: on * 0.4 * amount,
      };
    }
    case "release": {
      // The stink comes out at once: the bug gets flat, jumps back a little and shakes.
      const kick = keys(
        [
          [0, 0],
          [0.06, 1],
          [0.45, 0],
        ],
        t,
      );
      const empty = 1 - ease(t / 0.15);
      return {
        parts: addPoses(hover(input), pumped(empty), {
          torso: {
            move: [wave(input.time, 21) * 0.6 * kick, 3 * kick, 0],
            grow: [1 + 0.1 * kick, 1 - 0.1 * kick, 1 - 0.15 * kick],
          },
        }),
        flash: 0.4 * kick,
      };
    }
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(hover(input), {
          torso: { grow: [1 + 0.15 * squash, 1 - 0.12 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // It puffs up one last time, spins and is gone.
      const size = keys(
        [
          [0, 1],
          [0.15, 1.4],
          [0.5, 0],
        ],
        t,
      );
      return {
        parts: addPoses(hover(input), pumped(1), { torso: { turn: [0, 0, t * 12], grow: size } }),
        flash: 1 - ease(t / 0.2),
      };
    }
    default:
      return { parts: hover(input), flash: 0 };
  }
}

export const stinkbug: Figure = {
  name: "stinkbug",
  label: "Stinkwanze",
  spec: { root, shine: 0.45 },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "charge", label: "Aufpumpen", seconds: null },
    { name: "release", label: "Stinkbombe", seconds: 0.45 },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
