import {
  mirror,
  pair,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The jumping spider, the mechanic of Seven: she sews armor with silk and binds weapons to him.
// She has no role in the game yet: only the gallery of the figures shows her.
// She stands on the ground and shows her face: +y is up, +z is to the camera (her face).
// Her three marks: welding goggles pushed up on her head, a large sewing needle, and a belt with spools of silk.

const FUR = "#26232d";
const LEG = "#2f2b38";
const WHITE = "#f3efe6";
const TAN = "#c98b4b";
const EYE = "#111017";
const TEAL = "#17a59c";
const TEAL_SHINE = "#38d9c3";
const BRASS = "#d39a2f";
const LENS = "#2f7466";
const STEEL = "#c3cbd4";
const LEATHER = "#7a4a2a";
const GLOVE = "#e9a23b";
const WOOD = "#c89a5c";
const SILK = "#f7f4ec";

/** The size of the front body (the head with the legs). Its center is the center of the figure. */
const CARAPACE: Vec3 = [14.5, 12, 15];
/** The size of the back body, and its center relative to the waist. */
const ABDOMEN: Vec3 = [13, 11.5, 16];
const ABDOMEN_AT: Vec3 = [0, 1.5, -15];

/** The goggles turn by this angle around the hinge to come down over the eyes. */
const GOGGLES_DOWN = 0.94;

/** A point on the surface of an egg shape in the direction `dir`, and the direction away from the surface there. */
function onShell(size: Vec3, dir: Vec3, center: Vec3 = [0, 0, 0]): { at: Vec3; face: Vec3 } {
  const t = 1 / Math.hypot(dir[0] / size[0], dir[1] / size[1], dir[2] / size[2]);
  const point: Vec3 = [dir[0] * t, dir[1] * t, dir[2] * t];
  return {
    at: [center[0] + point[0], center[1] + point[1], center[2] + point[2]],
    face: [point[0] / size[0] ** 2, point[1] / size[1] ** 2, point[2] / size[2] ** 2],
  };
}

function glint(name: string, at: Vec3, size: number): Part {
  return {
    name,
    at,
    shape: { kind: "sphere", size: [size, size, size * 0.45] },
    color: "#ffffff",
    surface: "flat",
    outline: false,
  };
}

/** One of the two large front eyes, with a ring of tan hair. */
const mainEye: Part = {
  name: "eye-right",
  ...onShell(CARAPACE, [0.36, 0.12, 1]),
  shape: { kind: "sphere", size: [5, 5, 2.8] },
  color: EYE,
  parts: [
    {
      name: "eye-ring-right",
      at: [0, 0, -0.4],
      shape: { kind: "torus", radius: 5.2, tube: 1.1 },
      color: TAN,
      outline: false,
    },
    glint("eye-glint-right", [-1.7, 1.8, 2.3], 1.7),
    glint("eye-glint-small-right", [1.5, -1.6, 2.3], 0.7),
  ],
};

/** A white tuft of hair over a front eye, like a brow. */
const brow: Part = {
  name: "brow-right",
  ...onShell(CARAPACE, [0.42, 0.62, 1]),
  shape: { kind: "sphere", size: [4.4, 1.5, 1.4] },
  shapeTurn: [0, 0, 0.3],
  color: WHITE,
  outline: false,
};

function smallEye(name: string, dir: Vec3, size: number): Part {
  return {
    name,
    ...onShell(CARAPACE, dir),
    shape: { kind: "sphere", size: [size, size, size * 0.55] },
    color: EYE,
    outline: false,
    parts: [glint(`${name}-glint`, [-size * 0.3, size * 0.35, size * 0.5], size * 0.35)],
  };
}

/** The mouth parts under the eyes: teal, with a metal shine. */
const chelicera: Part = {
  name: "chelicera-right",
  ...onShell(CARAPACE, [0.2, -0.55, 1]),
  shape: { kind: "sphere", size: [3.1, 4.4, 2.8] },
  color: TEAL_SHINE,
  parts: [glint("chelicera-glint-right", [-0.9, 1.6, 2.2], 0.9)],
};

/** A feeler at the mouth, with a work glove at its end. */
const palp: Part = {
  name: "palp-right",
  at: [6.4, -6.5, 12],
  turn: [2.1, 0, -0.35],
  shape: { kind: "capsule", radius: 1.3, length: 4.5 },
  shapeAt: [0, 2.6, 0],
  color: LEG,
  parts: [
    {
      name: "palp-tip-right",
      at: [0, 5.4, 0],
      turn: [-0.6, 0, 0],
      shape: { kind: "capsule", radius: 1.3, length: 2.5 },
      shapeAt: [0, 1.5, 0],
      color: LEG,
      parts: [
        {
          name: "glove-right",
          at: [0, 3.6, 0],
          shape: { kind: "sphere", size: [2.5, 2.7, 2.3] },
          color: GLOVE,
          parts: [
            {
              name: "glove-cuff-right",
              at: [0, -1.8, 0],
              turn: [Math.PI / 2, 0, 0],
              shape: { kind: "torus", radius: 2.1, tube: 0.7 },
              color: GLOVE,
            },
          ],
        },
      ],
    },
  ],
};

/** A yellow pencil, tucked under the strap of the goggles, as a carpenter keeps it behind the ear. */
const pencil: Part = {
  name: "pencil",
  at: [14.9, 4.2, 2.3],
  face: [0, -0.5, 0.87],
  shape: { kind: "cylinder", radius: 1, length: 11 },
  shapeTurn: [Math.PI / 2, 0, 0],
  color: "#f2b632",
  parts: [
    {
      name: "pencil-tip",
      at: [0, 0, 6.8],
      shape: { kind: "cone", radius: 1, length: 2.6 },
      shapeTurn: [Math.PI / 2, 0, 0],
      color: "#efd2a2",
      outline: false,
    },
    {
      name: "pencil-eraser",
      at: [0, 0, -6.4],
      shape: { kind: "cylinder", radius: 1.05, length: 1.8 },
      shapeTurn: [Math.PI / 2, 0, 0],
      color: "#ff8fb1",
    },
  ],
};

/** The cups of the goggles sit on the head. The hinge turns them down over the eyes. */
function goggleCup(name: string, at: Vec3): Part {
  const face: Vec3 = [at[0] / CARAPACE[0] ** 2, at[1] / CARAPACE[1] ** 2, at[2] / CARAPACE[2] ** 2];
  return {
    name,
    at,
    face,
    shape: { kind: "cylinder", radius: 5.3, length: 3.6 },
    shapeAt: [0, 0, 1.4],
    shapeTurn: [Math.PI / 2, 0, 0],
    color: BRASS,
    parts: [
      {
        name: `${name}-lens`,
        at: [0, 0, 3.3],
        shape: { kind: "sphere", size: [4.6, 4.6, 0.9] },
        color: LENS,
        outline: false,
        parts: [glint(`${name}-lens-glint`, [-1.6, 1.6, 0.6], 1.2)],
      },
    ],
  };
}

const goggles: Part = {
  name: "goggles",
  parts: [
    {
      // The strap goes around the head through the two cups. The base pose makes it an oval.
      name: "strap",
      turn: [0.52, 0, 0],
      shape: { kind: "torus", radius: 14.9, tube: 1.1 },
      color: LEATHER,
      outline: false,
    },
    goggleCup("goggle-right", [5.9, 11.6, 6.6]),
    goggleCup("goggle-left", [-5.9, 11.6, 6.6]),
    {
      name: "goggle-bridge",
      at: [0, 12.6, 7.4],
      turn: [0, 0, Math.PI / 2],
      shape: { kind: "capsule", radius: 0.9, length: 2.6 },
      color: BRASS,
    },
    pencil,
  ],
};

type LegShape = {
  /** The place of the hip on the front body. */
  hip: Vec3;
  /** The turn around the axis up: a negative value points the leg forward. */
  yaw: number;
  /** The angle of the upper leg from the axis up, out to the side. */
  lift: number;
  /** The bend of the knee. A larger value points the lower leg down. */
  knee: number;
  upper: number;
  lower: number;
  radius: number;
  /** True: a rolled-up teal sleeve on the upper leg. */
  sleeve?: boolean;
  /** More parts at the end of the leg, for example a tool. */
  holds?: Part[];
};

/** A leg of two parts. The values are for the right side. */
function leg(name: string, shape: LegShape): Part {
  const { radius } = shape;
  const sleeve: Part[] = shape.sleeve
    ? [
        {
          name: `sleeve-${name}-right`,
          // The sleeve starts a little away from the body, so that it does not sink into it.
          shape: { kind: "cylinder", radius: radius + 0.7, length: 5 },
          shapeAt: [0, 5.5, 0],
          color: TEAL,
          parts: [
            {
              name: `cuff-${name}-right`,
              at: [0, 8.2, 0],
              turn: [Math.PI / 2, 0, 0],
              shape: { kind: "torus", radius: radius + 0.9, tube: 1 },
              color: TEAL,
            },
          ],
        },
      ]
    : [];
  return {
    name: `leg-${name}-right`,
    at: shape.hip,
    turn: [0, shape.yaw, -shape.lift],
    shape: { kind: "capsule", radius, length: shape.upper },
    shapeAt: [0, shape.upper / 2, 0],
    color: LEG,
    parts: [
      ...sleeve,
      {
        name: `knee-${name}-right`,
        at: [0, shape.upper, 0],
        shape: { kind: "sphere", size: [radius * 1.15, radius * 1.15, radius * 1.15] },
        color: LEG,
      },
      {
        name: `shin-${name}-right`,
        at: [0, shape.upper, 0],
        turn: [0, 0, -shape.knee],
        shape: { kind: "capsule", radius: radius * 0.85, length: shape.lower },
        shapeAt: [0, shape.lower / 2, 0],
        color: LEG,
        parts: [
          {
            name: `foot-${name}-right`,
            at: [0, shape.lower, 0],
            shape: { kind: "sphere", size: [radius * 1.05, radius * 1.3, radius * 1.05] },
            color: FUR,
            parts: shape.holds ?? [],
          },
        ],
      },
    ],
  };
}

/** The sewing needle, her main tool. It is about as long as her front body and her back body. */
/** The silk thread through the eye of the needle: a chain of short pieces that hangs in a curve. */
const THREAD_PIECES = 7;
const THREAD_PIECE = 2.8;

function threadPiece(index: number): Part {
  return {
    name: `needle-thread-${String(index)}`,
    at: index === 0 ? [0, 0, 0] : [0, THREAD_PIECE, 0],
    turn: index === 0 ? [Math.PI - 0.9, 0, 0] : [0.22, 0, 0.05],
    shape: { kind: "capsule", radius: 0.38, length: THREAD_PIECE },
    shapeAt: [0, THREAD_PIECE / 2, 0],
    color: SILK,
    outline: false,
    parts: index + 1 < THREAD_PIECES ? [threadPiece(index + 1)] : [],
  };
}

/** The sewing needle, her main tool. It is about as long as her front body and her back body. */
const needle: Part = {
  name: "needle",
  // Nearly upright, a little to the front and to the side, like a staff.
  turn: [0.2, 0, 0.3],
  shape: { kind: "cylinder", radius: 1, length: 28 },
  shapeAt: [0, 5, 0],
  color: STEEL,
  parts: [
    {
      name: "needle-point",
      at: [0, 19, 0],
      shape: { kind: "cone", radius: 1, length: 4.5 },
      shapeAt: [0, 2.25, 0],
      color: STEEL,
      outline: false,
    },
    {
      // The long eye of the needle. The base pose makes the ring an oval.
      name: "needle-eye",
      at: [0, -8.2, 0],
      turn: [0, Math.PI / 2, 0],
      shape: { kind: "torus", radius: 1.5, tube: 0.6 },
      color: STEEL,
    },
    {
      // The thread goes through the eye. It is not a child of the eye, so that the oval does not stretch it.
      name: "needle-threads",
      at: [0, -8.2, 0],
      turn: [0, Math.PI / 2, 0],
      parts: [
        threadPiece(0),
        {
          // The short end of the thread on the other side of the eye.
          name: "needle-thread-end",
          turn: [-0.5, 0, 0],
          shape: { kind: "capsule", radius: 0.38, length: 3.5 },
          shapeAt: [0, -1.75, 0],
          color: SILK,
          outline: false,
        },
      ],
    },
  ],
};

function frontLeg(side: "right" | "left"): Part {
  const right = leg("front", {
    hip: [8.5, -7, 7.5],
    yaw: side === "right" ? -0.9 : -1,
    lift: 1.05,
    // The right lower leg points up and holds the needle. The left one is ready to wave.
    knee: side === "right" ? -0.55 : 0.35,
    upper: 11,
    lower: 12,
    radius: 2.2,
    sleeve: true,
    ...(side === "right" ? { holds: [needle] } : {}),
  });
  // The left leg is the mirror picture of a leg without the needle.
  return side === "right" ? right : mirror(right);
}

/** A spool of silk on the belt. Each color is another kind of silk. */
function spool(name: string, at: Vec3, color: string): Part {
  const flange = (end: string, y: number): Part => ({
    name: `${name}-${end}`,
    at: [0, y, 0],
    shape: { kind: "cylinder", radius: 3.3, length: 0.7 },
    color: WOOD,
  });
  return {
    name,
    at,
    // The axis of the spool points forward, as the belt does.
    turn: [Math.PI / 2, 0, 0],
    shape: { kind: "cylinder", radius: 3, length: 4.2 },
    color,
    parts: [flange("front", 2.5), flange("back", -2.5)],
  };
}

function spoolAt(angle: number): Vec3 {
  const radius = 13.2;
  return [radius * Math.cos(angle), ABDOMEN_AT[1] + radius * Math.sin(angle), ABDOMEN_AT[2] + 9];
}

function whiteSpot(name: string, dir: Vec3, size: [number, number]): Part {
  return {
    name,
    ...onShell(ABDOMEN, dir, ABDOMEN_AT),
    shape: { kind: "sphere", size: [size[0], size[1], 0.9] },
    color: WHITE,
    outline: false,
  };
}

const BELT_AT: Vec3 = [ABDOMEN_AT[0], ABDOMEN_AT[1], ABDOMEN_AT[2] + 9];

const abdomen: Part = {
  // The back body turns at the waist.
  name: "abdomen",
  at: [0, 1, -12],
  shape: { kind: "sphere", size: ABDOMEN },
  shapeAt: ABDOMEN_AT,
  color: FUR,
  parts: [
    whiteSpot("spot-top", [0, 1, -0.75], [3.6, 4.2]),
    whiteSpot("spot-back", [0, 0.55, -1], [2.6, 2.6]),
    ...pair(whiteSpot("spot-side-right", [0.7, 0.85, -0.45], [2.4, 2.8])),
    ...pair(whiteSpot("spot-low-right", [0.75, 0.2, -0.8], [1.9, 1.9])),
    {
      name: "belt",
      at: BELT_AT,
      shape: { kind: "torus", radius: 10.4, tube: 1.7 },
      color: TEAL,
      parts: [
        {
          name: "buckle",
          at: [0, 11.4, 0.4],
          shape: { kind: "sphere", size: [2.8, 1.1, 2.4] },
          color: BRASS,
          parts: [
            {
              name: "carabiner",
              at: [0, 2, 0],
              turn: [0, Math.PI / 2, 0],
              shape: { kind: "torus", radius: 1.9, tube: 0.55 },
              color: STEEL,
              parts: [
                {
                  // The safety thread. A jumping spider ties it before each jump.
                  // It is short: the gallery fits the whole figure, with the thread, into its picture.
                  name: "thread",
                  at: [0, 1.6, 0],
                  turn: [0, 0, 0.55],
                  shape: { kind: "cylinder", radius: 0.32, length: 30 },
                  shapeAt: [0, 15, 0],
                  color: SILK,
                  surface: "flat",
                  outline: false,
                },
              ],
            },
          ],
        },
      ],
    },
    spool("spool-white", spoolAt(0.2), SILK),
    spool("spool-yellow", spoolAt(-0.55), "#f2c230"),
    spool("spool-pink", spoolAt(Math.PI - 0.2), "#ff7fa8"),
    spool("spool-blue", spoolAt(Math.PI + 0.55), "#7fd0ff"),
  ],
};

const root: Part = {
  name: "body",
  parts: [
    abdomen,
    {
      name: "waist",
      at: [0, 0, -12.5],
      shape: { kind: "sphere", size: [4.5, 4.5, 3.5] },
      color: FUR,
    },
    frontLeg("right"),
    frontLeg("left"),
    ...pair(
      leg("mid", {
        hip: [10.5, -7, 3],
        yaw: -0.35,
        lift: 1.1,
        knee: 1.7,
        upper: 12,
        lower: 18,
        radius: 1.8,
        sleeve: true,
      }),
    ),
    ...pair(
      leg("back", {
        hip: [10.8, -7, -2],
        yaw: 0.3,
        lift: 1.1,
        knee: 1.7,
        upper: 12,
        lower: 18,
        radius: 1.7,
      }),
    ),
    ...pair(
      leg("rear", {
        hip: [9.5, -7, -6.5],
        yaw: 0.85,
        lift: 1.05,
        knee: 1.8,
        upper: 13,
        lower: 19,
        radius: 1.7,
      }),
    ),
    {
      name: "carapace",
      shape: { kind: "sphere", size: CARAPACE },
      color: FUR,
      parts: [
        ...pair(mainEye),
        ...pair(brow),
        ...pair(smallEye("eye-side-right", [0.85, 0.2, 0.7], 2.1)),
        ...pair(smallEye("eye-top-right", [0.7, 0.75, -0.25], 1.6)),
        ...pair(chelicera),
        ...pair(palp),
        goggles,
      ],
    },
  ],
};

/** The parts of the base pose. The strap is an oval, so that it lies on the head. */
const BASE: Pose = { strap: { grow: [1, 0.86, 1] }, "needle-eye": { grow: [1, 2, 1] } };

/** Her head turns this far to the side when she looks to the side (`look`), in radians. */
export const HEAD_TURN = 0.6;

/** She breathes and moves her feelers a little. Her head turns where she looks (`look`: [to the side, up]). */
function idle(input: FigureInput): Pose {
  const t = input.time;
  const [side, up] = input.look;
  return addPoses(
    BASE,
    {
      body: { move: [0, 0.5 * wave(t, 0.7), 0] },
      abdomen: { grow: 1 + 0.025 * wave(t, 0.7, 0.2), turn: [0.04 * wave(t, 0.7), 0, 0] },
      carapace: { turn: [-0.3 * up, HEAD_TURN * side + 0.05 * wave(t, 0.23), 0] },
    },
    bothSides(
      "palp-right",
      { turn: [0.18 * wave(t, 1.4), 0, 0] },
      { turn: [0.18 * wave(t, 1.4, 0.5), 0, 0] },
    ),
    bothSides(
      "leg-front-right",
      { turn: [0, 0, 0.05 * wave(t, 0.5)] },
      { turn: [0, 0, 0.1 * wave(t, 0.9)] },
    ),
  );
}

/** She waves with her left front leg: her greeting and her cheer. */
function waveHello(input: FigureInput): Pose {
  const t = input.motionTime;
  const up = keys(
    [
      [0, 0],
      [0.3, 1],
      [1.5, 1],
      [1.8, 0],
    ],
    t,
  );
  const swing = up * Math.sin(t * 2 * Math.PI * 2.2);
  const hop = Math.max(0, Math.sin(t * 2 * Math.PI * 1.1)) * up;
  return addPoses(
    idle(input),
    { body: { move: [0, 2.5 * hop, 0] } },
    bothSides("leg-front-right", {}, { turn: [0, 0.5 * up + 0.25 * swing, 0.7 * up] }),
    bothSides("shin-front-right", {}, { turn: [0, 0, 0.5 * up + 0.7 * swing] }),
    bothSides("eye-right", { grow: 1 + 0.08 * up }),
    bothSides("brow-right", { move: [0, 1.2 * up, 0] }),
  );
}

/** She pulls the goggles down and sews with the needle. Then she pushes the goggles up again. */
function work(input: FigureInput): Pose {
  const t = input.motionTime;
  const down = keys(
    [
      [0, 0],
      [0.3, 1],
      [2.1, 1],
      [2.4, 0],
    ],
    t,
  );
  // Three stabs with the needle, forward and down.
  const stab = t > 0.4 && t < 2.0 ? Math.max(0, Math.sin(((t - 0.4) / 1.6) * 3 * 2 * Math.PI)) : 0;
  const lean = ease(Math.min(t / 0.3, 1)) * ease(Math.min((2.4 - t) / 0.3, 1));
  return addPoses(
    idle(input),
    {
      goggles: { turn: [GOGGLES_DOWN * down, 0, 0] },
      body: { turn: [0.12 * lean, 0, 0], move: [0, -1.2 * lean, 0] },
      "leg-front-right": { turn: [0.12 * stab + 0.15 * lean, 0, 0] },
      // The needle slides along its own axis: a stitch.
      needle: { move: [-0.3 * 4 * stab, 0.94 * 4 * stab, 0.19 * 4 * stab] },
    },
    bothSides("palp-right", { turn: [-0.3 * lean, 0, 0] }),
  );
}

/** A jump: she crouches, jumps high on her safety thread, and lands soft. */
function jump(input: FigureInput): Pose {
  const t = input.motionTime;
  const height = keys(
    [
      [0, 0],
      [0.25, -3],
      [0.35, 0],
      [0.7, 26],
      [1.05, 0],
      [1.15, -2.5],
      [1.4, 0],
    ],
    t,
  );
  const squash = keys(
    [
      [0, 0],
      [0.25, 1],
      [0.35, -0.6],
      [0.55, 0],
      [1.05, 0],
      [1.15, 0.8],
      [1.4, 0],
    ],
    t,
  );
  const tuck = keys(
    [
      [0.3, 0],
      [0.5, 1],
      [0.9, 1],
      [1.05, 0],
    ],
    t,
  );
  const grow: Vec3 = [1 + 0.08 * squash, 1 - 0.1 * squash, 1 + 0.08 * squash];
  return addPoses(
    idle(input),
    {
      body: { move: [0, height, 0], grow },
      abdomen: { turn: [-0.25 * tuck, 0, 0] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.3 * tuck] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.35 * tuck] }),
    bothSides("leg-back-right", { turn: [0, 0, 0.35 * tuck] }),
    bothSides("leg-rear-right", { turn: [0, -0.3 * tuck, 0.3 * tuck] }),
    bothSides("shin-mid-right", { turn: [0, 0, 0.4 * tuck] }),
    bothSides("shin-back-right", { turn: [0, 0, 0.4 * tuck] }),
    bothSides("shin-rear-right", { turn: [0, 0, 0.4 * tuck] }),
    bothSides("eye-right", { grow: 1 + 0.1 * tuck }),
  );
}

function pose(input: FigureInput): FigurePose {
  switch (input.motion) {
    case "wave":
      return { parts: waveHello(input), flash: 0 };
    case "work":
      return { parts: work(input), flash: 0 };
    case "jump":
      return { parts: jump(input), flash: 0 };
    default:
      return { parts: idle(input), flash: 0 };
  }
}

export const spider: Figure = {
  name: "spider",
  label: "Springspinne",
  spec: { root, shine: 0.12 },
  motions: [
    { name: "idle", label: "Bereit", seconds: null },
    { name: "wave", label: "Winken", seconds: 1.8 },
    { name: "work", label: "Nähen", seconds: 2.4 },
    { name: "jump", label: "Springen", seconds: 1.4 },
  ],
  pose,
};
