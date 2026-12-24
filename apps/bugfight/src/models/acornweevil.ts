import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The acorn weevil ("Eichelbohrer", Curculio glandium) from above: +y is its head. Its marks: a round body in the colors of a
// hazelnut with dark mottles, a small head with large eyes, and an extremely long, thin, bent snout with the feelers in its
// middle. Under some of them is an acorn: it lies across, and it turns around its long axis when it rolls (the input `rollX`).

export const ACORN_WEEVIL_COLORS = {
  cover: "#b98a4e",
  coverLight: "#e0b877",
  mottle: "#6f4724",
  neck: "#a87840",
  head: "#8f6234",
  eye: "#2a1613",
  glint: "#e9c48c",
  brow: "#4a2d18",
  snout: "#7e3f20",
  snoutLight: "#b0633a",
  leg: "#7d5530",
  belly: "#8d6a45",
  nut: "#87883e",
  nutLight: "#bdbb62",
  nutDark: "#666a2c",
  cap: "#8a6a42",
  capDark: "#5c4428",
  hole: "#2c1f15",
};
const C = ACORN_WEEVIL_COLORS;

/** The snout: four pieces, each one bent a little more. The tip is `SNOUT_REACH` in front of the middle of the body. */
const PIECES = [
  { long: 13, turn: 0, radius: 1.9 },
  { long: 12, turn: 0.09, radius: 1.7 },
  { long: 11, turn: 0.13, radius: 1.5 },
  { long: 9, turn: 0.18, radius: 1.3 },
] as const;

function snoutFrom(index: number): Part[] {
  const piece = PIECES[index];
  if (piece === undefined) return [];
  const last = index === PIECES.length - 1;
  return [
    {
      name: `snout-${String(index)}`,
      at: [0, PIECES[index - 1]?.long ?? 3, 0],
      turn: [0, 0, piece.turn],
      shape: { kind: "capsule", radius: piece.radius, length: piece.long },
      shapeAt: [0, piece.long / 2, 0],
      color: last ? C.snoutLight : C.snout,
      shine: 0.5,
      parts: [
        ...(index === 1
          ? pair({
              // The feelers come out of the middle of the snout and have an elbow.
              name: "feeler-right",
              at: [1, 3, 0.6],
              turn: [0, 0, -1.15],
              shape: { kind: "capsule", radius: 0.7, length: 8 },
              shapeAt: [0, 4, 0],
              color: C.leg,
              outline: false,
              parts: [
                {
                  name: "feeler-tip-right",
                  at: [0, 8, 0],
                  turn: [0, 0, 1.2],
                  shape: { kind: "capsule", radius: 0.7, length: 6 },
                  shapeAt: [0, 3, 0],
                  color: C.leg,
                  outline: false,
                  parts: [
                    {
                      name: "club-right",
                      at: [0, 7, 0],
                      shape: { kind: "sphere", size: [1.4, 2.4, 1.4] },
                      color: C.snoutLight,
                      outline: false,
                    },
                  ],
                },
              ],
            })
          : []),
        ...snoutFrom(index + 1),
      ],
    },
  ];
}

const leg = (name: string, at: Vec3, turn: number, knee: number): Part => ({
  name: `leg-${name}-right`,
  at,
  turn: [0, 0, turn],
  shape: { kind: "capsule", radius: 2.3, length: 8 },
  shapeAt: [0, 5, 0],
  color: C.leg,
  parts: [
    {
      name: `shin-${name}-right`,
      at: [0, 10, 0],
      turn: [0, 0, knee],
      shape: { kind: "capsule", radius: 1.6, length: 8 },
      shapeAt: [0, 4.6, 0],
      color: C.leg,
    },
  ],
});

/** The mottles on a wing cover: `x`, `y` and the turn, on the round of the shell. */
const MOTTLES: [number, number, number, number][] = [
  [5, -1, 0.5, 4.2],
  [11, -5, 0.7, 4],
  [4.6, -10, -0.5, 4],
  [11.4, -14, -0.7, 3.8],
  [4.4, -19, 0.4, 3.4],
];

