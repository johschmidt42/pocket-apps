import { WATCHMAN, type WatchmanFeeler, type WatchmanLook } from "../content/watchman.ts";
import { bossDeath, BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
import { bossFlash } from "./boss-face.ts";
import {
  pair,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Motion,
  type Part,
} from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose } from "./pose.ts";
import {
  WATCHMAN_BELLY,
  WATCHMAN_BROW,
  WATCHMAN_HEAD,
  WATCHMAN_NECK,
  WATCHMAN_SHELL,
} from "./watchmanframes.ts";

// The Blind Watchman ("Der blinde Wächter"), the first mini boss of chapter 8, seen from above: a giant blind cave beetle
// (Leptodirus). A swollen back body of amber glass, a neck as slim as a bottle, a slim head with sickle jaws, and extremely
// long thin legs and feelers. He has no eyes: under two heavy brow plates lie empty pits, and his rage smolders red in them.
// His front is at -y. In the input, `watchman` holds his feelers and his front feet, and `gait` the steps of his legs. See
// `WATCHMAN` and `sim/watchman.ts`.

const AMBER = "#9a5426";
const AMBER_LIT = "#c47a3c";
const AMBER_DARK = "#5c2d17";
const KNEE = "#3f1f12";
const JAW = "#43200f";
const JAW_EDGE = "#b06a3a";
const PIT = "#140807";
const SMOLDER = "#ff4a2c";

/** The lengths of the feelers in units of the figure. */
const { parts: PIECES, long, rootX, rootY } = WATCHMAN.feelers;
const PIECE = long / WATCHMAN.size;
const FEELER_X = rootX / WATCHMAN.size;
const FEELER_Y = rootY / WATCHMAN.size;

/** One piece of a feeler with all pieces behind it: long thin beads, thinner and paler to the tip. */
function feelerPiece(side: "right" | "left", index: number): Part {
  const part = index / (PIECES - 1);
  const radius = 1.15 - 0.55 * part;
  return {
    name: `feeler-${side}-${String(index)}`,
    ...(index === 0
      ? { at: [side === "right" ? FEELER_X : -FEELER_X, -FEELER_Y, 7.8], turn: [0, 0, Math.PI] }
      : { at: [0, PIECE, 0] }),
    shape: { kind: "capsule", radius, length: PIECE - 1.6 },
    shapeAt: [0, PIECE / 2, 0],
    color: index % 2 === 0 ? AMBER_LIT : AMBER,
    shine: 0.12,
    parts: [
      {
        name: `bead-${side}-${String(index)}`,
        at: [0, PIECE, 0],
        shape: { kind: "sphere", size: [radius + 0.45, radius + 0.45, radius + 0.45] },
        color: AMBER_DARK,
        outline: false,
      },
      ...(index + 1 < PIECES ? [feelerPiece(side, index + 1)] : []),
    ],
  };
}

/** A very long thin leg: a thigh, a shin and a foot with two claws. The right one. */
function leg(
  name: string,
  at: [number, number],
  angle: number,
  bend: number,
  size: [thigh: number, shin: number],
): Part {
  const [thigh, shin] = size;
  return {
    name: `leg-${name}-right`,
    at: [at[0], at[1], 2],
    turn: [0, 0, angle],
    shape: { kind: "capsule", radius: 1.75, length: thigh },
    shapeAt: [0, thigh / 2, 0],
    color: AMBER,
    shine: 0.12,
    parts: [
      {
        name: `knee-${name}-right`,
        at: [0, thigh + 0.8, 0.8],
        shape: { kind: "sphere", size: [2.2, 2.2, 2.2] },
        color: KNEE,
        shine: 0.12,
      },
      {
        name: `shin-${name}-right`,
        at: [0, thigh + 1, 0],
        turn: [0, 0, bend],
        shape: { kind: "capsule", radius: 1.15, length: shin },
        shapeAt: [0, shin / 2, 0],
        color: AMBER_LIT,
        shine: 0.12,
        parts: [
          {
            name: `foot-${name}-right`,
            at: [0, shin + 1, 0],
            turn: [0, 0, bend * 0.6],
            shape: { kind: "capsule", radius: 0.85, length: 6 },
            shapeAt: [0, 3, 0],
            color: AMBER_DARK,
            parts: [-1, 1].map((side): Part => ({
              name: `claw-${name}-${side > 0 ? "out" : "in"}-right`,
              at: [side * 0.6, 7, 0],
              turn: [0, 0, -side * 0.55],
              shape: { kind: "cone", radius: 0.6, length: 3 },
              color: KNEE,
              outline: false,
            })),
          },
        ],
      },
    ],
  };
}

