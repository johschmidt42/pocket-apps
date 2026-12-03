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

// The orb weaver: a European garden spider (cross spider), seen from above as the mosquito. +z is up to the camera,
// and +y is its head. The view turns the figure to its head. No pose moves the top part "body". The poses move
// "torso" and the parts under it.
//
// The look: a big, round back body in a warm rust brown, with a dark leaf band in the middle and the pale cross on it;
// two small humps at the front corners; a small dark front body with small shiny eyes; long legs with light and dark
// bands. It is bigger, browner and rounder than the black jumping spider of the gallery, the mechanic of Seven.

const RUST = "#8a4b26";
const LIGHT_RUST = "#a8622f";
/** The leaf band in the middle of the back body. The cross lies on it. */
const FOLIUM = "#4e2814";
const CROSS = "#f3e6c4";
const CARAPACE = "#4a2a1b";
const DARK = "#24140d";
const LEG = "#6e3f22";
const LEG_LIGHT = "#b98250";
const EYE = "#0d0a0c";
const GLINT = "#ffffff";

/** The size of the back body. Its pattern parts are larger copies of it in some directions: they follow its curve. */
const ABDOMEN: Vec3 = [12, 13.5, 8.5];
/** The pale marks lie on this shell: a little over the back body and over the leaf band. */
const MARKS: Vec3 = [12.1, 13.6, 9.5];

/** A point on the surface of an egg shape in the direction `dir`, and the direction away from the surface there. */
function onShell(size: Vec3, dir: Vec3): { at: Vec3; face: Vec3 } {
  const t = 1 / Math.hypot(dir[0] / size[0], dir[1] / size[1], dir[2] / size[2]);
  const point: Vec3 = [dir[0] * t, dir[1] * t, dir[2] * t];
  return {
    at: point,
    face: [point[0] / size[0] ** 2, point[1] / size[1] ** 2, point[2] / size[2] ** 2],
  };
}

/** A pale mark that lies on the back body. */
function mark(name: string, dir: Vec3, size: Vec3): Part {
  return {
    name,
    ...onShell(MARKS, dir),
    shape: { kind: "sphere", size },
    color: CROSS,
    surface: "flat",
    outline: false,
  };
}

/** A small shiny eye with a glint. */
function eye(name: string, at: Vec3, radius: number): Part {
  return {
    name: `${name}-right`,
    at,
    shape: { kind: "sphere", size: [radius, radius, radius * 0.85] },
    color: EYE,
    surface: "flat",
    outline: false,
    parts: [
      {
        name: `${name}-glint-right`,
        at: [-radius * 0.3, radius * 0.35, radius * 0.7],
        shape: { kind: "sphere", size: [radius * 0.38, radius * 0.38, radius * 0.2] },
        color: GLINT,
        surface: "flat",
        outline: false,
      },
    ],
  };
}

/**
 * A leg in three parts: the thigh (dark), the shin (light, with a dark band) and the foot (dark). `turn` is its
 * direction (a positive angle points out to the right), `bend` the turn at the knee and `curl` at the foot. The knee is
 * a little higher than the body: the leg arches, as the legs of a spider do.
 */