const cover: Part = {
  name: "cover-right",
  at: [0, 5, 2],
  shape: { kind: "half", size: [17, 20.5, 14] },
  shapeAt: [0, -12, 0],
  color: C.cover,
  parts: MOTTLES.map(([x, y, turn, size], index): Part => ({
    name: `mottle-${String(index)}-right`,
    at: [
      x,
      y - 2,
      14 * Math.sqrt(Math.max(1 - (x / 17) ** 2 - ((y + 10) / 20.5) ** 2, 0.04)) - 0.6,
    ],
    turn: [0, x / 22, turn],
    shape: { kind: "sphere", size: [size, 1.7, 1.1] },
    color: index % 2 === 0 ? C.mottle : C.coverLight,
    outline: false,
  })),
};

/** The acorn lies across: its tip to the left, its cup to the right. */
const STRIPES = 7;
const acorn: Part = {
  name: "acorn",
  at: [0, -3, -38],
  parts: [
    {
      name: "acorn-roll",
      parts: [
        {
          name: "nut",
          at: [-5, 0, 0],
          shape: { kind: "sphere", size: [33, 24, 24] },
          color: C.nut,
          shine: 0.25,
          parts: Array.from({ length: STRIPES }, (_, index): Part => {
            const angle = (index / STRIPES) * 2 * Math.PI;
            return {
              name: `stripe-${String(index)}`,
              at: [-2, Math.sin(angle) * 22.8, Math.cos(angle) * 22.8],
              turn: [-angle, 0, 0],
              shape: { kind: "sphere", size: [13, 1.7, 1] },
              color: index % 2 === 0 ? C.nutDark : C.nutLight,
              outline: false,
            };
          }),
        },
        {
          name: "nut-tip",
          at: [-38, 0, 0],
          turn: [0, 0, Math.PI / 2],
          shape: { kind: "cone", radius: 3.4, length: 9 },
          color: C.capDark,
          outline: false,
        },
        {
          // The hole that it drilled: it shows how the acorn rolls.
          name: "drilled",
          at: [-12, 0, 23],
          shape: { kind: "sphere", size: [4.4, 4.4, 1.6] },
          color: C.hole,
          outline: false,
        },
        {
          name: "cup",
          at: [17, 0, 0],
          shape: { kind: "sphere", size: [15, 26.5, 26.5] },
          color: C.cap,
          shine: 0,
          parts: [
            {
              name: "stalk",
              at: [15, 0, 0],
              turn: [0, 0, -Math.PI / 2],
              shape: { kind: "capsule", radius: 2.6, length: 7 },
              color: C.capDark,
            },
            // The scales of the cup, in two rings.
            ...Array.from({ length: 16 }, (_, index): Part => {
              const outer = index % 2 === 0;
              const angle = (index / 16) * 2 * Math.PI;
              const far = outer ? 26 : 22.4;
              return {
                name: `scale-${String(index)}`,
                at: [outer ? -1 : 7, Math.sin(angle) * far, Math.cos(angle) * far],
                turn: [-angle, 0, 0],
                shape: { kind: "sphere", size: [3.4, 4, 1.3] },
                color: C.capDark,
                outline: false,
              };
            }),
          ],
        },
      ],
    },
  ],
};

