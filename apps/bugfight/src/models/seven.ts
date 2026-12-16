import { TRICK_SECONDS } from "../content/campaign.ts";
import { SHELL_COLORS, type SevenColor, type ShellColors } from "../content/seven-colors.ts";
import { FEW_SPOTS } from "../content/tuning.ts";
import { barrelOf, DANDELION, SEED_SHOOTER, seedsOf, type WeaponName } from "../content/weapons.ts";
import { SEVEN_CRANK_WHEEL, SEVEN_TOPS, TOP_PART_NAMES } from "./attachments.ts";
import { acornCap } from "./talismans.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import {
  addPoses,
  bothSides,
  ease,
  keys,
  wave,
  type PartPose,
  type Pose,
  type Vec3,
} from "./pose.ts";

// Seven, the ladybug of the player, seen from above: +y is forward (his head), +z is up (his back, to the camera).
// On his design sheet he stands. In the game he lies on his belly: "up" on the sheet is +y, and his face and his belly
// look down (-z). His closed wing covers are 46 field units wide.

const RED = SHELL_COLORS.red.shell;
/** The dark charcoal of his head, his body and his legs: a soft black, as on his design sheet. */
const CHARCOAL = "#3a3939";
/** The black of the spots: a little darker than his head. */
const SPOT = SHELL_COLORS.red.spots;
/** The dark gray of his belly. */
const BELLY = "#383735";
/** The segment lines on his belly: a little darker than the belly, soft as on the sheet. */
const SEGMENT_LINE = "#222120";
/** The thin, dark lines of his face: the brows, the lids and the smile. */
const LINE = "#141316";
const WHITE = "#f6f1e4";
/** The cream of his cheeks, and the lilac shade on their lower edge. */
const CHEEK = "#f1e6cf";
const BLUSH = "#a99bcc";
/** The clear skin of the thin wings and the color of their veins. */
const WING = "#eef4f8";
const VEIN = "#9c8f84";
export const BRASS = "#d39a2f";
const LEATHER = "#6b4226";
const GLASS = "#9fe3ff";
const STEEL = "#aeb6c0";
const DARK_STEEL = "#3a3a44";
const TANK = "#f2c230";
const TANK_GLASS = "#2c3440";
const ALARM = "#ff2a1a";
export const GUNMETAL = "#4a4f5c";
const STONE = "#c99a62";

/**
 * Seven has at most this number of barrels: one, and two with the double barrel. A higher level gives no more barrels
 * (the user's rule, 2026-12-13).
 */
const MOST_BARRELS = 2;
/** A long barrel is this much longer. */
const LONG_BARREL = 1.6;

/** The length of the gas in a full tank, from end to end. */
const TANK_GAS_LENGTH = 19;
/** The blinks of the red light of a locked tank, per second. Less than 3 flashes per second is safe for the eyes. */
const ALARM_BLINKS = 2.5;
/** The beats of the heart of Seven per second, when he has few spots left: the spots that are left beat with it. */
const HEARTBEATS = 1.25;
/** The length of the pop of a weapon when Seven takes it. */
const SWITCH_SECONDS = 0.3;

/**
 * The cherry stones in the drum, in three rings from the outside in: the number of stones in the ring, their distance
 * from the middle of the drum and their size. Seven shoots the stones of the outer ring first. The drum of the game
 * holds 24 stones: that many are too small to see on Seven. Thus the drum of the figure shows 19, as on the picture of
 * the user, and a stone stands for one or two.
 */
const STONE_RINGS = [
  { count: 12, distance: 7.4, size: 1.65 },
  { count: 6, distance: 3.9, size: 1.6 },
  { count: 1, distance: 0, size: 1.7 },
];
/** The number of cherry stones that the drum of the figure shows. */
const STONES = STONE_RINGS.reduce((sum, ring) => sum + ring.count, 0);
/** The number of stones in the outer ring: the drum turns by one of them for each stone that he shoots. */
const OUTER_STONES = STONE_RINGS[0]?.count ?? 1;
/** The radius of the drum. */
const DRUM_RADIUS = 10.5;
/** The dark bronze of the face of the drum between the stones. */
const DRUM_BRONZE = "#4b3a26";

/**
 * The radii of the dome of the two wing covers, and the place of its center relative to the hinge of the right cover.
 * Each cover is one half of the dome: the seam between them is straight, and the dome is one high, round form, as the
 * shell of a real ladybug and of Seven on his design sheet. It is an oval, longer than wide (a dome as long as wide
 * looked perfectly round to the user), wider than his body, and goes down to his feet. The light and the glint show its
 * round form.
 */
const COVER: Vec3 = [24, 27, 16];
const COVER_AT: Vec3 = [-0.5, -26, -1];
/**
 * Each wing cover is a flat shell, not a half ball (the user): a red cap from the seam on his back down to his side
 * (`COVER_WRAP`), on a flat, dark red lower side that is `COVER_UNDER` deep. A full half ball went down under his belly,
 * and an open cover looked like a deep bowl from the side. A cap with an open lower edge showed its outline there as a
 * loose dark bow: the flat lower side closes it.
 */
const COVER_WRAP = 0.5;
const COVER_UNDER = 3.5;
/** The hinge of the right wing cover: at the front of the cover, at the seam. */
const HINGE: Vec3 = [0.5, 15, 7];

/** The radii of the body (the abdomen) and its place: an oval, a little longer than wide. His belly is its lower side. */
const ABDOMEN: Vec3 = [20.5, 19, 16];
const ABDOMEN_AT: Vec3 = [0, -13, -8];

/** The radii of the short neck (the thorax) between the head and the belly, and its place. */
const THORAX: Vec3 = [11, 6, 8];
const THORAX_AT: Vec3 = [0, 3, -9];
/**
 * The radii of the head and its place. The head is big and round, nearly as wide as his body (his design sheet). It sits
 * low, under the front of the dome: seen from above, the dome covers the back of the head, as on the back view of his
 * design sheet.
 */
const HEAD: Vec3 = [16, 14.5, 15.8];
const HEAD_AT: Vec3 = [0, 16, -16];

/**
 * The place of a part on the top of an egg shape with these radii, and the direction out of the surface there (for
 * `face`). `x` and `y` are relative to the center of the shape. `lift` moves the part away from the surface.
 */
function onSurface(radii: Vec3, x: number, y: number, lift: number): { at: Vec3; face: Vec3 } {
  const [a, b, c] = radii;
  const z = c * Math.sqrt(Math.max(1 - (x / a) ** 2 - (y / b) ** 2, 0));
  const face: Vec3 = [x / a ** 2, y / b ** 2, z / c ** 2];
  const length = Math.hypot(...face);
  return {
    at: [
      x + (face[0] / length) * lift,
      y + (face[1] / length) * lift,
      z + (face[2] / length) * lift,
    ],
    face,
  };
}

/**
 * The place of a part on the lower side of an egg shape (his face and his belly), and its turn there. Seven lies on his
 * belly: his face looks down, and the top of his face is at +y. The turn keeps the +y of the part at the +y of the
 * figure. Thus a turn of the gallery that shows his face from the front shows it upright.
 */
function onUnderside(radii: Vec3, x: number, y: number, lift: number): { at: Vec3; turn: Vec3 } {
  const { at, face } = onSurface(radii, x, y, lift);
  const length = Math.hypot(...face);
  const side = Math.asin(face[0] / length);
  const up = Math.asin(face[1] / length / Math.cos(side));
  return { at: [at[0], at[1], -at[2]], turn: [up, Math.PI - side, 0] };
}

/** The same as `onUnderside`, for the head, and relative to the center of the head. */
const onFace = (x: number, y: number, lift: number) => onUnderside(HEAD, x, y, lift);

