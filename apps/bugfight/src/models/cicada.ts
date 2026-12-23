import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose } from "./pose.ts";

// A cicada ("Singzikade", Cicadidae) from above: +y is its head. Its marks: a very wide, blunt head with an eye at each
// corner and three tiny red eyes in the middle, a broad back with ochre marks, and long, clear wings with strong veins that
// lie over its back as a roof and reach far past its body. At the root of the belly, it has two drums with ribs. When it
// sings, the wings open a little, the belly lifts, and the drums beat. The input `open` (0 to 1) says how far its song
// swells.

export const CICADA_COLORS = {
  back: "#5b5a38",
  backLight: "#807c4c",
  dark: "#2e2b1f",
  mark: "#b98a3e",
  belly: "#6b4d33",
  bellyBand: "#a97c4a",
  drum: "#e2cf9a",
  drumRib: "#8a6636",
  eye: "#8c2f26",
  ocellus: "#c8473a",
  wing: "#e6e0c8",
  vein: "#5a5a34",
  veinLight: "#8a8648",
  leg: "#6a5a36",
};
const C = CICADA_COLORS;

/** A vein of a wing: along the wing, `x` to its side. */
const vein = (
  name: string,
  at: [number, number],
  turn: number,
  long: number,
  wide = 0.6,
): Part => ({
  name,
  at: [at[0], at[1], 0.7],
  turn: [0, 0, turn],
  shape: { kind: "capsule", radius: wide, length: long },
  color: C.vein,
  outline: false,
});

const foreWing: Part = {
  name: "wing-right",
  at: [11, 9, 9],
  turn: [0, 0.16, -2.86],
  shape: { kind: "sphere", size: [12.5, 35, 0.6] },
  shapeAt: [0.5, 33, 0],
  color: C.wing,
  surface: "wing",
  parts: [
    {
      // The thick front edge of the wing.
      name: "wing-edge-right",
      at: [-9.5, 24, 0.6],
      turn: [0, 0, 0.11],
      shape: { kind: "capsule", radius: 1.35, length: 36 },
      color: C.veinLight,
    },
    vein("vein-tip-right", [-8.6, 52.6], -0.3, 18, 0.8),
    vein("vein-a-right", [-4, 26], 0.04, 40, 0.75),
    vein("vein-b-right", [1.6, 30], -0.07, 44, 0.7),
    vein("vein-c-right", [6.4, 26], -0.2, 30),
    vein("vein-d-right", [-3, 52], -0.55, 11),
    vein("vein-e-right", [4.4, 49], 0.75, 12),
    vein("vein-f-right", [-1.4, 40], 1.15, 6),
    vein("vein-g-right", [5.4, 37], 1.0, 7),
    {
      name: "wing-root-right",
      at: [-1.5, 4, 0.8],
      shape: { kind: "sphere", size: [4.6, 5.6, 1.6] },
      color: C.mark,
      outline: false,
    },
  ],
};

const hindWing: Part = {
  name: "wing-hind-right",
  at: [10, 4, 6.5],
  turn: [0, 0.1, -2.7],
  shape: { kind: "sphere", size: [10, 20, 0.5] },
  shapeAt: [1, 19, 0],
  color: C.wing,
  surface: "wing",
};

/** A drum: a shell with ribs at the root of the belly. */
const drum: Part = {
  name: "drum-right",
  at: [11.5, -6, 4],
  turn: [0, 0.35, 0.2],
  shape: { kind: "sphere", size: [6.6, 7.6, 5] },
  color: C.drum,
  shine: 0.4,
  parts: [-3, 0, 3].map((y, index): Part => ({
    name: `rib-${String(index)}-right`,
    at: [0.6, y, 4.2],
    turn: [0, 0, 0.25],
    shape: { kind: "sphere", size: [4.6 - Math.abs(y) * 0.4, 0.85, 1.1] },
    color: C.drumRib,
    outline: false,
  })),
};

/** The belly: rings that get smaller to the end. */
const belly: Part = {
  name: "belly",
  at: [0, -4, 1],
  shape: { kind: "sphere", size: [13, 19, 9.5] },
  shapeAt: [0, -12, 0],
  color: C.belly,
  parts: [
    // Each ring goes around the belly: it is a little larger than the belly at its place.
    ...[-13, -18, -23, -27.5].map((y, index): Part => {
      const round = Math.sqrt(1 - ((y + 12) / 19) ** 2);
      return {
        name: `ring-${String(index)}`,
        at: [0, y, 0],
        shape: { kind: "sphere", size: [13.1 * round, 1.5, 9.9 * round] },
        color: C.bellyBand,
        outline: false,
      };
    }),
  ],
};