const root: Part = {
  name: "body",
  parts: [
    acorn,
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [8, 8, -10], -0.9, 0.6)),
        ...pair(leg("mid", [12, -2, -10], -1.6, -0.4)),
        ...pair(leg("rear", [11, -14, -10], -2.3, -0.5)),
        {
          name: "belly",
          at: [0, -7, -2],
          shape: { kind: "sphere", size: [15.6, 19, 14] },
          color: C.belly,
          // The rings of its belly: it shows them when it lies on its back.
          parts: [2, -4, -10].map((y, index): Part => ({
            name: `belly-ring-${String(index)}`,
            at: [0, y, -14 * Math.sqrt(1 - (y / 19) ** 2) + 0.4],
            shape: { kind: "sphere", size: [11 - index * 1.6, 0.9, 1] },
            color: C.mottle,
            outline: false,
          })),
        },
        ...pair({
          name: "wing-right",
          at: [5, 2, 3],
          turn: [0, 0, -2.7],
          shape: { kind: "sphere", size: [8, 21, 0.4] },
          shapeAt: [0, 19, 0],
          color: C.coverLight,
          surface: "wing",
        }),
        ...pair(cover),
        {
          name: "neck",
          at: [0, 11, 2],
          shape: { kind: "sphere", size: [11.5, 8.6, 9.4] },
          color: C.neck,
          parts: pair({
            name: "neck-stripe-right",
            at: [4.6, 1, 8],
            turn: [0, 0.4, -0.2],
            shape: { kind: "sphere", size: [1.5, 5.4, 1] },
            color: C.coverLight,
            outline: false,
          }),
        },
        {
          name: "head",
          at: [0, 20, 2],
          shape: { kind: "sphere", size: [6.8, 6, 6.2] },
          color: C.head,
          parts: [
            ...pair({
              name: "eye-right",
              at: [4.6, 2, 3],
              shape: { kind: "sphere", size: [3.4, 3.8, 3.4] },
              color: C.eye,
              shine: 0.9,
              parts: [
                {
                  name: "glint-right",
                  at: [-1, 1.2, 2.8],
                  shape: { kind: "sphere", size: [1, 1.1, 0.6] },
                  color: C.glint,
                  outline: false,
                },
                {
                  name: "brow-right",
                  at: [-0.6, 2.4, 2.2],
                  turn: [0, 0, 0.5],
                  shape: { kind: "capsule", radius: 1.1, length: 5.4 },
                  shapeTurn: [0, 0, Math.PI / 2],
                  color: C.brow,
                  outline: false,
                },
              ],
            }),
            { name: "snout", at: [0, 1, 0], parts: snoutFrom(0) },
          ],
        },
      ],
    },
  ],
};

/** The clear wings are folded away. */
const FOLDED = bothSides("wing-right", { grow: 0 });

function steps(time: number, pace: number, wide: number): Pose {
  const step = (phase: number) => wave(time, pace, phase) * wide;
  return addPoses(
    bothSides("leg-front-right", { turn: [0, 0, step(0)] }, { turn: [0, 0, step(0.5)] }),
    bothSides("leg-mid-right", { turn: [0, 0, step(0.5)] }, { turn: [0, 0, step(0)] }),
    bothSides("leg-rear-right", { turn: [0, 0, step(0.1)] }, { turn: [0, 0, step(0.6)] }),
  );
}

/** The snout sweeps from side to side: it smells the best place. */
const sniffing = (time: number): Pose => ({
  head: { turn: [0, 0, wave(time, 0.8) * 0.3] },
  "snout-2": { turn: [0, 0, wave(time, 0.8, 0.2) * 0.12] },
});

/** The snout goes into the ground: from above, it gets short. */
const inGround = (deep: number): Pose => ({
  snout: { grow: [1, 1 - 0.2 * deep, 1] },
  "snout-3": { grow: [1, Math.max(1 - 0.8 * deep, 0.05), 1] },
});

const DEATH_SECONDS = 0.8;