const LEGS: Part[] = [
  ...pair(leg("hind", [9, 0], -1.02, 0.42, [27, 30])),
  ...pair(leg("middle", [8, -8], -1.72, 0.4, [25, 25])),
  ...pair(leg("front", [4.5, -17], -2.28, -0.5, [20, 24])),
];

/** His head: brow plates over empty pits, and long sickle jaws. */
const HEAD: Part = {
  name: "head",
  at: [0, -31, 9],
  parts: [
    ...pair({
      name: "jaw-right",
      at: [5, -13.4, -2],
      turn: [0, 0, 3.42],
      shape: { kind: "capsule", radius: 2.2, length: 5 },
      shapeAt: [0, 2.2, 0],
      color: JAW,
      shine: 0.2,
      parts: [
        {
          name: "jaw-tip-right",
          at: [0, 5.2, 0],
          turn: [0, 0, -0.95],
          shape: { kind: "cone", radius: 2, length: 9.6 },
          shapeAt: [0, 3.4, 0],
          color: JAW_EDGE,
          shine: 0.2,
          outline: false,
        },
      ],
    }),
    {
      name: "skull",
      at: [0, -5.6, 0],
      shape: { kind: "picture", picture: "watchman-head", ...WATCHMAN_HEAD },
      outline: false,
    },
    ...pair({
      // An empty pit in the place of an eye. His rage glows in it.
      name: "pit-right",
      at: [4.1, -8.2, 1],
      turn: [0, 0, 0.42],
      shape: { kind: "sphere", size: [3, 1.9, 0.6] },
      color: PIT,
      surface: "flat",
      outline: false,
      parts: [
        {
          name: "smolder-right",
          at: [-0.2, -0.45, 0.7],
          shape: { kind: "sphere", size: [2.1, 1.15, 0.5] },
          color: SMOLDER,
          surface: "flat",
          outline: false,
          shines: true,
        },
      ],
    }),
    {
      name: "brow-right",
      at: [4.5, -4.9, 3],
      turn: [0, 0, 0.42],
      shape: { kind: "picture", picture: "watchman-brow-right", ...WATCHMAN_BROW },
      outline: false,
    },
    {
      name: "brow-left",
      at: [-4.5, -4.9, 3],
      turn: [0, 0, -0.42],
      shape: { kind: "picture", picture: "watchman-brow-left", ...WATCHMAN_BROW },
      outline: false,
    },
  ],
};

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...LEGS,
        {
          name: "belly",
          at: [0, 2, 12],
          shape: { kind: "picture", picture: "watchman-belly", ...WATCHMAN_BELLY },
          outline: false,
        },
        {
          name: "neck",
          at: [0, -21.5, 7],
          shape: { kind: "picture", picture: "watchman-neck", ...WATCHMAN_NECK },
          outline: false,
        },
        {
          name: "shell",
          at: [0, 2, 12],
          shape: { kind: "picture", picture: "watchman-shell", ...WATCHMAN_SHELL },
          outline: false,
        },
        feelerPiece("right", 0),
        feelerPiece("left", 0),
        HEAD,
      ],
    },
  ],
};

