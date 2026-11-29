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

// The mosquito, the second enemy: a tiger mosquito with black and white stripes. The player sees it
// from above, not from the front as the ant: +y is forward (its head and its sting), +z is up to the camera.
// The view turns the whole figure, so that the sting points in the direction of the attack.
// Thus no pose moves the top part "body". The poses move "torso" and the parts under it.

const BODY = "#2a3142";
const STRIPE = "#eef0e6";
/** The sting is light, as a needle: the player must see where it points. */
const STING = "#d4dae4";
const EYE = "#fffdf2";
const PUPIL = "#14141a";

/** A long, thin leg of two parts. The angles are for the right side: a negative angle points out to the right. */
function leg(name: string, at: Vec3, upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 0.75, length: 13 },
    shapeAt: [0, 7.5, 0],
    color: BODY,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 15, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 0.6, length: 17 },
        shapeAt: [0, 9.5, 0],
        color: BODY,
      },
    ],
  };
}

/** A white band around the back part. `size` is a little larger than the back part at this place. */
function stripe(number: number, y: number, width: number, height: number): Part {
  return {
    name: `stripe-${String(number)}`,
    at: [0, y, 0],
    shape: { kind: "sphere", size: [width, 1.4, height] },
    color: STRIPE,
    outline: false,
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair({
          // A long, narrow wing that points back and to the side.
          name: "wing-right",
          at: [3.5, 2.5, 3.5],
          turn: [0, 0, -2],
          shape: { kind: "sphere", size: [4.2, 17, 0.5] },
          shapeAt: [0, 16, 0],
          color: "#e6f2ff",
          surface: "wing",
        }),
        ...pair(leg("front", [3, 5, -2], -0.7, 0.6)),
        ...pair(leg("mid", [3.8, 1, -2], -1.6, -0.5)),
        ...pair(leg("rear", [3.2, -2, -2], -2.3, -0.3)),
        {
          name: "thorax",
          at: [0, 2, 0],
          shape: { kind: "sphere", size: [7, 8, 6.5] },
          color: BODY,
        },
        {
          // The long back part with the stripes of a tiger mosquito. It turns at its front end.
          name: "abdomen",
          at: [0, -4, 0],
          shape: { kind: "sphere", size: [5.2, 15, 4.6] },
          shapeAt: [0, -14, 0],
          color: BODY,
          parts: [
            stripe(1, -7, 4.9, 4.4),
            stripe(2, -12, 5.45, 4.85),
            stripe(3, -17, 5.4, 4.8),
            stripe(4, -22, 4.7, 4.2),
            stripe(5, -26, 3.4, 3.1),
          ],
        },
        {
          name: "head",
          at: [0, 9, 0],
          shape: { kind: "sphere", size: [5.5, 5, 5] },
          shapeAt: [0, 3, 0.5],
          color: BODY,
          parts: [
            {
              // The sting: a long, thin cone. Its tip is the front of the mosquito.
              name: "sting",
              at: [0, 7, 0.5],
              shape: { kind: "cone", radius: 1.3, length: 26 },
              shapeAt: [0, 13, 0],
              color: STING,
              outline: false,
            },
            ...pair({
              name: "eye-right",
              at: [3.2, 4.5, 3],
              shape: { kind: "sphere", size: [3, 3.4, 2.4] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.4, 1.2, 1.7],
                  shape: { kind: "sphere", size: [1.4, 1.6, 0.8] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              // An angry brow: low at the middle, high at the side.
              name: "brow-right",
              at: [3.3, 7.6, 4.6],
              turn: [0, 0, -1.1],
              shape: { kind: "capsule", radius: 0.8, length: 3.5 },
              color: PUPIL,
              outline: false,
            }),
            ...pair({
              name: "antenna-right",
              at: [1.6, 6.5, 1.5],
              turn: [0, 0, -0.45],
              shape: { kind: "capsule", radius: 0.5, length: 8 },
              shapeAt: [0, 4.5, 0],
              color: BODY,
            }),
          ],
        },
      ],
    },
  ],
};

