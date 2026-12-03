import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The wasp nest: a grey ball of paper in layers, with an entrance hole at the bottom. It hangs from a twig. It hangs
// upright, as the caterpillar does, and shows its front to the player: +y is up, +z is to the camera. The middle of the
// ball is the middle of the figure. The twig goes up out of the field. The ball swings at the end of the twig: the
// poses turn the joint "swing".

const PAPER = "#b9b3a6";
const LIGHT_PAPER = "#d3cdbf";
const DARK_PAPER = "#9c9586";
const TAN = "#c4b394";
const TWIG = "#5b3f2a";
const LEAF = "#4f7a34";
const HOLE = "#1b1511";
const PEEK = "#ffe45c";
const CRACK = "#3a322b";

/** The half sizes of the ball. The scales of paper lie on its surface. */
const BALL: Vec3 = [44, 52, 44];

/** The place on the front of the ball at `x` and `y`, and the direction out of the surface there. */
function surfaceAt(x: number, y: number): { at: Vec3; out: Vec3 } {
  const depth = 1 - (x / BALL[0]) ** 2 - (y / BALL[1]) ** 2;
  const z = BALL[2] * Math.sqrt(Math.max(depth, 0));
  const normal: Vec3 = [x / BALL[0] ** 2, y / BALL[1] ** 2, z / BALL[2] ** 2];
  const length = Math.hypot(...normal);
  return { at: [x, y, z], out: [normal[0] / length, normal[1] / length, normal[2] / length] };
}

/** A point on the front of the ball, `lift` units out of the surface. */
function onFront(x: number, y: number, lift: number): Vec3 {
  const { at, out } = surfaceAt(x, y);
  return [at[0] + out[0] * lift, at[1] + out[1] * lift, at[2] + out[2] * lift];
}

/**
 * A scale of paper on the front of the ball. The scales lie in rows over each other, as the layers of paper of a real
 * nest do. Each one lies flat on the surface.
 */
function scale(number: number, x: number, y: number, color: string): Part {
  return {
    name: `scale-${String(number)}`,
    at: onFront(x, y, -1),
    face: surfaceAt(x, y).out,
    shape: { kind: "sphere", size: [16.5, 7.5, 2.6] },
    color,
    // Paper is matte.
    shine: 0,
  };
}

/**
 * The rows of scales: the height of each row, the places in it, and its color. The scales of a row overlap. The rows
 * have other colors: the nest shows stripes with wavy edges, as a real one does.
 */
const SCALES: { y: number; xs: number[]; color: string }[] = [
  { y: 36, xs: [-11, 11], color: LIGHT_PAPER },
  { y: 23, xs: [-24, 0, 24], color: TAN },
  { y: 9, xs: [-13, 13], color: PAPER },
  { y: -5, xs: [-26, 0, 26], color: LIGHT_PAPER },
  { y: -19, xs: [-13, 13], color: TAN },
  { y: -31, xs: [-22, 22], color: PAPER },
];

function scales(): Part[] {
  const parts: Part[] = [];
  for (const row of SCALES) {
    for (const x of row.xs) parts.push(scale(parts.length + 1, x, row.y, row.color));
  }
  return parts;
}

/** A crack in the paper: two dark lines with a bend. It has no size until the nest is hurt enough. */
function crack(number: number, at: Vec3, turn: number, bend: number): Part {
  return {
    name: `crack-${String(number)}`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 0.9, length: 9 },
    shapeAt: [0, 5, 0],
    color: CRACK,
    surface: "flat",
    outline: false,
    parts: [
      {
        name: `crack-${String(number)}-end`,
        at: [0, 10, 0],
        turn: [0, 0, bend],
        shape: { kind: "capsule", radius: 0.7, length: 8 },
        shapeAt: [0, 4.5, 0],
        color: CRACK,
        surface: "flat",
        outline: false,
      },
    ],
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      // All parts are in this frame. It gives the nest its size.
      name: "frame",
      parts: [
        {
          // The twig goes up out of the field. It does not swing.
          name: "twig",
          at: [0, 48, -12],
          turn: [0, 0, 0.16],
          shape: { kind: "capsule", radius: 3.4, length: 130 },
          shapeAt: [0, 66, 0],
          color: TWIG,
          parts: [
            {
              name: "leaf-1",
              at: [0, 46, 0],
              turn: [0, 0, -1.05],
              shape: { kind: "sphere", size: [6, 14, 1.6] },
              shapeAt: [0, 13, 0],
              color: LEAF,
            },
            {
              name: "leaf-2",
              at: [0, 82, 0],
              turn: [0, 0, 1.2],
              shape: { kind: "sphere", size: [5, 12, 1.4] },
              shapeAt: [0, 11, 0],
              color: LEAF,
            },
          ],
        },
        {
          // The joint at the end of the twig. The ball swings around it.
          name: "swing",
          at: [0, 50, 0],
          parts: [
            {
              name: "stalk",
              at: [0, 2, -4],
              shape: { kind: "capsule", radius: 4, length: 8 },
              color: DARK_PAPER,
            },
            {
              name: "nest",
              at: [0, -50, 0],
              parts: [
                {
                  name: "shell",
                  shape: { kind: "sphere", size: BALL },
                  color: PAPER,
                },
                {
                  name: "cap",
                  at: [0, 45, -2],
                  shape: { kind: "sphere", size: [19, 11, 17] },
                  color: DARK_PAPER,
                },
                ...scales(),
                {
                  // The entrance hole at the bottom. It looks down and to the player.
                  name: "rim",
                  at: onFront(0, -40, 0),
                  face: surfaceAt(0, -40).out,
                  shape: { kind: "torus", radius: 9, tube: 3.4 },
                  color: LIGHT_PAPER,
                  parts: [
                    {
                      name: "hole",
                      at: [0, 0, -0.4],
                      shape: { kind: "sphere", size: [9, 9, 2] },
                      color: HOLE,
                      surface: "flat",
                      outline: false,
                      parts: [
                        ...pair({
                          // Two eyes glow in the dark hole before a wasp comes out. Else they have no size.
                          name: "peek-right",
                          at: [3.2, 0.6, 1.4],
                          shape: { kind: "sphere", size: [2.3, 1.7, 1] },
                          color: PEEK,
                          surface: "flat",
                          outline: false,
                        }),
                      ],
                    },
                  ],
                },
                crack(1, onFront(-15, 24, 3.5), 0.5, -0.9),
                crack(2, onFront(13, 2, 3.5), -0.9, 0.8),
                crack(3, onFront(-5, -18, 3.5), 2.6, -0.7),
              ],
            },
          ],
        },
      ],
    },
  ],
};

