import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The winter moth ("Frostspanner", Operophtera brumata) from above: +y is its head. Two figures. The male: broad wings, thin as
// paper, pale gray brown with fine wavy lines and a rim of frost, a slim furry body, feathered feelers. The female: a
// plump, speckled ball on long legs, with four stubs that were never wings. She looks as if she was angry about it. The wings
// are painted (`render/autumn-wings-painter.ts`): one picture for each side.

export const WINTER_MOTH_COLORS = {
  wing: "#b5aa98",
  wingDark: "#8b7f70",
  hind: "#9c9284",
  hindDark: "#7a7065",
  rim: "#5c534b",
  line: "rgba(92, 80, 68, 0.75)",
  lineDark: "#4a4038",
  frost: "#b2b1a3",
  fur: "#857a6d",
  furLight: "#a89d8e",
  furDark: "#5a5048",
  eye: "#a84a2c",
  brow: "#3d352f",
  feeler: "#6f655a",
  leg: "#6b5f54",
  stub: "#a3988a",
  speck: "#4b423b",
};
const C = WINTER_MOTH_COLORS;

/** The frame of the picture of the wings, with their root at (0, 0). */
export const FROST_WING = { width: 54, height: 56, middle: { x: 22, y: -2 } };

/** A feeler with the hairs of a feather at both sides. */
const feeler: Part = {
  name: "feeler-right",
  at: [2.2, 4, 1.6],
  turn: [0, 0, -0.6],
  shape: { kind: "capsule", radius: 0.7, length: 13 },
  shapeAt: [0, 6.5, 0],
  color: C.feeler,
  outline: false,
  parts: [3.4, 6.4, 9.4].map((y, index): Part => ({
    name: `feather-${String(index)}-right`,
    at: [0, y, 0],
    shape: { kind: "sphere", size: [3.2 - index * 0.7, 0.6, 0.5] },
    color: C.feeler,
    outline: false,
  })),
};

const wingPart = (side: "right" | "left", sign: 1 | -1): Part => ({
  name: `wing-${side}`,
  at: [3.4 * sign, 5, 2],
  shape: {
    kind: "picture",
    picture: `frost-wing-${side}`,
    width: FROST_WING.width,
    height: FROST_WING.height,
  },
  shapeAt: [FROST_WING.middle.x * sign, FROST_WING.middle.y, 0],
});

const maleRoot: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        wingPart("right", 1),
        wingPart("left", -1),
        {
          name: "belly",
          at: [0, 1, 4],
          shape: { kind: "sphere", size: [4.6, 13, 4.6] },
          shapeAt: [0, -10, 0],
          color: C.fur,
          parts: [-5, -10, -15].map((y, index): Part => ({
            name: `belly-ring-${String(index)}`,
            at: [0, y, 0.9],
            shape: { kind: "sphere", size: [4.4 - index * 0.5, 1, 4.2] },
            color: C.furDark,
            outline: false,
          })),
        },
        {
          name: "back",
          at: [0, 6, 4.4],
          shape: { kind: "sphere", size: [6.6, 8, 6] },
          color: C.furLight,
        },
        {
          name: "head",
          at: [0, 14.4, 4.4],
          shape: { kind: "sphere", size: [5, 4.4, 4.6] },
          color: C.fur,
          parts: [
            ...pair({
              name: "eye-right",
              at: [3.7, 1.6, 2],
              shape: { kind: "sphere", size: [2.5, 2.7, 2.4] },
              color: C.eye,
              shine: 0.8,
              shines: true,
            }),
            ...pair(feeler),
          ],
        },
      ],
    },
  ],
};

/** The beat of thin wings in the cold: a fast flutter, then a short glide. */
function fluttering(time: number, pace: number): Pose {
  const beat = 0.7 + 0.3 * wave(time, 6.5 * pace) * (0.65 + 0.35 * wave(time, 0.8));
  return addPoses(
    bothSides("wing-right", { grow: [beat, 1, 1], turn: [0, 0, (beat - 0.7) * 0.35] }),
    bothSides("feeler-right", { turn: [0, 0, wave(time, 2.1) * 0.12] }),
    {
      torso: { turn: [0, 0, wave(time, 1.1) * 0.07], move: [0, wave(time, 6.5 * pace, 0.25), 0] },
      belly: { turn: [0, 0, wave(time, 1.1, 0.6) * 0.1] },
    },
  );
}

const DEATH_SECONDS = 0.8;