/** The bend and the turn of a feeler, on all its pieces. */
function feeler(side: "right" | "left", { root: turn, bend }: WatchmanFeeler): Pose {
  const pose: Pose = { [`feeler-${side}-0`]: { turn: [0, 0, turn] } };
  for (let index = 1; index < PIECES; index++)
    pose[`feeler-${side}-${String(index)}`] = { turn: [0, 0, bend] };
  return pose;
}

/** His feelers from the game, or a pose of the motion for the gallery. */
function feelers(input: FigureInput, open: number, bend: number): Pose {
  const look: WatchmanLook = input.watchman ?? {
    right: { root: open, bend },
    left: { root: -open, bend: -bend },
    rise: 0,
  };
  return addPoses(feeler("right", look.right), feeler("left", look.left));
}

/** The six legs step in turns, three at a time, as each beetle does. One step of all is one unit of `gait`. */
function walk(gait: number): Pose {
  const step = (name: string, phase: number, wide: number): Pose => {
    const at = (shift: number) => {
      const turn = wave(gait, 1, phase + shift);
      const lift = Math.max(wave(gait, 1, phase + shift + 0.25), 0);
      return { turn: wide * turn, lift };
    };
    const [right, left] = [at(0), at(0.5)];
    return addPoses(
      bothSides(
        `leg-${name}-right`,
        { turn: [0, 0, right.turn], grow: [1, 1 - 0.12 * right.lift, 1] },
        { turn: [0, 0, left.turn], grow: [1, 1 - 0.12 * left.lift, 1] },
      ),
      bothSides(
        `shin-${name}-right`,
        { turn: [0, 0, -0.7 * right.turn] },
        { turn: [0, 0, -0.7 * left.turn] },
      ),
    );
  };
  return addPoses(step("front", 0, 0.34), step("middle", 0.5, 0.36), step("hind", 0, 0.3));
}

/**
 * His face without eyes: `rage` is the glow in the pits (0 to 1), `brow` presses the plates down into a steep V (less than
 * 0: they rise), `jaws` opens the jaws (0 to 1).
 */
function blindFace(
  input: FigureInput,
  { rage, brow, jaws }: { rage: number; brow: number; jaws: number },
): Pose {
  const mad = input.mad ?? 0;
  const hot = Math.max(rage, input.angry === true ? 0.75 : 0, mad);
  const flicker =
    1 + 0.14 * wave(input.time, 2.3) * wave(input.time, 3.7) + 0.2 * mad * wave(input.time, 9);
  const pain = 0.5 * (input.hurt ?? 0);
  return addPoses(
    bothSides("smolder-right", {
      grow: Math.max((0.35 + 0.85 * hot) * flicker * Math.min(rage * 9, 1), 0.001),
    }),
    {
      "brow-right": {
        turn: [0, 0, 0.22 * brow - pain],
        move: [-0.4 * brow, -0.9 * brow + pain, 0],
      },
      "brow-left": { turn: [0, 0, -0.22 * brow + pain], move: [0.4 * brow, -0.9 * brow + pain, 0] },
    },
    bothSides("jaw-right", {
      turn: [0, 0, 0.75 * jaws + 0.05 * wave(input.time, 0.8)],
      move: [0.9 * jaws, 0, 0],
    }),
  );
}

/** He breathes: his glass body swells slowly. His belly is hidden. All motions lie on top of it. */
function alive(input: FigureInput): Pose {
  const breath = wave(input.time, 0.5);
  const hurt = input.hurt ?? 0;
  return addPoses(walk(input.gait ?? 0), {
    figure: { grow: WATCHMAN.size },
    shell: { grow: [1 + 0.022 * breath + 0.05 * hurt, 1 - 0.012 * breath - 0.05 * hurt, 1] },
    neck: { grow: [1 + 0.012 * breath, 1, 1] },
    head: { turn: [0, 0, 0.03 * wave(input.time, 0.7)], move: [0, 1.2 * hurt, 0] },
  });
}

/** The belly is hidden: he stands on his feet. */
const UPRIGHT: Pose = { belly: { grow: 0.001 } };

