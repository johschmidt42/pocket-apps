import { BEETLE, CHAFER } from "../content/enemies.ts";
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

// The rose chafer ("Rosenkäfer"), a variant of the rhinoceros beetle. In the sim, it floats in a row as the beetles
// do. Its figure is its own: the first build took the parts of the beetle in green, and the user found that it did
// not look like a real rose chafer. A real one is broad and flat, metallic green with a golden shine, with a large
// triangle (the scutellum) between its wing covers and small white flecks on them. It flies with its covers closed:
// its thin wings come out at the sides, under the covers. The player sees it from above, as the beetle: +y is forward
// (its head), +z is up to the camera. The view turns the whole figure. Thus no pose moves the top part "body".
// The shine moves slowly over the covers, as the light on metal when the beetle sways: the user asked where the shine
// was. Its own motion is the drop: it folds its wings and falls.

// The colors of the metal: a row of steps from the edge to the middle of a cover, deep green, green, light green and
// gold, then a white glint. Each step has the light steps of the toon look, so the covers stay round.
const DEEP_GREEN = "#137040";
const GREEN = "#23a455";
const LIGHT_GREEN = "#7cc94a";
const GOLD = "#dcdc52";
const GLINT = "#f4fff0";
// The other colors. The wings are a little darker than the wings of the beetle: they show at the sides.
const FLECK = "#fbfbf2";
const LEG = "#2b4a36";
const WING = "#ded5c2";
const EYE = "#fffdf2";
const PUPIL = "#14141a";

/** The right wing cover: an egg, flat and broad. Its joint is at the shoulder; the left one is its mirror picture. */
const COVER_AT: Vec3 = [0.1, 3, 3];
const COVER_CENTER: Vec3 = [7.4, -8.5, 0];
const COVER_SIZE: Vec3 = [8, 15, 3.6];

/** A point on the top of the right cover, relative to its joint, `lift` over the surface. */
function onCover(x: number, y: number, lift = 0.15): Vec3 {
  const [cx, cy] = COVER_CENTER;
  const [rx, ry, rz] = COVER_SIZE;
  const inside = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
  return [x, y, rz * Math.sqrt(Math.max(inside, 0)) + lift];
}

/** A thin leg of two parts. The angles are for the right side: a negative angle points out to the right. */
function leg(name: string, at: Vec3, upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 1.2, length: 8 },
    shapeAt: [0, 4.5, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 9, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1, length: 9 },
        shapeAt: [0, 5, 0],
        color: LEG,
      },
    ],
  };
}

