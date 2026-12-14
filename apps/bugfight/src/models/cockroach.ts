import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The cockroach ("Küchenschabe"), a sprinter in a brown lacquer coat: flat, with very long antennas, legs full of spines, and
// two bristles at its tail. The player sees it from above: +y is forward (the head), +z is up to the camera. The view turns
// the figure to its way. Thus no pose moves the top part "body".

const DARK = "#3a1a12";
const BROWN = "#9c4f26";
const CHESTNUT = "#c96f34";
const LIT = "#e79a52";
const AMBER = "#eda052";
const LEG = "#8f4b27";
/** The antennas are light: the player must see them on a dark floor. */
const FEELER = "#d99a62";
const GLINT = "#fff3dc";
const EYE = "#fffdf2";
const PUPIL = "#14141a";
const BELLY = "#e8b27a";
const STAR = "#cfefff";
const SLIT = "#120b0a";
const STONE = "#8d8594";
const DANGER = "#ff4f93";

/**
 * A leg: the thigh, and the shin with its spines. The angles are for the right side: a negative angle points out to the
 * right.
 */
function leg(name: string, at: Vec3, upper: number, lower: number, length: number): Part {
  return {
    name: `${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 1.7, length: 8 },
    shapeAt: [0, 4.5, 0],
    color: LEG,
    shine: 0,
    parts: [
      {
        name: `${name}-shin-right`,
        at: [0, 9.5, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1.15, length },
        shapeAt: [0, length / 2, 0],
        color: LEG,
        shine: 0,
        parts: [0.35, 0.7].map((part, index): Part => ({
          name: `${name}-spine-${String(index + 1)}-right`,
          at: [0, length * part, 0],
          turn: [0, 0, -0.9],
          shape: { kind: "capsule", radius: 0.55, length: 4 },
          shapeAt: [0, 2.4, 0],
          color: LEG,
          outline: false,
        })),
      },
    ],
  };
}

/** The head with its antennas: they are as long as its body. It also flies off alone (`roachHead`). */
const headParts: Part[] = [
  {
    // The sun glasses of the servant of the Cockroach King (`shades` in the input).
    name: "glasses",
    at: [0, 2.4, 5.4],
    parts: [
      ...pair({
        name: "lens-right",
        at: [4.4, 0, 0],
        shape: { kind: "sphere", size: [4.2, 3.7, 0.9] },
        color: PUPIL,
        surface: "flat",
        outline: false,
        parts: [
          {
            name: "lens-glint-right",
            at: [-1.2, 1.2, 0.9],
            turn: [0, 0, 0.8],
            shape: { kind: "capsule", radius: 0.5, length: 2.4 },
            color: STAR,
            surface: "flat",
            outline: false,
          },
        ],
      }),
      {
        name: "bridge",
        turn: [0, 0, Math.PI / 2],
        shape: { kind: "capsule", radius: 0.8, length: 4 },
        color: PUPIL,
        surface: "flat",
        outline: false,
      },
    ],
  },
  ...pair({
    name: "eye-right",
    at: [4, 1.6, 3],
    shape: { kind: "sphere", size: [3.1, 3.3, 1.8] },
    color: EYE,
    surface: "flat",
    shines: true,
    parts: [
      {
        name: "pupil-right",
        at: [-0.3, 0.8, 1.6],
        shape: { kind: "sphere", size: [1.4, 1.6, 0.6] },
        color: PUPIL,
        surface: "flat",
        outline: false,
      },
    ],
  }),
  ...pair({
    name: "antenna-right",
    at: [2.6, 4, 1],
    turn: [0, 0, -0.42],
    shape: { kind: "capsule", radius: 1, length: 14 },
    shapeAt: [0, 7.5, 0],
    color: FEELER,
    outline: false,
    parts: [
      {
        name: "feeler-right",
        at: [0, 15, 0],
        turn: [0, 0, -0.35],
        shape: { kind: "capsule", radius: 0.8, length: 15 },
        shapeAt: [0, 8, 0],
        color: FEELER,
        outline: false,
        parts: [
          {
            name: "tip-right",
            at: [0, 16, 0],
            turn: [0, 0, -0.35],
            shape: { kind: "capsule", radius: 0.6, length: 12 },
            shapeAt: [0, 6.5, 0],
            color: FEELER,
            outline: false,
          },
        ],
      },
    ],
  }),
];

/** The head, at this place on the body. */
const head = (at: Vec3): Part => ({
  name: "head",
  at,
  shape: { kind: "sphere", size: [6.6, 5, 4.4] },
  color: CHESTNUT,
  parts: headParts,
});

const running: Part = {
  name: "torso",
  parts: [
    ...pair(leg("front", [7, 9, -3], -0.85, 0.35, 10)),
    ...pair(leg("mid", [9, 1, -3], -1.75, -0.35, 12)),
    ...pair(leg("rear", [8, -6, -3], -2.25, -0.4, 15)),
    {
      name: "abdomen",
      at: [0, -6, 0],
      shape: { kind: "sphere", size: [13.4, 20, 6] },
      color: DARK,
      parts: [
        {
          // Its pale belly: the player sees it when it lies on its back.
          name: "belly",
          at: [0, -0.5, -3.4],
          shape: { kind: "sphere", size: [10, 16.5, 3.8] },
          color: BELLY,
          outline: false,
        },
        ...pair({
          // The two bristles at the tail: they feel the wind of an enemy.
          name: "bristle-right",
          at: [4.4, -17, 0],
          turn: [0, 0, -2.7],
          shape: { kind: "capsule", radius: 1.1, length: 7 },
          shapeAt: [0, 4, 0],
          color: LEG,
        }),
        ...pair({
          name: "cover-right",
          at: [4.6, 8, 3.4],
          turn: [0, 0, 0.08],
          shape: { kind: "sphere", size: [7.6, 16.5, 4] },
          shapeAt: [0, -8.5, 0],
          color: BROWN,
          outline: false,
          parts: [
            {
              name: "cover-lit-right",
              at: [0.6, -7, 2],
              shape: { kind: "sphere", size: [4.8, 12, 2.6] },
              color: CHESTNUT,
              outline: false,
            },
          ],
        }),
        {
          // The line where the left cover lies on the right one.
          name: "seam",
          at: [0.4, -1.5, 7],
          turn: [0, 0, 0.07],
          shape: { kind: "capsule", radius: 0.7, length: 22 },
          color: DARK,
          outline: false,
        },
        {
          name: "glint",
          at: [-5.4, -1, 8],
          turn: [0, 0, 0.1],
          shape: { kind: "capsule", radius: 1.1, length: 12 },
          color: GLINT,
          surface: "flat",
          outline: false,
        },
      ],
    },
    {
      // The shield over its neck, amber with two dark marks: a mask.
      name: "shield",
      at: [0, 12.5, 2.6],
      shape: { kind: "sphere", size: [12, 8, 5.6] },
      color: AMBER,
      parts: [
        ...pair({
          name: "mark-right",
          at: [4.2, -0.2, 4.6],
          turn: [0, 0, 0.35],
          shape: { kind: "sphere", size: [2.5, 4, 1.2] },
          color: DARK,
          outline: false,
        }),
        {
          name: "shield-lit",
          at: [0, 4, 4.2],
          shape: { kind: "sphere", size: [5.4, 1.3, 1.2] },
          color: LIT,
          outline: false,
        },
      ],
    },
    head([0, 20.5, 0.6]),
    {
      // Where the head was: a small pale stump with a collar.
      name: "stump",
      at: [0, 19, 1],
      shape: { kind: "sphere", size: [4.6, 2.6, 3] },
      color: BELLY,
    },
  ],
};

const root: Part = {
  name: "body",
  parts: [
    {
      // The joint of the floor out of which it squeezes.
      name: "slit",
      at: [0, -27, -9],
      shape: { kind: "sphere", size: [22, 4, 0.6] },
      color: SLIT,
      surface: "flat",
      outline: false,
      parts: [
        {
          // The pale edge of the stones: the player sees the joint on a dark floor.
          name: "slit-edge",
          at: [0, 0.6, -1],
          shape: { kind: "sphere", size: [24.5, 6, 0.4] },
          color: STONE,
          surface: "flat",
          outline: false,
        },
      ],
    },
    running,
    {
      // The sign of its rush: a pink rim around its shield, as a fire behind it.
      name: "danger",
      at: [0, 12.5, -2],
      shape: { kind: "sphere", size: [18.5, 14, 1.2] },
      color: DANGER,
      surface: "flat",
      outline: false,
      shines: true,
    },
    {
      // The stars around the body that lost its head.
      name: "stars",
      at: [0, 15, 14],
      parts: [0, 1, 2].map((index): Part => ({
        name: `star-${String(index + 1)}`,
        at: [Math.cos((index * 2 * Math.PI) / 3) * 17, Math.sin((index * 2 * Math.PI) / 3) * 17, 0],
        parts: [0, 1].map((bar): Part => ({
          name: `star-${String(index + 1)}-${String(bar + 1)}`,
          turn: [0, 0, (bar * Math.PI) / 2],
          shape: { kind: "sphere", size: [1.5, 5.8, 0.6] },
          color: STAR,
          surface: "flat",
          outline: false,
          shines: true,
        })),
      })),
    },
  ],
};

type Extra = "slit" | "danger" | "stars" | "stump";

/** The parts that only some motions show, with their sizes. A size of 0 hides a part, and the sizes of poses multiply. */
const extras = (sizes: Partial<Record<Extra, number>> = {}): Pose => ({
  slit: { grow: sizes.slit ?? 0 },
  danger: { grow: sizes.danger ?? 0 },
  stars: { grow: sizes.stars ?? 0 },
  stump: { grow: sizes.stump ?? 0 },
});

/** The legs run: three and three, so fast that the player sees them as a blur. */
function gait(time: number, perSecond: number, size: number): Pose {
  const swing = (phase: number): Pose[string] => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  return addPoses(
    bothSides("front-right", swing(0), swing(0)),
    bothSides("mid-right", swing(0.5), swing(0.5)),
    bothSides("rear-right", swing(0), swing(0)),
    bothSides("rear-shin-right", swing(0.2), swing(0.2)),
  );
}

/** The antennas feel around: each one for itself, slow and far, with a whip at the tip. */
function feel(time: number, perSecond: number, size: number): Pose {
  return addPoses(
    bothSides(
      "antenna-right",
      { turn: [0, 0, wave(time, perSecond) * 0.42 * size] },
      { turn: [0, 0, wave(time, perSecond * 0.83, 0.3) * 0.42 * size] },
    ),
    bothSides(
      "feeler-right",
      { turn: [0, 0, wave(time, perSecond, -0.14) * 0.34 * size] },
      { turn: [0, 0, wave(time, perSecond * 0.83, 0.16) * 0.34 * size] },
    ),
    bothSides(
      "tip-right",
      { turn: [0, 0, wave(time, perSecond, -0.28) * 0.5 * size] },
      { turn: [0, 0, wave(time, perSecond * 0.83, 0.02) * 0.5 * size] },
    ),
  );
}

/** The antennas lie back along the body (a factor of 1), or point to the front (less than 0). */
const sweep = (back: number): Pose =>
  addPoses(
    bothSides("antenna-right", { turn: [0, 0, -1.1 * back] }),
    bothSides("feeler-right", { turn: [0, 0, -0.55 * back] }),
    bothSides("tip-right", { turn: [0, 0, -0.3 * back] }),
  );

const still = (time: number): Pose =>
  addPoses(
    {
      abdomen: { grow: [1 + wave(time, 1.4) * 0.015, 1, 1] },
      glint: { move: [wave(time, 0.6) * 1.2, 0, 0] },
    },
    bothSides("bristle-right", { turn: [0, 0, wave(time, 2.1) * 0.12] }),
    bothSides("eye-right", { grow: [1, (time + 0.4) % 2.9 < 0.09 ? 0.15 : 1, 1] }),
  );

/** The body without a head: wild legs, stars, and it sways from side to side. */
const wild = (time: number): Pose =>
  addPoses(extras({ stars: 1, stump: 1 + 0.12 * wave(time, 5) }), gait(time, 9, 0.75), {
    head: { grow: 0 },
    stars: { turn: [0, 0, time * 5] },
    torso: { turn: [0, wave(time, 3.1) * 0.3, wave(time, 4.3) * 0.22] },
  });

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const { time } = input;
  const of = (...poses: Pose[]): FigurePose => ({
    parts: addPoses(extras(), still(time), ...poses),
    flash: 0,
  });
  switch (input.motion) {
    case "run":
      // Long and narrow in its sprint, and the long antennas blow back.
      return of(gait(time, 11, 0.55), sweep(0.55), feel(time, 5, 0.25), {
        torso: { grow: [0.93, 1.07, 1], turn: [0, 0, wave(time, 11) * 0.05] },
      });
    case "panic":
      // Its eyes are wide open, and it shakes.
      return of(
        gait(time, 13, 0.7),
        sweep(1),
        feel(time, 9, 0.35),
        {
          torso: {
            grow: [0.9 + 0.05 * wave(t, 8), 1.1, 1],
            turn: [0, 0, wave(time, 9) * 0.12],
          },
        },
        bothSides("eye-right", { grow: 1.45 }),
        bothSides("pupil-right", { grow: 0.6 }),
      );
    case "shiver": {
      // The warning: it presses itself to the floor, its antennas point at Seven, and a pink rim flares behind its shield.
      const up = ease(t / 0.16);
      const shake: Vec3 = [wave(t, 16) * 1.3 * up, -4 * up, 0];
      return {
        parts: addPoses(
          extras({ danger: up * (1.02 + 0.12 * wave(t, 6)) }),
          still(time),
          sweep(-0.28 * up),
          feel(time, 8, 0.1),
          {
            torso: { grow: [1 + 0.1 * up, 1 - 0.08 * up, 1], move: shake },
            danger: { move: shake },
          },
          bothSides("bristle-right", { turn: [0, 0, 0.5 * up] }),
          bothSides("pupil-right", { grow: 1 - 0.35 * up }),
        ),
        flash: 0,
      };
    }
    case "rush":
      return {
        parts: addPoses(
          extras({ danger: 1 }),
          still(time),
          gait(time, 14, 0.6),
          sweep(-0.2),
          feel(time, 10, 0.12),
          { torso: { grow: [0.88, 1.16, 1] }, danger: { grow: [0.95, 1.1, 1] } },
        ),
        flash: 0,
      };
    case "squeeze": {
      // First the antennas feel out of the joint. Then it pulls itself out to the front: thin, then broad, then itself.
      const peek = ease(t / 0.2);
      const out = ease((t - 0.32) / 0.34);
      const broad = keys(
        [
          [0.32, 0.45],
          [0.6, 1.16],
          [0.72, 0.95],
          [0.84, 1],
        ],
        t,
      );
      const wide = broad * Math.min(out * 4, 1);
      const left = 1 - out;
      const joint = peek * (1 - ease((t - 0.68) / 0.15));
      const legs = (back: number): Pose[string] => ({ move: [0, back * left, 0], grow: out });
      return {
        parts: addPoses(
          extras({ slit: joint }),
          still(time),
          feel(time, 3, 1),
          gait(time, 8, 0.5 * out),
          {
            torso: { move: [0, -48 * left, 0], turn: [0, 0, t < 0.66 ? wave(t, 7) * 0.13 : 0] },
            head: { grow: peek },
            // Its body hangs on its shield, and gets longer behind it.
            shield: { move: [0, 4 * left, 0], grow: [wide, Math.min(out * 2, 1), 1] },
            abdomen: { move: [0, 24 * left, 0], grow: [wide, out, 1] },
          },
          bothSides("front-right", legs(8)),
          bothSides("mid-right", legs(16)),
          bothSides("rear-right", legs(23)),
        ),
        flash: 0,
      };
    }
    case "headless":
      return { parts: addPoses(still(time), wild(time)), flash: 0.7 * (1 - ease(t / 0.14)) };
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(extras(), still(time), gait(time, 11, 0.5), {
          torso: { grow: [1 + 0.16 * squash, 1 - 0.14 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // It tips over on its back, its legs kick three times, then they fold, and it is gone.
      const over = ease(t / 0.22);
      const kick = t < 0.62 ? wave(t, 5.5) * 0.5 : 0;
      const fold = ease((t - 0.6) / 0.18);
      const size = 1 - ease((t - 0.82) / 0.16);
      const legs = (phase: number): Pose[string] => ({
        turn: [0, 0, kick * phase + fold * 0.9],
        grow: [1, 1 - 0.35 * fold, 1],
      });
      return {
        parts: addPoses(
          extras({ stump: 1 }),
          {
            head: { grow: 0 },
            torso: {
              turn: [0, Math.PI * over, 0],
              grow: size * (1 + 0.16 * Math.sin(over * Math.PI)),
            },
          },
          bothSides("front-right", legs(1)),
          bothSides("mid-right", legs(-1)),
          bothSides("rear-right", legs(1)),
        ),
        flash: 0.5 * (1 - ease(t / 0.12)),
      };
    }
    default:
      return of(feel(time, 1.1, 1), {
        torso: { grow: [1, 1 + 0.01 * wave(time, 1.4), 1] },
      });
  }
}

/** The length of its death: it lies on its back for a moment. */
export const COCKROACH_DEATH_SECONDS = 1;

export const cockroach: Figure = {
  name: "cockroach",
  label: "Küchenschabe",
  spec: { root, shine: 0.95 },
  motions: [
    { name: "feel", label: "Tasten", seconds: null },
    { name: "run", label: "Laufen", seconds: null },
    { name: "squeeze", label: "Herausquetschen", seconds: null },
    { name: "panic", label: "Panik", seconds: null },
    { name: "shiver", label: "Warnung", seconds: null },
    { name: "rush", label: "Ansturm", seconds: null },
    { name: "headless", label: "Kopflos", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: COCKROACH_DEATH_SECONDS },
  ],
  // Only the servant of the Cockroach King wears the sun glasses.
  pose: (input) => {
    const { parts, flash } = pose(input);
    return { parts: addPoses(parts, { glasses: { grow: input.shades === true ? 1 : 0 } }), flash };
  },
};

/** The head alone after it popped off: it looks around, and its antennas still feel. It is drawn larger than on the body. */
export const roachHead: Figure = {
  name: "roachhead",
  label: "Kopf der Schabe",
  spec: {
    root: { name: "body", parts: [head([0, 0, 0])] },
    shine: 0.95,
  },
  motions: [{ name: "look", label: "Umschauen", seconds: null }],
  pose: ({ time }) => {
    const aside = Math.sign(wave(time, 1.3)) * 1.3;
    return {
      parts: addPoses(
        { glasses: { grow: 0 } },
        feel(time, 2.4, 0.9),
        bothSides("pupil-right", { move: [aside, 0, 0] }, { move: [-aside, 0, 0] }),
        bothSides("eye-right", { grow: [1.2, time % 0.9 < 0.09 ? 0.2 : 1.2, 1] }),
      ),
      flash: 0,
    };
  },
};
