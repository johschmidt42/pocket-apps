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

// The wasp: fast, yellow and black, with a thin waist, a sting and angry eyes. The player sees it from above, as the
// mosquito: +y is forward (its head), +z is up to the camera. The view turns the whole figure to the direction of its
// flight. Thus no pose moves the top part "body". The poses move "torso" and the parts under it.
//
// The look follows a photo of a common wasp from above (the user's wish: the first figure looked like a bee). The
// marks of a wasp: a short, wide back part that ends in a point, with black bands that have a black point in the
// middle; a black thorax with yellow lines; a yellow face with dark eyes; narrow amber wings that lie folded along
// the body; long yellow legs.

/** The colors of the body of the wasp. The hornet changes them. */
export const YELLOW = "#ffc61a";
export const BLACK = "#1c1a20";
export const LEG = "#f0b21c";
const JAW = "#4a2c12";
const STING = "#35262b";
const GLINT = "#fffbe0";
export const WING = "#c98f3c";
const EYE = "#2b1b14";
const RAGE = "#ff3a1c";

/** A thin leg. The angles are for the right side: a negative angle points out to the right. */
function leg(name: string, at: Vec3, turn: number, length: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 0.65, length },
    shapeAt: [0, length / 2 + 0.7, 0],
    color: LEG,
  };
}

/** The back part is an ellipsoid with this size, and its middle is this far behind the waist. */
const ABDOMEN: Vec3 = [7.6, 12, 6.4];
const ABDOMEN_MIDDLE = -11;

/**
 * A black band around the back part at the height `y` (behind the waist), a little larger than the back part there.
 * With `point`, the band has a black point in the middle of its back edge: the typical mark of a wasp.
 */
