import { TRICK_SECONDS } from "../content/campaign.ts";
import { SHELL_COLORS, type SevenColor, type ShellColors } from "../content/seven-colors.ts";
import { FEW_SPOTS } from "../content/tuning.ts";
import { barrelOf, DANDELION, SEED_SHOOTER, seedsOf, type WeaponName } from "../content/weapons.ts";
import { SEVEN_TOPS, TOP_PART_NAMES } from "./attachments.ts";
import { triggerPart, triggerPose } from "./triggers.ts";
import { acornCap } from "./talismans.ts";
import {
  gainGrow,
  pair,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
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

// The classic look of Seven (before version 76.0): the player can choose it in the settings (`content/seven-looks.ts`).
// Keep it as it is: new things on Seven go into both looks with the same part names (`seven-looks.test.ts`).
// Seven, the ladybug of the player, seen from above: +y is forward (his head), +z is up (his back, to the camera).
// He is about 77 field units wide with open wing covers.

const RED = "#e0241b";
const BLACK = "#1b1b22";
const BELLY = "#2a2a34";
const WHITE = "#f6f1e4";
const BRASS = "#d39a2f";
const LEATHER = "#6b4226";
const GLASS = "#9fe3ff";
const STEEL = "#aeb6c0";
const DARK_STEEL = "#3a3a44";
const TANK = "#f2c230";
const TANK_GLASS = "#2c3440";
const ALARM = "#ff2a1a";
const GUNMETAL = "#4a4f5c";
const STONE = "#c99a62";

/**
 * Seven has at most this number of barrels: one, and two with the double barrel. A higher level gives no more barrels
 * (the user's rule, 2026-12-13).
 */
const MOST_BARRELS = 3;
/** A long barrel is this much longer. */
const LONG_BARREL = 1.6;
/** A barrel goes this far back from the front of his head, under his shoulders. */
const BARREL_BACK = 14;

/** The length of the gas in a full tank, from end to end. */
const TANK_GAS_LENGTH = 19;
/** The blinks of the red light of a locked tank, per second. Less than 3 flashes per second is safe for the eyes. */
const ALARM_BLINKS = 2.5;
/** The beats of the heart of Seven per second, when he has few spots left: the spots that are left beat with it. */
const HEARTBEATS = 1.25;
/** The length of the pop of a weapon when Seven takes it. */
const SWITCH_SECONDS = 0.3;

/** The number of cherry stones in the drum. */
// The drum of the game holds 24 stones. That number of stones is too small to see on Seven.
// Thus the drum of the figure shows 12 stones, and each one stands for two.
const STONES = 12;
/** The stones lie in two rings. The outer ring has two of three stones. Seven shoots its stones first. */
const OUTER_STONES = Math.ceil((STONES * 2) / 3);

/**
 * The radii of one wing cover and the place of its center, relative to its hinge. The cover is a high, round dome,
 * as the shell of a real ladybug and of Seven on his design sheet: the light and the glint show its round form.
 */
const COVER: Vec3 = [12.5, 19.5, 9];
const COVER_AT: Vec3 = [7.5, -21, -1];

/** The radii of the back plate behind the head (the thorax). */
const THORAX: Vec3 = [14, 8, 9];
/** The radii of the head. */
const HEAD: Vec3 = [10.5, 8.8, 9.5];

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

/** A black spot that lies on a wing cover. `x` and `y` are relative to the center of the cover. */
function coverSpot(name: string, x: number, y: number): Part {
  const { at, face } = onSurface(COVER, x, y, 0);
  return {
    name,
    at: [COVER_AT[0] + at[0], COVER_AT[1] + at[1], COVER_AT[2] + at[2]],
    face,
    shape: { kind: "sphere", size: [3.7, 3.7, 0.9] },
    color: BLACK,
    outline: false,
  };
}

/**
 * A straight tube from one point to another: a capsule turned along the line. The joints of the feed tube use it.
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

/** The points of the feed tube: from the drum on the back, over the right flank, to the start of the barrel. */
const FEED_POINTS: Vec3[] = [
  [6, -3, 10],
  [13, 3, 6],
  [11.5, 18, 2],
  [3, 25, -1],
];

/**
 * The feed tube of the "Kernspucker": it brings the stones from the drum on his back, down over his right flank, to
 * the barrels under his head. Thus drum and barrels are one weapon (the user's wish). Brass rings hold the joints.
 */
const FEED: Part = {
  name: "feed",
  parts: [
    ...FEED_POINTS.slice(1).map((to, index) =>
      tube(`feed-${String(index + 1)}`, FEED_POINTS[index] ?? to, to, 1.7, GUNMETAL),
    ),
    ...FEED_POINTS.slice(1, -1).map((at, index): Part => ({
      name: `feed-joint-${String(index + 1)}`,
      at,
      shape: { kind: "sphere", size: [2.4, 2.4, 2.4] },
      color: BRASS,
      outline: false,
    })),
    {
      // The breech: the block where the tube meets the barrels.
      name: "breech",
      at: [0, 25, -1],
      shape: { kind: "sphere", size: [5, 3.4, 3.4] },
      color: GUNMETAL,
    },
  ],
};

/** The place of the trigger (`triggers.ts`): on his shield, between the drum and the head. */
const TRIGGER_AT: Vec3 = [0, 8, 15];

/** The number of white tufts on the rim of the dandelion clock. More seeds show more tufts. */
const TUFTS = 16;

/** The "Pusteblume" of Seven. The setup screen shows it alone too (`armory.ts`). */
const CLOCK_PART: Part = {
  // The "Pusteblume": a dandelion clock on a green stalk in front of his head, as the burning glass is. A puff blows
  // its seeds. The white ball gets smaller and balder while it loses its seeds.
  name: "clock",
  at: [0, 27, 1],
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
const LENS: Part = {
  // The "Brennglas": a burning glass on a short brass arm in front of his head. Its glass looks up, to the
  // camera and to the sun. The beam starts in the middle of the glass.
  name: "lens",
  at: [0, 27, 1],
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
const DRUM: Part = {
  // The drum of the "Kernspucker": a revolver drum that lies on his back, with its cherry stones.
  // Seven carries the tank or the drum. Thus the player sees his weapon at once.
  name: "drum",
  at: [0, -9, 12],
  shape: { kind: "cylinder", radius: 9, length: 6 },
  // The round side of the drum looks up, to the camera.
  shapeTurn: [Math.PI / 2, 0, 0],
  color: GUNMETAL,
  // No glint. On a flat face, the glint is nearly the same everywhere: on the turning stand of the setup screen, the
  // face flashed as a white disc, and where the glint was just at its edge, the strokes of the brush made a white
  // noise of spots on it (the user saw both).
  shine: 0,
  parts: [
    ...Array.from({ length: STONES }, (_, index): Part => {
      const outer = index < OUTER_STONES;
      const ring = outer ? OUTER_STONES : STONES - OUTER_STONES;
      const angle = ((outer ? index : index - OUTER_STONES) / ring) * 2 * Math.PI;
      const distance = outer ? 6.2 : 2.6;
      // The stones of one ring lie side by side. More stones are smaller stones.
      const size = Math.min(outer ? 1.9 : 1.6, ((Math.PI * distance) / ring) * 0.85);
      return {
        name: `seed-${String(index + 1)}`,
        at: [Math.sin(angle) * distance, Math.cos(angle) * distance, 3.2],
        shape: { kind: "sphere", size: [size, size, Math.min(size, 1.4)] },
        color: STONE,
        outline: false,
      };
    }),
  ],
};

const root: Part = {
  name: "body",
  parts: [
    {
      name: "abdomen",
      at: [0, -6, 0],
      shape: { kind: "sphere", size: [15, 20, 10] },
      color: BELLY,
      // A big, flat surface: a strong glint would look like a white stain.
      shine: 0.08,
    },
    {
      name: "thorax",
      at: [0, 14, 2],
      shape: { kind: "sphere", size: THORAX },
      color: BLACK,
      parts: pair({
        // The white patches at the front corners of the back plate, as on a real seven-spot ladybug. They stand a
        // little out, so that the open wing covers do not hide them.
        name: "patch-right",
        ...onSurface(THORAX, 10.5, 2.8, 0.8),
        shape: { kind: "sphere", size: [3.8, 2.7, 1] },
        color: WHITE,
        outline: false,
      }),
    },
    {
      // The small red plate between the hinges. It holds the spot in the middle, which Seven loses last.
      name: "plate",
      at: [0, 8, 9.5],
      shape: { kind: "sphere", size: [5.5, 6, 2.2] },
      color: RED,
      parts: [
        {
          name: "spot-center",
          at: [0, 0, 1.9],
          shape: { kind: "sphere", size: [2.9, 2.9, 0.8] },
          color: BLACK,
          outline: false,
        },
      ],
    },
    {
      // The big head of a cartoon hero. The camera sees its top: the big goggles are the face of Seven at the size
      // of the game. It stands a little high and forward: the open wing covers do not hide it.
      name: "head",
      at: [0, 25, 4],
      shape: { kind: "sphere", size: HEAD },
      color: BLACK,
      parts: [
        // The cap of an acorn (a talisman) sits on the back of his head, behind the goggles. It shows only while he wears
        // it (`cap()`).
        { ...acornCap("cap", 8.8, 0.5), at: [0, -7.6, 6.6], turn: [0.12, 0, 0] },
        {
          // The strap of the pilot goggles goes around the head.
          name: "strap",
          at: [0, 1.2, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 9.6, tube: 1 },
          color: LEATHER,
          outline: false,
        },
        ...pair({
          name: "goggle-right",
          ...onSurface(HEAD, 4.7, 1.2, 0.5),
          shape: { kind: "torus", radius: 4.5, tube: 1.6 },
          color: BRASS,
          shine: 0.8,
          parts: [
            {
              name: "lens-right",
              at: [0, 0, 0.3],
              shape: { kind: "sphere", size: [4, 4, 1.7] },
              color: GLASS,
              outline: false,
              parts: [
                {
                  name: "glint-right",
                  at: [-1.5, 1.6, 1.4],
                  shape: { kind: "sphere", size: [1.5, 1, 0.5] },
                  color: "#ffffff",
                  surface: "flat",
                  outline: false,
                },
              ],
            },
          ],
        }),
        ...pair({
          name: "antenna-right",
          at: [4.5, 6, 1],
          turn: [0, 0, -0.5],
          shape: { kind: "capsule", radius: 0.9, length: 8 },
          shapeAt: [0, 4.5, 0],
          color: BLACK,
          parts: [
            {
              name: "antenna-tip-right",
              at: [0, 9.5, 0],
              shape: { kind: "sphere", size: [1.7, 1.7, 1.7] },
              color: BLACK,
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
      at: [0, 26, -1],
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
    FEED,
    triggerPart(TRIGGER_AT),
    {
      // The barrels of the "Kernspucker". Seven has one barrel for each stone of a shot: one, or
      // two with the double barrel. A barrel is longer and thicker than the spray nozzle.
      name: "barrel",
      at: [0, 26, -1],
      parts: [
        ...SEVEN_TOPS,
        ...Array.from({ length: MOST_BARRELS }, (_, index): Part => {
          const number = String(index + 1);
          return {
            name: `barrel-${number}`,
            // It goes back under his shoulders: with two barrels, their ends showed beside his head (the user, 2026-12-23).
            shape: { kind: "cylinder", radius: 2.6, length: 18 + BARREL_BACK },
            shapeAt: [0, 9 - BARREL_BACK / 2, 0],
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
    ...pair({
      // The thin wing. At rest it lies straight back. In flight it stands out to the side and beats.
      name: "wing-right",
      at: [4, 9, 2],
      shape: { kind: "sphere", size: [8, 19, 0.5] },
      shapeAt: [3, -18, 0],
      color: "#eaf6ff",
      surface: "wing",
    }),
    ...pair({
      // A second picture of the wing at another moment of the beat. It makes the beat look fast.
      name: "wing-ghost-right",
      at: [4, 9, 1.5],
      shape: { kind: "sphere", size: [8, 19, 0.5] },
      shapeAt: [3, -18, 0],
      color: "#eaf6ff",
      surface: "wing",
    }),
    ...pair({
      // The wing cover. At rest it lies closed on the back, a little like a roof. In flight it stands open.
      name: "elytron-right",
      at: [3, 8.5, 8],
      turn: [0, 0.35, 0],
      shape: { kind: "sphere", size: COVER },
      shapeAt: COVER_AT,
      color: RED,
      parts: [
        coverSpot("spot-right-1", -2.3, 9.5),
        coverSpot("spot-right-2", 3.8, -1),
        coverSpot("spot-right-3", -1.7, -11.5),
      ],
    }),
    ...[
      { name: "leg-right-1", at: [11, 8, -4], turn: -1.1 },
      { name: "leg-right-2", at: [13, -3, -5], turn: -1.5 },
      { name: "leg-right-3", at: [11, -14, -5], turn: -2 },
    ].flatMap(({ name, at, turn }) =>
      pair({
        name,
        at: [at[0] ?? 0, at[1] ?? 0, at[2] ?? 0],
        turn: [0, 0, turn],
        shape: { kind: "capsule", radius: 1.1, length: 8 },
        shapeAt: [0, 4, 0],
        color: BLACK,
      }),
    ),
  ],
};

/** The spots in the order in which Seven loses them. The spot in the middle is the last one. */
const SPOT_ORDER = [
  "spot-right-3",
  "spot-left-3",
  "spot-right-2",
  "spot-left-2",
  "spot-right-1",
  "spot-left-1",
  "spot-center",
];

/** The angles of an open wing cover: up from the back, and out to the side. */
const COVER_LIFT = -0.42;
const COVER_SPREAD = 0.82;
/** The angle of a wing in flight, out to the side. */
const WING_SPREAD = 1.1;
/** Squash and stretch at full speed: the gain in the direction of the flight, and the same loss across it. */
const STRETCH = 0.1;
/** The breath of Seven at rest: a small change of his width and length. */
const BREATH = 0.015;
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
    turn: [(COVER_LIFT + flutter) * open, 0, (COVER_SPREAD + extraSpread - lean * 0.14) * open],
  });
  const wing = (phase: number): PartPose => ({
    turn: [
      wave(time, 17, phase + 0.25) * 0.22 * open,
      0,
      (WING_SPREAD + wave(time, 17, phase) * 0.32) * open,
    ],
    // A closed wing is under the wing cover.
    grow: 0.25 + 0.75 * open,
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
        turn: [-forward * LEAN_PITCH, side * LEAN_ROLL + wave(time, 0.9) * 0.03, -side * LEAN_TURN],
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

/**
 * Hides the lost spots. During a hit, the spot that Seven lost last pops first. A spot that came back pops too
 * (`spotGain`).
 */
function spots({ spots: left, spotGain }: FigureInput, popTime: number | null): Pose {
  const pose: Pose = {};
  const lost = SPOT_ORDER.length - left;
  const gained = spotGain === undefined ? undefined : SPOT_ORDER[lost];
  if (gained !== undefined) pose[gained] = { grow: gainGrow(spotGain ?? 0) };
  SPOT_ORDER.forEach((name, index) => {
    if (index >= lost) return;
    const pops = popTime !== null && index === lost - 1;
    pose[name] = {
      grow: pops
        ? keys(
            [
              [0, 1],
              [0.1, 1.9],
              [0.28, 0],
            ],
            popTime,
          )
        : 0,
    };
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
      feed: { grow: 0 },
      barrel: { grow: 0 },
      trigger: { grow: 0 },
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
      feed: { grow: 0 },
      barrel: { grow: 0 },
      trigger: { grow: 0 },
      "lens-ring": { grow: 1 + 0.04 * (level - 1) },
    };
  }
  if (input.weapon !== "seeds") {
    // The spray head gets wider with each level: more streams of gas come out of it.
    return {
      lens: { grow: 0 },
      clock: { grow: 0 },
      drum: { grow: 0 },
      feed: { grow: 0 },
      barrel: { grow: 0 },
      trigger: { grow: 0 },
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
  const { count, gap } = barrelOf(kind, seedsOf(level), input.barrelStep);
  for (let barrel = 1; barrel <= MOST_BARRELS; barrel++) {
    const move: Vec3 = [(barrel - 1 - (count - 1) / 2) * gap, 0, 0];
    // The swivel barrels (a setting) turn to the side of the flight.
    const turn: Vec3 = [0, 0, -(input.swivel ?? 0)];
    pose[`barrel-${String(barrel)}`] =
      barrel > count
        ? { grow: 0 }
        : kind === "long"
          ? { move, turn, grow: [1, LONG_BARREL, 1] }
          : { move, turn };
  }
  // The attachment on the barrel, in front of the head: the head covers the lower part of the barrel.
  const top = input.top ?? "none";
  const along: Vec3 = [0, kind === "long" ? 9 : 6, 0];
  for (const each of ["fan", "sight"] as const) {
    pose[TOP_PART_NAMES[each]] = top === each ? { move: along } : { grow: 0 };
  }
  Object.assign(pose, triggerPose(input));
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
  for (const name of SPOT_ORDER.slice(SPOT_ORDER.length - input.spots)) pose[name] = { grow: beat };
  return pose;
}

/** The parts of each weapon that pop when Seven takes it. */
const WEAPON_PARTS: Record<WeaponName, string[]> = {
  seeds: ["drum", "barrel", "trigger"],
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
        parts: addPoses(base(1, 0.08), spots(input, null), recoil, {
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
        parts: addPoses(base(), spots(input, null), {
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
        parts: addPoses(base(), spots(input, null), {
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
        parts: addPoses(base(), spots(input, t), {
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
        parts: addPoses(base(), spots(input, null), {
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
        parts: addPoses(base(open), spots(input, null), {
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
          spots(input, null),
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
        parts: addPoses(base(open), spots(input, null), {
          body: { grow: [1 + 0.14 * squash, 1 - 0.12 * squash, 1] },
        }),
        flash: 0,
      };
    }
    case "flip":
      return somersault(base, spots(input, null), t, FLIP_SECONDS, 0);
    case "twist":
      return somersault(base, spots(input, null), t, TWIST_SECONDS, 1);
    case "perch": {
      // He sits with closed wing covers and breathes.
      return {
        parts: addPoses(flight(time, 0, 0, 0, 0), spots(input, null)),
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
        parts: addPoses(base(1, flare), spots(input, null), {
          body: { turn: [0, roll, 0], grow: size },
        }),
        flash: 0,
      };
    }
    default:
      return { parts: addPoses(base(), spots(input, null)), flash: 0 };
  }
}

const seven: Figure = {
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

/** True for a part on the back that takes the color of the wing covers: the two covers and the plate between them. */
const isShell = (name: string) => name.startsWith("elytron-") || name === "plate";
/** True for a spot on the back. */
const isSpot = (name: string) => name.startsWith("spot-");

/** A copy of a part and all its parts, with the colors of the back of a color choice. */
function recolor(part: Part, colors: ShellColors): Part {
  const color = isShell(part.name) ? colors.shell : isSpot(part.name) ? colors.spots : part.color;
  return {
    ...part,
    ...(color === undefined ? {} : { color }),
    ...(part.parts === undefined
      ? {}
      : { parts: part.parts.map((child) => recolor(child, colors)) }),
  };
}

/**
 * Seven in each color that the player can choose in the settings. Only the wing covers, the plate and the spots
 * change. The parts keep their names: the motions and the lost spots work as for the red Seven.
 */
const sevenIn = (color: SevenColor): Figure => ({
  ...seven,
  spec: { ...seven.spec, root: recolor(seven.spec.root, classicColors(SHELL_COLORS[color])) },
});

/**
 * The new look of 76.0 has a deeper red and another black (`content/seven-colors.ts`). The classic look keeps its own
 * red and black in each color, as before.
 */
function classicColors({ shell, spots }: ShellColors): ShellColors {
  const classic = (color: string) =>
    color === SHELL_COLORS.red.shell ? RED : color === SHELL_COLORS.red.spots ? BLACK : color;
  return { shell: classic(shell), spots: classic(spots) };
}
export const CLASSIC_SEVEN_FIGURES: Record<SevenColor, Figure> = {
  red: seven,
  yellow: sevenIn("yellow"),
  orange: sevenIn("orange"),
  "black-red": sevenIn("black-red"),
  "black-yellow": sevenIn("black-yellow"),
  "black-orange": sevenIn("black-orange"),
};
