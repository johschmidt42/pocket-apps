import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// A whip spider ("Geißelspinne", Amblypygi) from above: +y is its head. Its marks: a flat, very wide front body in the form of
// a kidney, a flat back body with rings, two thick arms with long spines that it holds folded in front of its mouth, and
// three pairs of long legs that it spreads to the sides as a crab. The two whips are not in the figure: they are far too
// long. `render/spinners-view.ts` draws them, from the two stumps next to its arms.

export const WHIP_SPIDER_COLORS = {
  back: "#7d5444",
  light: "#a97e62",
  dark: "#4a2f2b",
  ring: "#c39a74",
  leg: "#8f6450",
  tip: "#c79f7c",
  spine: "#d9b996",
  eye: "#c8372e",
  glint: "#ffd9c4",
};
const C = WHIP_SPIDER_COLORS;

/** A walking leg: a flat thigh out to the side, a long thin shin back in, and a fine foot. Pale bands sit at its joints. */
function strider(name: string, at: Vec3, arm: number, bend: number, long: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, arm],
    shape: { kind: "sphere", size: [3.5, long * 0.56, 2.8] },
    shapeAt: [0, long * 0.5, 0],
    color: C.leg,
    parts: [
      {
        name: `joint-${name}-right`,
        at: [0, long * 0.98, 0.6],
        shape: { kind: "sphere", size: [2.7, 2.7, 2.4] },
        color: C.ring,
        outline: false,
      },
      {
        name: `shin-${name}-right`,
        at: [0, long, 0],
        turn: [0, 0, bend],
        shape: { kind: "capsule", radius: 1.6, length: long * 0.95 },
        shapeAt: [0, long * 0.5, 0],
        color: C.leg,
        parts: [
          {
            name: `foot-${name}-right`,
            at: [0, long * 1.02, 0],
            turn: [0, 0, bend * 0.4],
            shape: { kind: "capsule", radius: 1.1, length: long * 0.4 },
            shapeAt: [0, long * 0.2, 0],
            color: C.tip,
          },
        ],
      },
    ],
  };
}

/** A spine of an arm. */
const spine = (name: string, at: Vec3, turn: number, long: number): Part => ({
  name: `spine-${name}-right`,
  at,
  turn: [0, 0, turn],
  shape: { kind: "cone", radius: 1.25, length: long },
  shapeAt: [0, long * 0.45, 0],
  color: C.spine,
  outline: false,
});