/** A small white fleck on the right cover. */
function fleck(number: number, x: number, y: number, size: Vec3, turn: number): Part {
  return {
    name: `fleck-${String(number)}-right`,
    at: onCover(x, y),
    turn: [0, 0, turn],
    shape: { kind: "sphere", size },
    color: FLECK,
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
        ...pair(leg("front", [6, 9, -1.5], -1.05, 0.75)),
        ...pair(leg("mid", [8, 1, -1.5], -1.6, -0.35)),
        ...pair(leg("rear", [8, -7, -1.5], -2.35, -0.3)),
        ...pair({
          // The thin wing. It comes out at the side, under the closed cover, as on a real rose chafer.
          name: "wing-right",
          at: [9, 1, 1],
          turn: [0, 0, -1.85],
          shape: { kind: "sphere", size: [5.5, 17, 0.5] },
          shapeAt: [0, 15.5, 0],
          color: WING,
          surface: "wing",
        }),
        {
          // The belly under the covers. It closes the gap between the round ends of the covers.
          name: "belly",
          at: [0, -8, 0.5],
          shape: { kind: "sphere", size: [11, 12.2, 2.5] },
          color: DEEP_GREEN,
        },
        ...pair({
          name: "cover-right",
          at: COVER_AT,
          shape: { kind: "sphere", size: COVER_SIZE },
          shapeAt: COVER_CENTER,
          color: DEEP_GREEN,
          parts: [
            // The steps of the shine, from the edge to the middle of the cover.
            {
              name: "green-right",
              at: onCover(7, -8, -0.7),
              shape: { kind: "sphere", size: [6.4, 12.6, 1] },
              color: GREEN,
              outline: false,
            },
            {
              name: "light-green-right",
              at: onCover(6.6, -7.5, -0.5),
              shape: { kind: "sphere", size: [4.4, 9.4, 1] },
              color: LIGHT_GREEN,
              outline: false,
            },
            {
              name: "gold-right",
              at: onCover(6.2, -7, -0.3),
              shape: { kind: "sphere", size: [2.6, 6.4, 1] },
              color: GOLD,
              outline: false,
            },
            {
              // The bright glint of the light on the metal. It moves slowly along the cover.
              name: "glint-right",
              at: onCover(5.2, -6.5, 0.3),
              turn: [0, 0, 0.06],
              shape: { kind: "capsule", radius: 1, length: 8 },
              color: GLINT,
              surface: "flat",
              outline: false,
            },
            {
              // A small glint on the shoulder.
              name: "spark-right",
              at: onCover(10, 1.5, 0.2),
              shape: { kind: "sphere", size: [1.4, 1.4, 0.4] },
              color: GLINT,
              surface: "flat",
              outline: false,
            },
            fleck(1, 12.2, -12, [1.3, 0.6, 0.3], 0.3),
            fleck(2, 5.5, -18.5, [1.1, 0.55, 0.3], -0.4),
            fleck(3, 13, -4.5, [0.9, 0.5, 0.3], 0.8),
            fleck(4, 10, -19.5, [0.8, 0.45, 0.3], 0.1),
          ],
        }),
        {
          // The scutellum: the big triangle between the covers, at their front. It points back.
          name: "scutellum",
          at: [0, 4.5, 5.6],
          shape: { kind: "sphere", size: [2.3, 6, 1.4] },
          color: GREEN,
        },
        {
          // The neck shield: broad at the back, narrow at the front.
          name: "shield",
          at: [0, 10.5, 3.4],
          shape: { kind: "sphere", size: [11.5, 6.4, 4] },
          color: DEEP_GREEN,
          parts: [
            {
              name: "shield-green",
              at: [0, 0.4, 2.6],
              shape: { kind: "sphere", size: [9, 4.6, 1] },
              color: GREEN,
              outline: false,
            },
            {
              name: "shield-gold",
              at: [-1.2, 0.8, 3.1],
              shape: { kind: "sphere", size: [5, 2.6, 1] },
              color: GOLD,
              outline: false,
            },
            {
              name: "shield-glint",
              at: [-4.2, 1.6, 3.6],
              turn: [0, 0, 0.35],
              shape: { kind: "sphere", size: [2.6, 1.1, 0.5] },
              color: GLINT,
              surface: "flat",
              outline: false,
            },
          ],
        },
        {
          name: "head",
          at: [0, 17, 2],
          shape: { kind: "sphere", size: [4.8, 4.2, 3] },
          color: DEEP_GREEN,
          parts: [
            ...pair({
              name: "eye-right",
              at: [3.5, 1.4, 1.6],
              shape: { kind: "sphere", size: [2.2, 2.4, 1.8] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.2, 0.8, 1.3],
                  shape: { kind: "sphere", size: [1.1, 1.2, 0.6] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              // A short antenna with the fan of the chafers at its end.
              name: "antenna-right",
              at: [2.6, 3.2, 0.8],
              turn: [0, 0, -0.95],
              shape: { kind: "capsule", radius: 0.5, length: 2 },
              shapeAt: [0, 1.5, 0],
              color: LEG,
              parts: [
                {
                  name: "fan-right",
                  at: [0, 3.6, 0],
                  shape: { kind: "sphere", size: [1.4, 2, 0.8] },
                  color: LEG,
                },
              ],
            }),
          ],
        },
      ],
    },
  ],
};

