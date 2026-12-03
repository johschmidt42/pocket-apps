import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The scarab, the old and wise mentor of Seven. He has no role in the game yet: only the gallery of the figures
// shows him. He stands upright on his four back legs, as an old man, and shows his face: +y is up, +z is to the
// camera. His back (the wing covers) is at -z.
// His marks: the crown of six gold teeth on his head (the shovel of a real scarab, and the sun of the god Khepri),
// a gold collar on his neck shield, a white beard, white bushy brows, heavy lids, and a worn shell with scars.
// The legs and the arms have no turn at rest: each segment points from its joint to the next joint. Thus a pose
// turns them around the axes of the body.

const SHELL = "#2b2723";
const GROOVE = "#4a433c";
const SCAR = "#6f655b";
const SEGMENT = "#1a1714";
const GOLD = "#c49a3c";
const GOLD_DARK = "#8f6c2c";
const HAIR = "#ddd7c9";
const HAIR_SHADE = "#b5ae9f";
const EYE = "#f4efe2";
const IRIS = "#b9822b";
const PUPIL = "#16130f";

/** The height of the feet under the center of the figure. */
const GROUND = -26;

/** The back body: its size, and its center above its joint. The joint is low: the body leans from there. */
const ABDOMEN: Vec3 = [11.5, 13.5, 9.5];
const ABDOMEN_CENTER: Vec3 = [0, 13, 0];

/** The neck shield. */
const SHIELD: Vec3 = [12, 7, 9.5];

/** The head: its size, and its center relative to the neck joint. */
const HEAD: Vec3 = [9.5, 8, 8.5];
const HEAD_CENTER: Vec3 = [0, 4, 1];

/** The crown on the head: its size, and its center relative to the center of the head. */
const CROWN: Vec3 = [11.5, 5, 5.2];
const CROWN_AT: Vec3 = [0, 5.2, -0.2];

/** The lids cover the top of the eyes by this turn: heavy lids give the calm look of an old man. */
const LID_REST = 0.35;