/** The color of the inner side of a wing cover: the color of the shell (`#rrggbb`), darker. */
function hollow(shell: string): string {
  const channel = (start: number) =>
    Math.round(Number.parseInt(shell.slice(start, start + 2), 16) * 0.6)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

/** An oval spot on the right wing cover: `x` and `y` of its middle on the dome, and its two radii across and along. */
function coverSpot(name: string, x: number, y: number, [across, along]: [number, number]): Part {
  const { at, face } = onSurface(COVER, x, y, 0);
  return {
    name,
    at: [COVER_AT[0] + at[0], COVER_AT[1] + at[1], COVER_AT[2] + at[2]],
    face,
    shape: { kind: "sphere", size: [across, along, 0.9] },
    color: SPOT,
    outline: false,
  };
}

/**
 * The half of the spot in the middle that lies on the right wing cover. The spot lies on the seam of the two covers, at
 * their front: each cover has one half of it, as on a real seven-spot ladybug. Thus the spot opens with the covers.
 */
function seamSpot(): Part {
  // A little away from the seam: its flat side stays in the cover, and the inner side of an open cover hides it.
  const { at, face } = onSurface(COVER, 0.25, 21, 0.1);
  return {
    name: "spot-center-right",
    at: [COVER_AT[0] + at[0], COVER_AT[1] + at[1], COVER_AT[2] + at[2]],
    face,
    shape: { kind: "half", size: [3.4, 3.2, 0.9] },
    color: SPOT,
    outline: false,
  };
}

/**
 * A straight tube from one point to another: a capsule turned along the line. The straps use it.
 */
function tube(name: string, from: Vec3, to: Vec3, radius: number, color: string): Part {
  const d: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const length = Math.hypot(...d);
  return {
    name,
    at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
    // A capsule lies along +y. The turn around z leans it to the side, the turn around x lifts it.
    turn: [Math.atan2(d[2], d[1]), 0, -Math.asin(d[0] / length)],
    shape: { kind: "capsule", radius, length: Math.max(length - 2 * radius, 0.1) },
    color,
  };
}

/**
 * The place where the weapons in front of him start: under his head, 5 below its middle, as on the old, smaller head.
 * The barrel and the nozzle come out of the front of his head. The barrel ends where the shots start (`MUZZLE_Y`).
 */
const WEAPON_AT: Vec3 = [0, 26, HEAD_AT[2] - 5];

/** The number of white tufts on the rim of the dandelion clock. More seeds show more tufts. */
const TUFTS = 16;

/** The "Pusteblume" of Seven. The setup screen shows it alone too (`armory.ts`). */
export const CLOCK_PART: Part = {
  // The "Pusteblume": a dandelion clock on a green stalk in front of his head, as the burning glass is. A puff blows
  // its seeds. The white ball gets smaller and balder while it loses its seeds.
  name: "clock",
  at: [0, 27, WEAPON_AT[2] + 4],
  shape: { kind: "cylinder", radius: 1.1, length: 13 },
  shapeAt: [0, 6.5, 0],
  color: "#6ea83a",
  parts: [
    {
      // The green head of the stalk, in the middle of the ball. It shows alone when the clock is bald.
      name: "clock-head",
      at: [0, 23, 1],
      shape: { kind: "sphere", size: [2.6, 2.6, 2.6] },
      color: "#8bbf4a",
      parts: [
        {
          // The soft white ball of seeds and their hairs.
          name: "clock-ball",
          shape: { kind: "sphere", size: [9, 9, 9] },
          color: "#f8f6ee",
          outline: false,
          parts: Array.from({ length: TUFTS }, (_, index): Part => {
            // The tufts spread evenly over the ball (a spiral of points on a sphere): the ball looks fluffy from
            // each side, also when it turns on the stand of the setup screen.
            const up = 1 - (2 * (index + 0.5)) / TUFTS;
            const around = index * 2.39996;
            const ring = Math.sqrt(1 - up * up);
            return {
              // A tuft of hairs on the ball: the ball looks fluffy, not smooth.
              name: `clock-tuft-${String(index + 1)}`,
              at: [Math.cos(around) * ring * 8.6, up * 8.6, Math.sin(around) * ring * 8.6],
              shape: { kind: "sphere", size: [2.2, 2.2, 1.6] },
              color: "#ffffff",
              outline: false,
            };
          }),
        },
      ],
    },
  ],
};

/** The "Brennglas" of Seven. The setup screen shows it alone too (`armory.ts`). */
export const LENS: Part = {
  // The "Brennglas": a burning glass on a short brass arm in front of his head. Its glass looks up, to the
  // camera and to the sun. The beam starts in the middle of the glass.
  name: "lens",
  at: [0, 27, WEAPON_AT[2] + 4],
  shape: { kind: "cylinder", radius: 1.4, length: 10 },
  shapeAt: [0, 5, 0],
  color: BRASS,
  parts: [
    {
      name: "lens-ring",
      at: [0, 19, 1],
      shape: { kind: "torus", radius: 8, tube: 1.4 },
      color: BRASS,
      parts: [
        {
          name: "lens-glass",
          shape: { kind: "sphere", size: [7.4, 7.4, 1.6] },
          color: GLASS,
          outline: false,
        },
        {
          // A white glint on the glass.
          name: "lens-glint",
          at: [-3, 3, 1.4],
          shape: { kind: "sphere", size: [1.8, 1.8, 0.4] },
          color: WHITE,
          outline: false,
        },
      ],
    },
  ],
};

/** The drum of the "Kernspucker" of Seven. The setup screen shows it alone too (`armory.ts`). */
export const DRUM: Part = {
  // The drum of the "Kernspucker": a revolver drum that lies on his back, with its cherry stones.
  // Seven carries the tank or the drum. Thus the player sees his weapon at once.
  // It has a thick brass rim and no tube to the barrel, as on the picture of the user.
  name: "drum",
  at: [0, -9, 12],
  shape: { kind: "cylinder", radius: DRUM_RADIUS, length: 6 },
  // The round side of the drum looks up, to the camera.
  shapeTurn: [Math.PI / 2, 0, 0],
  color: DRUM_BRONZE,
  // No glint. On a flat face, the glint is nearly the same everywhere: on the turning stand of the setup screen, the
  // face flashed as a white disc, and where the glint was just at its edge, the strokes of the brush made a white
  // noise of spots on it (the user saw both).
  shine: 0,
  parts: [
    {
      name: "drum-rim",
      at: [0, 0, 3],
      shape: { kind: "torus", radius: DRUM_RADIUS - 0.7, tube: 1.5 },
      color: BRASS,
      shine: 0.8,
      outline: false,
    },
    ...STONE_RINGS.flatMap(({ count, distance, size }, ring) => {
      const first = STONE_RINGS.slice(0, ring).reduce((sum, each) => sum + each.count, 0);
      return Array.from({ length: count }, (_, index): Part => {
        const angle = (index / count) * 2 * Math.PI;
        return {
          name: `seed-${String(first + index + 1)}`,
          at: [Math.sin(angle) * distance, Math.cos(angle) * distance, 3.2],
          shape: { kind: "sphere", size: [size, size, 1.4] },
          color: STONE,
          outline: false,
        };
      });
    }),
  ],
};

/** One thin line of the face (a brow, a lid, a part of the smile), from one point to another in the plane of the face. */
const faceLine = (name: string, from: [number, number], to: [number, number], radius = 0.42) =>
  ({
    ...tube(name, [from[0], from[1], 0.3], [to[0], to[1], 0.3], radius, LINE),
    outline: false,
    // One flat color, as an ink line: with light and brush strokes, a thin line looked broken.
    surface: "flat",
  }) satisfies Part;

/**
 * A line on his face, in the place and the units of the head: `points` are x and y relative to the center of the head
 * (+x is his right), as measured on his design sheet. Each piece of the line lies on the surface at its own middle: one
 * straight line on the round head sank into it in its middle and looked broken. A part on the face is turned by a half
 * turn (it looks to the front): its own x is the -x of the head.
 */
function faceStroke(name: string, points: [number, number][], radius: number): Part[] {
  const pieces = points.slice(1).map((to, index): Part => {
    const from = points[index] ?? to;
    const middle: [number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    // A little longer than the piece: the round ends of two pieces overlap at their joint.
    const half: [number, number] = [(middle[0] - from[0]) * 1.2, (from[1] - middle[1]) * 1.2];
    return {
      name: `${name}-${String(index + 1)}`,
      ...onFace(middle[0], middle[1], 0.3),
      parts: [faceLine(`${name}-line-${String(index + 1)}`, half, [-half[0], -half[1]], radius)],
    };
  });
  // A round dot fills each joint: without it, the line had a notch there.
  const joints = points.slice(1, -1).map(([x, y], index): Part => ({
    name: `${name}-joint-${String(index + 1)}`,
    ...onFace(x, y, 0.3),
    parts: [
      {
        name: `${name}-dot-${String(index + 1)}`,
        at: [0, 0, 0.3],
        shape: { kind: "sphere", size: [radius, radius, radius] },
        color: LINE,
        surface: "flat",
        outline: false,
      },
    ],
  }));
  return [...pieces, ...joints];
}

/**
 * One eye of Seven, on the front of his head (the lower side, when he lies): a narrow cream eye under a heavy lid, a
 * cool look (his design sheet). `x` and `y` are its place on the face, `width` its radius across, `slant` how far its lid
 * goes down to his nose, `look` the place of the pupil to the right of the picture of his face. The own x of the two
 * eyes is mirrored.
 */
function eye(
  side: "right" | "left",
  [x, y]: [number, number],
  width: number,
  slant: number,
  look: number,
): Part {
  const sign = side === "right" ? 1 : -1;
  return {
    name: `eye-${side}`,
    ...onFace(x, y, 0.25),
    shape: { kind: "sphere", size: [width, 4.3, 0.9] },
    color: WHITE,
    surface: "flat",
    outline: false,
    parts: [
      {
        // Big and high, just under the lid. Both eyes look to the same side, as on his design sheet.
        name: `pupil-${side}`,
        at: [look * sign, -0.1, 0.55],
        shape: { kind: "sphere", size: [2.2, 2.6, 0.35] },
        color: LINE,
        surface: "flat",
        outline: false,
      },
      {
        // The heavy lid covers the upper half of the eye, in the color of the head: the eye is a narrow almond.
        name: `lid-${side}`,
        at: [0, 3.6, 0.5],
        shape: { kind: "sphere", size: [width + 0.6, 2.4, 0.7] },
        color: CHARCOAL,
        outline: false,
      },
      faceLine(
        `lid-line-${side}`,
        [-(width + 0.8) * sign, 1.3 + slant],
        [(width + 0.8) * sign, 1.3 - slant],
        0.85,
      ),
    ],
  };
}

/**
 * The face of Seven as on his design sheet, measured on it: two narrow eyes under heavy lids, a short, steep brow over
 * his right eye, a high bow over his left eye, a short furrow between them, and a wide, crooked smile that goes up at
 * his left side, with a dimple. The points are x and y on the head (+x is his right). It is on the lower side of his
 * head: seen from above, the camera does not see it. The gallery shows it from the front, and it is upright there.
 */
const FACE: Part[] = [
  eye("right", [7.6, -3.2], 4.2, 1, 1.6),
  eye("left", [-7.2, -2.9], 4, 0.9, -1.4),
  ...faceStroke(
    "brow-right",
    [
      [8.6, 2.9],
      [6.2, 1.2],
      [4, -0.9],
    ],
    0.9,
  ),
  ...faceStroke(
    "brow-left",
    [
      [0.8, 0.6],
      [-2.2, 1.8],
      [-4.8, 2.3],
      [-7.4, 2.1],
      [-9.4, 1.3],
    ],
    0.9,
  ),
  ...faceStroke(
    "furrow",
    [
      [0.6, 3.6],
      [-0.4, 1.4],
    ],
    0.5,
  ),
  ...faceStroke(
    "mouth",
    [
      [6.4, -10.2],
      [3, -10.7],
      [-1.2, -9.9],
      [-4.8, -8.7],
      [-6.6, -7.2],
      [-7.2, -6.3],
    ],
    0.6,
  ),
  ...faceStroke(
    "dimple",
    [
      [-7.9, -5.7],
      [-8.4, -6.7],
    ],
    0.4,
  ),
];

/**
 * One leg of Seven: a thin thigh from the body, a thin shin and a foot. `turn` is the direction of the thigh in the
 * plane of x and y, `bend` the turn of the shin from the thigh, `drop` the turn of the thigh down (to -z).
 */
function legPart(
  name: string,
  at: Vec3,
  turn: number,
  bend: number,
  drop: number,
  thigh: number,
  shin: number,
  foot: Part,
): Part {
  const number = name.slice(-1);
  return {
    name,
    at,
    turn: [drop, 0, turn],
    shape: { kind: "capsule", radius: 1.1, length: thigh },
    shapeAt: [0, thigh / 2, 0],
    color: CHARCOAL,
    // No glint on the thin, dark legs: on the sheet they are matte. A glint made white streaks on them.
    shine: 0,
    parts: [
      {
        name: `shin-right-${number}`,
        at: [0, thigh, 0],
        turn: [0, 0, bend],
        shape: { kind: "capsule", radius: 1, length: shin },
        shapeAt: [0, shin / 2, 0],
        color: CHARCOAL,
        shine: 0,
        parts: [{ ...foot, at: [0, shin + 0.6, 0] }],
      },
    ],
  };
}

/** The band of the goggles goes around his head in this many short tubes. */
const STRAP_TUBES = 24;
/** The radius of the band. */
const STRAP_THICKNESS = 1.3;
/**
 * The band of the goggles lies in a plane through these two points on the head, relative to its center: at the front
 * under the goggles, at the back lower (his design sheet, 16 degrees).
 */
const STRAP_FRONT: Vec3 = [0, 11.5, -9.6];
const STRAP_BACK: Vec3 = [0, 2.7, 15.5];
/** The middle of a goggle on the head, relative to its center: high at the front (his design sheet). */
const GOGGLE_ON_HEAD = { x: 8, y: 10, lift: 2 };

/**
 * The place on the surface of the head where a ray from a point in the head goes out, `lift` out of the surface. The
 * point and the place are relative to the center of the head.
 */
function onHead(from: Vec3, direction: Vec3, lift: number): Vec3 {
  const [rx, ry, rz] = HEAD;
  const p: Vec3 = [from[0] / rx, from[1] / ry, from[2] / rz];
  const d: Vec3 = [direction[0] / rx, direction[1] / ry, direction[2] / rz];
  const a = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  const b = 2 * (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]);
  const c = p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - 1;
  const t = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  const at: Vec3 = [
    from[0] + t * direction[0],
    from[1] + t * direction[1],
    from[2] + t * direction[2],
  ];
  const out: Vec3 = [at[0] / rx ** 2, at[1] / ry ** 2, at[2] / rz ** 2];
  const length = Math.hypot(...out);
  return [
    at[0] + (out[0] / length) * lift,
    at[1] + (out[1] / length) * lift,
    at[2] + (out[2] / length) * lift,
  ];
}

/**
 * The place of the right goggle: on the front of the head, high, a little out of the surface, and its glass looks
 * out of the surface there (up and to the front).
 */
function goggleOnHead(): { at: Vec3; face: Vec3 } {
  const { x, y, lift } = GOGGLE_ON_HEAD;
  const [a, b, c] = HEAD;
  const z = -c * Math.sqrt(Math.max(1 - (x / a) ** 2 - (y / b) ** 2, 0));
  const face: Vec3 = [x / a ** 2, y / b ** 2, z / c ** 2];
  const length = Math.hypot(...face);
  return {
    at: [
      x + (face[0] / length) * lift,
      y + (face[1] / length) * lift,
      z + (face[2] / length) * lift,
    ],
    face,
  };
}

/** The short brass bridge between the two goggles, over his nose. */
function goggleBridge(): Part {
  const { at } = goggleOnHead();
  const inner = at[0] - 4.4;
  return {
    ...tube("goggle-bridge", [-inner, at[1], at[2]], [inner, at[1], at[2]], 0.9, BRASS),
    shine: 0.8,
  };
}

/**
 * The leather band of the pilot goggles: a ring of short tubes around his head, as on his design sheet. At the front it
 * goes under the goggles and holds them; at the back it lies lower, across the back of his head.
 */
function strap(): Part[] {
  const center: Vec3 = [
    (STRAP_FRONT[0] + STRAP_BACK[0]) / 2,
    (STRAP_FRONT[1] + STRAP_BACK[1]) / 2,
    (STRAP_FRONT[2] + STRAP_BACK[2]) / 2,
  ];
  const length = Math.hypot(STRAP_BACK[1] - STRAP_FRONT[1], STRAP_BACK[2] - STRAP_FRONT[2]);
  const back: Vec3 = [
    0,
    (STRAP_BACK[1] - STRAP_FRONT[1]) / length,
    (STRAP_BACK[2] - STRAP_FRONT[2]) / length,
  ];
  const points = Array.from({ length: STRAP_TUBES + 1 }, (_, index): Vec3 => {
    const angle = (index / STRAP_TUBES) * 2 * Math.PI;
    const direction: Vec3 = [Math.cos(angle), Math.sin(angle) * back[1], Math.sin(angle) * back[2]];
    return onHead(center, direction, 0.4);
  });
  // Each tube goes on a little into the next: where two round ends only touched, the strap looked like a row of beads.
  const longer = (from: Vec3, to: Vec3): Vec3 => [
    to[0] + (to[0] - from[0]) * 0.35,
    to[1] + (to[1] - from[1]) * 0.35,
    to[2] + (to[2] - from[2]) * 0.35,
  ];
  return points.slice(1).map((to, index) => {
    const from = points[index] ?? to;
    return {
      ...tube(
        `strap-${String(index + 1)}`,
        longer(to, from),
        longer(from, to),
        STRAP_THICKNESS,
        LEATHER,
      ),
      outline: false,
    };
  });
}

/** A point on the surface of a body part, and the direction out of the surface there. */
type Hit = { point: Vec3; normal: Vec3 };

/** The egg shapes of his body (radii and center): his belly and his neck. */
const BODY_SHAPES: [Vec3, Vec3][] = [
  [ABDOMEN, ABDOMEN_AT],
  [THORAX, THORAX_AT],
];

/** The radius of the leather straps over his chest (they are tubes) and how far out of his body their middle lies. */
const HARNESS_RADIUS = 1.4;
const HARNESS_LIFT = 0.4;

/**
 * The two leather straps that cross over his chest as an X, as on his design sheet: each from one shoulder, under the
 * cheek, down to the other hip, with a brass buckle (the user). Each strap is a ring around his body in a plane through
 * `center`, the point where they cross (x and y in the front view, measured on the sheet; z in his body). `angle` is
 * the slant of the strap in the front view, `tilt` turns the back of the ring up: thus the strap hangs in a bow over his
 * round belly. `buckle` is the place of its buckle in the front view. The second strap lies on the first.
 */
const HARNESS: {
  name: string;
  center: Vec3;
  angle: number;
  tilt: number;
  buckle: [number, number];
  lift: number;
}[] = [
  {
    name: "harness-left",
    center: [0, -10.6, -9],
    angle: -0.49,
    tilt: 0.3,
    buckle: [-4.4, -6.2],
    lift: HARNESS_LIFT,
  },
  {
    name: "harness-right",
    center: [0, -10.6, -9],
    angle: 0.575,
    tilt: 0.3,
    buckle: [-6.1, -13.4],
    lift: HARNESS_LIFT + 0.7,
  },
];

/** How far behind the middle of his belly (to +z, his back) a strap goes. */
const HARNESS_BACK = 3;

/** The number of tubes in one strap ring: enough for a round line around his round body. */
const HARNESS_TUBES = 40;

/**
 * The point where a line from `from` (in his body) in `direction` leaves his body, and the direction out of the
 * surface there. The body is his belly and his neck: the point farthest out counts.
 */
function outOfBody(from: Vec3, direction: Vec3): Hit | null {
  return BODY_SHAPES.reduce<Hit | null>((best, [size, at]) => {
    // The line o + t·d and the egg shape: |(o + t·d - c) / r|² = 1, a quadratic equation in t. The larger root is
    // the exit.
    const offset = [0, 1, 2].map(
      (axis) => ((from[axis] ?? 0) - (at[axis] ?? 0)) / (size[axis] ?? 1),
    );
    const step = [0, 1, 2].map((axis) => (direction[axis] ?? 0) / (size[axis] ?? 1));
    const a = step.reduce((sum, value) => sum + value * value, 0);
    const b = 2 * step.reduce((sum, value, axis) => sum + value * (offset[axis] ?? 0), 0);
    const c = offset.reduce((sum, value) => sum + value * value, 0) - 1;
    const room = b * b - 4 * a * c;
    if (room < 0) {
      return best;
    }
    const t = (-b + Math.sqrt(room)) / (2 * a);
    const point: Vec3 = [
      from[0] + direction[0] * t,
      from[1] + direction[1] * t,
      from[2] + direction[2] * t,
    ];
    if (
      t <= 0 ||
      (best !== null && Math.hypot(...minus(point, from)) <= Math.hypot(...minus(best.point, from)))
    ) {
      return best;
    }
    const normal: Vec3 = [
      (point[0] - at[0]) / size[0] ** 2,
      (point[1] - at[1]) / size[1] ** 2,
      (point[2] - at[2]) / size[2] ** 2,
    ];
    return { point, normal };
  }, null);
}

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec3): Vec3 => {
  const length = Math.hypot(...a);
  return [a[0] / length, a[1] / length, a[2] / length];
};
const lifted = ({ point, normal }: Hit, lift: number): Vec3 => {
  const out = unit(normal);
  return [point[0] + out[0] * lift, point[1] + out[1] * lift, point[2] + out[2] * lift];
};