function motionPose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "fly": {
      const beat = wave(time, 15);
      return {
        parts: addPoses(
          bothSides("cover-right", { turn: [0, -0.35, 0.55] }),
          bothSides("wing-right", { turn: [0, 0, 1.15 + beat * 0.22] }),
          steps(time, 1.6, 0.18),
          { "snout-1": { turn: [0, 0, wave(time, 1.2) * 0.12] } },
        ),
        flash: 0,
      };
    }
    case "bore": {
      // It leans on its snout with all its weight, and wriggles.
      const deep = ease(t / 0.6);
      const wriggle = wave(time, 7) * 0.13;
      return {
        parts: addPoses(FOLDED, inGround(deep), steps(time, 5, 0.25), {
          torso: { turn: [0, 0, wriggle], grow: [1 + 0.05 * deep, 1 - 0.05 * deep, 1] },
        }),
        flash: 0,
      };
    }
    case "top":
      // Its legs run so fast that nobody can count them.
      return {
        parts: addPoses(FOLDED, inGround(1), steps(time, 11, 0.55), {
          torso: { turn: [0.1, 0.16, 0], grow: [1.05, 0.98, 1] },
          "snout-1": { turn: [0, 0, -0.1] },
          "snout-2": { turn: [0, 0, -0.12] },
        }),
        flash: 0,
      };
    case "jammed": {
      // It pulls with all six legs, and the snout does not come out.
      const pull = Math.max(wave(time, 2.6), 0);
      return {
        parts: addPoses(FOLDED, inGround(1 - 0.35 * pull), steps(time, 6, 0.4), {
          torso: {
            move: [wave(time, 13) * 0.9 * pull, -6 * pull, 0],
            grow: [1 - 0.08 * pull, 1 + 0.1 * pull, 1],
            turn: [0, 0, wave(time, 1.3) * 0.12],
          },
          snout: { grow: [1 - 0.25 * pull, 1 + 0.28 * pull, 1] },
          "eye-right": { grow: 1 + 0.35 * pull },
          "eye-left": { grow: 1 + 0.35 * pull },
        }),
        flash: 0,
      };
    }
    case "fallen":
      return {
        parts: addPoses(FOLDED, steps(time, 4.2, 0.6), {
          torso: { turn: [0, Math.PI + wave(time, 1.3) * 0.2, wave(time, 0.8) * 0.2] },
          head: { turn: [0, 0, wave(time, 1.9) * 0.3] },
        }),
        flash: 0,
      };
    case "onacorn":
      return {
        parts: addPoses(FOLDED, sniffing(time), steps(time, 1.8, 0.2), {
          torso: { turn: [0, wave(time, 0.9) * 0.1, 0] },
        }),
        flash: 0,
      };
    case "aim": {
      // The acorn trembles, the weevil ducks: now.
      const tense = ease(t / 0.3);
      const shake = wave(time, 14) * tense;
      return {
        parts: addPoses(FOLDED, steps(time, 7, 0.3), {
          torso: { move: [shake, -4 * tense, 0], grow: [1 + 0.07 * tense, 1 - 0.09 * tense, 1] },
          acorn: { move: [shake * 1.6, 0, 0] },
          snout: { turn: [0, 0, shake * 0.06] },
        }),
        flash: 0,
      };
    }
    case "roll":
      // It runs on the acorn as on a barrel, with its snout up.
      return {
        parts: addPoses(FOLDED, steps(time, 8, 0.6), {
          torso: {
            move: [wave(time, 3.1) * 2.4, wave(time, 4.7) * 1.5, 0],
            turn: [0, 0, wave(time, 3.1) * 0.12],
          },
          snout: { turn: [0, 0, wave(time, 6) * 0.14] },
        }),
        flash: 0,
      };
    case "death": {
      const small = keys(
        [
          [0, 1],
          [0.1, 1.16],
          [DEATH_SECONDS, 0],
        ],
        t,
      );
      return {
        parts: addPoses(FOLDED, steps(time, 7, 0.6), {
          torso: {
            turn: [0, Math.PI * ease(t / 0.25), -t * 7],
            grow: Math.max(small, 0.001),
          },
        }),
        flash: 1 - ease(t / 0.12),
      };
    }
    default: {
      const dent = input.motion === "hit" ? 1 - ease(t / 0.2) : 0;
      return {
        parts: addPoses(FOLDED, sniffing(time), steps(time, 0.9, 0.08), {
          torso: { grow: [1 + 0.1 * dent, 1 - 0.1 * dent, 1] },
        }),
        flash: dent * 0.7,
      };
    }
  }
}

/** The acorn is there only for a weevil that rides on one: the input `rollX` is its turn. */
function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  const rides = ["onacorn", "aim", "roll"].includes(input.motion);
  const roll = input.rollX ?? (input.motion === "roll" ? input.time * 7 : 0);
  return {
    parts: addPoses(parts, {
      acorn: { grow: rides ? 1 : 0 },
      "acorn-roll": { turn: [-roll, 0, 0] },
    }),
    flash,
  };
}

export const acornweevil: Figure = {
  name: "acornweevil",
  label: "Eichelbohrer",
  spec: { root, shine: 0.18 },
  motions: [
    { name: "sit", label: "Sitzen", seconds: null },
    { name: "fly", label: "Flug", seconds: null },
    { name: "bore", label: "Bohren", seconds: null },
    { name: "top", label: "Kreiseln", seconds: null },
    { name: "jammed", label: "Feststecken", seconds: null },
    { name: "fallen", label: "Auf dem Rücken", seconds: null },
    { name: "onacorn", label: "Auf der Eichel", seconds: null },
    { name: "aim", label: "Zielen", seconds: null },
    { name: "roll", label: "Rollen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: DEATH_SECONDS },
  ],
  pose,
};
