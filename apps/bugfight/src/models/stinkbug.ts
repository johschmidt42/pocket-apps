import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The stink bug, the seventh enemy: a broad, brown-marbled bug with a shield on its back. The shield has the shape of
// a coat of arms: wide shoulders with points, and a big triangle in the middle with a pale tip. The edge of its
// body shows light and dark bands, its antennae have white rings. It is a smug boss with heavy eyelids and a cigar.
// The player sees it from above, as the mosquito: +z is up to the camera, and +y is its head. The view turns the
// figure to its head. No pose moves the top part "body". The poses move "torso" and the parts under it.

const SHIELD = "#6e4826";
const MARBLE = "#4a301a";
const COVER = "#a37b45";
const PLATE = "#7f8c36";
const HEAD = "#6a4a2a";
const CREAM = "#efe2bb";
const DARK = "#2a1d14";
const MEMBRANE = "#4a3828";
const LEG = "#5e4428";
/** The color of the stink: its glands glow in it. The clouds and the bombs have it too. */
const STINK = "#d6e04a";
const EYE = "#fffdf2";
const PUPIL = "#14141a";
const CIGAR = "#6b3a1c";
const ASH = "#b8b2a6";
const EMBER = "#ff7a2a";

/** A short leg in one part: under the shield, only its end shows. A positive angle points out to the right. */
function leg(name: string, at: Vec3, turn: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 0.9, length: 6 },
    shapeAt: [0, 3.5, 0],
    color: LEG,
  };
}

/** A light band at the edge of the body. Between the bands, the dark body shows. */
function edge(number: number, y: number, x: number): Part {
  return {
    name: `edge-${String(number)}-right`,
    at: [x, y, 1],
    shape: { kind: "sphere", size: [2, 2.2, 1.4] },
    color: CREAM,
    outline: false,
  };
}