/**
 * The points of a ring around his body (a strap, a line of a segment) in a plane through `center`: `angle` is its slant
 * in the front view, `tilt` turns the back of the ring up.
 */
function harnessRing({
  center,
  angle,
  tilt,
}: {
  center: Vec3;
  angle: number;
  tilt: number;
}): Hit[] {
  const across: Vec3 = [Math.cos(angle), Math.sin(angle), 0];
  // To his back (+z), turned up by `tilt`, and square to `across`.
  const lean: Vec3 = [0, Math.sin(tilt), Math.cos(tilt)];
  const dot = lean[0] * across[0] + lean[1] * across[1];
  const back = unit([lean[0] - across[0] * dot, lean[1] - across[1] * dot, lean[2]]);
  return Array.from({ length: HARNESS_TUBES + 1 }, (_, index) => {
    const turn = (index / HARNESS_TUBES) * 2 * Math.PI;
    const direction: Vec3 = [
      Math.cos(turn) * across[0] + Math.sin(turn) * back[0],
      Math.cos(turn) * across[1] + Math.sin(turn) * back[1],
      Math.cos(turn) * across[2] + Math.sin(turn) * back[2],
    ];
    return outOfBody(center, direction);
  }).filter((hit) => hit !== null);
}

/**
 * One leather strap: short tubes around his body, only on his front and his sides. Over his back, between the open
 * covers, the straps made a brown cross that the camera saw.
 */
