import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import {
  addPoses,
  bothSides,
  ease,
  keys,
  wave,
  type PartPose,
  type Pose,
  type Vec3,
} from "./pose.ts";

// The diving beetle ("Gelbrandkäfer") from above: +y is its head, +z is up to the camera. A flat, wide oval, olive brown,
// with a pale yellow rim all around: the sign of the kind. Its hind legs are oars with a fringe of hair. Under the end of
// its wing covers sits its store of air: a silver bubble that swells when it breathes. The view turns the whole figure:
// thus no pose moves the top part "body".

const OLIVE = "#4c4a26";
const OLIVE_LIT = "#6d6a38";
const OLIVE_DARK = "#2f2f1a";
const RIM = "#beac62";
const LEG = "#a8843c";
const FRINGE = "#d8c88c";
const BELLY = "#b4762e";
const EYE = "#fffdf2";
const PUPIL = "#14141a";
const SILVER = "#dcebf2";
const SILVER_DARK = "#8fb0bf";
const WHITE = "#ffffff";
const WING = "#cfd9c8";

/** A small detail that lies on a surface. */
function detail(name: string, at: Vec3, size: Vec3, color: string): Part {
  return { name, at, shape: { kind: "sphere", size }, color, outline: false };
}

/** A short leg at the front: it holds the prey. The front legs of a male have round suction cups. */
function shortLeg(prefix: string, at: Vec3, upper: number, lower: number, cup: boolean): Part {
  return {
    name: `${prefix}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 2.6, length: 11 },
    shapeAt: [0, 7, 0],
    color: LEG,
    parts: [
      {
        name: `${prefix}-foot-right`,
        at: [0, 13.5, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 2, length: 8 },
        shapeAt: [0, 5, 0],
        color: LEG,
        parts: cup
          ? [
              {
                name: `${prefix}-cup-right`,
                at: [0, 10.5, 0],
                shape: { kind: "sphere", size: [4.2, 4.2, 2.4] },
                color: RIM,
              },
            ]
          : [],
      },
    ],
  };
}

/** A hind leg: an oar with a fringe. */
const oar: Part = {
  name: "oar-right",
  at: [15, -10, -5],
  turn: [0, 0, -1.75],
  shape: { kind: "capsule", radius: 3.6, length: 18 },
  shapeAt: [0, 11, 0],
  color: LEG,
  parts: [
    {
      name: "blade-right",
      at: [0, 22, 0],
      turn: [0, 0, -0.5],
      shape: { kind: "capsule", radius: 2.5, length: 22 },
      shapeAt: [0, 12, 0],
      color: LEG,
      parts: [
        {
          // The fringe of swimming hair, on the back side of the oar.
          name: "fringe-right",
          at: [3.2, 14, -1],
          shape: { kind: "sphere", size: [5.6, 14.5, 0.9] },
          color: FRINGE,
          outline: true,
          shine: 0,
        },
        ...[5, 11, 17, 23].map((y, index): Part => ({
          name: `hair-${String(index + 1)}-right`,
          at: [4.4, y, 0.4],
          turn: [0, 0, -1.15],
          shape: { kind: "capsule", radius: 0.45, length: 6.5 },
          color: LEG,
          outline: false,
        })),
      ],
    },
  ],
};

/** A wing cover: a half of the oval, with its own pale rim, fine rows of points and a light step. */
const cover: Part = {
  name: "cover-right",
  at: [1, 15, 2],
  shape: { kind: "half", size: [25, 35, 11] },
  shapeAt: [-0.6, -16.5, 0],
  color: RIM,
  outline: true,
  parts: [
    {
      name: "cover-olive-right",
      at: [-0.6, -15.7, 1.9],
      shape: { kind: "half", size: [22, 33, 11.2] },
      color: OLIVE,
      outline: false,
      shine: 0.4,
    },
    detail("cover-lit-right", [8.6, -8, 8.2], [5.4, 13, 3.4], OLIVE_LIT),
    ...[5.6, 11].map((x, index): Part => ({
      // The grooves of a wing cover.
      name: `groove-${String(index + 1)}-right`,
      at: [x, -19 + index * 2, 10.4 - index * 2.4],
      turn: [0, 0, -0.05 - index * 0.12],
      shape: { kind: "capsule", radius: 0.55, length: 25 - index * 6 },
      color: OLIVE_DARK,
      outline: false,
    })),
  ],
};

const torso: Part = {
  name: "torso",
  parts: [
    ...pair(shortLeg("front", [10, 24, -5], -0.75, 0.75, true)),
    ...pair(shortLeg("mid", [17, 10, -5], -1.35, -0.45, false)),
    ...pair(oar),
    {
      // The wings under the covers: only in its flight into the pond.
      name: "wings",
      at: [0, 12, 4],
      parts: pair({
        name: "wing-right",
        at: [4, 0, 0],
        turn: [0, 0, -1.9],
        shape: { kind: "sphere", size: [13, 33, 0.6] },
        shapeAt: [0, 32, 0],
        color: WING,
        surface: "wing",
      }),
    },
    {
      // The belly under the covers: it shows when the covers open, and at its death.
      name: "belly",
      at: [0, -2, -3],
      shape: { kind: "sphere", size: [22, 32, 7] },
      color: BELLY,
      // The lines of its segments, above and below: it dies on its back.
      parts: [13, 5, -3, -11, -19, 10, 0, -10, -19].map((y, index): Part => ({
        name: `belly-line-${String(index + 1)}`,
        at: [0, y, (index < 5 ? 1 : -1) * 7 * Math.sqrt(1 - (y / 32) ** 2)],
        shape: { kind: "capsule", radius: 0.8, length: 26 - Math.abs(y) * 0.6 },
        shapeTurn: [0, 0, Math.PI / 2],
        color: "#6e4218",
        outline: false,
      })),
    },
    {
      name: "bubble",
      at: [0, -37, 5],
      shape: { kind: "sphere", size: [9, 8.4, 7] },
      color: SILVER,
      shine: 1,
      parts: [
        detail("bubble-shade", [2.4, -2.2, 2.4], [5.6, 4.8, 4.6], SILVER_DARK),
        detail("bubble-body", [-0.5, 0.6, 2.8], [6.6, 6, 4.6], SILVER),
        {
          ...detail("bubble-glint", [-3.2, 2.8, 7], [2.3, 1.5, 0.7], WHITE),
          turn: [0, 0, 0.6],
          surface: "flat",
        },
      ],
    },
    ...pair(cover),
    {
      // The neck shield: a wide half moon, olive in a pale rim.
      name: "shield",
      at: [0, 19, 1.5],
      shape: { kind: "sphere", size: [22, 10.5, 9] },
      color: RIM,
      parts: [
        detail("shield-olive", [0, 0, 2], [18, 7.4, 8], OLIVE),
        detail("shield-lit", [-5, 1.6, 7.6], [7, 2.6, 2.4], OLIVE_LIT),
      ],
    },
    {
      name: "head",
      at: [0, 29.5, 0.5],
      shape: { kind: "sphere", size: [14, 8.6, 7.4] },
      color: OLIVE,
      parts: [
        detail("lip", [0, 6.2, 1.6], [8.6, 2.8, 4.4], RIM),
        ...pair({
          name: "jaw-right",
          at: [3.6, 7.4, 1],
          turn: [0, 0, -0.35],
          shape: { kind: "capsule", radius: 1.7, length: 5 },
          shapeAt: [0, 3.4, 0],
          color: OLIVE_DARK,
          parts: [
            {
              name: "jaw-tip-right",
              at: [0, 7, 0],
              turn: [0, 0, 1.1],
              shape: { kind: "capsule", radius: 1.2, length: 3.6 },
              shapeAt: [0, 2.2, 0],
              color: OLIVE_DARK,
            },
          ],
        }),
        ...pair({
          name: "antenna-right",
          at: [10, 4, 0],
          turn: [0, 0, -0.95],
          shape: { kind: "capsule", radius: 0.9, length: 15 },
          shapeAt: [0, 8.5, 0],
          color: LEG,
        }),
        ...pair({
          name: "eye-right",
          at: [8.6, 1.4, 4.2],
          shape: { kind: "sphere", size: [5.2, 5.4, 3.4] },
          color: EYE,
          surface: "flat",
          parts: [
            {
              name: "pupil-right",
              at: [-0.6, 1.4, 2.8],
              shape: { kind: "sphere", size: [2.4, 2.8, 0.9] },
              color: PUPIL,
              surface: "flat",
              outline: false,
            },
          ],
        }),
        ...pair({
          // The lid: it covers the back part of the eye. Wide open, it is gone: the beetle is frightened.
          name: "lid-right",
          at: [8.4, -2.2, 7],
          turn: [0, 0, 1.25],
          shape: { kind: "capsule", radius: 2.1, length: 7.5 },
          color: OLIVE_DARK,
          outline: false,
        }),
      ],
    },
  ],
};

const root: Part = { name: "body", parts: [torso] };

export const DIVINGBEETLE_DEATH_SECONDS = 1;

/** The stroke of the two oars together: a slow way forward, then a fast beat back. `rate`: strokes in a second. */
function row(time: number, rate: number, wide = 1): Pose {
  const part = (((time * rate) % 1) + 1) % 1;
  // From 1 (at the front) down to 0 (at the back) in the beat, then up again.
  const front = keys(
    [
      [0, 1],
      [0.35, 0],
      [1, 1],
    ],
    part,
  );
  return bothSides("oar-right", { turn: [0, 0, (-0.75 + 1.35 * front) * wide] });
}

const body = (pose: PartPose): Pose => ({ torso: pose });
const NO_WINGS: Pose = { wings: { grow: 0 } };
const bubble = (grow: number): Pose => ({ bubble: { grow } });

/** Its small legs lie at its sides while it swims. */
const TUCKED: Pose = addPoses(
  bothSides("front-right", { turn: [0, 0, 0.35] }),
  bothSides("mid-right", { turn: [0, 0, -0.55] }),
);

function motionOf({ time, motion, motionTime: t, hurt = 0 }: FigureInput): FigurePose {
  switch (motion) {
    case "plunge": {
      // It flies: the covers are open, and the wings whir.
      const beat = wave(time, 17) * 0.4;
      return {
        parts: addPoses(
          bubble(0.6),
          bothSides("cover-right", { turn: [0.12, 0.2, 0.78] }),
          bothSides("wing-right", { turn: [beat * 0.5, 0, 0.55 + beat] }),
          bothSides("oar-right", { turn: [0, 0, -0.35 + wave(time, 3) * 0.1] }),
          body({ turn: [0, 0, wave(time, 2.2) * 0.07] }),
        ),
        flash: 0,
      };
    }
    case "lurk": {
      // Under Seven: it waits and trembles, its jaws open.
      const tremble = wave(time, 12) * 0.035;
      return {
        parts: addPoses(
          NO_WINGS,
          TUCKED,
          bubble(0.7),
          row(time, 3.2, 0.4),
          body({ turn: [0, 0, tremble], grow: 1 + 0.12 * ease(t / 0.9) }),
          bothSides("jaw-right", { turn: [0, 0, -0.5] }),
        ),
        flash: 0,
      };
    }
    case "leap": {
      // Long and thin as it shoots up, then wide, with all legs spread.
      const stretch = keys(
        [
          [0, 1],
          [0.16, 0.5],
          [0.38, -0.2],
          [0.72, 0],
          [0.85, -0.35],
        ],
        t,
      );
      const spread = ease((t - 0.12) / 0.25);
      return {
        parts: addPoses(
          NO_WINGS,
          bubble(0.75),
          body({
            grow: [1 - 0.22 * stretch, 1 + 0.26 * stretch, 1],
            turn: [0, 0, wave(t, 1.3) * 0.1],
          }),
          bothSides("oar-right", {
            turn: [0, 0, -0.9 + 1.5 * spread + wave(time, 6) * 0.16 * spread],
          }),
          bothSides("front-right", { turn: [0, 0, 0.5 - 0.75 * spread] }),
          bothSides("mid-right", { turn: [0, 0, -0.6 + 0.7 * spread] }),
          bothSides("cover-right", { turn: [0, 0, 0.1 * spread] }),
          bothSides("jaw-right", { turn: [0, 0, -0.6 * spread] }),
          bothSides("eye-right", { grow: 1.15 }),
        ),
        flash: 0,
      };
    }
    case "breathe":
    case "surface": {
      // Tail first: the end of its body comes up to the camera, its head hangs down in the water. The covers lift at the
      // end, and the silver bubble swells and pulses as it fills.
      const up = motion === "surface" ? ease(t / 0.5) : 1;
      const fill = motion === "surface" ? 0 : ease(t / 0.35);
      const breath = wave(time, 1.4);
      const gasp =
        motion === "breathe"
          ? keys(
              [
                [0, 1],
                [0.12, 1.5],
                [0.4, 1],
              ],
              t,
            )
          : 1;
      return {
        parts: addPoses(
          NO_WINGS,
          body({
            turn: [-0.62 * up, 0, wave(time, 0.7) * 0.05],
            grow: [1 + breath * 0.02 + 0.08 * hurt, 1 - breath * 0.02 - 0.08 * hurt, 1],
          }),
          {
            bubble: {
              grow: (0.8 + 0.95 * fill + breath * 0.1 * fill) * gasp,
              move: [0, -3 * fill, 3],
            },
          },
          bothSides("cover-right", { turn: [0, 0.1 * up, 0.13 * up + breath * 0.02] }),
          // Its oars lie wide on the surface and paddle softly.
          bothSides("oar-right", { turn: [0, 0, 0.35 * up + wave(time, 0.9) * 0.13] }),
          bothSides("front-right", { turn: [0, 0, wave(time, 1.1) * 0.12] }),
          bothSides("mid-right", { turn: [0, 0, wave(time, 1.1, 0.4) * 0.12] }),
          { head: { move: [0, -2 * up, 0] } },
          // It is out of breath, and frightened: wide eyes.
          bothSides("eye-right", { grow: 1 + 0.16 * up }),
          bothSides("lid-right", { grow: 1 - up, move: [0, -2 * up, 0] }),
        ),
        // A hit does not change its pose: it must stay clear that this is the moment to shoot.
        flash: hurt * 0.75,
      };
    }
    case "swim":
      return {
        parts: addPoses(
          NO_WINGS,
          TUCKED,
          bubble(0.7),
          row(time, 2.6),
          body({ turn: [0, wave(time, 1.3) * 0.07, 0] }),
        ),
        flash: 0,
      };
    case "hit": {
      const squash = 1 - ease(t / 0.22);
      return {
        parts: addPoses(
          NO_WINGS,
          bubble(0.8),
          row(time, 2.6),
          body({
            turn: [0, 0, 0.13 * squash],
            grow: [1 + 0.1 * squash, 1 - 0.1 * squash, 1],
          }),
        ),
        flash: squash * 0.8,
      };
    }
    case "death": {
      // It loses its bubble, rolls on its back, paddles for the last time and goes down.
      const roll = ease(t / 0.35);
      const down = ease((t - 0.45) / 0.55);
      const paddle = wave(t, 7) * 0.4 * (1 - down);
      return {
        parts: addPoses(
          NO_WINGS,
          bubble(t < 0.12 ? 1 + t * 8 : 0),
          {
            torso: {
              turn: [0, Math.PI * roll, 0.7 * down],
              grow: 1 + 0.1 * Math.sin(Math.PI * Math.min(t / 0.3, 1)) - down,
            },
          },
          bothSides("oar-right", { turn: [0, 0, paddle] }),
          bothSides("front-right", { turn: [0, 0, 0.5 * roll + paddle] }),
          bothSides("mid-right", { turn: [0, 0, 0.3 * roll - paddle] }),
          bothSides("eye-right", { grow: 1.2 }),
        ),
        flash: 1 - ease(t / 0.16),
      };
    }
    default:
      // "hunt": the shade rows in long strokes.
      return {
        parts: addPoses(NO_WINGS, TUCKED, bubble(0.7), row(time, 1.6, 1.2)),
        flash: 0,
      };
  }
}

/** The figure is a little larger than its hit area. */
const SIZE = 1.12;

function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionOf(input);
  return { parts: addPoses(parts, { torso: { grow: SIZE } }), flash };
}

export const divingbeetle: Figure = {
  name: "divingbeetle",
  label: "Gelbrandkäfer",
  spec: { root, shine: 0.6 },
  motions: [
    { name: "swim", label: "Schwimmen", seconds: null },
    { name: "plunge", label: "Anflug", seconds: null },
    { name: "hunt", label: "Jagen", seconds: null },
    { name: "lurk", label: "Lauern", seconds: null },
    { name: "leap", label: "Sprung", seconds: 0.9 },
    { name: "surface", label: "Auftauchen", seconds: 0.6 },
    { name: "breathe", label: "Luft holen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.22 },
    { name: "death", label: "Tod", seconds: DIVINGBEETLE_DEATH_SECONDS },
  ],
  pose,
};
