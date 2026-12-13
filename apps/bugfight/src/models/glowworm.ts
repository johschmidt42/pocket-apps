import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose } from "./pose.ts";

// The female of the firefly: she cannot fly. She looks like a larva: flat, wide segments, dark brown with pale spots at
// their corners, and a small head under a round shield. She sits upright on the tip of a tall blade of grass (her
// carrier) and shows her face to the player, as the caterpillar does: +y is up, +z is to the camera. Her last three
// segments are her lantern: they glow all the time, and fully when she calls the males. Two leaves of grass close around
// her as a bud (`open`): they open only for her call.

const BODY = "#4a3a30";
const DARK = "#2f241e";
const SPOT = "#e8d9a0";
const SHIELD = "#5c4a3a";
const LANTERN = "#e4e7b0";
const LIT = "#e8ff6a";
const BLADE = "#4f8a3a";
const BLADE_LIGHT = "#6fae4f";
const LEAF = "#5f9c44";
const EYE = "#fffdf2";
const PUPIL = "#14141a";

/** The segments of the body, from the head down: the place of each one, its size, and whether it is a lantern. */
const SEGMENTS: { y: number; size: [number, number, number]; lantern: boolean }[] = [
  { y: 0, size: [9, 4.2, 5.5], lantern: false },
  { y: -6.5, size: [10.5, 4.4, 6], lantern: false },
  { y: -13, size: [11, 4.4, 6.2], lantern: false },
  { y: -19.5, size: [10.5, 4.2, 6], lantern: true },
  { y: -25.5, size: [9, 4, 5.6], lantern: true },
  { y: -31, size: [6.8, 3.6, 5], lantern: true },
];

/** The turn of a leaf to the side when the bud is open, in radians. */
const LEAF_OPEN = 1.15;

/**
 * A leaf of the bud (1: the right one, -1: the left one): it grows from the blade under her tail, up over her head and
 * over her face. The mirror picture of a leaf (`pair()`) would point down: a leaf always goes along +x from its base.
 */
function leafOf(side: 1 | -1): Part {
  const name = side === 1 ? "leaf-right" : "leaf-left";
  return {
    name,
    at: [side * 2, -42, 4],
    parts: [
      {
        name: `${name}-blade`,
        at: [side * 3, 0, 8 + side * 0.6],
        turn: [0, 0, Math.PI / 2 + side * 0.06],
        shape: { kind: "leaf", length: 66, width: 12, fold: 0.25, curl: 0.2, bites: [] },
        color: LEAF,
      },
    ],
  };
}

/** One segment. A lantern segment has a light over it, which has no size in the dark. */
function segment(index: number): Part {
  const now = SEGMENTS[index];
  const before = SEGMENTS[index - 1];
  if (now === undefined) throw new Error(`No segment ${String(index)}.`);
  const number = String(index + 1);
  const parts: Part[] = now.lantern
    ? [
        {
          name: `lit-${number}`,
          at: [0, 0, 0.4],
          shape: {
            kind: "sphere",
            size: [now.size[0] + 0.4, now.size[1] + 0.3, now.size[2] + 0.2],
          },
          color: LIT,
          surface: "flat",
          outline: false,
        },
      ]
    : pair({
        // A pale spot at the corner of the segment.
        name: `spot-${number}-right`,
        at: [now.size[0] * 0.72, 0.3, now.size[2] * 0.6],
        shape: { kind: "sphere", size: [1.7, 1.4, 1] },
        color: SPOT,
        surface: "flat",
        outline: false,
      });
  const next = SEGMENTS[index + 1] === undefined ? [] : [segment(index + 1)];
  return {
    name: `segment-${number}`,
    at: [0, before === undefined ? 0 : now.y - before.y, 0],
    shape: { kind: "sphere", size: now.size },
    color: now.lantern ? LANTERN : index % 2 === 0 ? BODY : DARK,
    surface: now.lantern ? "flat" : "toon",
    parts: [...parts, ...next],
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      // The tip of the tall blade of grass under her tail. In the game, the rest of the blade goes down to the bottom
      // edge of the field (`render/blades-view.ts`).
      name: "blade",
      at: [0, -24, -6],
      shape: { kind: "cone", radius: 3.4, length: 46 },
      shapeAt: [0, -23, 0],
      color: BLADE,
      parts: [
        {
          // The light middle line of the blade.
          name: "blade-rib",
          at: [0, -23, 2.6],
          shape: { kind: "cone", radius: 0.8, length: 44 },
          color: BLADE_LIGHT,
          outline: false,
        },
      ],
    },
    leafOf(1),
    leafOf(-1),
    {
      name: "torso",
      at: [0, 2, 0],
      parts: [
        {
          // The round shield over the small head.
          name: "head",
          at: [0, 7, 0.5],
          shape: { kind: "sphere", size: [7.5, 6, 5.5] },
          color: SHIELD,
          parts: [
            ...pair({
              name: "eye-right",
              at: [2.9, -0.5, 4.6],
              shape: { kind: "sphere", size: [2.6, 3, 1.8] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.4, -0.4, 1.4],
                  shape: { kind: "sphere", size: [1.4, 1.7, 0.7] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              // A mean brow: low at the middle, as the other enemies have.
              name: "brow-right",
              at: [3.2, 3.2, 5],
              turn: [0, 0, -1.2],
              shape: { kind: "capsule", radius: 0.6, length: 2.6 },
              color: PUPIL,
              outline: false,
            }),
            {
              // A small smile.
              name: "smile",
              at: [0, -3.6, 5],
              turn: [0, 0, Math.PI / 2],
              shape: { kind: "capsule", radius: 0.6, length: 2.4 },
              color: PUPIL,
              outline: false,
            },
            ...pair({
              name: "antenna-right",
              at: [2.2, 4.6, 1.5],
              turn: [0, 0, -0.5],
              shape: { kind: "capsule", radius: 0.5, length: 4 },
              shapeAt: [0, 2.5, 0],
              color: DARK,
            }),
          ],
        },
        ...pair({
          // A short leg that grips the blade.
          name: "leg-right",
          at: [8, -6, 1],
          turn: [0, 0, -2.3],
          shape: { kind: "capsule", radius: 0.9, length: 4 },
          shapeAt: [0, 2.6, 0],
          color: DARK,
        }),
        segment(0),
      ],
    },
  ],
};