function harnessStrap(strap: (typeof HARNESS)[number]): Part[] {
  const points = harnessRing(strap).map((hit) => lifted(hit, strap.lift));
  const onFront = (point: Vec3) => point[2] < ABDOMEN_AT[2] + HARNESS_BACK;
  return points.slice(1).flatMap((end, index): Part[] => {
    const start = points[index] ?? end;
    if (!onFront(start) || !onFront(end)) {
      return [];
    }
    // A little longer at each end: the round ends of two tubes overlap, as on the strap of the goggles.
    const over: Vec3 = [
      (end[0] - start[0]) * 0.3,
      (end[1] - start[1]) * 0.3,
      (end[2] - start[2]) * 0.3,
    ];
    return [
      {
        ...tube(
          `${strap.name}-${String(index + 1)}`,
          minus(start, over),
          [end[0] + over[0], end[1] + over[1], end[2] + over[2]],
          HARNESS_RADIUS,
          LEATHER,
        ),
        shine: 0,
        outline: false,
      },
    ];
  });
}

/** The brass buckle of a strap: a flat frame with a bar in its middle, a little wider than the strap. */
function harnessBuckle(strap: (typeof HARNESS)[number]): Part[] {
  const ring = harnessRing(strap);
  // The point of the ring on the front of his body that is nearest to the buckle on the sheet.
  const [x, y] = strap.buckle;
  const near = (hit: Hit) =>
    hit.point[2] < strap.center[2] ? Math.hypot(hit.point[0] - x, hit.point[1] - y) : Infinity;
  const index = ring.reduce(
    (best, hit, at) => (near(hit) < near(ring[best] ?? hit) ? at : best),
    0,
  );
  const hit = ring[index];
  const next = ring[index + 1] ?? ring[index - 1];
  if (hit === undefined || next === undefined) {
    return [];
  }
  const out = unit(hit.normal);
  const along = unit(minus(next.point, hit.point));
  const side = unit(cross(out, along));
  const center = lifted(hit, strap.lift + HARNESS_RADIUS * 0.8);
  const corner = (a: number, b: number): Vec3 => [
    center[0] + along[0] * a + side[0] * b,
    center[1] + along[1] * a + side[1] * b,
    center[2] + along[2] * a + side[2] * b,
  ];
  const [long, wide] = [2, 2.6];
  const sides: [Vec3, Vec3][] = [
    [corner(-long, -wide), corner(long, -wide)],
    [corner(long, -wide), corner(long, wide)],
    [corner(long, wide), corner(-long, wide)],
    [corner(-long, wide), corner(-long, -wide)],
    [corner(0, -wide), corner(0, wide)],
  ];
  return sides.map(([start, end], number): Part => ({
    ...tube(`${strap.name}-buckle-${String(number + 1)}`, start, end, 0.55, BRASS),
    shine: 0.8,
    outline: false,
  }));
}

/**
 * The places of the segment lines across his belly in the front view (y, measured on the sheet): one under his chin, one
 * in the upper third of the belly, one low. A small tilt makes them hang in a bow.
 */
const BELLY_LINES = [0.5, -10.2, -25.3];

/** The dark segment lines across the front of his belly: short tubes on its surface, only on its front. */
function bellyLines(): Part[] {
  return BELLY_LINES.flatMap((y, line) => {
    const points = harnessRing({ center: [0, y, ABDOMEN_AT[2]], angle: 0, tilt: 0.15 })
      .filter(({ point }) => point[2] < ABDOMEN_AT[2] - 3)
      .map((hit) => minus(lifted(hit, 0), ABDOMEN_AT));
    return points.slice(1).flatMap((end, index): Part[] => {
      const start = points[index] ?? end;
      // Two points far apart are the two ends of the line: no tube between them.
      if (Math.hypot(...minus(end, start)) > 6) {
        return [];
      }
      return [
        {
          ...tube(
            `belly-line-${String(line + 1)}-${String(index + 1)}`,
            start,
            end,
            0.45,
            SEGMENT_LINE,
          ),
          surface: "flat",
          outline: false,
        },
      ];
    });
  });
}

/** Both straps over his chest with their buckles. */
const harness = (): Part[] =>
  HARNESS.flatMap((strap) => [...harnessStrap(strap), ...harnessBuckle(strap)]);

/**
 * A foot as on his design sheet: long and flat, to the outside and a little to the front (to -z). `leg` is the angle of
 * the shin (the turn and the bend of the leg): the foot turns back by it and lies level. Before, a short foot along the
 * shin looked like a ball from the front.
 */
const shoe = (name: string, leg: number): Part => ({
  name,
  turn: [0, 0, -leg],
  shape: { kind: "sphere", size: [3.6, 1.1, 2.4] },
  shapeAt: [2.2, -0.2, -1.2],
  color: CHARCOAL,
  shine: 0,
});

