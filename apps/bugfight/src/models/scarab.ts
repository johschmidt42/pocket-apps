import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";
import { teardropTip } from "./teardrop.ts";

// The scarab, the old and wise mentor of Seven. He brings the gifts of the campaign (`ui/gift-screen.tsx`). The user drew
// him on a design sheet (2026-12-23): front, side and back. He stands upright on two short legs, as a portly old man, and
// shows his face: +y is up, +z is to the camera. His back (the wing covers) is at -z.
// His marks: half-shut amber eyes under white brows, a full white beard down to his belly, a crown of six gold teeth
// around the back of his head, a gold band at his neck, two feelers with gold fans, and a scar on one wing cover.
// The legs and the arms have no turn at rest: each segment points from its joint to the next joint. Thus a pose
// turns them around the axes of the body.

const SHELL = "#3d403b";
const COVER_COLOR = "#393c37";
const BELLY = "#4b4d47";
const LIMB = "#41443f";
/** The violet light on the lower edges. */
const DUSK = "#37313c";
const GROOVE = "#1d1c1d";
const GROOVE_LIGHT = "#5a5e58";
const GLOSS = "#6d716c";
const SCAR = "#b98672";
const GOLD = "#dba738";
const GOLD_DARK = "#9c6b26";
const GOLD_LINE = "#5d3a14";
const HAIR = "#f6f2f4";
const HAIR_SHADE = "#a595b3";
const EYE = "#f7efdc";
const IRIS = "#c5852c";
const IRIS_EDGE = "#6b3d12";
const PUPIL = "#17110d";

/** The height of the feet under the center of the figure. */
const GROUND = -36;

/** The belly: its size, and its center above its joint. The joint is low: the body leans from there. */
const BODY: Vec3 = [19.5, 18, 17];
const BODY_JOINT: Vec3 = [0, 12, 0];
const BODY_CENTER: Vec3 = [0, 16.7, 0];

/** The head: its size, and its center relative to the neck joint. */
const HEAD: Vec3 = [15.8, 14, 14];
const NECK: Vec3 = [0, 31, 4.5];
const HEAD_CENTER: Vec3 = [0, 10.7, 2];

/** A wing cover is a ball of this radius with a point at the bottom. The base pose stretches it to `COVER`. */
const COVER_BALL = 20;
const COVER: Vec3 = [18, 22.5, 11.5];

/** The beard is a drop of this radius with its point at the bottom. The base pose makes it flat. */
const BEARD_BALL = 10;
const BEARD_FLAT: Vec3 = [1, 1, 0.55];

/** The height of a lid over the middle of the eye. At rest it covers the top half of the eye: he looks tired and stern. */
const LID_HEIGHT = 4.9;
/** The lower edge of a lid goes down by this length until the eye is closed. */
const LID_WAY = 4;