/** The motion in the air. All other motions lie on top of it. `buzz` is the number of wing beats per second. */
function hover(input: FigureInput, buzz: number): Pose {
  const { time } = input;
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  // The mosquito closes its eyes for a moment, about each 4.1 seconds.
  const blink = (time + 2.3) % 4.1 < 0.11 ? 0.15 : 1;
  return addPoses(
    {
      torso: { move: [0, wave(time, 1.3) * 1.2, 0], turn: [0, 0, wave(time, 0.7) * 0.06] },
      abdomen: { turn: [wave(time, 1.3, 0.3) * 0.1, 0, wave(time, 0.9) * 0.08] },
      head: { turn: [0, 0, wave(time, 0.6) * 0.05] },
    },
    // The wings turn fast around their long axis: from above, they flicker.
    bothSides("wing-right", {
      turn: [0, wave(time, buzz) * 0.9, wave(time, buzz, 0.25) * 0.12],
    }),
    bothSides("eye-right", { grow: [1, blink, 1] }),
    bothSides("antenna-right", swing(1.6, 0, 0.12), swing(1.6, 0.4, 0.12)),
    bothSides("leg-front-right", swing(1.1, 0, 0.08), swing(1.1, 0.5, 0.08)),
    bothSides("leg-mid-right", swing(1.1, 0.25, 0.1), swing(1.1, 0.75, 0.1)),
    bothSides("leg-rear-right", swing(1.1, 0.5, 0.1), swing(1.1, 1, 0.1)),
    bothSides("shin-mid-right", swing(1.1, 0.35, 0.12), swing(1.1, 0.85, 0.12)),
  );
}

/**
 * The mosquito gets ready: it pulls in its legs, lifts its back part and narrows its eyes.
 * `amount` goes from 0 (at rest) to 1 (ready).
 */
function ready(amount: number): Pose {
  return addPoses(
    {
      torso: { grow: [1 + 0.06 * amount, 1 - 0.06 * amount, 1] },
      abdomen: { turn: [0.45 * amount, 0, 0] },
      head: { turn: [-0.2 * amount, 0, 0] },
    },
    bothSides("eye-right", { grow: [1, 1 - 0.3 * amount, 1] }),
    bothSides("leg-front-right", { turn: [0, 0, 0.3 * amount] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.4 * amount] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.3 * amount] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "aim":
      return { parts: addPoses(hover(input, 30), ready(ease(t / 0.35))), flash: 0 };
    case "warn": {
      // It blinks: a white flash eight times per second, and the sting grows with each flash.
      const on = wave(t, 8, 0.25) > 0 ? 1 : 0;
      return {
        parts: addPoses(hover(input, 34), ready(1), { sting: { grow: [1, 1 + 0.15 * on, 1] } }),
        flash: 0.85 * on,
      };
    }
    case "dive": {
      // Sting first: the body stretches, the wings and the legs fly back.
      const amount = ease(t / 0.12);
      return {
        parts: addPoses(
          hover(input, 40),
          { torso: { grow: [1 - 0.15 * amount, 1 + 0.2 * amount, 1] } },
          bothSides("wing-right", { turn: [0, 0, -0.7 * amount] }),
          bothSides("leg-front-right", { turn: [0, 0, -1.3 * amount] }),
          bothSides("leg-mid-right", { turn: [0, 0, -0.6 * amount] }),
          bothSides("leg-rear-right", { turn: [0, 0, -0.3 * amount] }),
          bothSides("shin-front-right", { turn: [0, 0, -0.5 * amount] }),
        ),
        flash: 0,
      };
    }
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
      // The mosquito spins, gets big for a moment and is gone. Its legs fly apart.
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
          bothSides("leg-front-right", { turn: [0, 0, -0.6 * splay] }),
          bothSides("leg-rear-right", { turn: [0, 0, 0.6 * splay] }),
        ),
        flash: 1 - ease(t / 0.2),
      };
    }
    default:
      return { parts: hover(input, 30), flash: 0 };
  }
}

export const mosquito: Figure = {
  name: "mosquito",
  label: "Mücke",
  spec: { root },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "aim", label: "Zielen", seconds: null },
    { name: "warn", label: "Blinken", seconds: null },
    { name: "dive", label: "Stechen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