/** The end of a middle leg: a small, round tip. It hangs at his side and does not stand. */
const tip = (name: string): Part => ({
  name,
  shape: { kind: "sphere", size: [1.2, 1.2, 1.2] },
  color: CHARCOAL,
  shine: 0,
});

/** A hand: a small, round fist on his hip. */
const fist = (name: string): Part => ({
  name,
  shape: { kind: "sphere", size: [2.6, 2.3, 1.9] },
  color: CHARCOAL,
  shine: 0,
});

/**
 * The legs of Seven, as on his design sheet: long and thin. When he stands, his front legs are arms with the hands on
 * his hips, his middle legs hang at his sides, and he stands on his hind legs, on shoe-like feet. Seven lies on his
 * belly: "down" is -y, and the front of his body is -z.
 */
const LEGS: Part[] = [
  // Arms akimbo: the elbow far out at his side, the fist back on his hip. The arm comes out of the front of his
  // body, before the root of the wing: from the same place, the arm went through the wing in flight.
  legPart("leg-right-1", [14, 1, -16], -2.01, -1.71, -0.25, 13, 8, fist("hand-right")),
  legPart("leg-right-2", [17.5, -15, -11], -2.9, 0.2, -0.3, 6, 7, tip("foot-right-2")),
  legPart("leg-right-3", [9, -25, -16], -2.95, 0.2, -0.35, 6.5, 7.5, shoe("foot-right-3", -2.75)),
].flatMap((one) => pair(one));

/**
 * One thin wing: clear skin with brown veins, longer than his body (his design sheet). At rest it lies folded under the
 * wing cover. In flight it comes out low at his side, under the open cover, back and out, and beats. Its root is low
 * and far out: a root higher or nearer to the middle put the wing through the open cover.
 */
function wingPart(name: string, veins: boolean): Part {
  return {
    name,
    at: [13, 8, -10],
    shape: { kind: "sphere", size: [9, 25, 0.4] },
    shapeAt: [3.5, -24, 0],
    color: WING,
    surface: "wing",
    ...(veins
      ? {
          parts: [
            tube(`${name}-vein-1`, [0.5, -1, 0.3], [3, -46, 0.3], 0.3, VEIN),
            tube(`${name}-vein-2`, [2.5, -4, 0.3], [9, -30, 0.3], 0.25, VEIN),
            tube(`${name}-vein-3`, [-1.5, -6, 0.3], [-3.5, -34, 0.3], 0.25, VEIN),
            tube(`${name}-vein-4`, [3, -16, 0.3], [-2.2, -24, 0.3], 0.2, VEIN),
            tube(`${name}-vein-5`, [8.5, -24, 0.3], [3.4, -36, 0.3], 0.2, VEIN),
          ].map((vein): Part => ({ ...vein, surface: "wing", outline: false })),
        }
      : {}),
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      // His round belly: dark gray, with the lines of its segments across its front and over his back.
      name: "abdomen",
      at: ABDOMEN_AT,
      shape: { kind: "sphere", size: ABDOMEN },
      color: BELLY,
      // A big, flat surface: a glint would look like a white stain.
      shine: 0,
      parts: [
        // The segments of his belly: thin dark lines across its front, which hang in a soft bow (the user drew them
        // on his design sheet). Before, a lighter middle of the belly did not look like the sheet.
        ...bellyLines(),
        // The segments of his body: thin dark bows over his back and down his sides, as on his design sheet. They do
        // not go over his belly. A bow is the upper half of a thin disc across the body that stands a little out of it.
        ...[-1.5, -6, -10.5, -14.5].map((y, index): Part => {
          const ring = Math.sqrt(1 - (y / ABDOMEN[1]) ** 2);
          return {
            name: `groove-${String(index + 1)}`,
            at: [0, y, 0],
            shape: {
              kind: "half",
              size: [ABDOMEN[2] * ring + 0.3, 0.4, ABDOMEN[0] * ring + 0.3],
            },
            // The half on the side of +z: his back.
            shapeTurn: [0, -Math.PI / 2, 0],
            color: LINE,
            outline: false,
          };
        }),
      ],
    },
    ...harness(),
    {
      // The short neck between his head and his belly. The head and the belly hide it nearly fully: on his design sheet,
      // the head sits on the body (a thick neck looked like a ruff).
      name: "thorax",
      at: THORAX_AT,
      shape: { kind: "sphere", size: THORAX },
      color: CHARCOAL,
      // No glint: under his head it showed as a white dot.
      shine: 0,
    },
    {
      // The big, round head of a cartoon hero. Seen from above, the camera sees the back of his head with the strap
      // of the goggles and the goggles at its front.
      name: "head",
      at: HEAD_AT,
      shape: { kind: "sphere", size: HEAD },
      color: CHARCOAL,
      // No glint: on the round head, it looked like a white spot.
      shine: 0,
      parts: [
        // The cap of an acorn (a talisman) sits on the back of his head, behind the strap. It shows only while he wears
        // it (`cap()`).
        { ...acornCap("cap", 11, 0.5), at: [0, -1.5, 12.2], turn: [-0.15, 0, 0] },
        ...strap(),
        ...pair({
          // The goggles sit high on the front of his head, on the band: the band holds them. Their glasses look up and
          // to the front. From behind (and from the camera) their rims show over the top of his head, as on the back
          // view of his design sheet.
          name: "goggle-right",
          ...goggleOnHead(),
          shape: { kind: "torus", radius: 4, tube: 1.3 },
          color: BRASS,
          shine: 0.8,
          // No outline of its own: in the hole of the ring, the inner side of the outline was in front of the glass and
          // showed as a black arc, as a closed eye. The dark rim behind the ring is its outline.
          outline: false,
          parts: [
            {
              name: "goggle-rim-right",
              // Behind the brass: its front is behind the front of the ring, its outer edge shows as a dark line.
              at: [0, 0, -1.1],
              shape: { kind: "torus", radius: 4, tube: 2 },
              color: LINE,
              surface: "flat",
              outline: false,
            },
            {
              // In the ring, to the front: at the thin edge of a larger glass, the outline of the ring came through.
              name: "lens-right",
              at: [0, 0, 0.9],
              shape: { kind: "sphere", size: [3.1, 3.1, 0.8] },
              color: GLASS,
              // One flat color: with light, a dark arc of shade on the glass looked like a closed eye.
              surface: "flat",
              outline: false,
              parts: [
                // Two white, slanted streaks of light, as on his design sheet.
                {
                  name: "glint-right",
                  at: [-0.8, 0.8, 0.6],
                  turn: [0, 0, -0.75],
                  shape: { kind: "sphere", size: [1.9, 0.45, 0.3] },
                  color: "#ffffff",
                  surface: "flat",
                  outline: false,
                },
                {
                  name: "streak-right",
                  at: [0.8, -0.5, 0.6],
                  turn: [0, 0, -0.75],
                  shape: { kind: "sphere", size: [1.1, 0.3, 0.3] },
                  color: "#ffffff",
                  surface: "flat",
                  outline: false,
                },
              ],
            },
          ],
        }),
        goggleBridge(),
        ...pair({
          // A round cheek at each side of his face, low, at the height of his smile, cream with a lilac shade at its lower
          // edge (his design sheet). It stays in the outline of the head: at its edge, it looked like an ear muff.
          name: "cheek-right",
          ...onFace(12.2, -7.6, 0.6),
          shape: { kind: "sphere", size: [3.6, 4.5, 1] },
          color: CHEEK,
          surface: "flat",
          outline: false,
          parts: [
            {
              name: "blush-right",
              at: [0, -1.3, -0.3],
              shape: { kind: "sphere", size: [2.5, 2.1, 1] },
              color: BLUSH,
              surface: "flat",
              outline: false,
            },
          ],
        }),
        ...FACE,
        ...pair({
          // A long, thin antenna in a soft bow, out of the top of his head. Its tip bends out (his design sheet).
          name: "antenna-right",
          at: [4, 11, 3],
          turn: [0.25, 0, -0.35],
          shape: { kind: "capsule", radius: 0.45, length: 7.5 },
          shapeAt: [0, 3.75, 0],
          color: CHARCOAL,
          shine: 0,
          parts: [
            {
              name: "antenna-mid-right",
              at: [0, 7.5, 0],
              turn: [0.35, 0, -0.3],
              shape: { kind: "capsule", radius: 0.42, length: 6.8 },
              shapeAt: [0, 3.4, 0],
              color: CHARCOAL,
              shine: 0,
              parts: [
                {
                  name: "antenna-tip-right",
                  at: [0, 6.8, 0],
                  turn: [0.4, 0, -0.5],
                  shape: { kind: "capsule", radius: 0.45, length: 3.9 },
                  shapeAt: [0, 1.95, 0],
                  color: CHARCOAL,
                  shine: 0,
                },
              ],
            },
          ],
        }),
      ],
    },
    {
      // The gas tank on his back: a shell of dark glass with the yellow gas in it. The gas shows the pressure of the
      // tank. Thus the player needs no gauge in the cockpit.
      name: "tank",
      at: [0, -10, 12.5],
      shape: { kind: "capsule", radius: 4.6, length: 12 },
      color: TANK_GLASS,
      parts: [
        {
          // The gas. It gets shorter from the valve to the back end when the pressure goes down (`tankPose`).
          name: "tank-gas",
          at: [0, 0, 0.9],
          shape: { kind: "capsule", radius: 3.9, length: TANK_GAS_LENGTH - 2 * 3.9 },
          color: TANK,
          outline: false,
        },
        {
          // A red light over the whole tank. It blinks while the tank is locked. Without a lock, it has no size.
          name: "tank-alarm",
          at: [0, 0, 0.4],
          shape: { kind: "capsule", radius: 4.9, length: 12 },
          color: ALARM,
          surface: "flat",
          outline: false,
        },
        {
          name: "tank-band",
          at: [0, 1, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 4.7, tube: 0.9 },
          color: DARK_STEEL,
          outline: false,
        },
        {
          name: "tank-valve",
          at: [0, 11.5, 0],
          shape: { kind: "cylinder", radius: 1.7, length: 3 },
          color: STEEL,
        },
      ],
    },
    {
      // The spray nozzle. It comes out under his head and points forward. All streams of gas start at its tip.
      name: "nozzle",
      at: WEAPON_AT,
      shape: { kind: "cylinder", radius: 2, length: 12 },
      shapeAt: [0, 6, 0],
      color: STEEL,
      parts: [
        {
          name: "nozzle-tip",
          at: [0, 13, 0],
          shape: { kind: "cone", radius: 3.2, length: 4.5 },
          // The wide end of the cone points forward, like a spray head.
          shapeTurn: [Math.PI, 0, 0],
          color: DARK_STEEL,
          outline: false,
        },
      ],
    },
    LENS,
    CLOCK_PART,
    DRUM,
    {
      // The barrels of the "Kernspucker". Seven has one barrel for each stone of a shot: one, or
      // two with the double barrel. A barrel is longer and thicker than the spray nozzle.
      name: "barrel",
      at: WEAPON_AT,
      parts: [
        ...SEVEN_TOPS,
        ...Array.from({ length: MOST_BARRELS }, (_, index): Part => {
          const number = String(index + 1);
          return {
            name: `barrel-${number}`,
            shape: { kind: "cylinder", radius: 2.6, length: 18 },
            shapeAt: [0, 9, 0],
            color: GUNMETAL,
            parts: [
              {
                name: `muzzle-${number}`,
                at: [0, 18, 0],
                turn: [Math.PI / 2, 0, 0],
                shape: { kind: "torus", radius: 3, tube: 1.1 },
                color: BRASS,
                outline: false,
              },
            ],
          };
        }),
      ],
    },
    ...pair(wingPart("wing-right", true)),
    // A second picture of the wing at another moment of the beat. It makes the beat look fast.
    ...pair({ ...wingPart("wing-ghost-right", false), at: [13, 8, -10.5] }),
    ...pair({
      // The wing cover. At rest it lies closed on the back. In flight it opens up and out, as an open shell.
      name: "elytron-right",
      at: HINGE,
      shape: { kind: "shell", size: COVER, wrap: COVER_WRAP },
      shapeAt: COVER_AT,
      color: RED,
      // A small, weak glint: on his design sheet, the light on the shell is soft. The full glint was a hard white spot.
      shine: 0.1,
      parts: [
        // Ovals at the places of the back view of his sheet (the user: the spots were in the wrong places). A free space lies
        // between each two of them and the edge of the cover (the user: spots that touched looked wrong).
        coverSpot("spot-right-1", 15.5, 13.5, [3.6, 4.6]),
        coverSpot("spot-right-2", 9.6, 3.5, [4.3, 5.2]),
        coverSpot("spot-right-3", 14.6, -11.9, [4.2, 5.2]),
        seamSpot(),
        {
          // The seam: a thin dark line between the closed covers. A thin disc in the plane of the seam stands a little
          // out of the dome.
          name: "seam-right",
          at: COVER_AT,
          shape: { kind: "shell", size: [1.5, COVER[1] + 0.4, COVER[2] + 2.6], wrap: COVER_WRAP },
          color: SPOT,
          outline: false,
        },
        {
          // The flat lower side of the cover, in the dark red of a hollow.
          name: "cover-under-right",
          at: COVER_AT,
          shape: { kind: "shell", size: [COVER[0], COVER[1], -COVER_UNDER], wrap: COVER_WRAP },
          color: hollow(RED),
          shine: 0,
        },
        {
          // The hollow of the cover: a smaller half dome in the dome, and only its inner side shows. The open cover
          // looks as a hollow shell (the user). Before, a flat, dark disc closed the half dome, and it looked as a dark
          // stain. Without both, an open cover showed the dark outline in it, as a hole. The space between the two domes
          // holds the inner halves of the spots: from the hollow, the spots do not show.
          name: "cover-inside-right",
          at: COVER_AT,
          shape: {
            kind: "shell",
            size: [COVER[0] - 1.2, COVER[1] - 1.2, COVER[2] - 1.2],
            wrap: COVER_WRAP,
          },
          color: hollow(RED),
          inside: true,
          shine: 0,
          outline: false,
        },
      ],
    }),
    ...LEGS,
  ],
};