function leg(
  number: number,
  at: Vec3,
  turn: number,
  bend: number,
  curl: number,
  lengths: Vec3,
): Part {
  const [thigh, shin, foot] = lengths;
  const name = (part: string) => `${part}-${String(number)}-right`;
  return {
    name: name("leg"),
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 1.05, length: thigh },
    shapeAt: [0, thigh / 2 + 0.6, 0.8],
    color: LEG,
    parts: [
      {
        name: name("knee"),
        at: [0, thigh + 1.2, 1.6],
        turn: [0, 0, bend],
        shape: { kind: "capsule", radius: 0.95, length: shin },
        shapeAt: [0, shin / 2 + 0.6, 0],
        color: LEG_LIGHT,
        parts: [
          {
            name: name("joint"),
            shape: { kind: "sphere", size: [1.45, 1.45, 1.3] },
            color: DARK,
            outline: false,
          },
          {
            name: name("band"),
            at: [0, shin * 0.55, 0],
            shape: { kind: "sphere", size: [1.2, 1.3, 1.15] },
            color: DARK,
            outline: false,
          },
          {
            name: name("foot"),
            at: [0, shin + 1.2, -1.2],
            turn: [0, 0, curl],
            shape: { kind: "capsule", radius: 0.7, length: foot },
            shapeAt: [0, foot / 2 + 0.5, 0],
            color: LEG,
          },
        ],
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
        // The legs: the first two pairs are long and point forward, the third is short, the fourth points back.
        ...pair(leg(1, [4.6, 10.5, 2], -0.95, 0.55, 0.22, [13, 13, 10])),
        ...pair(leg(2, [5.6, 8.4, 2], -1.4, 0.45, 0.16, [12, 11.5, 9])),
        ...pair(leg(3, [5.8, 5.8, 2], -1.95, -0.45, -0.15, [9, 8, 7])),
        ...pair(leg(4, [5, 3.8, 2], -2.4, -0.4, -0.2, [12, 11, 9])),
        {
          // The big, round back body.
          name: "abdomen",
          at: [0, -9, 3.5],
          shape: { kind: "sphere", size: ABDOMEN },
          color: RUST,
          parts: [
            {
              // The dark leaf band in the middle: a copy of the back body that is narrower and a little higher. Thus
              // it follows the curve of the back body exactly.
              name: "folium",
              shape: { kind: "sphere", size: [7, 12.8, 9.4] },
              color: FOLIUM,
              outline: false,
            },
            // The pale cross: a bar along the back and two arms, on the front half.
            mark("cross", [0, 0.3, 1], [1.4, 4.4, 0.6]),
            ...pair(mark("cross-arm-right", [0.2, 0.42, 1], [2.3, 1.25, 0.6])),
            // Pale dots along the edges of the leaf band.
            ...pair(mark("dot-1-right", [0.36, -0.05, 1], [0.95, 0.95, 0.5])),
            ...pair(mark("dot-2-right", [0.32, -0.38, 1], [0.9, 0.9, 0.5])),
            ...pair(mark("dot-3-right", [0.22, -0.72, 1], [0.8, 0.8, 0.5])),
            ...pair({
              // A hump at a front corner, as on a real garden spider.
              name: "hump-right",
              ...onShell(ABDOMEN, [0.5, 0.62, 0.6]),
              shape: { kind: "sphere", size: [3.2, 3, 2.4] },
              color: LIGHT_RUST,
            }),
            {
              // The shine of the round back.
              name: "shine",
              ...onShell(ABDOMEN, [-0.55, 0.42, 0.62]),
              shape: { kind: "sphere", size: [1.5, 0.9, 0.3] },
              color: "#ffe9cf",
              surface: "flat",
              outline: false,
            },
            {
              // The spinnerets at the end of the back body: the silk comes out here.
              name: "spinneret",
              at: [0, -13.2, -1.2],
              shape: { kind: "sphere", size: [2, 2.4, 1.8] },
              color: DARK,
            },
          ],
        },
        {
          // The small front body, with the eyes at its front.
          name: "carapace",
          at: [0, 7, 3],
          shape: { kind: "sphere", size: [7.2, 8, 4.2] },
          color: CARAPACE,
          parts: [
            {
              // A dark line in the middle.
              name: "stripe",
              at: [0, -0.6, 3.7],
              shape: { kind: "sphere", size: [1.4, 5.5, 0.6] },
              color: DARK,
              outline: false,
            },
            ...pair(eye("eye", [1.5, 6.4, 2.4], 1.25)),
            ...pair(eye("eye-side", [3.5, 5.6, 1.6], 0.85)),
            ...pair(eye("eye-back", [1.6, 4.6, 3.3], 0.75)),
            ...pair({
              // A jaw: a round, dark bump under the eyes. It opens in the bite.
              name: "fang-right",
              at: [1.5, 7.8, 0.2],
              turn: [0, 0, -0.15],
              shape: { kind: "capsule", radius: 1.35, length: 1.8 },
              shapeAt: [0, 1.2, 0],
              color: DARK,
            }),
            ...pair({
              // A short feeler beside the jaws.
              name: "palp-right",
              at: [3.2, 6.6, 0.4],
              turn: [0, 0, -0.35],
              shape: { kind: "capsule", radius: 0.85, length: 4 },
              shapeAt: [0, 2.5, 0],
              color: LEG_LIGHT,
              parts: [
                {
                  name: "palp-tip-right",
                  at: [0, 5, 0],
                  shape: { kind: "sphere", size: [1.1, 1.3, 1] },
                  color: DARK,
                  outline: false,
                },
              ],
            }),
          ],
        },
      ],
    },
  ],
};