function plus(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function minus(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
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

/** The place on the front of an egg shape at `x` and `y`, and the direction away from the surface there. */
function onFront(size: Vec3, x: number, y: number): { at: Vec3; face: Vec3 } {
  const z = size[2] * Math.sqrt(1 - (x / size[0]) ** 2 - (y / size[1]) ** 2);
  return { at: [x, y, z], face: [x / size[0] ** 2, y / size[1] ** 2, z / size[2] ** 2] };
}

/**
 * A violet edge at the bottom right of a round part: a smaller copy of its shape, moved out of it on this side. The
 * light comes from the top left.
 */
function dusk(name: string, size: Vec3, center: Vec3 = [0, 0, 0]): Part {
  return {
    name,
    at: plus(center, [size[0] * 0.05, size[1] * -0.11, 0]),
    shape: { kind: "sphere", size: times(size, 0.93) },
    color: DUSK,
    outline: false,
  };
}

/** A segment of a leg or an arm from its joint to the point `to`. The children start at the joint too. */
function segment(name: string, at: Vec3, to: Vec3, radius: number, parts: Part[] = []): Part {
  return {
    name,
    at,
    shape: { kind: "capsule", radius, length: lengthOf(to) },
    shapeAt: times(to, 0.5),
    shapeTurn: along(to),
    color: LIMB,
    parts,
  };
}

// --- The wing covers ---------------------------------------------------------------------------------------------------

/** A groove from the top to the bottom of a wing cover, `angle` around it. 0 is the back. */
function groove(name: string, angle: number, color: string): Part {
  return {
    name,
    turn: [0, angle, 0],
    shape: { kind: "half", size: [COVER_BALL + 0.12, COVER_BALL + 0.12, 0.42] },
    shapeTurn: [0, Math.PI / 2, 0],
    color,
    outline: false,
  };
}

/** An arm of the scar: jagged pieces on the surface of the wing cover, thinner to its end. */
function scarArm(name: string, turn: number, reach: number): Part {
  const piece = (index: number, from: number, to: number, radius: number, slant: number): Part => ({
    name: `${name}-${String(index)}`,
    turn: [(-(from + to) / 2) * reach, 0, 0],
    shape: { kind: "cone", radius, length: (to - from) * reach * COVER_BALL },
    shapeAt: [0, 0, COVER_BALL + 0.35],
    shapeTurn: [0, 0, slant],
    color: SCAR,
    surface: "flat",
  });
  return {
    name,
    turn: [0, 0, turn],
    parts: [piece(1, -0.15, 0.7, 1.15, 0.07), piece(2, 0.26, 1, 0.95, -0.12)],
  };
}

const SCAR_ARMS: [number, number][] = [
  [-0.2, 0.72],
  [1.45, 0.66],
  [2.9, 0.76],
  [-1.6, 0.74],
];

/** The X-shaped scar: only on one wing cover. */
const scar: Part = {
  name: "scar",
  face: [0.28, 0.16, -1],
  parts: SCAR_ARMS.map(([turn, reach], index) => scarArm(`scar-${String(index + 1)}`, turn, reach)),
};

const coverTip = teardropTip(COVER_BALL, 1.1);
const cover: Part = {
  name: "cover-right",
  at: plus(BODY_CENTER, [8.2, 0.6, -11.5]),
  turn: [0.2, 0.1, 0.05],
  shape: { kind: "sphere", size: [COVER_BALL, COVER_BALL, COVER_BALL] },
  color: COVER_COLOR,
  parts: [
    {
      name: "cover-tip-right",
      shape: { kind: "cone", radius: coverTip.radius, length: coverTip.length },
      shapeAt: [0, -coverTip.middle, 0],
      shapeTurn: [Math.PI, 0, 0],
      color: COVER_COLOR,
    },
    {
      // The dark edge between the back of the wing cover and its lower side.
      name: "cover-edge-right",
      at: [0, 0, 1],
      shape: { kind: "torus", radius: COVER_BALL, tube: 0.42 },
      color: GROOVE,
      outline: false,
    },
    dusk("cover-dusk-right", [COVER_BALL, COVER_BALL, COVER_BALL]),
    ...[-0.75, -0.3, 0.15, 0.6, 1.05, 1.5, 2.1].map((angle, index) =>
      groove(`groove-${String(index + 1)}-right`, -angle, index % 3 === 1 ? GROOVE_LIGHT : GROOVE),
    ),
  ],
};

// --- The face ----------------------------------------------------------------------------------------------------------

const EYE_SIZE: Vec3 = [4.2, 3.9, 1.5];
const eyeOn = onFront(HEAD, 6.4, -1);
const eye: Part = {
  name: "eye-right",
  at: onHead(eyeOn.at),
  // He looks ahead: the eyes turn only a part of the way with the round head.
  turn: [0.08, 0.3, 0],
  shape: { kind: "sphere", size: EYE_SIZE },
  color: EYE,
  surface: "flat",
  parts: [
    {
      name: "iris-right",
      at: [-0.6, -1.1, 0.95],
      shape: { kind: "sphere", size: [2.4, 2.4, 0.6] },
      color: IRIS_EDGE,
      surface: "flat",
      outline: false,
      parts: [
        {
          name: "iris-light-right",
          at: [0, 0, 0.12],
          shape: { kind: "sphere", size: [1.95, 1.95, 0.6] },
          color: IRIS,
          surface: "flat",
          outline: false,
        },
        {
          name: "pupil-right",
          at: [0, 0, 0.3],
          shape: { kind: "sphere", size: [1.2, 1.25, 0.55] },
          color: PUPIL,
          surface: "flat",
          outline: false,
        },
        {
          name: "eye-glint-right",
          at: [-0.7, 0.35, 0.8],
          shape: { kind: "sphere", size: [0.45, 0.45, 0.15] },
          color: "#ffffff",
          surface: "flat",
          outline: false,
        },
      ],
    },
    {
      // The lid: the upper half of a ball a little larger than the eye. `lids()` moves its lower edge.
      name: "lid-right",
      at: [0, 0.5, 0],
      shape: { kind: "half", size: [LID_HEIGHT, 5.1, 2.3] },
      shapeTurn: [0, 0, Math.PI / 2],
      color: SHELL,
      outline: false,
      parts: [
        {
          // The dark edge of the lid.
          name: "lash-right",
          at: [0, -0.4, 0.05],
          shape: { kind: "half", size: [2.4, 4.5, 2.35] },
          shapeTurn: [0, 0, Math.PI / 2],
          color: PUPIL,
          surface: "flat",
          outline: false,
        },
      ],
    },
  ],
};

/** The tired bag under an eye. */
const bag: Part = {
  name: "bag-right",
  at: onHead(plus(eyeOn.at, [0.2, -1, -0.5])),
  turn: [0.08, 0.3, 0],
  shape: { kind: "sphere", size: [4.4, 4, 1.5] },
  color: "#343633",
  outline: false,
};

/** A lock of hair: a cone from its joint to the point `to`. */
function lock(name: string, at: Vec3, to: Vec3, radius: number, color = HAIR): Part {
  return {
    name,
    at,
    shape: { kind: "cone", radius, length: lengthOf(to) },
    shapeAt: times(to, 0.5),
    shapeTurn: along(to),
    color,
  };
}

/** A thick white brow: blunt at the nose, with a tuft at its outer end. */
const brow: Part = {
  name: "brow-right",
  at: onHead(plus(onFront(HEAD, 6.2, 4).at, [0, 0, 0.4])),
  turn: [0, 0.35, 0.04],
  shape: { kind: "sphere", size: [3.9, 1.6, 1.4] },
  color: HAIR,
  parts: [
    {
      name: "brow-inner-right",
      at: [-1.9, -0.15, 0.1],
      shape: { kind: "sphere", size: [2, 1.65, 1.4] },
      color: HAIR,
    },
    lock("brow-tuft-right", [1.4, 0, 0], [4.4, -0.6, -1], 1.25),
    lock("brow-tuft-top-right", [0.8, 0.5, 0], [3.4, 0.9, -0.6], 0.9),
  ],
};

/** The moustache: a thick lobe from the nose to the side, and its end that hangs down. */
const moustache: Part = {
  name: "moustache-right",
  at: onHead([0.4, -6, 14.4]),
  parts: [
    {
      // The shade under it.
      name: "moustache-shade-right",
      shape: { kind: "sphere", size: [5.5, 2.5, 2.8] },
      shapeAt: [3.8, -2.8, -0.3],
      shapeTurn: [0, 0.3, -0.5],
      color: HAIR_SHADE,
      outline: false,
    },
    {
      name: "moustache-lobe-right",
      shape: { kind: "sphere", size: [5.8, 2.7, 3] },
      shapeAt: [3.9, -1.9, 0],
      shapeTurn: [0, 0.3, -0.5],
      color: HAIR,
    },
    lock("moustache-end-right", [6.2, -2.8, -1], [3.4, -7.5, -1.5], 2.5),
  ],
};

const beardTip = teardropTip(BEARD_BALL, 1.9);
const beard: Part = {
  name: "beard",
  at: onHead([0, -7, 11]),
  shape: { kind: "sphere", size: [BEARD_BALL, BEARD_BALL, BEARD_BALL] },
  shapeAt: [0, -5.5, 0],
  color: HAIR,
  parts: [
    {
      name: "beard-tip",
      shape: { kind: "cone", radius: beardTip.radius, length: beardTip.length },
      shapeAt: [0, -5.5 - beardTip.middle, 0],
      shapeTurn: [Math.PI, 0, 0],
      color: HAIR,
    },
    ...pair(lock("beard-cheek-right", [6.6, -3, 0], [5.2, -8.5, 0], 3.8)),
    ...pair(lock("beard-side-right", [4.8, -7, 0.5], [2.3, -10.5, 0], 4.6)),
    ...pair(lock("beard-low-right", [2.6, -11, 0.5], [1, -10.5, 0], 3.8)),
  ],
};

// --- The feelers and the crown -------------------------------------------------------------------------------------------

/** A feeler with a gold fan: the club of a scarab. */
const FAN = [-0.6, -0.2, 0.2, 0.6];
const feeler: Part = {
  name: "feeler-right",
  at: onHead([5.2, 11.4, 2.5]),
  turn: [0.05, 0, -0.1],
  shape: { kind: "capsule", radius: 0.95, length: 6.5 },
  shapeAt: [0, 2.6, 0],
  color: LIMB,
  parts: [
    {
      name: "feeler-tip-right",
      at: [0, 5.9, 0],
      turn: [0, 0, -0.35],
      shape: { kind: "capsule", radius: 0.9, length: 3.4 },
      shapeAt: [0, 1.7, 0],
      color: LIMB,
      parts: [
        {
          name: "club-right",
          at: [0, 3.6, 0],
          parts: [
            ...FAN.map((angle, index): Part => ({
              name: `club-${String(index + 1)}-right`,
              turn: [0, 0, -angle],
              shape: { kind: "sphere", size: [1.7, 3.4, 1.1] },
              shapeAt: [0, 3, 0],
              color: GOLD,
            })),
            ...[-0.4, 0, 0.4].map((angle, index): Part => ({
              name: `club-line-${String(index + 1)}-right`,
              turn: [0, 0, -angle],
              shape: { kind: "sphere", size: [0.18, 2.7, 1.2] },
              shapeAt: [0, 3.1, 0],
              color: GOLD_LINE,
              outline: false,
            })),
          ],
        },
      ],
    },
  ],
};

/** The places of the crown teeth around the back of the head, from the top to the side, and where each one points. */
const TEETH: { name: string; from: Vec3; to: Vec3 }[] = [
  { name: "inner", from: [0.46, 0.7, -0.5], to: [0.42, 0.88, -0.2] },
  { name: "middle", from: [0.75, 0.42, -0.46], to: [0.72, 0.66, -0.2] },
  { name: "outer", from: [0.89, 0.02, -0.38], to: [0.86, 0.42, -0.2] },
];

/** A gold tooth of the crown: a flat slab with round ends, darker on its inner side. It stands behind the head. */
function tooth({ name, from, to }: (typeof TEETH)[number]): Part {
  return {
    name: `tooth-${name}-right`,
    at: onHead([from[0] * HEAD[0], from[1] * HEAD[1], from[2] * HEAD[2]]),
    turn: along(to),
    parts: [
      {
        // The base pose makes it flat.
        name: `tooth-gold-${name}-right`,
        turn: [0, -0.3, 0],
        shape: { kind: "capsule", radius: 2.4, length: 3.2 },
        shapeAt: [0, 2.6, 0],
        color: GOLD,
        parts: [
          {
            name: `tooth-front-${name}-right`,
            at: [0, 0, 1],
            shape: { kind: "capsule", radius: 1.8, length: 3.2 },
            shapeAt: [0, 2.4, 0],
            color: GOLD_DARK,
            outline: false,
          },
        ],
      },
    ],
  };
}

const BAND_TILT = 0.42;
const BAND_RADIUS = 12.9;

const head: Part = {
  // The joint is the neck: the head turns from there.
  name: "head",
  at: NECK,
  shape: { kind: "sphere", size: HEAD },
  shapeAt: HEAD_CENTER,
  color: SHELL,
  parts: [
    {
      // The gold band at his neck: around the head, low at the front and high at the back.
      name: "collar",
      at: onHead([0, -8.5 * Math.cos(BAND_TILT), -8.5 * Math.sin(BAND_TILT)]),
      turn: [Math.PI / 2 + BAND_TILT, 0, 0],
      shape: { kind: "torus", radius: BAND_RADIUS, tube: 0.95 },
      color: GOLD,
    },
    dusk("head-dusk", HEAD, HEAD_CENTER),
    {
      name: "crown",
      parts: TEETH.flatMap((each) => pair(tooth(each))),
    },
    {
      name: "head-gloss",
      at: onHead(times(onFront(HEAD, -4.8, 9).at, 0.985)),
      face: onFront(HEAD, -4.8, 9).face,
      shape: { kind: "sphere", size: [3.6, 2.1, 0.5] },
      color: GLOSS,
      surface: "flat",
      outline: false,
    },
    {
      name: "head-gloss-small",
      at: onHead(times(onFront(HEAD, 0.6, 9.3).at, 0.985)),
      face: onFront(HEAD, 0.6, 9.3).face,
      shape: { kind: "sphere", size: [0.8, 0.7, 0.4] },
      color: GLOSS,
      surface: "flat",
      outline: false,
    },
    ...pair(bag),
    ...pair(eye),
    ...pair(brow),
    {
      name: "frown",
      at: onHead(onFront(HEAD, 0.4, 2.8).at),
      shape: { kind: "sphere", size: [0.3, 1.5, 0.4] },
      shapeTurn: [0, 0, 0.15],
      color: GROOVE,
      outline: false,
    },
    {
      name: "nose",
      at: onHead([0, -4.6, 13.6]),
      shape: { kind: "sphere", size: [2.7, 2.6, 3.3] },
      color: SHELL,
    },
    ...pair(feeler),
    beard,
    ...pair(moustache),
  ],
};

// --- The body, the arms and the legs --------------------------------------------------------------------------------------

/** A front arm: it lies folded on the belly. The hand has a finger: it lifts when he gives advice. */
const UPPER_ARM: Vec3 = [0.6, -8, 1.6];
const FOREARM: Vec3 = [-9, -4.6, 5.2];
const HAND: Vec3 = [-0.7, -3, 0.6];
const arm: Part = segment("arm-right", [15.6, 22, 10], UPPER_ARM, 1.4, [
  segment("forearm-right", UPPER_ARM, FOREARM, 1.35, [segment("hand-right", FOREARM, HAND, 1.4)]),
]);

/** A middle arm: it hangs at his side. */
const sideArm: Part = segment("side-arm-right", [18.8, 9.4, 5], [1, -4.6, 1.5], 1.35, [
  segment("side-hand-right", [1, -4.6, 1.5], [-0.4, -5.4, 0.6], 1.5),
]);

/** A thin line across the belly at the height `offset`. */
function bellyLine(name: string, offset: number): Part {
  const scale = Math.sqrt(1 - (offset / BODY[1]) ** 2);
  return {
    name,
    at: plus(BODY_CENTER, [0, offset, 0]),
    // A half ball lies on the side of +x. The turn puts it on the side of +z, the belly.
    shape: { kind: "half", size: [BODY[2] * scale + 0.1, 0.22, BODY[0] * scale + 0.1] },
    shapeTurn: [0, -Math.PI / 2, 0],
    color: GROOVE,
    outline: false,
  };
}

const body: Part = {
  name: "abdomen",
  at: BODY_JOINT,
  shape: { kind: "sphere", size: BODY },
  shapeAt: BODY_CENTER,
  color: BELLY,
  parts: [
    dusk("belly-dusk", BODY, BODY_CENTER),
    bellyLine("segment-1", -9),
    bellyLine("segment-2", 3),
    ...pair(cover).map((part) =>
      part.name === "cover-right" ? { ...part, parts: [...(part.parts ?? []), scar] } : part,
    ),
    {
      name: "shoulders",
      at: [0, 27, 1],
      shape: { kind: "sphere", size: [16.5, 8, 13.5] },
      color: BELLY,
      outline: false,
    },
    ...pair(arm),
    ...pair(sideArm),
    head,
  ],
};

/** A short, thin leg, and a flat foot that points out. */
const HIP: Vec3 = [8.6, 14, 2];
const KNEE: Vec3 = [9.8, 7, 4];
const HEEL: Vec3 = [9.6, 1.3, 2.4];
const leg: Part = segment("leg-right", HIP, minus(KNEE, HIP), 1.45, [
  segment("shin-right", minus(KNEE, HIP), minus(HEEL, KNEE), 1.35, [
    {
      name: "foot-right",
      at: minus(HEEL, KNEE),
      shape: { kind: "sphere", size: [4, 1.4, 2] },
      shapeAt: [2.8, -0.1, 1.3],
      shapeTurn: [0, -0.45, 0],
      color: LIMB,
    },
  ]),
]);

const root: Part = {
  name: "body",
  parts: [
    {
      // The feet stand on this ground. The body above it can lean.
      name: "stance",
      at: [0, GROUND, 0],
      parts: [body, ...pair(leg)],
    },
  ],
};

/** The parts of the base pose: the stretched shapes, and the feelers that are not the same on both sides. */
const COVER_GROW: Vec3 = [COVER[0] / COVER_BALL, COVER[1] / COVER_BALL, COVER[2] / COVER_BALL];
const BASE: Pose = addPoses(
  bothSides("cover-right", { grow: COVER_GROW }),
  { beard: { grow: BEARD_FLAT }, collar: { grow: [1, 0.88, 1] } },
  ...TEETH.map(({ name }) => bothSides(`tooth-gold-${name}-right`, { grow: [1, 1, 0.6] })),
  bothSides("feeler-right", { turn: [0, 0, 0.1] }, { turn: [0, 0, -0.28] }),
  bothSides("feeler-tip-right", { turn: [0, 0, 0.7] }, { turn: [0, 0, -0.35] }),
);

/** How far the lids close, from 0 (at rest) to 1 (closed). A negative value opens them. */
function lids(amount: number): Pose {
  const down = LID_WAY * amount;
  // The top of the lid stays in its place.
  return bothSides("lid-right", { move: [0, -down, 0], grow: [1, 1 + down / LID_HEIGHT, 1] });
}

/** He blinks slowly, about each 5.3 seconds. */
function blink(time: number): number {
  const phase = (time + 1.1) % 5.3;
  return phase < 0.3 ? Math.sin((phase / 0.3) * Math.PI) : 0;
}

/** He breathes slowly, his head sways a little, and his feelers move. */
function idle(input: FigureInput): Pose {
  const t = input.time;
  const breath = wave(t, 0.33);
  const twitch = Math.max(0, wave(t, 0.23)) ** 8;
  return addPoses(
    BASE,
    {
      abdomen: { grow: [1 + 0.01 * breath, 1 + 0.006 * breath, 1 + 0.012 * breath] },
      head: {
        turn: [
          0.02 * wave(t, 0.17),
          0.05 * wave(t, 0.11) + 0.3 * input.look[0],
          0.02 * wave(t, 0.13),
        ],
        move: [0, 0.25 * breath, 0],
      },
      beard: { turn: [0, 0, 0.03 * wave(t, 0.29)] },
    },
    bothSides("iris-right", { move: [0.6 * input.look[0], 0.4 * input.look[1], 0] }),
    lids(blink(t)),
    bothSides(
      "feeler-right",
      { turn: [0.06 * wave(t, 0.27), 0, 0.05 * wave(t, 0.19) + 0.15 * twitch] },
      { turn: [0.06 * wave(t, 0.27, 0.3), 0, 0.05 * wave(t, 0.21) - 0.12 * twitch] },
    ),
    bothSides("side-arm-right", { turn: [0.05 * breath, 0, 0.02 * breath] }),
  );
}

/** He raises one arm with a finger up, as an old teacher who gives a lesson, and speaks. His beard moves. */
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
  const talk = up * Math.abs(wave(t, 1.6));
  const wag = up * wave(t, 1.5);
  return addPoses(
    idle(input),
    {
      "arm-right": { turn: [0, 0, 2 * up] },
      "forearm-right": { turn: [0, 0, 2.05 * up + 0.12 * wag] },
      // The hand is one finger up.
      "hand-right": { turn: [0, 0, -0.85 * up] },
      head: { turn: [0.04 * up, 0.08 * up, -0.05 * up] },
      beard: { turn: [0.05 * talk, 0, 0], move: [0, -0.5 * talk, 0] },
    },
    lids(-0.25 * up),
    bothSides("brow-right", { move: [0, 0.7 * up, 0] }),
    bothSides("moustache-right", { move: [0, 0.35 * talk, 0] }),
  );
}

/** He looks up to the Milky Way, opens the fans of his feelers, and turns once on the spot to find his way. */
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
  // Small steps while he turns: the legs lift in turn.
  const stepping = turning > 0 && turning < 1 ? Math.sin(turning * Math.PI) : 0;
  const step = (phase: number) => 1.6 * stepping * Math.max(0, wave(t, 1.6, phase));
  return addPoses(
    idle(input),
    {
      stance: { turn: [0, spin, 0] },
      head: { turn: [-0.35 * look, 0, 0] },
    },
    lids(-0.35 * look),
    bothSides("brow-right", { move: [0, 0.7 * look, 0] }),
    bothSides("club-1-right", { turn: [0, 0, 0.3 * look] }),
    bothSides("club-4-right", { turn: [0, 0, -0.3 * look] }),
    bothSides("feeler-right", { turn: [-0.2 * look, 0, 0] }),
    bothSides("leg-right", { move: [0, step(0), 0] }, { move: [0, step(0.5), 0] }),
  );
}