const CALM = { rage: 0.5, brow: 0.2, jaws: 0.1 };

/** He stands on his long legs and listens a little to all sides. */
function idle(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    UPRIGHT,
    blindFace(input, CALM),
    feelers(input, 0.55 + 0.1 * wave(input.time, 0.3), 0.075),
    { body: { move: [0, 0.5 * wave(input.time, 0.6), 0] } },
  );
}

/** A boulder of amber: his legs and his head lie close to his body. `tucked` is 1 for the boulder, 0 for a beetle on his feet. */
function tuck(tucked: number): Pose {
  return addPoses(
    bothSides("leg-front-right", { turn: [0, 0, 1.75 * tucked] }),
    bothSides("leg-middle-right", { turn: [0, 0, 1.05 * tucked] }),
    bothSides("leg-hind-right", { turn: [0, 0, 0.62 * tucked] }),
    bothSides("shin-front-right", { turn: [0, 0, 3.1 * tucked] }),
    bothSides("shin-middle-right", { turn: [0, 0, 2.25 * tucked] }),
    bothSides("shin-hind-right", { turn: [0, 0, 2.2 * tucked] }),
    {
      head: { move: [0, 21 * tucked, -4 * tucked] },
      neck: { move: [0, 15 * tucked, -2 * tucked] },
    },
  );
}

/** He sits as a boulder: no face, no sign of life, only a slow breath. */
function sit(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    UPRIGHT,
    blindFace(input, { rage: 0, brow: 1, jaws: 0 }),
    feelers(input, 1.15, 0.24),
    tuck(1),
  );
}

/** He hears something: legs, neck and head shoot out of the boulder one after the other, and his pits begin to glow. */
function wake(input: FigureInput): Pose {
  const t = input.motionTime;
  const out = keys(
    [
      [0, 1],
      [0.12, 1.08],
      [0.42, -0.06],
      [0.6, 0],
    ],
    t,
  );
  const open = ease((t - 0.4) / 0.4);
  return addPoses(
    alive(input),
    UPRIGHT,
    blindFace(input, {
      rage: 0.7 * open,
      brow: 0.3 - 0.9 * open * (1 - ease((t - 1.1) / 0.4)),
      jaws: 0.35 * open,
    }),
    feelers(input, 0.4, 0),
    tuck(out),
    { body: { grow: 1 + 0.05 * wave(t, 1.2) * (1 - ease(t / 0.8)) } },
  );
}

/** His cry: his jaws open wide, all six feet stand wide, his whole body shakes. */
function roar(input: FigureInput, power: number): Pose {
  const t = input.motionTime;
  const on = ease(t / 0.35);
  const shake = on * power;
  return addPoses(
    alive(input),
    UPRIGHT,
    blindFace(input, { rage: 1, brow: 1.25 * on, jaws: on * (0.9 + 0.14 * wave(t, 13)) }),
    feelers(input, 0.85 + 0.1 * wave(t, 9), -0.05),
    {
      body: {
        move: [0.5 * shake * wave(t, 23), 0.6 * shake * wave(t, 19), 0],
        grow: 1 + 0.06 * on * power,
      },
      head: { move: [0, -1.8 * on, 0], turn: [0, 0, 0.13 * on * wave(t, 3.1)] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.22 * on] }),
    bothSides("leg-hind-right", { turn: [0, 0, 0.16 * on] }),
  );
}

/** He listens: his head lies low and turns in small jerks, his jaws tick. */
function listen(input: FigureInput): Pose {
  const jerk = Math.round(wave(input.time, 1.7) * 1.4) * 0.07;
  return addPoses(
    alive(input),
    UPRIGHT,
    blindFace(input, {
      rage: 0.8,
      brow: 0.7,
      jaws: 0.16 + 0.12 * Math.max(wave(input.time, 6), 0),
    }),
    feelers(input, 0.14, -0.02),
    { head: { turn: [0, 0, jerk], move: [0, -1.4, 0] }, body: { grow: [1, 1.02, 1] } },
  );
}