const legOf = (name: string, y: number, turn: number, knee: number): Part => ({
  name: `leg-${name}-right`,
  at: [11, y, -3],
  turn: [0, 0, turn],
  shape: { kind: "capsule", radius: 1.9, length: 10 },
  shapeAt: [0, 5, 0],
  color: C.leg,
  parts: [
    {
      name: `shin-${name}-right`,
      at: [0, 11, 0],
      turn: [0, 0, knee],
      shape: { kind: "capsule", radius: 1.3, length: 9 },
      shapeAt: [0, 4.6, 0],
      color: C.leg,
    },
  ],
});

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(legOf("front", 18, -0.95, 0.7)),
        ...pair(legOf("mid", 9, -1.6, 0.5)),
        ...pair(legOf("hind", 0, -2.2, -0.4)),
        belly,
        ...pair(drum),
        {
          name: "back",
          at: [0, 5, 3.5],
          shape: { kind: "sphere", size: [15.5, 12.5, 9.5] },
          color: C.back,
          parts: [
            {
              // The two ochre marks in the form of a W, and the light middle.
              name: "back-light",
              at: [0, 3, 7.4],
              shape: { kind: "sphere", size: [9, 5.6, 2.4] },
              color: C.backLight,
              outline: false,
            },
            ...pair({
              name: "mark-right",
              at: [5.4, -1.6, 8.6],
              turn: [0, 0.3, 0.5],
              shape: { kind: "sphere", size: [1.5, 5.4, 1.1] },
              color: C.mark,
              outline: false,
            }),
            {
              name: "mark-cross",
              at: [0, -7.4, 6.4],
              shape: { kind: "sphere", size: [4.4, 2.4, 2] },
              color: C.mark,
              outline: false,
            },
          ],
        },
        ...pair(hindWing),
        ...pair(foreWing),
        {
          name: "collar",
          at: [0, 16.5, 3.5],
          shape: { kind: "sphere", size: [17.5, 6, 8] },
          color: C.backLight,
          parts: [
            {
              name: "collar-mark",
              at: [0, -0.4, 6.8],
              shape: { kind: "sphere", size: [2, 4.6, 1.4] },
              color: C.dark,
              outline: false,
            },
            ...pair({
              name: "collar-line-right",
              at: [8.6, -0.6, 6],
              turn: [0, 0.5, 0.5],
              shape: { kind: "sphere", size: [1.2, 4, 1.1] },
              color: C.dark,
              outline: false,
            }),
          ],
        },
        {
          name: "head",
          at: [0, 23.5, 3],
          shape: { kind: "sphere", size: [16, 5.8, 7] },
          color: C.back,
          parts: [
            {
              name: "snout",
              at: [0, 3.6, 0.6],
              shape: { kind: "sphere", size: [7.6, 4.4, 5] },
              color: C.backLight,
              parts: [-1, 1].map((side): Part => ({
                name: `snout-line-${side === 1 ? "right" : "left"}`,
                at: [side * 2.6, 1.4, 4],
                shape: { kind: "sphere", size: [0.8, 2.8, 0.9] },
                color: C.dark,
                outline: false,
              })),
            },
            {
              name: "ocellus",
              at: [0, 0.6, 6.8],
              shape: { kind: "sphere", size: [1.2, 1.2, 0.9] },
              color: C.ocellus,
              shine: 0.8,
              outline: false,
              shines: true,
            },
            ...pair({
              name: "ocellus-right",
              at: [3, -1, 6.5],
              shape: { kind: "sphere", size: [1.1, 1.1, 0.9] },
              color: C.ocellus,
              shine: 0.8,
              outline: false,
              shines: true,
            }),
            ...pair({
              name: "eye-right",
              at: [15.4, 0.6, 2],
              shape: { kind: "sphere", size: [5, 5.4, 5.2] },
              color: C.eye,
              shine: 0.8,
              shines: true,
              parts: [
                {
                  // A heavy lid: a sour look.
                  name: "lid-right",
                  at: [-1.2, -1.6, 2.2],
                  turn: [0, 0, 0.45],
                  shape: { kind: "sphere", size: [4.8, 2.6, 3.8] },
                  color: C.back,
                  outline: false,
                },
              ],
            }),
            ...pair({
              name: "feeler-right",
              at: [8.6, 4.4, 2],
              turn: [0, 0, -0.5],
              shape: { kind: "capsule", radius: 0.6, length: 6 },
              shapeAt: [0, 3, 0],
              color: C.dark,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** It sits: it breathes, and a wing twitches now and then. */
function sitting(time: number): Pose {
  const twitch = Math.max(wave(time, 0.31) - 0.9, 0) * 10;
  return addPoses(
    { belly: { grow: [1, 1 + wave(time, 0.8) * 0.02, 1] } },
    bothSides("wing-right", { turn: [0, 0, twitch * 0.05 * wave(time, 19)] }),
    bothSides(
      "feeler-right",
      { turn: [0, 0, wave(time, 1.7) * 0.2] },
      { turn: [0, 0, wave(time, 1.4, 0.3) * 0.2] },
    ),
  );
}

/** It sings: the wings open, the belly lifts and shakes, the drums beat. `loud` from 0 to 1. */
function singing(time: number, loud: number): Pose {
  const beat = 0.5 + 0.5 * wave(time, 13);
  return addPoses(
    bothSides("wing-right", {
      turn: [0, 0.22 * loud, 0.34 * loud + 0.03 * loud * wave(time, 26)],
    }),
    bothSides("wing-hind-right", { turn: [0, 0.12 * loud, 0.42 * loud] }),
    bothSides("drum-right", {
      grow: 1 + loud * (0.12 + 0.3 * beat),
      move: [2.6 * loud, 0, 1.5 * loud],
    }),
    {
      belly: { grow: [1 + 0.1 * loud * beat, 1 + 0.12 * loud, 1 + 0.1 * loud] },
      torso: {
        move: [wave(time, 29) * 0.7 * loud, 0, 0],
        grow: [1 + 0.03 * loud * beat, 1 + 0.02 * loud, 1],
      },
      head: { move: [0, -1.2 * loud * beat, 0] },
    },
  );
}

/** Hits stopped its song: the wings hang apart, the drums are flat, it shakes its head. */
function sulking(time: number, t: number): Pose {
  const shock = Math.exp(-t * 2.2);
  return addPoses(
    bothSides(
      "wing-right",
      { turn: [0, 0.1, 0.24 + 0.12 * shock * wave(t, 6)] },
      { turn: [0, 0.1, 0.12 + 0.12 * shock * wave(t, 6, 0.4)] },
    ),
    bothSides("drum-right", { grow: 0.72 }),
    {
      head: { turn: [0, 0, wave(t, 2.6) * 0.16 * (0.3 + shock)] },
      belly: { grow: [0.95, 0.94, 1], turn: [0, 0, wave(time, 0.7) * 0.06] },
    },
  );
}

/** A clumsy flight: all wings beat wide. */
function flying(time: number): Pose {
  return addPoses(
    bothSides("wing-right", { turn: [0, 0.5 * wave(time, 13), 1.15 + 0.2 * wave(time, 13, 0.25)] }),
    bothSides("wing-hind-right", { turn: [0, 0.4 * wave(time, 13, 0.1), 1.0] }),
    { torso: { turn: [0, 0, wave(time, 1.9) * 0.16] } },
    bothSides("leg-hind-right", { turn: [0, 0, 0.3 * wave(time, 3)] }),
  );
}

/** The figure is a little larger than built. */
const SIZE: Pose = { body: { grow: 1.14 } };

function pose(input: FigureInput): FigurePose {
  const { parts, flash } = posed(input);
  return { parts: addPoses(SIZE, parts), flash };
}

function posed(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  // Without the input (the gallery), the motion decides.
  const loud = clamp(input.open ?? (input.motion === "sing" ? 1 : ease(t / 0.8)), 0, 1);
  switch (input.motion) {
    case "swell":
    case "sing":
      return { parts: addPoses(sitting(time), singing(time, loud)), flash: 0 };
    case "sulk":
      return { parts: sulking(time, t), flash: 0 };
    case "fly":
      return { parts: flying(time), flash: 0 };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(sitting(time), {
          torso: { grow: [1 + 0.09 * dent, 1 - 0.09 * dent, 1] },
        }),
        flash: dent * 0.7,
      };
    }
    case "death": {
      // It falls on its back, the wings spread flat, and its drums burst out once more.
      const flip = ease(t / 0.28);
      const small = keys(
        [
          [0, 1],
          [0.1, 1.15],
          [0.55, 0.98],
          [0.9, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          bothSides("wing-right", { turn: [0, 0, 1.0 * flip] }),
          bothSides("wing-hind-right", { turn: [0, 0, 0.8 * flip] }),
          bothSides("drum-right", { grow: 1 + 0.6 * (1 - ease(t / 0.3)) }),
          { torso: { turn: [0, Math.PI * flip, t * 2.4], grow: Math.max(small, 0.001) } },
        ),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: sitting(time), flash: 0 };
  }
}

export const cicada: Figure = {
  name: "cicada",
  label: "Singzikade",
  spec: { root, shine: 0.25 },
  motions: [
    { name: "sit", label: "Sitzen", seconds: null },
    { name: "swell", label: "Lied schwillt an", seconds: null },
    { name: "sing", label: "Singen", seconds: null },
    { name: "sulk", label: "Verstummt", seconds: null },
    { name: "fly", label: "Fliegen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.9 },
  ],
  pose,
};