/** He laughs: his belly and his beard shake, his head goes back and his eyes close to slits. */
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
      abdomen: { grow: [1 + 0.035 * shake, 1 - 0.03 * shake, 1 + 0.035 * shake] },
      head: { turn: [-0.14 * amount + 0.05 * shake, 0, 0], move: [0, 0.9 * shake, 0] },
      beard: { turn: [0.1 * shake, 0, 0.05 * amount * wave(t, 2.3)], move: [0, -0.7 * shake, 0] },
    },
    lids(0.5 * amount),
    bothSides("brow-right", { move: [0, 0.8 * amount, 0] }),
    bothSides("moustache-right", { move: [0, 0.6 * amount, 0], turn: [0, 0, 0.12 * amount] }),
    bothSides("arm-right", { move: [0, 0.7 * shake, 0.3 * shake] }),
    bothSides("side-arm-right", { turn: [0, 0, 0.14 * shake] }),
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
  // Matte, as on the sheet of the user: his light spots are painted parts.
  spec: { root, shine: 0 },
  motions: [
    { name: "idle", label: "Bereit", seconds: null },
    { name: "stars", label: "Sterne lesen", seconds: 5 },
    { name: "advise", label: "Rat geben", seconds: 3 },
    { name: "laugh", label: "Lachen", seconds: 1.8 },
  ],
  pose,
};