/**
 * The spots in the order in which Seven loses them. The spot in the middle is the last one. Its two halves lie on the
 * two wing covers.
 */
const SPOT_ORDER: readonly (readonly string[])[] = [
  ["spot-right-3"],
  ["spot-left-3"],
  ["spot-right-2"],
  ["spot-left-2"],
  ["spot-right-1"],
  ["spot-left-1"],
  ["spot-center-right", "spot-center-left"],
];

/**
 * The angles of an open wing cover: up from the back, a roll of its dome to the outside, and out to the side. It opens
 * nearly flat, and only so far that the drum on his back is just free (the user): covers far to the side were large in the
 * game and got in the way. Steep covers in a V, as on a photo from the front, hid the drum and showed less red.
 */
const COVER_LIFT = -0.15;
const COVER_ROLL = 0;
const COVER_SPREAD = 0.5;
/** A flare of the open covers (`extraSpread`) lifts them by this part of it, and spreads them by this part. */
const FLARE_LIFT = 1.5;
const FLARE_SPREAD = 0.5;
/** The angle of a wing in flight, back and out to the side: it comes out behind the open cover (a picture of the user). */
const WING_SPREAD = 1;
/** Squash and stretch at full speed: the gain in the direction of the flight, and the same loss across it. */
const STRETCH = 0.1;
/** The breath of Seven at rest: a small change of his width and length. */
const BREATH = 0.015;
/**
 * In flight, his head is a little higher than his feet (the user's idea, 2026-12-15): the camera sees more of the top of
 * his head and the glasses of his goggles. Sitting, he lies flat.
 */
const HOVER_PITCH = 0.3;
/** The largest angles of the lean into the flight. */
const LEAN_ROLL = 0.8;
const LEAN_PITCH = 0.35;
const LEAN_TURN = 0.22;

/**
 * How deep the weapon on the back (the drum or the tank) sinks when the wing covers close. In flight it lies between
 * the open covers: the player sees his weapon. Closed covers lie over it, as over the back of a real beetle (the user
 * saw the drum stick out of the closed covers).
 */
const BACK_GEAR_SINK = 10;

/** The length of the motion "surprise" (he sees the mechanic) and of the motion "land" (on her platform). */
const SURPRISE_SECONDS = 0.8;
const LAND_SECONDS = 0.7;

/**
 * The tricks before he lands at a workshop (the user's wish, 2026-12-09): "flip", a somersault forward, and "twist", a
 * somersault with a full twist. Their length in seconds.
 */
const FLIP_SECONDS = TRICK_SECONDS.flip;
const TWIST_SECONDS = TRICK_SECONDS.twist;

/**
 * A somersault forward in `seconds`, with `twists` full turns around his long axis at the same time. He rises in it:
 * he gets larger (seen from above, a higher thing is nearer), and his wing covers flare.
 */
function somersault(
  base: (open?: number, extraSpread?: number) => Pose,
  spotsPose: Pose,
  t: number,
  seconds: number,
  twists: number,
): FigurePose {
  const part = Math.min(t / seconds, 1);
  const turn = ease(part) * 2 * Math.PI;
  const rise = Math.sin(Math.PI * part);
  return {
    parts: addPoses(base(1, 0.25 * rise), spotsPose, {
      // A turn around the side axis brings his head down to the floor first: a somersault forward.
      body: { turn: [-turn, turn * twists, 0], grow: 1 + 0.35 * rise },
    }),
    flash: 0,
  };
}