function plus(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function times(a: Vec3, factor: number): Vec3 {
  return [a[0] * factor, a[1] * factor, a[2] * factor];
}

function lengthOf(a: Vec3): number {
  return Math.hypot(a[0], a[1], a[2]);
}

/** The turn that points the +y axis of a shape in the direction `to`. */
function along(to: Vec3): Vec3 {
  const [x, y, z] = times(to, 1 / lengthOf(to));
  return [Math.atan2(z, y), 0, -Math.asin(x)];
}

/** A place on the head, given relative to the center of the head. */
function onHead(at: Vec3): Vec3 {
  return plus(HEAD_CENTER, at);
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

/**
 * A segment of a leg or an arm from its joint to the point `to`. It has no turn: its shape points to `to`.
 * The children start at `to`.
 */
function segment(name: string, at: Vec3, to: Vec3, radius: number, parts: Part[]): Part {
  return {
    name,
    at,
    shape: { kind: "capsule", radius, length: Math.max(lengthOf(to) - radius, 0.1) },
    shapeAt: times(to, 0.5),
    shapeTurn: along(to),
    color: SHELL,
    parts,
  };
}

/** A thin groove from the top to the bottom of a wing cover: a slice of the same shape, a little larger. */
function groove(name: string, size: Vec3, offset: number): Part {
  const scale = Math.sqrt(1 - (offset / size[0]) ** 2);
  return {
    name,
    at: [offset, 0, 0],
    shape: { kind: "sphere", size: [0.45, size[1] * scale + 0.15, size[2] * scale + 0.15] },
    color: GROOVE,
    outline: false,
  };
}

/** A dark line across the belly at the height `offset`: the front half of a slice of the back body. */
function bellyLine(name: string, offset: number): Part {
  const scale = Math.sqrt(1 - (offset / ABDOMEN[1]) ** 2);
  return {
    name,
    at: plus(ABDOMEN_CENTER, [0, offset, 0]),
    // A half ball lies on the side of +x. The turn puts it on the side of +z, the belly.
    shape: { kind: "half", size: [ABDOMEN[2] * scale + 0.15, 0.5, ABDOMEN[0] * scale + 0.15] },
    shapeTurn: [0, -Math.PI / 2, 0],
    color: SEGMENT,
    outline: false,
  };
}

/** A wing cover on his back, with two grooves along it. */
const COVER: Vec3 = [7, 14.5, 7.6];
const cover: Part = {
  name: "cover-right",
  at: plus(ABDOMEN_CENTER, [5.2, 0.5, -3]),
  shape: { kind: "sphere", size: COVER },
  color: SHELL,
  parts: [groove("groove-inner-right", COVER, -1.5), groove("groove-outer-right", COVER, 2.6)],
};

/** A scar on the neck shield: a short light line. The two scars cross. */
function scar(name: string, at: Vec3, turn: number): Part {
  return {
    name,
    at,
    turn: [0.35, 0, turn],
    shape: { kind: "capsule", radius: 0.38, length: 4.6 },
    color: SCAR,
    outline: false,
  };
}

/** A tooth of the crown, at the angle `angle` from the top. It points out, as a ray of the sun. */
function tooth(name: string, angle: number): Part {
  const edge: Vec3 = [CROWN[0] * Math.sin(angle), CROWN[1] * Math.cos(angle), 0];
  // The rays come from a point under the crown: thus they spread as a fan.
  const ray = Math.atan2(edge[0], edge[1] + 4);
  return {
    name,
    at: onHead(plus(CROWN_AT, edge)),
    turn: [0, 0, -ray],
    shape: { kind: "cone", radius: 1.9, length: 5.5 },
    shapeAt: [0, 2.2, 0],
    color: GOLD,
    outline: false,
  };
}

const crown: Part = {
  name: "crown",
  at: onHead(CROWN_AT),
  shape: { kind: "sphere", size: CROWN },
  color: SHELL,
  parts: [
    {
      // The gold band along the edge of the crown. The base pose makes it an oval.
      name: "crown-band",
      shape: { kind: "torus", radius: CROWN[0], tube: 0.75 },
      color: GOLD,
    },
  ],
};

/** An eye under a heavy lid. The iris moves where he looks. */
const EYE_AT: Vec3 = [4.1, 1.4, 7.2];
const eye: Part = {
  name: "eye-right",
  at: onHead(EYE_AT),
  face: [EYE_AT[0] / HEAD[0] ** 2, EYE_AT[1] / HEAD[1] ** 2, EYE_AT[2] / HEAD[2] ** 2],
  shape: { kind: "sphere", size: [2.9, 3.1, 2.2] },
  color: EYE,
  surface: "flat",
  parts: [
    {
      name: "iris-right",
      at: [0, -0.2, 1.7],
      shape: { kind: "sphere", size: [1.75, 1.8, 0.7] },
      color: IRIS,
      surface: "flat",
      outline: false,
      parts: [
        {
          name: "pupil-right",
          at: [0, 0, 0.45],
          shape: { kind: "sphere", size: [0.95, 1, 0.4] },
          color: PUPIL,
          surface: "flat",
          outline: false,
        },
        glint("eye-glint-right", [-0.6, 0.6, 0.75], 0.5),
      ],
    },
    {
      // The lid: the upper half of a ball a little larger than the eye. A turn around x closes it.
      name: "lid-right",
      turn: [LID_REST, 0, 0],
      shape: { kind: "half", size: [3.25, 3.35, 2.6] },
      shapeTurn: [0, 0, Math.PI / 2],
      color: SHELL,
    },
  ],
};

/** A white bushy brow. It hangs down at its outer end, over the lid. */
const brow: Part = {
  name: "brow-right",
  at: onHead([4.4, 5.1, 5.6]),
  shape: { kind: "sphere", size: [5, 2, 2.1] },
  shapeTurn: [0, 0, -0.32],
  color: HAIR,
  outline: false,
  parts: [
    {
      name: "brow-tuft-right",
      at: [4.2, -1.9, -0.3],
      shape: { kind: "sphere", size: [1.8, 2.7, 1.5] },
      shapeTurn: [0, 0, 0.45],
      color: HAIR,
      outline: false,
    },
  ],
};

/** A leaf of the club at the end of a feeler. The leaves open as a fan when he reads the stars. */
function clubLeaf(index: number, spread: number): Part {
  return {
    name: `club-${String(index)}-right`,
    turn: [spread, 0, 0],
    shape: { kind: "sphere", size: [1.15, 2.9, 0.55] },
    shapeAt: [0, 2.3, 0],
    color: GOLD_DARK,
  };
}

/** A short feeler at the side of the head, with a club of three leaves. */
const feeler: Part = {
  name: "feeler-right",
  at: onHead([8.4, 0.8, 3.8]),
  turn: [0.3, 0, -1.0],
  shape: { kind: "capsule", radius: 0.6, length: 3.4 },
  shapeAt: [0, 2, 0],
  color: SHELL,
  parts: [
    {
      name: "club-right",
      at: [0, 4.1, 0],
      parts: [clubLeaf(1, -0.35), clubLeaf(2, 0), clubLeaf(3, 0.35)],
    },
  ],
};

/** A feeler at the mouth: white, a drooping moustache. */
const palp: Part = {
  name: "palp-right",
  at: onHead([2.4, -3.6, 7]),
  turn: [-0.3, 0, 0.85],
  shape: { kind: "capsule", radius: 0.8, length: 4.2 },
  shapeAt: [0, -2.6, 0],
  color: HAIR,
  outline: false,
  parts: [
    {
      name: "palp-tip-right",
      at: [0, -5.2, 0],
      turn: [0, 0, -0.9],
      shape: { kind: "capsule", radius: 0.65, length: 2.4 },
      shapeAt: [0, -1.5, 0],
      color: HAIR,
      outline: false,
    },
  ],
};

/** A strand of the beard: a cone that hangs down with its tip at the bottom. */
function strand(
  name: string,
  at: Vec3,
  turn: Vec3,
  radius: number,
  length: number,
  color: string,
): Part {
  return {
    name,
    at,
    turn,
    shape: { kind: "cone", radius, length },
    shapeAt: [0, -length / 2, 0],
    shapeTurn: [Math.PI, 0, 0],
    color,
    outline: false,
  };
}

/** The white beard under his face. It hangs a little forward, over the neck shield. */
const beard: Part = {
  ...strand("beard", onHead([0, -5.5, 5.8]), [-0.38, 0, 0], 4.4, 15, HAIR),
  parts: [
    ...pair(strand("beard-side-right", [2.8, 0.3, -0.6], [0, 0, 0.3], 3.1, 11.5, HAIR_SHADE)),
    ...pair(strand("beard-outer-right", [4.2, 0.6, -1.2], [0, 0, 0.55], 2.2, 8, HAIR_SHADE)),
  ],
};

const head: Part = {
  // The joint is the neck: the head turns from there.
  name: "head",
  at: [0, 4.5, 3],
  shape: { kind: "sphere", size: HEAD },
  shapeAt: HEAD_CENTER,
  color: SHELL,
  parts: [
    crown,
    ...pair(tooth("tooth-inner-right", 0.25)),
    ...pair(tooth("tooth-middle-right", 0.8)),
    ...pair(tooth("tooth-outer-right", 1.3)),
    ...pair(eye),
    ...pair(brow),
    ...pair(feeler),
    ...pair(palp),
    beard,
  ],
};

/** A tooth on the edge of the broad front leg: a dung beetle digs with these rakes. */
function rake(name: string, at: Vec3, to: Vec3): Part {
  return {
    name,
    at,
    shape: { kind: "cone", radius: 0.8, length: 2.4 },
    shapeAt: times(to, 0.9 / lengthOf(to)),
    shapeTurn: along(to),
    color: SHELL,
    outline: false,
  };
}

/** The forearm from the elbow to the hand: in front of the belly, the hands near each other. */
const FOREARM: Vec3 = [-6.5, 1.5, 5.5];
/** The upper edge of the forearm points this way: the rakes stand on it. */
const FOREARM_EDGE: Vec3 = [0.15, 1, 0.05];

/** A front leg: free, as an arm. Its lower part is broad and flat, with rakes at its upper edge. */
const arm: Part = segment("arm-right", [9, -2.5, 4.5], [3.2, -8.5, 2.5], 1.7, [
  {
    name: "elbow-right",
    at: [3.2, -8.5, 2.5],
    shape: { kind: "sphere", size: [1.95, 1.95, 1.95] },
    color: SHELL,
  },
  {
    name: "forearm-right",
    at: [3.2, -8.5, 2.5],
    shape: { kind: "sphere", size: [2.7, lengthOf(FOREARM) / 2 + 0.6, 1.3] },
    shapeAt: times(FOREARM, 0.5),
    shapeTurn: along(FOREARM),
    color: SHELL,
    parts: [0.45, 0.65, 0.85].map((share, index) =>
      rake(
        `rake-${String(index + 1)}-right`,
        plus(times(FOREARM, share), times(FOREARM_EDGE, 1.6)),
        plus(FOREARM_EDGE, times(FOREARM, 0.06 * index)),
      ),
    ),
  },
]);

const shield: Part = {
  name: "shield",
  at: [0, 27, 1],
  shape: { kind: "sphere", size: SHIELD },
  color: SHELL,
  parts: [
    {
      // The gold collar around the edge of the shield. It dips at the front, as a chain.
      // The base pose makes it an oval.
      name: "collar",
      at: [0, -1, 0],
      turn: [Math.PI / 2 + 0.3, 0, 0],
      shape: { kind: "torus", radius: 12.1, tube: 1.1 },
      color: GOLD,
    },
    scar("scar-1", [4.2, 2.4, -8.2], 0.8),
    scar("scar-2", [4.6, 2, -8.2], -0.7),
    ...pair(arm),
    head,
  ],
};

/** A leg that stands on the ground: from the hip up and out to the knee, then down to the foot. */
function leg(name: string, hip: Vec3, knee: Vec3, foot: Vec3): Part {
  const shin: Vec3 = [foot[0] - knee[0], foot[1] - knee[1], foot[2] - knee[2]];
  const toKnee: Vec3 = [knee[0] - hip[0], knee[1] - hip[1], knee[2] - hip[2]];
  return segment(`leg-${name}-right`, hip, toKnee, 2.1, [
    {
      name: `knee-${name}-right`,
      at: toKnee,
      shape: { kind: "sphere", size: [2.3, 2.3, 2.3] },
      color: SHELL,
    },
    segment(`shin-${name}-right`, toKnee, shin, 1.7, [
      {
        name: `foot-${name}-right`,
        at: shin,
        shape: { kind: "sphere", size: [1.9, 1.3, 2.5] },
        color: SHELL,
      },
    ]),
  ]);
}

const abdomen: Part = {
  // He stoops a little forward, as an old man.
  name: "abdomen",
  at: [0, 6, -2],
  turn: [0.14, 0, 0],
  shape: { kind: "sphere", size: ABDOMEN },
  shapeAt: ABDOMEN_CENTER,
  color: SHELL,
  parts: [
    ...pair(cover),
    bellyLine("segment-1", -7.5),
    bellyLine("segment-2", -3.5),
    bellyLine("segment-3", 0.5),
    bellyLine("segment-4", 4.5),
    shield,
  ],
};

const root: Part = {
  name: "body",
  parts: [
    {
      // The feet stand on this ground. The body above it can lean.
      name: "stance",
      at: [0, GROUND, 0],
      parts: [
        abdomen,
        ...pair(leg("mid", [8.5, 12, 3], [14.5, 15, 9], [17, 1.2, 12.5])),
        ...pair(leg("hind", [8, 8, -4], [16.5, 12.5, -8.5], [21, 1.2, -12])),
      ],
    },
  ],
};

/** The parts of the base pose. The collar and the band of the crown are ovals. */
const BASE: Pose = {
  collar: { grow: [1, SHIELD[2] / 12.1, 1] },
  "crown-band": { grow: [1, CROWN[1] / CROWN[0], 1] },
};

/** How far the lids close, from 0 (at rest) to 1 (closed). A negative value opens them wide. */
function lids(amount: number): Pose {
  return bothSides("lid-right", { turn: [(1.25 - LID_REST) * amount, 0, 0] });
}

/** He blinks slowly, about each 5.3 seconds. */
function blink(time: number): number {
  const phase = (time + 1.1) % 5.3;
  return phase < 0.3 ? Math.sin((phase / 0.3) * Math.PI) : 0;
}

/** He breathes slowly, his head sways a little, and his feelers twitch now and then. */
function idle(input: FigureInput): Pose {
  const t = input.time;
  const twitch = Math.max(0, wave(t, 0.23)) ** 8;
  return addPoses(
    BASE,
    {
      abdomen: { grow: [1 + 0.012 * wave(t, 0.33), 1, 1 + 0.012 * wave(t, 0.33)] },
      shield: { turn: [0.03 * wave(t, 0.33, 0.2), 0, 0] },
      head: { turn: [0.04 * wave(t, 0.17), 0.1 * wave(t, 0.11), 0.03 * wave(t, 0.13)] },
      beard: { turn: [0, 0, 0.04 * wave(t, 0.29)] },
    },
    bothSides("iris-right", { move: [0.45 * input.look[0], 0.35 * input.look[1], 0] }),
    lids(blink(t)),
    bothSides("feeler-right", { turn: [0.25 * twitch, 0, 0] }, { turn: [0, 0, 0.2 * twitch] }),
    bothSides("arm-right", { turn: [0, 0, 0.03 * wave(t, 0.33)] }),
  );
}

/** He raises his right front leg, as an old teacher who gives a lesson, and speaks. His beard moves. */
function advise(input: FigureInput): Pose {
  const t = input.motionTime;
  const up = keys(
    [
      [0, 0],
      [0.45, 1],
      [2.5, 1],
      [3, 0],
    ],
    t,
  );
  const talk = up * wave(t, 3.1);
  const wag = up * wave(t, 1.5);
  return addPoses(
    idle(input),
    {
      "arm-right": { turn: [0, 0.2 * up, 1.9 * up] },
      "forearm-right": { turn: [0, 0, -2.6 * up + 0.2 * wag] },
      head: { turn: [0.06 * up, 0, 0.1 * up] },
      beard: { turn: [0.07 * Math.abs(talk), 0, 0] },
    },
    lids(-0.3 * up),
    bothSides("brow-right", { move: [0, 0.6 * up, 0] }),
  );
}

/** He looks up to the Milky Way, opens the clubs of his feelers, and turns once on the spot to find his way. */
function readStars(input: FigureInput): Pose {
  const t = input.motionTime;
  const look = keys(
    [
      [0, 0],
      [0.8, 1],
      [4.2, 1],
      [5, 0],
    ],
    t,
  );
  const turning = (t - 0.9) / 3.2;
  const spin = 2 * Math.PI * ease(turning);
  // Small steps while he turns: the legs of each side lift in turn.
  const stepping = turning > 0 && turning < 1 ? Math.sin(turning * Math.PI) : 0;
  const step = (phase: number) => 0.25 * stepping * Math.max(0, wave(t, 1.6, phase));
  return addPoses(
    idle(input),
    {
      stance: { turn: [0, spin, 0] },
      shield: { turn: [-0.12 * look, 0, 0] },
      head: { turn: [-0.5 * look, 0, 0] },
    },
    lids(-0.35 * look),
    bothSides("brow-right", { move: [0, 0.5 * look, 0] }),
    bothSides("club-1-right", { turn: [-0.45 * look, 0, 0] }),
    bothSides("club-3-right", { turn: [0.45 * look, 0, 0] }),
    bothSides("feeler-right", { turn: [-0.3 * look, 0, 0] }),
    bothSides("leg-mid-right", { turn: [0, 0, step(0)] }, { turn: [0, 0, step(0.5)] }),
    bothSides("leg-hind-right", { turn: [0, 0, step(0.5)] }, { turn: [0, 0, step(0)] }),
  );
}

/** He laughs: his shoulders shake, his head goes back and his eyes close to slits. */
function laugh(input: FigureInput): Pose {
  const t = input.motionTime;
  const amount = keys(
    [
      [0, 0],
      [0.2, 1],
      [1.4, 1],
      [1.8, 0],
    ],
    t,
  );
  const shake = amount * Math.abs(wave(t, 2.3));
  return addPoses(
    idle(input),
    {
      shield: { move: [0, 0.7 * shake, 0], turn: [-0.08 * amount, 0, 0] },
      head: { turn: [-0.2 * amount + 0.06 * shake, 0, 0] },
      beard: { turn: [0.1 * shake, 0, 0] },
    },
    lids(0.85 * amount),
    bothSides("arm-right", { turn: [0, 0, 0.12 * shake] }),
  );
}

function pose(input: FigureInput): FigurePose {
  switch (input.motion) {
    case "stars":
      return { parts: readStars(input), flash: 0 };
    case "advise":
      return { parts: advise(input), flash: 0 };
    case "laugh":
      return { parts: laugh(input), flash: 0 };
    default:
      return { parts: idle(input), flash: 0 };
  }
}

export const scarab: Figure = {
  name: "scarab",
  label: "Skarabäus",
  spec: { root, shine: 0.7 },
  motions: [
    { name: "idle", label: "Bereit", seconds: null },
    { name: "stars", label: "Sterne lesen", seconds: 5 },
    { name: "advise", label: "Rat geben", seconds: 3 },
    { name: "laugh", label: "Lachen", seconds: 1.8 },
  ],
  pose,
};