/** The nest is this much bigger than its parts. All poses build on `hang()`, which gives this size. */
const SIZE = 1.3;

/** The cracks show one after the other when the nest has lost this part of its hit points. */
const CRACK_AT = [0.3, 0.5, 0.7];

/** The cracks for the wear of the nest: each one grows in its own part of the wear. */
function cracks(wear: number): Pose {
  const pose: Pose = {};
  CRACK_AT.forEach((from, index) => {
    const amount = ease(clamp((wear - from) / 0.15, 0, 1));
    pose[`crack-${String(index + 1)}`] = { grow: [1, amount, 1] };
  });
  return pose;
}

/**
 * The nest hangs and swings a little in the wind. The ball hums: it breathes a little, because it is full of wasps.
 * A nest with much wear trembles and shows cracks.
 */
function hang(input: FigureInput, wear: number, peek = 0): Pose {
  const { time } = input;
  const tremble = wear * wear;
  return addPoses(
    {
      frame: { grow: SIZE },
      swing: { turn: [0, 0, wave(time, 0.3) * 0.03] },
      nest: {
        move: [wave(time, 17) * 1.2 * tremble, 0, 0],
        grow: 1 + 0.012 * wave(time, 0.8),
      },
      twig: { turn: [0, 0, wave(time, 0.3) * 0.008] },
    },
    bothSides("peek-right", { grow: peek }),
    cracks(wear),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  // The gallery shows the cracks with their own motion. In the game, they come from the wear.
  const wear = input.motion === "crack" ? 0.9 : (input.wear ?? 0);
  const base = hang(input, wear);
  switch (input.motion) {
    case "hatch": {
      // The ball swells and throbs, the hole opens, and two eyes glow in it: a wasp comes.
      const amount = ease(t / 0.25);
      const throb = 1 + 0.03 * wave(t, 5) * amount;
      return {
        parts: addPoses(
          hang(input, wear, amount),
          { nest: { grow: [(1 + 0.05 * amount) * throb, 1 + 0.03 * amount, throb] } },
          { rim: { grow: 1 + 0.25 * amount } },
        ),
        flash: 0,
      };
    }
    case "hit": {
      // A hit makes the ball swing on its twig, less and less.
      const swing = Math.exp(-3.2 * t) * wave(t, 1.5) * 0.2;
      return {
        parts: addPoses(base, { swing: { turn: [0, 0, swing] } }),
        flash: 0.7 * (1 - ease(t / 0.18)),
      };
    }
    case "death": {
      // The ball bursts: it swells and is gone. The twig springs up.
      const size = keys(
        [
          [0, 1],
          [0.08, 1.25],
          [0.4, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          base,
          { nest: { grow: size }, stalk: { grow: size } },
          { twig: { move: [0, 60 * ease(t / 0.3), 0] } },
        ),
        flash: 1 - ease(t / 0.15),
      };
    }
    default:
      // "hang" and "crack".
      return { parts: base, flash: 0 };
  }
}

export const nest: Figure = {
  name: "nest",
  label: "Wespennest",
  spec: { root },
  motions: [
    { name: "hang", label: "Hängen", seconds: null },
    { name: "hatch", label: "Schlüpfen", seconds: null },
    { name: "crack", label: "Risse", seconds: null },
    { name: "hit", label: "Treffer", seconds: 1.2 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