/** The motion of the flight. All other motions lie on top of it. `open` is 1 for open wing covers, 0 for closed ones. */
function flight(
  time: number,
  side: number,
  forward: number,
  open: number,
  extraSpread: number,
): Pose {
  const flutter = wave(time, 11) * 0.035;
  const cover = (lean: number): PartPose => ({
    turn: [
      // A flare of the covers (a trick, the win, the spray) lifts them more than it spreads them: a spread took them into
      // the wings.
      (COVER_LIFT + flutter - extraSpread * FLARE_LIFT) * open,
      COVER_ROLL * open,
      (COVER_SPREAD + extraSpread * FLARE_SPREAD - lean * 0.14) * open,
    ],
  });
  const wing = (phase: number): PartPose => ({
    turn: [
      // The tip is a little up, and the beat up and down is small: a tip that hung down went through his fists, and a
      // larger beat put the wing through the open wing cover (the user saw it; `seven-shape.test.ts` measures it).
      (-0.15 + wave(time, 17, phase + 0.25) * 0.1) * open,
      0,
      (WING_SPREAD + wave(time, 17, phase) * 0.32) * open,
    ],
    // A closed wing is folded under the wing cover, where nobody sees it. A small wing at rest showed at his shoulders.
    grow: open,
  });
  const antenna = (phase: number, lean: number): PartPose => ({
    turn: [forward * 0.3, 0, wave(time, 2.3, phase) * 0.12 + lean * 0.3],
  });
  const leg = (phase: number): PartPose => ({ turn: [0, 0, wave(time, 3, phase) * 0.1] });
  // Squash and stretch: Seven gets longer in the direction of a fast flight and thinner across it, as a cartoon
  // figure does. Only a flight along x or y stretches him: a size along x and y cannot stretch on a slant, so a
  // slanted flight keeps his form. At rest, he breathes a little.
  const speed = Math.min(Math.hypot(side, forward), 1);
  const direction = speed === 0 ? 0 : (forward ** 2 - side ** 2) / (forward ** 2 + side ** 2);
  const stretch = speed * direction * STRETCH;
  const breath = wave(time, 1.2, 0.25) * BREATH;
  return addPoses(
    {
      body: {
        // Seven flies to the left: his left side goes down, and his head turns a little to the left.
        turn: [
          HOVER_PITCH * open - forward * LEAN_PITCH,
          side * LEAN_ROLL + wave(time, 0.9) * 0.03,
          -side * LEAN_TURN,
        ],
        move: [0, wave(time, 1.2) * 0.7, 0],
        grow: [1 - stretch + breath, 1 + stretch - breath, 1],
      },
      head: { turn: [0, 0, -side * 0.2] },
    },
    // The cover on the side of the lean stands a little less open.
    bothSides("elytron-right", cover(side), cover(-side)),
    {
      drum: { move: [0, 0, -BACK_GEAR_SINK * (1 - open)] },
      tank: { move: [0, 0, -BACK_GEAR_SINK * (1 - open)] },
    },
    bothSides("wing-right", wing(0)),
    bothSides("wing-ghost-right", wing(0.3)),
    // The antennas follow late: they point against the flight.
    bothSides("antenna-right", antenna(0, side), antenna(0.4, -side)),
    bothSides("leg-right-1", leg(0)),
    bothSides("leg-right-2", leg(0.3)),
    bothSides("leg-right-3", leg(0.6)),
  );
}

/** Hides the lost spots. During a hit, the spot that Seven lost last pops first. */
function spots(left: number, popTime: number | null): Pose {
  const pose: Pose = {};
  const lost = SPOT_ORDER.length - left;
  SPOT_ORDER.forEach((names, index) => {
    if (index >= lost) return;
    const pops = popTime !== null && index === lost - 1;
    const grow = pops
      ? keys(
          [
            [0, 1],
            [0.1, 1.9],
            [0.28, 0],
          ],
          popTime,
        )
      : 0;
    for (const name of names) pose[name] = { grow };
  });
  return pose;
}

/** Shows the weapon that Seven carries and hides the others. The drum shows the stones that are left. */
function gear(input: FigureInput): Pose {
  const level = input.level ?? 1;
  if (input.weapon === "dandelion") {
    // The ball shows the seeds that are left: full, it is round and white; with fewer seeds it is smaller, and its
    // tufts go away one by one. A bald clock shows only its green head.
    const full = input.ammoFull ?? DANDELION.magazine.rounds;
    const share = Math.min((input.ammo ?? full) / full, 1);
    const pose: Pose = {
      tank: { grow: 0 },
      nozzle: { grow: 0 },
      drum: { grow: 0 },
      barrel: { grow: 0 },
      lens: { grow: 0 },
      "clock-ball": { grow: share > 0 ? 0.45 + 0.55 * share : 0 },
    };
    for (let tuft = 1; tuft <= TUFTS; tuft++) {
      if (tuft > Math.ceil(share * TUFTS)) pose[`clock-tuft-${String(tuft)}`] = { grow: 0 };
    }
    return pose;
  }
  if (input.weapon === "lens") {
    // The glass gets a little larger with each level: the beam is wider and hotter.
    return {
      clock: { grow: 0 },
      tank: { grow: 0 },
      nozzle: { grow: 0 },
      drum: { grow: 0 },
      barrel: { grow: 0 },
      "lens-ring": { grow: 1 + 0.04 * (level - 1) },
    };
  }
  if (input.weapon !== "seeds") {
    // The spray head gets wider with each level: more streams of gas come out of it.
    return {
      lens: { grow: 0 },
      clock: { grow: 0 },
      drum: { grow: 0 },
      barrel: { grow: 0 },
      "nozzle-tip": { grow: [1 + 0.12 * (level - 1), 1, 1] },
    };
  }
  const full = input.ammoFull ?? SEED_SHOOTER.magazine.rounds;
  const ammo = Math.min(input.ammo ?? full, full);
  /** The number of stones that the figure shows. */
  const shown = Math.ceil((ammo / full) * STONES);
  // The drum turns a little with each shot.
  const pose: Pose = {
    lens: { grow: 0 },
    clock: { grow: 0 },
    tank: { grow: 0 },
    nozzle: { grow: 0 },
    drum: { turn: [0, 0, (-(ammo / full) * STONES * 2 * Math.PI) / OUTER_STONES] },
  };
  // One barrel for each stone of a shot, side by side as the stones fly. A long barrel is longer.
  const kind = input.barrel ?? "single";
  const { count, gap } = barrelOf(kind, seedsOf(level));
  for (let barrel = 1; barrel <= MOST_BARRELS; barrel++) {
    const move: Vec3 = [(barrel - 1 - (count - 1) / 2) * gap, 0, 0];
    pose[`barrel-${String(barrel)}`] =
      barrel > count
        ? { grow: 0 }
        : kind === "long"
          ? { move, grow: [1, LONG_BARREL, 1] }
          : { move };
  }
  // The attachment on the barrel, in front of the head: the head covers the lower part of the barrel.
  const top = input.top ?? "none";
  const along: Vec3 = [0, kind === "long" ? 9 : 6, 0];
  for (const each of ["fan", "crank"] as const) {
    pose[TOP_PART_NAMES[each]] = top === each ? { move: along } : { grow: 0 };
  }
  pose[SEVEN_CRANK_WHEEL] = { turn: [0, 0, input.crankTurn ?? 0] };
  for (let stone = 1; stone <= STONES; stone++) {
    // The stones with the low numbers are in the outer ring. They go first.
    if (stone <= STONES - shown) pose[`seed-${String(stone)}`] = { grow: 0 };
  }
  return pose;
}

/** The acorn cap shows only while Seven wears it. */
function cap(input: FigureInput): Pose {
  return input.cap === true ? {} : { cap: { grow: 0 } };
}

/**
 * The gas in the tank shows the pressure: it gets shorter from the valve to the back end. While the tank is locked,
 * a red light blinks over it, until the pressure is back.
 */
function tank(input: FigureInput): Pose {
  const pressure = Math.min(Math.max(input.pressure ?? 1, 0), 1);
  const blink = input.locked === true && Math.floor(input.time * ALARM_BLINKS * 2) % 2 === 0;
  return {
    "tank-gas": {
      grow: pressure > 0 ? [1, pressure, 1] : 0,
      // The back end of the gas stays in its place.
      move: [0, (-TANK_GAS_LENGTH / 2) * (1 - pressure), 0],
    },
    "tank-alarm": { grow: blink ? 1 : 0 },
  };
}

/**
 * With few spots left, the spots that are left beat as a heart: two fast beats, then a rest. The player sees the
 * danger on Seven himself. The sound has the heartbeat too.
 */
function heartbeat(input: FigureInput): Pose {
  if (input.spots <= 0 || input.spots > FEW_SPOTS) return {};
  const beat = keys(
    [
      [0, 1],
      [0.07, 1.55],
      [0.16, 1],
      [0.24, 1.35],
      [0.34, 1],
    ],
    (input.time * HEARTBEATS) % 1,
  );
  const pose: Pose = {};
  for (const name of SPOT_ORDER.slice(SPOT_ORDER.length - input.spots).flat()) {
    pose[name] = { grow: beat };
  }
  return pose;
}