/** The spider is this much bigger than its parts. All poses build on `sit()`, which gives this size. */
const SIZE = 1.65;

/** The numbers of the four pairs of legs. */
const LEGS = [1, 2, 3, 4];

/** How a leg differs from its rest: the turn of the thigh, the knee and the foot, and the lift of the thigh to the camera. */
type LegMove = { thigh?: number; knee?: number; foot?: number; lift?: number };

/**
 * A pose of all legs. `move` gets the number of the leg and its side (1 is the right side), and returns the move
 * written for the right side: a positive turn points the leg forward.
 */
function legs(move: (leg: number, side: 1 | -1) => LegMove): Pose {
  const pose = (one: LegMove): { thigh: PartPose; knee: PartPose; foot: PartPose } => ({
    thigh: { turn: [one.lift ?? 0, 0, one.thigh ?? 0] },
    knee: { turn: [0, 0, one.knee ?? 0] },
    foot: { turn: [0, 0, one.foot ?? 0] },
  });
  return addPoses(
    ...LEGS.flatMap((number) => {
      const right = pose(move(number, 1));
      const left = pose(move(number, -1));
      const name = (part: string) => `${part}-${String(number)}-right`;
      return [
        bothSides(name("leg"), right.thigh, left.thigh),
        bothSides(name("knee"), right.knee, left.knee),
        bothSides(name("foot"), right.foot, left.foot),
      ];
    }),
  );
}

/**
 * The walk of a spider: two groups of four legs swing in turn (the first and the third leg of one side with the second
 * and the fourth of the other side). `perSecond` is the speed of the steps, `amount` their size.
 */
function gait(time: number, perSecond: number, amount: number): Pose {
  return legs((number, side) => {
    const group = (number + (side > 0 ? 0 : 1)) % 2 === 0 ? 0 : 0.5;
    const step = wave(time, perSecond, group);
    const up = Math.max(wave(time, perSecond, group + 0.25), 0);
    return { thigh: step * 0.22 * amount, knee: -step * 0.12 * amount, lift: up * 0.25 * amount };
  });
}

/**
 * It sits in its hub and waits: the back body breathes, the legs tremble a little on the threads, and now and then a
 * front leg plucks a thread.
 */
function sit(input: FigureInput): Pose {
  const { time } = input;
  const pluck = keys(
    [
      [0, 0],
      [0.12, 1],
      [0.3, 0],
    ],
    time % 3.1,
  );
  return addPoses(
    {
      torso: { grow: SIZE, turn: [0, 0, input.lean[0] * -0.1] },
      abdomen: { grow: [1, 1, 1 + 0.035 * wave(time, 0.7)] },
    },
    legs((number, side) => ({
      thigh: wave(time, 0.6, number * 0.23 + (side > 0 ? 0 : 0.5)) * 0.03,
      lift: number === 1 && side > 0 ? pluck * 0.45 : 0,
    })),
    bothSides("palp-right", { turn: [0, 0, wave(time, 1.3) * 0.12] }),
    bothSides("eye-glint-right", { move: [input.look[0] * 0.25, input.look[1] * 0.25, 0] }),
  );
}

/**
 * It rears up and raises its front legs: `amount` goes from 0 (down) to 1 (high and wide). From above, the body gets
 * short, and the front legs stand up as a wide V.
 */
function raised(amount: number): Pose {
  return addPoses(
    { torso: { turn: [0.32 * amount, 0, 0] } },
    legs((number) => {
      if (number === 1) return { lift: 1.3 * amount, thigh: 0.1 * amount, knee: -0.5 * amount };
      if (number === 2) return { lift: 0.6 * amount, thigh: -0.12 * amount };
      return { thigh: -0.15 * amount };
    }),
  );
}