function band(number: number, y: number, point: boolean): Part[] {
  const along = (y - ABDOMEN_MIDDLE) / ABDOMEN[1];
  const part = Math.sqrt(Math.max(1 - along * along, 0.05));
  const width = ABDOMEN[0] * part + 0.25;
  const height = ABDOMEN[2] * part + 0.25;
  const name = String(number);
  return [
    {
      name: `band-${name}`,
      at: [0, y, 0],
      shape: { kind: "sphere", size: [width, 1.5, height] },
      color: BLACK,
      outline: false,
    },
    ...(point
      ? [
          {
            name: `mark-${name}`,
            at: [0, y - 1.6, height - 0.35] satisfies Vec3,
            shape: { kind: "sphere", size: [1.5, 2.4, 0.6] } satisfies Part["shape"],
            color: BLACK,
            outline: false,
          },
        ]
      : []),
  ];
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        // The legs stand out to the sides, so that they show beside the body and the wings.
        ...pair(leg("front", [3, 5, -2.5], -0.85, 9)),
        ...pair(leg("mid", [3.6, 1.5, -2.5], -1.75, 10)),
        ...pair(leg("rear", [3.2, -1.5, -2.5], -2.2, 13)),
        {
          // The thin waist: the sign of a wasp.
          name: "waist",
          at: [0, -5.8, 0],
          shape: { kind: "capsule", radius: 1, length: 1.6 },
          color: BLACK,
        },
        {
          // The back part: short and wide, yellow with black bands, and a pointed tail with the sting. It turns at
          // the waist, and it pumps, as with a real wasp.
          name: "abdomen",
          at: [0, -7, 0],
          shape: { kind: "sphere", size: ABDOMEN },
          shapeAt: [0, ABDOMEN_MIDDLE, 0],
          color: YELLOW,
          parts: [
            // The first part behind the waist is black, with a yellow edge.
            ...band(1, -1.2, false),
            ...band(2, -6, true),
            ...band(3, -10.5, true),
            ...band(4, -15, true),
            ...band(5, -19.2, false),
            {
              name: "tail",
              at: [0, -21.5, 0],
              shape: { kind: "cone", radius: 2.6, length: 4.5 },
              shapeAt: [0, -2.2, 0],
              shapeTurn: [0, 0, Math.PI],
              color: YELLOW,
              parts: [
                {
                  // The sting: a dark cone that points back. Before the attack, it grows and a drop of venom glints.
                  name: "sting",
                  at: [0, -4, 0],
                  turn: [0, 0, Math.PI],
                  shape: { kind: "cone", radius: 1.1, length: 5 },
                  shapeAt: [0, 2.5, 0],
                  color: STING,
                  outline: false,
                  parts: [
                    {
                      name: "glint",
                      at: [0, 5.5, 0.5],
                      shape: { kind: "sphere", size: [1.5, 1.5, 1.5] },
                      color: GLINT,
                      surface: "flat",
                      outline: false,
                    },
                  ],
                },
              ],
            },
          ],
        },
        ...pair({
          // The front wing: narrow and amber. At rest, it lies folded along the body, over the side of the back part.
          name: "wing-right",
          at: [2.2, 4, 4.4],
          turn: [0, 0, -2.95],
          shape: { kind: "sphere", size: [2.4, 15, 0.4] },
          shapeAt: [0, 14, 0],
          color: WING,
          surface: "wing",
        }),
        ...pair({
          name: "hindwing-right",
          at: [2.4, 0.5, 4],
          turn: [0, 0, -2.75],
          shape: { kind: "sphere", size: [2, 9, 0.35] },
          shapeAt: [0, 8.5, 0],
          color: WING,
          surface: "wing",
        }),
        {
          name: "thorax",
          at: [0, 2, 0],
          shape: { kind: "sphere", size: [7, 8, 6.2] },
          color: BLACK,
          parts: [
            {
              // A yellow collar at the front of the thorax.
              name: "collar",
              at: [0, 5.6, 1.2],
              shape: { kind: "sphere", size: [6.2, 1.4, 4.4] },
              color: YELLOW,
              outline: false,
            },
            ...pair({
              // A yellow line on each shoulder.
              name: "shoulder-right",
              at: [2.6, 2, 5.2],
              turn: [0, 0, 0.35],
              shape: { kind: "capsule", radius: 0.6, length: 3.6 },
              color: YELLOW,
              outline: false,
            }),
            ...pair({
              // Two yellow spots at the back of the thorax.
              name: "spot-right",
              at: [1.6, -5, 4.4],
              shape: { kind: "sphere", size: [1.3, 1.1, 0.8] },
              color: YELLOW,
              outline: false,
            }),
          ],
        },
        {
          name: "head",
          at: [0, 10.3, 0.5],
          shape: { kind: "sphere", size: [7.2, 5, 5.2] },
          color: YELLOW,
          parts: [
            {
              // The back of the head is black. From above, the yellow face is in front of it.
              name: "crown",
              at: [0, -1.8, 2.3],
              shape: { kind: "sphere", size: [4.6, 2.6, 3.4] },
              color: BLACK,
              outline: false,
            },
            ...pair({
              // The dark eye of a wasp: large, with a notch to the front, at the side of the head.
              name: "eye-right",
              at: [3.3, 0.6, 2.4],
              turn: [0, 0, -0.25],
              shape: { kind: "sphere", size: [2.2, 3.8, 2.4] },
              color: EYE,
              parts: [
                {
                  // The eye glows red with rage when the nest of the wasp is gone. Else it has no size.
                  name: "rage-right",
                  at: [0, 0.4, 1.4],
                  shape: { kind: "sphere", size: [1.8, 2.8, 0.8] },
                  color: RAGE,
                  surface: "flat",
                  outline: false,
                },
                {
                  // A glint of light in the eye.
                  name: "pupil-right",
                  at: [-0.3, 1.4, 2],
                  shape: { kind: "sphere", size: [0.8, 0.9, 0.4] },
                  color: GLINT,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              // An angry brow: low at the middle, high at the side.
              name: "brow-right",
              at: [2.6, 3.4, 4.3],
              turn: [0, 0, -1.1],
              shape: { kind: "capsule", radius: 0.75, length: 3.2 },
              color: BLACK,
              outline: false,
            }),
            ...pair({
              // A jaw. The jaws snap before the attack.
              name: "jaw-right",
              at: [1.5, 4.4, -0.5],
              turn: [0, 0, 0.5],
              shape: { kind: "capsule", radius: 0.8, length: 2.4 },
              shapeAt: [0, 1.4, 0],
              color: JAW,
            }),
            ...pair({
              // An antenna with an elbow: the long part bends out. Black, with a yellow-orange tip part.
              name: "antenna-right",
              at: [1.2, 3.8, 2.6],
              turn: [0, 0, -0.15],
              shape: { kind: "capsule", radius: 0.5, length: 4 },
              shapeAt: [0, 2.5, 0],
              color: BLACK,
              parts: [
                {
                  name: "feeler-right",
                  at: [0, 5, 0],
                  turn: [0, 0, -0.55],
                  shape: { kind: "capsule", radius: 0.5, length: 8 },
                  shapeAt: [0, 4.5, 0],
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

/** The wasp is this much bigger than its parts. All poses build on `hover()`, which gives this size. */
const SIZE = 1.4;

/** The motion in the air. All other motions lie on top of it. `buzz` is the number of wing beats per second. */
function hover(input: FigureInput, buzz: number): Pose {
  const { time } = input;
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  // The wasp closes its eyes for a moment, about each 3.7 seconds.
  const blink = (time + 0.9) % 3.7 < 0.1 ? 0.15 : 1;
  return addPoses(
    {
      torso: { move: [0, wave(time, 1.6) * 1, 0], grow: SIZE },
      // A real wasp pumps its back part all the time.
      abdomen: {
        turn: [wave(time, 2.2) * 0.12, 0, wave(time, 0.9) * 0.06],
        grow: [1, 1 + wave(time, 2.2, 0.25) * 0.04, 1],
      },
      glint: { grow: 0 },
    },
    // The wings turn fast around their long axis: from above, they flicker.
    bothSides("wing-right", { turn: [0, wave(time, buzz) * 0.9, wave(time, buzz, 0.25) * 0.1] }),
    bothSides("hindwing-right", {
      turn: [0, wave(time, buzz, 0.1) * 0.8, wave(time, buzz, 0.35) * 0.1],
    }),
    bothSides("eye-right", { grow: [1, blink, 1] }),
    bothSides("antenna-right", swing(2.1, 0, 0.15), swing(2.1, 0.4, 0.15)),
    bothSides("feeler-right", swing(3.3, 0.2, 0.12), swing(3.3, 0.7, 0.12)),
    bothSides("leg-front-right", swing(1.2, 0, 0.1), swing(1.2, 0.5, 0.1)),
    bothSides("leg-rear-right", swing(1.2, 0.5, 0.1), swing(1.2, 1, 0.1)),
  );
}

/**
 * The wasp in rage, when its nest is gone: its eyes glow red and pulse, its brows are steep, and it trembles.
 * A calm wasp has no red in its eyes.
 */
function rage(input: FigureInput, angry: boolean): Pose {
  if (!angry) return bothSides("rage-right", { grow: 0 });
  const pulse = 1 + 0.15 * wave(input.time, 4);
  return addPoses(
    { torso: { move: [wave(input.time, 23) * 0.5, 0, 0] } },
    bothSides("rage-right", { grow: pulse }),
    bothSides("brow-right", { turn: [0, 0, -0.35], move: [0, -0.6, 0] }),
  );
}

/**
 * The warning before the attack, with `amount` from 0 to 1: the wings spread and buzz, the back part curls and pumps,
 * the sting grows, venom glints at its tip, and the jaws snap.
 */
function buzzing(input: FigureInput, amount: number): Pose {
  const t = input.motionTime;
  const pump = wave(t, 7);
  const snap = Math.max(wave(t, 6), 0);
  return addPoses(
    {
      torso: { move: [wave(t, 19) * 0.8 * amount, 0, 0] },
      abdomen: {
        turn: [(0.45 + 0.2 * pump) * amount, 0, 0],
        grow: [1, 1 + 0.12 * pump * amount, 1],
      },
      sting: { grow: [1 + 0.3 * amount, 1 + 0.6 * amount, 1 + 0.3 * amount] },
      glint: { grow: amount },
      head: { turn: [-0.2 * amount, 0, 0] },
    },
    bothSides("wing-right", { turn: [0, 0, 0.55 * amount] }),
    bothSides("hindwing-right", { turn: [0, 0, 0.45 * amount] }),
    bothSides("jaw-right", { turn: [0, 0, -0.6 * snap * amount] }),
    bothSides("eye-right", { grow: [1, 1 - 0.3 * amount, 1] }),
  );
}

/** Sting first: the body stretches, the wings lie back, the legs and the antennae pull in. */
function hunting(amount: number): Pose {
  return addPoses(
    {
      torso: { grow: [1 - 0.1 * amount, 1 + 0.12 * amount, 1] },
      sting: { grow: [1, 1 + 0.4 * amount, 1] },
    },
    bothSides("wing-right", { turn: [0, 0, -0.35 * amount] }),
    bothSides("hindwing-right", { turn: [0, 0, -0.25 * amount] }),
    bothSides("leg-front-right", { turn: [0, 0, -1 * amount] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.5 * amount] }),
    bothSides("antenna-right", { turn: [0, 0, 0.25 * amount] }),
  );
}

function motionPose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "emerge": {
      // It crawls out of the hole: small at first, its wings still lie flat. Its legs crawl fast. The motion is a
      // little longer than the time in the sim: thus it never starts again before the wasp hovers.
      const amount = ease(t / 0.45);
      return {
        parts: addPoses(
          hover(input, 12 + 18 * amount),
          { torso: { grow: 0.45 + 0.55 * amount } },
          bothSides("wing-right", { turn: [0, 0, -0.5 * (1 - amount)] }),
          bothSides("leg-front-right", { turn: [0, 0, wave(t, 6) * 0.4 * (1 - amount)] }),
          bothSides("leg-mid-right", { turn: [0, 0, wave(t, 6, 0.5) * 0.4 * (1 - amount)] }),
        ),
        flash: 0,
      };
    }
    case "buzz": {
      // The white flash blinks faster and faster: the attack comes.
      const amount = ease(t / 0.2);
      const on = wave(t, 7 + 8 * amount, 0.25) > 0 ? 1 : 0;
      return {
        parts: addPoses(hover(input, 45), buzzing(input, amount)),
        flash: 0.7 * on * amount,
      };
    }
    case "hunt":
      return { parts: addPoses(hover(input, 40), hunting(ease(t / 0.1))), flash: 0 };
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(hover(input, 30), {
          torso: { grow: [1 + 0.25 * squash, 1 - 0.2 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // The wasp spins, gets big for a moment and is gone. Its wings fly apart.
      const size = keys(
        [
          [0, 1],
          [0.12, 1.35],
          [0.5, 0],
        ],
        t,
      );
      const splay = ease(t / 0.2);
      return {
        parts: addPoses(
          hover(input, 30),
          { torso: { turn: [0, 0, t * 16], grow: size } },
          bothSides("wing-right", { turn: [0, 0, 0.9 * splay] }),
          bothSides("leg-front-right", { turn: [0, 0, -0.6 * splay] }),
        ),
        flash: 1 - ease(t / 0.2),
      };
    }
    default:
      // "hover" and "rage": the rage itself comes from `rage()`.
      return { parts: hover(input, 30), flash: 0 };
  }
}

function pose(input: FigureInput): FigurePose {
  const now = motionPose(input);
  // The gallery shows the rage with its own motion. In the game, the wasp is angry when its nest is gone.
  const angry = input.angry === true || input.motion === "rage";
  return { parts: addPoses(now.parts, rage(input, angry)), flash: now.flash };
}

export const wasp: Figure = {
  name: "wasp",
  label: "Wespe",
  spec: { root },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "emerge", label: "Herauskriechen", seconds: 0.6 },
    { name: "buzz", label: "Summen", seconds: null },
    { name: "hunt", label: "Jagen", seconds: null },
    { name: "rage", label: "Wut", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