/** He runs: long and low, his jaws are open. The game gives the steps; the gallery lets him run on its spot. */
function charge(input: FigureInput): Pose {
  const t = input.motionTime;
  const on = ease(t / 0.12);
  const gait = input.gait === undefined ? walk(input.time * 4) : {};
  return addPoses(
    alive(input),
    gait,
    UPRIGHT,
    blindFace(input, { rage: 1, brow: 1.2, jaws: 0.55 * on }),
    feelers(input, 0.16, -0.01),
    {
      body: { grow: [1 - 0.06 * on, 1 + 0.07 * on, 1], turn: [0, 0, 0.035 * wave(input.time, 6)] },
      head: { move: [0, -1.6 * on, 0] },
    },
  );
}

/** He brakes: his body squashes forward, all feet push. */
function brake(input: FigureInput): Pose {
  const push = 1 - ease(input.motionTime / 0.4);
  return addPoses(
    alive(input),
    UPRIGHT,
    blindFace(input, { rage: 0.8, brow: 0.8, jaws: 0.3 }),
    feelers(input, 0.5, 0.07),
    {
      body: {
        grow: [1 + 0.1 * push, 1 - 0.1 * push, 1],
        turn: [0, 0, 0.12 * push * wave(input.motionTime, 4)],
      },
    },
    bothSides("leg-front-right", { turn: [0, 0, -0.25 * push] }),
  );
}

/** He stomps: his front feet and his whole front rise to the camera, then they slam down. */
function stomp(input: FigureInput, power: number): Pose {
  const t = input.motionTime;
  const loop = (t % 0.7) / 0.7;
  const rise =
    input.watchman?.rise ?? ease(loop / 0.8) * (loop < 0.85 ? 1 : 1 - ease((loop - 0.85) / 0.15));
  const up = rise * power;
  return addPoses(
    alive(input),
    UPRIGHT,
    blindFace(input, { rage: 0.9, brow: 0.9, jaws: 0.2 + 0.5 * rise }),
    feelers(input, 0.6, -0.03),
    {
      body: { move: [0, 2.4 * up, 0], grow: [1 + 0.05 * up, 1 - 0.03 * up, 1] },
      head: { move: [0, 2.2 * up, 0], grow: 1 + 0.16 * up },
      neck: { move: [0, 1 * up, 0], grow: 1 + 0.08 * up },
    },
    bothSides("leg-front-right", { turn: [0, 0, -0.42 * up], grow: 1 + 0.16 * up }),
    bothSides("shin-front-right", { turn: [0, 0, 1.25 * up] }),
  );
}

/** He searches: his head swings low from side to side. */
function grope(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    UPRIGHT,
    blindFace(input, { rage: 0.55, brow: 0.1, jaws: 0.25 + 0.1 * wave(input.time, 2.1) }),
    feelers(input, 0.9 * wave(input.time, 0.35), 0.03),
    {
      head: {
        turn: [0, 0, 0.55 * clamp((input.watchman?.right.root ?? 0) - 0.2, -1, 1)],
        move: [0, -1, 0],
      },
      body: { turn: [0, 0, 0.05 * wave(input.time, 0.7)] },
    },
  );
}

/** Dizzy after a silent crystal: he sways, and his brows hang. */
function dizzy(input: FigureInput): Pose {
  const t = input.motionTime;
  const bump = 1 - ease(t / 0.25);
  return addPoses(
    alive(input),
    UPRIGHT,
    blindFace(input, { rage: 0.3, brow: -1, jaws: 0.45 }),
    feelers(input, 1.2, 0.12),
    {
      body: { turn: [0, 0, 0.12 * wave(t, 1.6)], grow: [1 + 0.14 * bump, 1 - 0.14 * bump, 1] },
      head: { turn: [0, 0, 0.35 * wave(t, 1.6, 0.2)], move: [0, 3 * bump, 0] },
    },
  );
}