/** The right arm: out to the side, then folded back in front of the mouth, with spines that lock as a trap. */
const arm: Part = {
  name: "arm-right",
  at: [9, 11, 1.5],
  turn: [0, 0, -1.0],
  shape: { kind: "sphere", size: [4.6, 10.5, 4.2] },
  shapeAt: [0, 8, 0],
  color: C.back,
  parts: [
    {
      name: "forearm-right",
      at: [0, 16.5, 0.4],
      turn: [0, 0, 2.05],
      shape: { kind: "sphere", size: [4, 11.5, 3.8] },
      shapeAt: [0, 9.5, 0],
      color: C.light,
      parts: [
        spine("one", [-2.4, 7, 1.4], 0.95, 8),
        spine("two", [-2.6, 12, 1.4], 0.75, 10.5),
        spine("three", [-1.8, 17, 1.2], 0.45, 8.5),
        spine("four", [2.6, 12, 1.2], -0.9, 5.5),
        {
          name: "claw-right",
          at: [0, 19.5, 0.4],
          turn: [0, 0, 0.75],
          shape: { kind: "cone", radius: 2, length: 12 },
          shapeAt: [0, 5, 0],
          color: C.dark,
        },
      ],
    },
  ],
};

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(strider("two", [15, 6, -1], -1.12, -0.62, 27)),
        ...pair(strider("three", [15, 1, -1.5], -1.62, -0.72, 29)),
        ...pair(strider("four", [12, -4, -2], -2.1, -0.62, 28)),
        // The stumps of the two whips.
        ...pair({
          name: "stump-right",
          at: [12, 11, 0],
          turn: [0, 0, -0.35],
          shape: { kind: "capsule", radius: 2.1, length: 7 },
          shapeAt: [0, 4, 0],
          color: C.leg,
        }),
        {
          name: "belly",
          at: [0, -7, 0],
          shape: { kind: "sphere", size: [13.5, 17.5, 6.2] },
          shapeAt: [0, -13, 0],
          color: C.back,
          parts: [
            // The rings of its back body: pale edges, each one shorter than the last.
            ...[0, 1, 2, 3, 4].map((index): Part => ({
              name: `ring-${String(index)}`,
              at: [0, -3.5 - index * 5.1, 5.6 - Math.abs(index - 1.6) * 0.75],
              shape: { kind: "sphere", size: [11.4 - Math.abs(index - 1.4) * 1.55, 1.15, 0.9] },
              color: index % 2 === 0 ? C.ring : C.light,
              outline: false,
            })),
            ...pair({
              name: "belly-side-right",
              at: [8.2, -13, 3.8],
              turn: [0, 0.5, 0.06],
              shape: { kind: "sphere", size: [2.4, 11, 1.2] },
              color: C.dark,
              outline: false,
            }),
          ],
        },
        {
          name: "shield",
          at: [0, 4, 1.4],
          shape: { kind: "sphere", size: [21, 13.5, 6.6] },
          color: C.back,
          parts: [
            // The kidney: two broad pale fields and a dark furrow in the middle.
            ...pair({
              name: "shield-field-right",
              at: [10, -0.6, 4.6],
              turn: [0, 0.36, -0.3],
              shape: { kind: "sphere", size: [7.2, 9, 1.7] },
              color: C.light,
              outline: false,
            }),
            ...pair({
              name: "shield-rim-right",
              at: [15.4, 3.4, 3.7],
              turn: [0, 0.6, 0.5],
              shape: { kind: "sphere", size: [1.6, 7.4, 1] },
              color: C.ring,
              outline: false,
            }),
            {
              name: "furrow",
              at: [0, -3, 6.1],
              shape: { kind: "sphere", size: [1.7, 7.4, 0.9] },
              color: C.dark,
              outline: false,
            },
            // Two eyes in the middle, and three small ones at each side. All are red, and they glint in the dark.
            ...pair({
              name: "eye-right",
              at: [2.5, 9.2, 5.4],
              shape: { kind: "sphere", size: [2.3, 2.3, 1.9] },
              color: C.eye,
              shine: 0.9,
              shines: true,
              parts: [
                {
                  name: "glint-right",
                  at: [-0.5, 0.8, 1.6],
                  shape: { kind: "sphere", size: [0.9, 0.9, 0.5] },
                  color: C.glint,
                  surface: "flat",
                  outline: false,
                  shines: true,
                },
              ],
            }),
            ...pair({
              name: "side-eye-right",
              at: [12.8, 7.6, 4.2],
              shape: { kind: "sphere", size: [1.7, 1.7, 1.4] },
              color: C.eye,
              shine: 0.9,
              shines: true,
              outline: false,
            }),
            ...pair({
              // Heavy brows, low in the middle.
              name: "brow-right",
              at: [4, 7.6, 7],
              turn: [0, 0, 0.55],
              shape: { kind: "sphere", size: [4.4, 1.3, 1.1] },
              color: C.dark,
              outline: false,
            }),
          ],
        },
        ...pair(arm),
      ],
    },
  ],
};

/** It sits still, and only small things move: that is eerie. Now and then one leg lifts. */
function lurking(time: number): Pose {
  const lift = Math.max(wave(time, 0.21), 0) ** 6;
  return addPoses(
    { belly: { grow: 1 + 0.018 * wave(time, 0.45) } },
    bothSides(
      "forearm-right",
      { turn: [0, 0, 0.05 * wave(time, 0.37)] },
      { turn: [0, 0, 0.05 * wave(time, 0.31, 0.3)] },
    ),
    bothSides(
      "leg-three-right",
      { turn: [0, 0, 0.16 * lift] },
      { turn: [0, 0, 0.16 * Math.max(wave(time, 0.17, 0.4), 0) ** 6] },
    ),
    bothSides(
      "stump-right",
      { turn: [0, 0, 0.2 * wave(time, 0.19)] },
      { turn: [0, 0, 0.2 * wave(time, 0.16, 0.4)] },
    ),
  );
}