/** The parts of each weapon that pop when Seven takes it. */
export const WEAPON_PARTS: Record<WeaponName, string[]> = {
  seeds: ["drum", "barrel"],
  spray: ["tank", "nozzle"],
  lens: ["lens"],
  dandelion: ["clock"],
};

/** The weapon that Seven takes pops up: it grows over its size and settles. The player sees the change on Seven. */
function switchPop(input: FigureInput): Pose {
  if (input.switched === undefined || input.switched >= SWITCH_SECONDS) return {};
  const size = keys(
    [
      [0, 0.3],
      [0.12, 1.35],
      [SWITCH_SECONDS, 1],
    ],
    input.switched,
  );
  const pose: Pose = {};
  for (const name of WEAPON_PARTS[input.weapon ?? "spray"]) pose[name] = { grow: size };
  return pose;
}

function motionPose(input: FigureInput): FigurePose {
  const { time, motion, motionTime: t } = input;
  const [side, forward] = input.lean;
  const base = (open = 1, extraSpread = 0) => flight(time, side, forward, open, extraSpread);

  switch (motion) {
    case "spray": {
      const recoil: Pose = { nozzle: { move: [0, -1.6 + wave(time, 28) * 0.5, 0] } };
      return {
        parts: addPoses(base(1, 0.08), spots(input.spots, null), recoil, {
          body: { move: [wave(time, 31) * 0.3, 0, 0] },
          tank: { grow: 1 + wave(time, 14) * 0.03 },
        }),
        flash: 0,
      };
    }
    case "shoot": {
      // The kick of one shot: the barrel and Seven jump back, and Seven gets short and wide for a moment.
      const kick = 1 - ease(t / 0.16);
      return {
        parts: addPoses(base(), spots(input.spots, null), {
          barrel: { move: [0, -4 * kick, 0] },
          body: { move: [0, -2 * kick, 0], grow: [1 + 0.07 * kick, 1 - 0.1 * kick, 1] },
          drum: { grow: 1 + 0.08 * kick },
        }),
        flash: 0,
      };
    }
    case "reload": {
      // The drum is empty: it lifts a little and spins two times, while the stones come back.
      const part = Math.min(t / 1.1, 1);
      return {
        parts: addPoses(base(), spots(input.spots, null), {
          drum: {
            turn: [0, 0, ease(part) * 4 * Math.PI],
            move: [0, 0, 2 * Math.sin(Math.PI * part)],
          },
        }),
        flash: 0,
      };
    }
    case "hit": {
      // A short squash, a wobble, and a blink that fades.
      const squash = keys(
        [
          [0, 0],
          [0.06, 1],
          [0.2, -0.25],
          [0.38, 0],
        ],
        t,
      );
      const fade = 1 - ease(t / 0.55);
      return {
        parts: addPoses(base(), spots(input.spots, t), {
          body: {
            turn: [0, 0, wave(t, 6) * 0.5 * fade],
            grow: [1 + 0.3 * squash, 1 - 0.22 * squash, 1],
          },
        }),
        flash: wave(t, 9) > 0 ? 0.85 * fade : 0,
      };
    }
    case "empty": {
      // The tank is empty: Seven shakes it.
      const shake = keys(
        [
          [0, 0],
          [0.08, 1],
          [0.55, 1],
          [0.8, 0],
        ],
        t,
      );
      return {
        parts: addPoses(base(), spots(input.spots, null), {
          tank: { turn: [0, 0, wave(t, 9) * 0.55 * shake], move: [0, 0, 3 * shake] },
          body: { turn: [0, 0, wave(t, 9, 0.5) * 0.08 * shake] },
        }),
        flash: 0,
      };
    }
    case "death": {
      // The wing covers close, and Seven spins and gets small.
      const open = 1 - ease(t / 0.35);
      const size = keys(
        [
          [0, 1],
          [0.15, 1.2],
          [1.2, 0],
        ],
        t,
      );
      return {
        parts: addPoses(base(open), spots(input.spots, null), {
          body: { turn: [0, 0, t * t * 9], grow: size },
        }),
        flash: 1 - ease(t / 0.25),
      };
    }
    case "surprise": {
      // He sees the mechanic: a jump up and back, he gets tall for a moment, his antennas stand straight up, and his
      // wing covers flare. Then he hovers again.
      const jump = keys(
        [
          [0, 0],
          [0.12, 1],
          [0.5, 0.35],
          [SURPRISE_SECONDS, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          base(1, 0.22 * jump),
          spots(input.spots, null),
          {
            body: { move: [0, 9 * jump, 0], grow: [1 - 0.1 * jump, 1 + 0.16 * jump, 1] },
            head: { turn: [-0.25 * jump, 0, 0] },
          },
          bothSides("antenna-right", { turn: [-0.5 * jump, 0, 0] }),
        ),
        flash: 0,
      };
    }
    case "land": {
      // He lands on the platform: the wing covers close, his body squashes a little when he sits down, and settles.
      const open = 1 - ease(Math.min(t / 0.35, 1));
      const squash = keys(
        [
          [0.25, 0],
          [0.33, 1],
          [0.5, -0.3],
          [LAND_SECONDS, 0],
        ],
        t,
      );
      return {
        parts: addPoses(base(open), spots(input.spots, null), {
          body: { grow: [1 + 0.14 * squash, 1 - 0.12 * squash, 1] },
        }),
        flash: 0,
      };
    }
    case "flip":
      return somersault(base, spots(input.spots, null), t, FLIP_SECONDS, 0);
    case "twist":
      return somersault(base, spots(input.spots, null), t, TWIST_SECONDS, 1);
    case "perch": {
      // He sits with closed wing covers and breathes.
      return {
        parts: addPoses(flight(time, 0, 0, 0, 0), spots(input.spots, null)),
        flash: 0,
      };
    }
    case "win": {
      // A barrel roll, then the wing covers flare.
      const roll = ease(t / 0.9) * 2 * Math.PI;
      const size = keys(
        [
          [0, 1],
          [0.45, 1.25],
          [0.9, 1],
        ],
        t,
      );
      const flare = keys(
        [
          [0.9, 0],
          [1.05, 0.3],
          [1.4, 0],
        ],
        t,
      );
      return {
        parts: addPoses(base(1, flare), spots(input.spots, null), {
          body: { turn: [0, roll, 0], grow: size },
        }),
        flash: 0,
      };
    }
    default:
      return { parts: addPoses(base(), spots(input.spots, null)), flash: 0 };
  }
}

export const seven: Figure = {
  name: "seven",
  label: "Seven",
  spec: { root },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "spray", label: "Sprühen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.6 },
    { name: "empty", label: "Tank leer", seconds: 0.8 },
    { name: "shoot", label: "Schuss", seconds: 0.16 },
    { name: "reload", label: "Nachladen", seconds: 1.1 },
    { name: "death", label: "Tod", seconds: 1.2 },
    { name: "win", label: "Sieg", seconds: 1.4 },
    { name: "surprise", label: "Überrascht", seconds: SURPRISE_SECONDS },
    { name: "land", label: "Landen", seconds: LAND_SECONDS },
    { name: "perch", label: "Sitzen", seconds: null },
    { name: "flip", label: "Salto", seconds: FLIP_SECONDS },
    { name: "twist", label: "Schraubensalto", seconds: TWIST_SECONDS },
  ],
  pose(input) {
    const motion = motionPose(input);
    return {
      parts: addPoses(
        motion.parts,
        cap(input),
        gear(input),
        tank(input),
        heartbeat(input),
        switchPop(input),
      ),
      flash: motion.flash,
    };
  },
};

/** True for a wing cover: it takes the color of the shell. */
const isShell = (name: string) => name.startsWith("elytron-");
/** True for the inner side of a wing cover: it takes the color of the shell, darker. */
const isHollow = (name: string) => name.startsWith("cover-inside-");
/** True for a spot on the back. */
const isSpot = (name: string) => name.startsWith("spot-");

/** A copy of a part and all its parts, with the colors of the back of a color choice. */
function recolor(part: Part, colors: ShellColors): Part {
  const color = isShell(part.name)
    ? colors.shell
    : isHollow(part.name)
      ? hollow(colors.shell)
      : isSpot(part.name)
        ? colors.spots
        : part.color;
  return {
    ...part,
    ...(color === undefined ? {} : { color }),
    ...(part.parts === undefined
      ? {}
      : { parts: part.parts.map((child) => recolor(child, colors)) }),
  };
}

/**
 * Seven in each color that the player can choose in the settings. Only the wing covers and the spots
 * change. The parts keep their names: the motions and the lost spots work as for the red Seven.
 */
const sevenIn = (color: SevenColor): Figure => ({
  ...seven,
  spec: { ...seven.spec, root: recolor(seven.spec.root, SHELL_COLORS[color]) },
});
export const SEVEN_FIGURES: Record<SevenColor, Figure> = {
  red: seven,
  yellow: sevenIn("yellow"),
  orange: sevenIn("orange"),
  "black-red": sevenIn("black-red"),
  "black-yellow": sevenIn("black-yellow"),
  "black-orange": sevenIn("black-orange"),
};