/** The chafer is smaller than the beetle by the same factor as its radius in the sim. The beetle figure has 1.5. */
const SIZE = 1.5 * (CHAFER.radius / BEETLE.radius);

/** The motion in the air: the covers stay closed, the thin wings beat at the sides, and the shine moves. */
/** The thin wings beat this many times per second. */
const WING_BEATS = 30;

function hover(input: FigureInput): Pose {
  const { time } = input;
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  // The light slides along the covers and back, as on metal that sways.
  const slide = wave(time, 0.4);
  // It closes its eyes for a moment, about each 3.9 seconds.
  const blink = (time + 0.9) % 3.9 < 0.12 ? 0.15 : 1;
  return addPoses(
    { torso: { move: [0, wave(time, 0.9) * 1.2, 0], turn: [0, 0, wave(time, 0.45) * 0.05] } },
    bothSides("wing-right", {
      turn: [0, wave(time, WING_BEATS) * 0.55, wave(time, WING_BEATS, 0.25) * 0.15],
    }),
    bothSides(
      "glint-right",
      { move: [0, slide * 4.5, 0], grow: [1, 0.85 + 0.25 * wave(time, 0.8), 1] },
      { move: [0, -slide * 4.5, 0], grow: [1, 0.85 - 0.25 * wave(time, 0.8), 1] },
    ),
    { "shield-glint": { move: [slide * 1.6, 0, 0] } },
    bothSides("eye-right", { grow: [1, blink, 1] }),
    bothSides("antenna-right", swing(1.3, 0, 0.12), swing(1.3, 0.5, 0.12)),
    bothSides("leg-front-right", swing(0.8, 0, 0.08), swing(0.8, 0.5, 0.08)),
    bothSides("leg-rear-right", swing(0.8, 0.5, 0.08), swing(0.8, 1, 0.08)),
  );
}

/** It folds its wings under the covers and pulls in its legs: it falls like a stone. `amount` goes from 0 to 1. */
function folded(amount: number): Pose {
  return addPoses(
    bothSides("wing-right", { grow: [1 - 0.9 * amount, 1 - 0.7 * amount, 1] }),
    bothSides("leg-front-right", { grow: 1 - 0.35 * amount }),
    bothSides("leg-mid-right", { grow: 1 - 0.35 * amount }),
    bothSides("leg-rear-right", { grow: 1 - 0.35 * amount }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  // Each motion lies on top of the motion in the air.
  const onHover = (motion: Pose, flash: number): FigurePose => ({
    parts: addPoses(hover(input), motion, { torso: { grow: SIZE } }),
    flash,
  });
  switch (input.motion) {
    case "warn": {
      // It folds its wings and blinks: a white flash six times per second.
      const on = wave(t, 6, 0.25) > 0 ? 1 : 0;
      return onHover(folded(ease(t / 0.4)), 0.8 * on);
    }
    case "drop":
      // It falls with its wings folded and tumbles a little.
      return onHover(
        addPoses(folded(1), { torso: { turn: [0, 0, wave(input.time, 1.6) * 0.25] } }),
        0,
      );
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return onHover({ torso: { grow: [1 + 0.12 * squash, 1 - 0.1 * squash, 1] } }, squash);
    }
    case "death": {
      // It spins, gets big for a moment and is gone.
      const size = keys(
        [
          [0, 1],
          [0.12, 1.3],
          [0.5, 0],
        ],
        t,
      );
      return onHover({ torso: { turn: [0, 0, t * 12], grow: size } }, 1 - ease(t / 0.2));
    }
    default:
      return onHover({}, 0);
  }
}

export const chafer: Figure = {
  name: "chafer",
  label: "Rosenkäfer",
  spec: { root, shine: 0.9 },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "warn", label: "Blinken", seconds: null },
    { name: "drop", label: "Fallen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