/** A dark streak of the marble pattern. Thin streaks: round spots would look like the spots of Seven. */
function marble(number: number, at: Vec3, turn: number, size: Vec3): Part {
  return {
    name: `marble-${String(number)}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "sphere", size },
    color: MARBLE,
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
        ...pair(leg("front", [6.5, 8, -1.5], -2.3)),
        ...pair(leg("mid", [7.5, 1, -1.5], -1.75)),
        ...pair(leg("rear", [7, -6, -1.5], -1.15)),
        ...pair({
          // The thin wing under the cover. It sticks out to the side and flickers when the bug flies.
          name: "wing-right",
          at: [6, 1, 1.2],
          turn: [0, 0, -1.4],
          shape: { kind: "sphere", size: [3, 8, 0.4] },
          shapeAt: [0, 7.5, 0],
          color: "#cdbfa4",
          surface: "wing",
        }),
        {
          // The back part under the wings: its edge with the bands shows at the sides.
          name: "abdomen",
          at: [0, -3, 0.2],
          shape: { kind: "sphere", size: [11, 11.5, 3] },
          color: DARK,
        },
        ...pair(edge(1, 1, 10.6)),
        ...pair(edge(2, -5, 9.2)),
        ...pair(edge(3, -10.5, 6.8)),
        ...pair({
          // A scent gland at the side of the body. It glows when the bug pumps itself up.
          name: "gland-right",
          at: [9.5, 3.5, 1.6],
          shape: { kind: "sphere", size: [2.4, 2.4, 1.4] },
          color: STINK,
          surface: "flat",
          outline: false,
        }),
        ...pair({
          // The leathery wing cover, marbled. Its thin, dark end lies over the end of the body.
          name: "cover-right",
          at: [2.5, 4, 2.4],
          turn: [0, 0, -0.22],
          shape: { kind: "sphere", size: [6.2, 11.5, 2.6] },
          shapeAt: [4.2, -6, 0],
          color: COVER,
          parts: [
            marble(1, [5.8, -3, 2.2], 0.3, [0.6, 2.8, 0.5]),
            marble(2, [3.2, -10.5, 2.1], -0.4, [0.55, 2.2, 0.5]),
            {
              name: "membrane-right",
              at: [1.4, -16, 0.3],
              turn: [0, 0, 0.5],
              shape: { kind: "sphere", size: [3.6, 4.4, 0.8] },
              color: MEMBRANE,
              outline: false,
            },
          ],
        }),
        {
          // The big triangle in the middle of the back: the shield of the coat of arms. Its tip points back.
          name: "scutellum",
          at: [0, -1, 3.4],
          turn: [0, 0, Math.PI],
          shape: { kind: "cone", radius: 6.8, length: 17 },
          color: PLATE,
          outline: false,
          parts: [
            {
              // The pale tip of the triangle.
              name: "crest",
              at: [0, 7.2, 1.2],
              shape: { kind: "sphere", size: [1.8, 2.2, 1.2] },
              color: CREAM,
              surface: "flat",
              outline: false,
            },
            ...pair({
              // Two pale spots at the base of the triangle, as on a coat of arms.
              name: "badge-right",
              at: [3.8, -6.8, 1.8],
              shape: { kind: "sphere", size: [1.2, 1.2, 0.8] },
              color: CREAM,
              surface: "flat",
              outline: false,
            }),
          ],
        },
        {
          // The broad front shield with the shoulders.
          name: "shield",
          at: [0, 8.5, 2.4],
          shape: { kind: "sphere", size: [12.5, 5.6, 2.5] },
          color: SHIELD,
          parts: [
            ...pair(marble(3, [5.5, 0.6, 2], 1.2, [0.6, 2.6, 0.5])),
            ...pair({
              // A shoulder point: the shield is widest here.
              name: "shoulder-right",
              at: [11, -1, 0],
              turn: [0, 0, -Math.PI / 2 - 0.25],
              shape: { kind: "cone", radius: 3, length: 7 },
              shapeAt: [0, 2.5, 0],
              color: SHIELD,
              outline: false,
            }),
          ],
        },
        {
          name: "head",
          at: [0, 15, 1.8],
          shape: { kind: "sphere", size: [4.4, 4.4, 2.6] },
          color: HEAD,
          parts: [
            ...pair({
              name: "eye-right",
              at: [3.6, 1.4, 1.2],
              shape: { kind: "sphere", size: [2.3, 2.4, 2] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [0.1, 0.7, 1.5],
                  shape: { kind: "sphere", size: [1.1, 1.2, 0.6] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
                {
                  // A heavy eyelid over the front half of the eye: a smug look.
                  name: "lid-right",
                  turn: [0, 0, Math.PI / 2 - 0.3],
                  shape: { kind: "half", size: [2.6, 2.7, 2.3] },
                  color: HEAD,
                },
              ],
            }),
            ...pair({
              // An antenna of two parts, with a white ring between them.
              name: "antenna-right",
              at: [2, 3.2, 0.8],
              turn: [0, 0, -0.75],
              shape: { kind: "capsule", radius: 0.55, length: 6 },
              shapeAt: [0, 3.5, 0],
              color: DARK,
              parts: [
                {
                  name: "ring-right",
                  at: [0, 7.2, 0],
                  shape: { kind: "sphere", size: [0.9, 0.9, 0.9] },
                  color: CREAM,
                  surface: "flat",
                  outline: false,
                },
                {
                  name: "antenna-tip-right",
                  at: [0, 7.4, 0],
                  turn: [0, 0, 0.55],
                  shape: { kind: "capsule", radius: 0.5, length: 6 },
                  shapeAt: [0, 3.6, 0],
                  color: DARK,
                },
              ],
            }),
            {
              // The cigar of the boss, in the corner of its mouth.
              name: "cigar",
              at: [1.6, 3.4, 0.8],
              turn: [0, 0, -1.05],
              shape: { kind: "capsule", radius: 1.15, length: 4.4 },
              shapeAt: [0, 2.8, 0],
              color: CIGAR,
              parts: [
                {
                  name: "ash",
                  at: [0, 6.3, 0],
                  shape: { kind: "capsule", radius: 1.05, length: 0.4 },
                  color: ASH,
                  outline: false,
                },
                {
                  name: "ember",
                  at: [0, 7.4, 0],
                  shape: { kind: "sphere", size: [0.9, 0.5, 0.9] },
                  color: EMBER,
                  surface: "flat",
                  outline: false,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

/** The bug is this much bigger than its parts. All poses build on `hover()`, which gives this size. */
const SIZE = 1.8;

/**
 * The heavy flight: the body bobs and rolls slowly, the thin wings flicker, the antennae and the legs swing. It
 * closes its eyes for a moment, about each 4.3 seconds.
 */
function hover(input: FigureInput): Pose {
  const { time } = input;
  const blink = (time + 0.9) % 4.3 < 0.12 ? 0.15 : 1;
  // The ember of the cigar glows a little brighter from time to time: a puff.
  const puff = 0.85 + 0.25 * Math.max(wave(time, 0.4), 0);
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
      ember: { grow: puff },
    },
    bothSides("wing-right", { turn: [0, wave(time, 24) * 0.45, wave(time, 24, 0.25) * 0.12] }),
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
    // It narrows its eyes.
    bothSides("lid-right", { turn: [0, 0, 0.35 * amount] }),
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
  spec: { root },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "charge", label: "Aufpumpen", seconds: null },
    { name: "release", label: "Stinkbombe", seconds: 0.45 },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