/** The arms go wide open, the body presses to the slab, and it trembles. `far` from 0 to 1. */
function opening(time: number, far: number): Pose {
  const shake = wave(time, 15) * 0.035 * far;
  return addPoses(
    { torso: { move: [0, -5 * far, 0], grow: [1 + 0.07 * far, 1 - 0.05 * far, 1] } },
    bothSides("arm-right", { turn: [0, 0, 0.42 * far + shake], grow: 1 + 0.1 * far }),
    bothSides("forearm-right", { turn: [0, 0, -1.25 * far - shake] }),
    bothSides("claw-right", { turn: [0, 0, -0.5 * far] }),
    bothSides("leg-two-right", { turn: [0, 0, 0.16 * far] }),
    bothSides("leg-four-right", { turn: [0, 0, -0.12 * far] }),
    bothSides("eye-right", { grow: 1 + 0.4 * far }),
    bothSides("brow-right", { turn: [0, 0, 0.2 * far] }),
  );
}

/** The whole body throws itself around with the whip. */
function lashing(t: number): Pose {
  const throwing = keys(
    [
      [0, 0],
      [0.12, -1],
      [0.36, 1],
      [0.5, 0.5],
    ],
    t,
  );
  return addPoses(opening(0, 1), {
    torso: { turn: [0, 0, 0.24 * throwing], move: [0, 5, 0] },
    belly: { turn: [0, 0, -0.3 * throwing] },
  });
}

/** The strike took its strength: it lies flat and breathes hard. */
function tired(time: number): Pose {
  return addPoses(
    { torso: { grow: [1.03, 0.97, 0.9] }, belly: { grow: 1 + 0.07 * wave(time, 1.9) } },
    bothSides("arm-right", { turn: [0, 0, 0.2] }),
    bothSides("forearm-right", { turn: [0, 0, -0.75 + 0.06 * wave(time, 1.9)] }),
    bothSides("brow-right", { turn: [0, 0, -0.75], move: [0, 1, 0] }),
  );
}

function motionPose(input: FigureInput): Pose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "coil":
      return addPoses(lurking(time), opening(time, ease(t / 0.3)));
    case "lash":
      return lashing(t);
    case "tired":
      return tired(time);
    default:
      return lurking(time);
  }
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  if (input.motion === "hit") {
    const dent = 1 - ease(t / 0.2);
    return {
      parts: addPoses(
        lurking(time),
        { torso: { grow: [1 + 0.1 * dent, 1 - 0.12 * dent, 1], turn: [0, 0, 0.12 * dent] } },
        bothSides("forearm-right", { turn: [0, 0, -0.4 * dent] }),
      ),
      flash: dent * 0.75,
    };
  }
  if (input.motion === "death") {
    // All its long legs fold in over it, and it falls off its slab.
    const fold = ease(t / 0.4);
    const small = keys(
      [
        [0, 1],
        [0.1, 1.14],
        [0.55, 0.9],
        [0.95, 0],
      ],
      t,
    );
    return {
      parts: addPoses(
        { torso: { turn: [0, Math.PI * fold, t * 1.1], grow: Math.max(small, 0.001) } },
        ...["two", "three", "four"].flatMap((name) => [
          bothSides(`leg-${name}-right`, { turn: [0, 0, 0.55 * fold] }),
          bothSides(`shin-${name}-right`, { turn: [0, 0, 2.6 * fold] }),
        ]),
      ),
      flash: 1 - ease(t / 0.12),
    };
  }
  return {
    parts: motionPose(input),
    flash: input.motion === "coil" ? Math.max(wave(t, 4), 0) * 0.18 : 0,
  };
}

export const whipspider: Figure = {
  name: "whipspider",
  label: "Geißelspinne",
  spec: { root, shine: 0.3 },
  motions: [
    { name: "lurk", label: "Lauern", seconds: null },
    { name: "coil", label: "Ausholen", seconds: null },
    { name: "lash", label: "Peitschen", seconds: 0.5 },
    { name: "tired", label: "Erschöpft", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.95 },
  ],
  pose,
};