/** It shrinks away. `spin`: how fast it turns on its way down. */
function dying(t: number, spin: number): { pose: Pose; flash: number } {
  const small = keys(
    [
      [0, 1],
      [0.1, 1.16],
      [DEATH_SECONDS, 0],
    ],
    t,
  );
  return {
    pose: { torso: { turn: [0, 0, t * spin], grow: Math.max(small, 0.001) } },
    flash: 1 - ease(t / 0.12),
  };
}

function malePose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "court":
      // In love: it flies as fast as it can, and its feelers smell the air.
      return {
        parts: addPoses(
          fluttering(time, 1.7),
          bothSides("feeler-right", { turn: [0, 0, 0.3], grow: 1.25 }),
        ),
        flash: 0,
      };
    case "carry":
      return {
        parts: addPoses(fluttering(time, 1.35), {
          torso: { grow: [1.06, 1.06, 1], turn: [0, 0, wave(time, 2.3) * 0.08] },
        }),
        flash: 0,
      };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(fluttering(time, 1), {
          torso: { grow: [1 + 0.1 * dent, 1 - 0.1 * dent, 1] },
        }),
        flash: dent * 0.7,
      };
    }
    case "death": {
      const { pose, flash } = dying(t, 4);
      const fold = 1 - 0.85 * ease(t / 0.35);
      return {
        parts: addPoses(
          pose,
          bothSides("wing-right", { grow: [fold, 1, 1], turn: [0, 0, -0.9 * (1 - fold)] }),
        ),
        flash,
      };
    }
    default:
      return { parts: fluttering(time, 1), flash: 0 };
  }
}

export const wintermoth: Figure = {
  name: "wintermoth",
  label: "Frostspanner",
  spec: { root: maleRoot, shine: 0.05 },
  motions: [
    { name: "fly", label: "Flug", seconds: null },
    { name: "court", label: "Balzen", seconds: null },
    { name: "carry", label: "Tragen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: DEATH_SECONDS },
  ],
  pose: malePose,
};

/** A long leg of the female: she walks on stilts. */
const leg = (name: string, at: Vec3, turn: number, knee: number): Part => ({
  name: `leg-${name}-right`,
  at,
  turn: [0, 0, turn],
  shape: { kind: "capsule", radius: 1.5, length: 9 },
  shapeAt: [0, 5, 0],
  color: C.leg,
  parts: [
    {
      name: `shin-${name}-right`,
      at: [0, 10, 0],
      turn: [0, 0, knee],
      shape: { kind: "capsule", radius: 1.1, length: 9 },
      shapeAt: [0, 5, 0],
      color: C.leg,
      parts: [
        {
          name: `foot-${name}-right`,
          at: [0, 10.4, 0],
          shape: { kind: "sphere", size: [1.6, 1.9, 1.5] },
          color: C.speck,
          outline: false,
        },
      ],
    },
  ],
});

const stub = (name: string, y: number, turn: number, size: number): Part => ({
  name: `stub-${name}-right`,
  at: [6.5, y, 5],
  turn: [0, 0, turn],
  shape: { kind: "sphere", size: [3.4 * size, 7 * size, 1.2] },
  shapeAt: [0, 5 * size, 0],
  color: C.stub,
  shine: 0,
  parts: [
    {
      name: `stub-band-${name}-right`,
      at: [0, 6.6 * size, 0.7],
      shape: { kind: "sphere", size: [2.9 * size, 1, 0.8] },
      color: C.speck,
      outline: false,
    },
  ],
});

const SPECKS: [number, number, number][] = [
  [0, -4, 2.1],
  [-5, -7, 1.7],
  [5, -7.6, 1.7],
  [0, -11, 2.3],
  [-4.8, -14, 1.7],
  [4.8, -14.4, 1.7],
  [0, -18, 1.8],
];

const femaleRoot: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [5.5, 9, -1], -0.75, 0.5)),
        ...pair(leg("mid", [7, 4, -1], -1.55, -0.35)),
        ...pair(leg("rear", [6.5, -1, -1], -2.2, -0.5)),
        {
          name: "belly",
          at: [0, 3, 3],
          shape: { kind: "sphere", size: [10.6, 13.6, 9.6] },
          shapeAt: [0, -10, 0],
          color: C.fur,
          parts: SPECKS.map(([x, y, size], index): Part => ({
            name: `speck-${String(index)}`,
            at: [
              x,
              y,
              9.6 * Math.sqrt(Math.max(1 - (x / 10.6) ** 2 - ((y + 10) / 13.6) ** 2, 0.05)) - 0.4,
            ],
            shape: { kind: "sphere", size: [size, size * 0.8, 0.9] },
            color: C.speck,
            outline: false,
          })),
        },
        ...pair(stub("fore", 7, -1.7, 1)),
        ...pair(stub("hind", 2.4, -2.3, 0.75)),
        {
          name: "back",
          at: [0, 7, 4],
          shape: { kind: "sphere", size: [7.6, 6.8, 7] },
          color: C.furLight,
        },
        {
          name: "head",
          at: [0, 15, 3.4],
          shape: { kind: "sphere", size: [6, 5.2, 5.4] },
          color: C.fur,
          parts: [
            ...pair({
              name: "eye-right",
              at: [3.6, 2, 3],
              shape: { kind: "sphere", size: [2.7, 2.8, 2.5] },
              color: C.eye,
              shine: 0.8,
              shines: true,
              parts: [
                {
                  // The brow: low in the middle.
                  name: "brow-right",
                  at: [-0.4, 1.9, 1.6],
                  turn: [0, 0, 0.55],
                  shape: { kind: "capsule", radius: 0.9, length: 4.6 },
                  shapeTurn: [0, 0, Math.PI / 2],
                  color: C.brow,
                  outline: false,
                },
              ],
            }),
            ...pair({ ...feeler, parts: [] }),
          ],
        },
      ],
    },
  ],
};

