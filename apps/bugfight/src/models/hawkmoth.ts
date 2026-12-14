import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// A death's-head hawkmoth ("Totenkopfschwärmer", Acherontia atropos) from above: +y is its head. The marks of the real moth:
// a mark like a pale skull on its back, long dark fore wings, yellow hind wings with two dark bands, and a fat belly with
// yellow and black rings and a blue line. It is one of the largest moths of Europe, it flies to light, and it squeaks.

export const HAWKMOTH_COLORS = {
  fur: "#4a3550",
  wing: "#5a4058",
  wingLight: "#97788c",
  wingDark: "#2c2036",
  yellow: "#f2b73d",
  yellowLight: "#ffd97a",
  skull: "#f5e6c4",
  blue: "#7f9fd0",
  dark: "#1d1524",
};
const C = HAWKMOTH_COLORS;

const foreWing: Part = {
  name: "wing-fore-right",
  at: [8, 11, 3],
  turn: [0, 0, -1.22],
  shape: { kind: "sphere", size: [11.5, 27, 1.3] },
  shapeAt: [-1, 25, 0],
  color: C.wing,
  // A flat wing is matte: a glint makes the half of it white.
  shine: 0,
  parts: [
    {
      name: "wing-band-right",
      at: [-1, 17, 0.9],
      turn: [0, 0, 0.15],
      shape: { kind: "sphere", size: [10, 2.4, 0.8] },
      color: C.wingLight,
      outline: false,
    },
    {
      name: "wing-band-outer-right",
      at: [-0.8, 34, 0.8],
      turn: [0, 0, -0.2],
      shape: { kind: "sphere", size: [9.4, 2.2, 0.8] },
      color: C.wingLight,
      outline: false,
    },
    {
      name: "wing-shade-right",
      at: [-1, 26, 0.8],
      shape: { kind: "sphere", size: [9.6, 4.4, 0.7] },
      color: C.wingDark,
      outline: false,
    },
    {
      name: "wing-dot-right",
      at: [2, 25, 1.4],
      shape: { kind: "sphere", size: [2.1, 2.1, 0.6] },
      color: C.skull,
      outline: false,
    },
  ],
};

const hindWing: Part = {
  name: "wing-hind-right",
  at: [8, 0, 1],
  turn: [0, 0, -1.95],
  shape: { kind: "sphere", size: [11.5, 16, 1] },
  shapeAt: [0, 14, 0],
  color: C.yellow,
  shine: 0,
  parts: [15, 22].map((y, index): Part => ({
    name: `hind-band-${String(index)}-right`,
    at: [0, y, 0.8],
    shape: { kind: "sphere", size: [10 - index * 2, 1.9, 0.7] },
    color: C.wingDark,
    outline: false,
  })),
};