/** He lies on his back: he turns over in a moment, shows his pale belly, and his long legs kick in the air. */
function onBack(input: FigureInput): Pose {
  const t = input.motionTime;
  const over = ease(t / 0.3);
  // The turn around his long axis: he gets slim, then his other side is on top.
  const slim = Math.max(Math.abs(1 - 2 * over), 0.12);
  const belly = over > 0.5;
  const kick = (phase: number) => ({
    turn: [0, 0, 0.3 * wave(t, 1.9, phase)] satisfies [number, number, number],
    grow: 0.86 + 0.08 * wave(t, 1.9, phase + 0.3),
  });
  const shin = (turn: number, phase: number) => ({
    turn: [0, 0, turn * over + 0.35 * wave(t, 2.6, phase)] satisfies [number, number, number],
  });
  return addPoses(
    alive(input),
    blindFace(input, { rage: 0.3, brow: -1.1, jaws: 0.5 + 0.3 * wave(t, 2.2) }),
    feelers(input, 0.5, -0.4),
    {
      belly: { grow: belly ? [slim, 1, 1] : 0.001 },
      shell: { grow: belly ? 0.001 : [slim, 1, 1] },
      body: {
        turn: [0, 0, 0.1 * wave(t, 1.1) * over],
        move: [0.8 * wave(t, 1.9) * over, 0, 0],
      },
      head: { turn: [0, 0, 0.3 * wave(t, 1.4)] },
    },
    bothSides("leg-front-right", kick(0), kick(0.4)),
    bothSides("leg-middle-right", kick(0.33), kick(0.8)),
    bothSides("leg-hind-right", kick(0.66), kick(0.15)),
    bothSides("shin-front-right", shin(1.5, 0.1), shin(1.5, 0.6)),
    bothSides("shin-middle-right", shin(1.3, 0.5), shin(1.3, 0.9)),
    bothSides("shin-hind-right", shin(1.2, 0.8), shin(1.2, 0.3)),
  );
}

const { entrance, charge: run } = WATCHMAN;

/** His motions: the length is null for a motion that repeats. */
const MOTIONS: readonly (Motion & { pose: (input: FigureInput) => Pose })[] = [
  { name: "idle", label: "Lauert", seconds: null, pose: idle },
  { name: "sit", label: "Felsblock", seconds: null, pose: sit },
  { name: "wake", label: "Erwacht", seconds: entrance.noticeSeconds, pose: wake },
  { name: "roar", label: "Schrei", seconds: WATCHMAN.roarSeconds, pose: (input) => roar(input, 1) },
  { name: "rage", label: "Wut", seconds: WATCHMAN.rageSeconds, pose: (input) => roar(input, 1.7) },
  { name: "listen", label: "Lauscht", seconds: null, pose: listen },
  { name: "charge", label: "Stürmt", seconds: null, pose: charge },
  { name: "brake", label: "Bremst", seconds: run.brakeSeconds, pose: brake },
  { name: "stomp", label: "Stampft", seconds: null, pose: (input) => stomp(input, 0.75) },
  { name: "echo", label: "Echo", seconds: null, pose: (input) => stomp(input, 1.25) },
  { name: "grope", label: "Tastet", seconds: null, pose: grope },
  { name: "dizzy", label: "Benommen", seconds: run.bumpSeconds, pose: dizzy },
  { name: "back", label: "Auf dem Rücken", seconds: run.openSeconds, pose: onBack },
];

function pose(input: FigureInput): FigurePose {
  if (input.motion === "death") return bossDeath(input, idle(input));
  const motion = MOTIONS.find(({ name }) => name === input.motion);
  return { parts: (motion?.pose ?? idle)(input), flash: bossFlash(0, input) };
}

export const watchman: Figure = {
  name: "watchman",
  label: "Der blinde Wächter",
  spec: { root },
  motions: [
    ...MOTIONS.map(({ name, label, seconds }) => ({ name, label, seconds })),
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