/** The rest: the blade sways a little, and her body sways with it. `light` is the light of her lantern. */
function rest(input: FigureInput, light: number): Pose {
  const { time } = input;
  const lit: Pose = {};
  // The light covers the pale segments as soon as they glow: its size does not shrink into them. The glow of the
  // light view shows how bright it is.
  SEGMENTS.forEach((segment, index) => {
    if (segment.lantern)
      lit[`lit-${String(index + 1)}`] = { grow: light > 0.05 ? 0.97 + 0.06 * light : 0 };
  });
  // She closes her eyes for a moment, about each 4.4 seconds.
  const open = input.open ?? 1;
  const blink = (time + 1.7) % 4.4 < 0.12 ? 0.15 : 1;
  return addPoses(
    {
      body: { turn: [0, 0, wave(time, 0.35) * 0.03] },
      torso: { turn: [0, 0, wave(time, 0.5, 0.2) * 0.05] },
      head: { turn: [0, 0, wave(time, 0.7) * 0.06] },
    },
    lit,
    // The closed bud trembles a little: she moves in it.
    bothSides("leaf-right", {
      turn: [0, 0, -LEAF_OPEN * ease(open) - (1 - open) * 0.02 * wave(time, 1.6)],
    }),
    bothSides("eye-right", { grow: [1, blink, 1] }),
    bothSides("antenna-right", { turn: [0, 0, wave(time, 1.1) * 0.15] }),
  );
}

/** In the game, the sim gives her light. In the gallery: a faint glow, and a flash in the motion "call". */
function lightOf(input: FigureInput): number {
  if (input.light !== undefined) return input.light;
  return input.motion === "call" ? 0.6 + 0.4 * Math.max(wave(input.motionTime, 0.8), 0) : 0.6;
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const light = lightOf(input);
  const base = rest(input, light);
  switch (input.motion) {
    case "call": {
      // She lifts her body and her lantern and looks up to the males, with a wink.
      const lift = ease(Math.min(t / 0.25, 1));
      const wink = t % 1.25 < 0.2 ? 0.15 : 1;
      return {
        parts: addPoses(
          base,
          { torso: { move: [0, 2 * lift, 0], grow: [1, 1 + 0.08 * lift, 1] } },
          { "eye-left": { grow: [1, wink, 1] } },
          bothSides("pupil-right", { move: [0, 0.8 * lift, 0] }),
        ),
        flash: 0,
      };
    }
    case "climb": {
      // She climbs up the blade: her body stretches and pulls in turn.
      const stretch = wave(t, 2.2);
      return {
        parts: addPoses(base, {
          torso: { grow: [1, 1 + 0.08 * stretch, 1] },
          "leg-right": { turn: [0, 0, 0.4 * stretch] },
          "leg-left": { turn: [0, 0, -0.4 * stretch] },
        }),
        flash: 0,
      };
    }
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(base, { torso: { grow: [1 + 0.2 * squash, 1 - 0.15 * squash, 1] } }),
        flash: squash,
      };
    }
    case "death": {
      // Her light goes out, and she falls off her blade.
      const size = keys(
        [
          [0, 1],
          [0.12, 1.2],
          [0.5, 0],
        ],
        t,
      );
      return {
        parts: addPoses(rest(input, 0), {
          torso: { move: [0, -30 * t, 0], turn: [0, 0, t * 6], grow: size },
        }),
        flash: 1 - ease(t / 0.2),
      };
    }
    default:
      return { parts: base, flash: 0 };
  }
}

export const glowworm: Figure = {
  name: "glowworm",
  label: "Glühwürmchen-Weibchen",
  spec: { root, shine: 0.15 },
  motions: [
    { name: "glow", label: "Leuchten", seconds: null },
    { name: "call", label: "Locken", seconds: null },
    { name: "climb", label: "Klettern", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