/** The walk on six stilts. `pace` is the number of steps in a second. */
function stilts(time: number, pace: number, wide: number): Pose {
  const step = (phase: number) => wave(time, pace, phase) * wide;
  return addPoses(
    bothSides("leg-front-right", { turn: [0, 0, step(0)] }, { turn: [0, 0, step(0.5)] }),
    bothSides("leg-mid-right", { turn: [0, 0, step(0.5)] }, { turn: [0, 0, step(0)] }),
    bothSides("leg-rear-right", { turn: [0, 0, step(0.15)] }, { turn: [0, 0, step(0.65)] }),
  );
}

function femalePose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  const flap = wave(time, 9);
  const sway: Pose = { belly: { turn: [0, 0, wave(time, 1.7) * 0.1] } };
  switch (input.motion) {
    case "call":
      // She lifts her tail and calls: the stubs whirr, and they lift nothing.
      return {
        parts: addPoses(
          bothSides("stub-fore-right", { turn: [0, 0, flap * 0.5] }),
          bothSides("stub-hind-right", { turn: [0, 0, -flap * 0.5] }),
          {
            belly: { grow: 1 + 0.09 * wave(time, 3.2), turn: [-0.3, 0, 0] },
            head: { turn: [0, 0, wave(time, 1.6) * 0.2] },
          },
        ),
        flash: 0,
      };
    case "hang":
      // She hangs on her male and pulls her legs in.
      return {
        parts: addPoses(
          stilts(time, 1.3, 0.12),
          bothSides("shin-front-right", { turn: [0, 0, 1.4] }),
          bothSides("shin-mid-right", { turn: [0, 0, -1.5] }),
          bothSides("shin-rear-right", { turn: [0, 0, -1.5] }),
          { torso: { turn: [0, 0, wave(time, 1.9) * 0.12] } },
        ),
        flash: 0,
      };
    case "fall":
      return {
        parts: addPoses(
          stilts(time, 4.5, 0.6),
          bothSides("stub-fore-right", { turn: [0, 0, flap * 0.7] }),
          { torso: { turn: [0, 0, t * 6] } },
        ),
        flash: 0,
      };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(stilts(time, 2.6, 0.35), sway, {
          torso: { grow: [1 + 0.1 * dent, 1 - 0.1 * dent, 1] },
        }),
        flash: dent * 0.7,
      };
    }
    case "death": {
      const { pose, flash } = dying(t, 2);
      return { parts: addPoses(pose, stilts(time, 6, 0.5)), flash };
    }
    default:
      return { parts: addPoses(stilts(time, 2.6, 0.35), sway), flash: 0 };
  }
}

export const wintermothfemale: Figure = {
  name: "wintermothfemale",
  label: "Frostspanner-Weibchen",
  spec: { root: femaleRoot, shine: 0.08 },
  motions: [
    { name: "walk", label: "Laufen", seconds: null },
    { name: "call", label: "Rufen", seconds: null },
    { name: "hang", label: "Hängen", seconds: null },
    { name: "fall", label: "Fallen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: DEATH_SECONDS },
  ],
  pose: femalePose,
};