const legAt = (name: string, at: Vec3, turn: number): Part => ({
  name: `leg-${name}-right`,
  at,
  turn: [0, 0, turn],
  shape: { kind: "capsule", radius: 1.8, length: 13 },
  shapeAt: [0, 6.5, 0],
  color: C.wingDark,
});

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(legAt("front", [6, 15, -4], -0.7)),
        ...pair(legAt("mid", [8, 9, -4], -1.3)),
        ...pair(legAt("rear", [8, 3, -4], -2.2)),
        ...pair(hindWing),
        ...pair(foreWing),
        {
          name: "belly",
          at: [0, -4, 0],
          shape: { kind: "sphere", size: [10.5, 21, 9.5] },
          shapeAt: [0, -13, 0],
          color: C.yellow,
          parts: [
            ...[
              [-4, 1],
              [-11.5, 1.04],
              [-19, 1.01],
              [-26, 0.84],
            ].map(([y = 0, wide = 1], index): Part => ({
              name: `ring-${String(index)}`,
              at: [0, y, 0.4],
              shape: { kind: "sphere", size: [10.6 * wide, 1.8, 9.7 * wide] },
              color: C.dark,
              outline: false,
            })),
            {
              name: "belly-line",
              at: [0, -14, 9.4],
              shape: { kind: "capsule", radius: 1.9, length: 24 },
              color: C.blue,
              outline: false,
            },
          ],
        },
        {
          name: "back",
          at: [0, 8, 2],
          shape: { kind: "sphere", size: [13, 13.5, 10.5] },
          color: C.fur,
          parts: [
            {
              name: "skull",
              at: [0, 1.5, 9.4],
              shape: { kind: "sphere", size: [6.6, 6, 1.6] },
              color: C.skull,
              outline: false,
              parts: [
                ...pair({
                  name: "skull-eye-right",
                  at: [2.5, 0.2, 1.4],
                  shape: { kind: "sphere", size: [1.7, 1.9, 0.7] },
                  color: C.dark,
                  outline: false,
                }),
                {
                  name: "skull-nose",
                  at: [0, -2.6, 1.4],
                  shape: { kind: "sphere", size: [0.8, 1.1, 0.5] },
                  color: C.dark,
                  outline: false,
                },
              ],
            },
            {
              name: "skull-jaw",
              at: [0, -5.4, 8.9],
              shape: { kind: "sphere", size: [4.2, 2.4, 1.5] },
              color: C.skull,
              outline: false,
            },
          ],
        },
        {
          name: "head",
          at: [0, 22, 1],
          shape: { kind: "sphere", size: [8, 6.5, 7] },
          color: C.fur,
          parts: [
            ...pair({
              name: "eye-right",
              at: [5.6, 2.2, 2],
              shape: { kind: "sphere", size: [3.8, 4, 4] },
              color: C.yellowLight,
              shine: 0.9,
              parts: [
                {
                  name: "pupil-right",
                  at: [0.4, 1.4, 3],
                  shape: { kind: "sphere", size: [1.7, 2, 1.2] },
                  color: C.dark,
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "horn-right",
              at: [3, 5, 2],
              turn: [0, 0, -0.75],
              shape: { kind: "capsule", radius: 1.5, length: 13 },
              shapeAt: [0, 6.5, 0],
              color: C.skull,
            }),
          ],
        },
      ],
    },
  ],
};

/** The wings beat. `wide` is how far they open. */
function beating(time: number, perSecond: number, wide: number): Pose {
  const beat = wave(time, perSecond);
  return addPoses(
    bothSides("wing-fore-right", { turn: [0, beat * 0.55, beat * 0.2 * wide] }),
    bothSides("wing-hind-right", { turn: [0, beat * 0.45, -beat * 0.18 * wide] }),
    { belly: { turn: [0, 0, wave(time, 1.7) * 0.1] } },
    bothSides("horn-right", { turn: [0, 0, wave(time, 2.1) * 0.08] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const flying = beating(input.time, 7, 1);
  switch (input.motion) {
    case "flap":
      // Over a flame, it beats its wings with all its force.
      return {
        parts: addPoses(beating(input.time, 11, 2.2), {
          torso: { grow: 1 + wave(input.time, 11) * 0.03 },
        }),
        flash: 0,
      };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(flying, { torso: { grow: [1 + 0.14 * dent, 1 - 0.12 * dent, 1] } }),
        flash: dent * 0.8,
      };
    }
    case "death": {
      // Its wings fold up, and it spins down as a dry leaf.
      const fold = ease(t / 0.3);
      const small = keys(
        [
          [0, 1],
          [0.1, 1.2],
          [0.9, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          { torso: { turn: [0, 0, t * 7], grow: small } },
          bothSides("wing-fore-right", { turn: [0, -1.1 * fold, -0.9 * fold] }),
          bothSides("wing-hind-right", { turn: [0, -0.9 * fold, -0.5 * fold] }),
        ),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: flying, flash: 0 };
  }
}

export const hawkmoth: Figure = {
  name: "hawkmoth",
  label: "Totenkopfschwärmer",
  spec: { root },
  motions: [
    { name: "fly", label: "Fliegen", seconds: null },
    { name: "flap", label: "Mit den Flügeln schlagen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.9 },
  ],
  pose,
};