/** Its jaws open and close: `open` goes from 0 (closed) to 1 (wide open). */
function jaws(open: number): Pose {
  return bothSides("fang-right", { turn: [0, 0, -0.55 * open] });
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const { time } = input;
  const base = sit(input);
  switch (input.motion) {
    case "lower":
      // It hangs on its thread: it turns slowly, and its legs spread and close a little.
      return {
        parts: addPoses(
          base,
          { torso: { turn: [0, 0, wave(time, 0.45) * 0.25] } },
          legs(() => ({ thigh: wave(time, 0.9) * 0.08, knee: wave(time, 0.9, 0.2) * 0.1 })),
        ),
        flash: 0,
      };
    case "spin":
      // It runs fast around its web, and its back body swings: the silk comes out at its end.
      return {
        parts: addPoses(base, gait(time, 7, 0.8), {
          abdomen: { turn: [0, 0, wave(time, 7, 0.1) * 0.1] },
          spinneret: { grow: 1 + 0.25 * Math.max(wave(time, 14), 0) },
        }),
        flash: 0,
      };
    case "threat": {
      // The warning: it raises its front legs, trembles and blinks faster and faster.
      const amount = ease(Math.min(t / 0.35, 1));
      const on = wave(t, 3 + 9 * amount, 0.25) > 0 ? 1 : 0;
      return {
        parts: addPoses(base, raised(amount), jaws(0.6 * amount), {
          torso: { move: [wave(time, 19) * 0.6 * amount, -1.5 * amount, 0] },
        }),
        flash: on * 0.45 * amount,
      };
    }
    case "bite":
      // It drops with its legs forward and bites: the jaws snap.
      return {
        parts: addPoses(
          base,
          legs((number) => ({
            thigh: number <= 2 ? 0.35 : 0.5,
            knee: number <= 2 ? 0.3 : -0.2,
            lift: number === 1 ? 0.35 : 0,
          })),
          jaws(0.5 + 0.5 * wave(time, 8)),
        ),
        flash: 0,
      };
    case "climb":
      // It climbs back up its thread, leg over leg.
      return {
        parts: addPoses(base, gait(time, 4, 1), {
          torso: { move: [0, wave(time, 8) * 0.6, 0] },
        }),
        flash: 0,
      };
    case "mend":
      // At a hole, its front legs pull new threads, and its back body dips to lay the silk.
      return {
        parts: addPoses(
          base,
          legs((number, side) =>
            number <= 2
              ? {
                  thigh: wave(time, 3, side > 0 ? 0 : 0.5) * 0.18,
                  lift: Math.max(wave(time, 3, side > 0 ? 0.25 : 0.75), 0) * 0.3,
                }
              : {},
          ),
          {
            abdomen: { turn: [-0.12 + wave(time, 1.5) * 0.06, 0, wave(time, 3) * 0.06] },
            spinneret: { grow: 1 + 0.2 * Math.max(wave(time, 6), 0) },
          },
        ),
        flash: 0,
      };
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(base, {
          torso: { grow: [1 + 0.14 * squash, 1 - 0.12 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // It curls its legs in, spins and is gone.
      const curl = ease(t / 0.25);
      const size = keys(
        [
          [0, 1],
          [0.15, 1.15],
          [0.5, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          base,
          legs(() => ({ lift: 1.1 * curl, knee: 0.9 * curl, foot: 0.6 * curl })),
          { torso: { turn: [0, 0, t * 11], grow: size } },
        ),
        flash: 1 - ease(t / 0.2),
      };
    }
    default:
      return { parts: base, flash: 0 };
  }
}

export const weaver: Figure = {
  name: "weaver",
  label: "Kreuzspinne",
  spec: { root, shine: 0.12 },
  motions: [
    { name: "sit", label: "Sitzen", seconds: null },
    { name: "lower", label: "Abseilen", seconds: null },
    { name: "spin", label: "Spinnen", seconds: null },
    { name: "threat", label: "Drohen", seconds: 0.6 },
    { name: "bite", label: "Beißen", seconds: null },
    { name: "climb", label: "Klettern", seconds: null },
    { name: "mend", label: "Flicken", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
