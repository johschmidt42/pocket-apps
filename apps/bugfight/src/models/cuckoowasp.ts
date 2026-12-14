import { CUCKOO_WASP } from "../content/cuckoowasps.ts";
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

// The cuckoo wasp ("Goldwespe"), a jewel: a blue green front and a ruby red back part, all of shining metal. The player
// sees it from above: +y is forward (the head), +z is up to the camera. The view turns the whole figure to its flight.
// Thus no pose moves the top part "body".
//
// It has three pictures in one figure, and a pose shows one of them: the flying wasp ("torso"), the ball of armor
// ("ball"), and the dizzy wasp on its back ("back"), with its pale, soft belly and its legs in the air.
//
// The metal is made as the one of the rose chafer: steps of color from the edge to the middle of each part, deep, clear
// and bright, then a white glint that slides with the time.

const DEEP_TEAL = "#0b4f7a";
const TEAL = "#0fa3a6";
const BRIGHT_TEAL = "#3fe0b4";
const VIOLET = "#3a4bc4";
const DEEP_RUBY = "#7d0f36";
const RUBY = "#d81e4c";
const BRIGHT_RUBY = "#ff6a3c";
const GLINT = "#f6fffb";
const LEG = "#123a5c";
const WING = "#cfe6ee";
const EYE = "#fffdf2";
const PUPIL = "#14141a";
const BELLY = "#ffe9cf";
const BELLY_LINE = "#e3b88f";
const STAR = "#cfefff";

/** One step of the metal: a flat ellipsoid that lies in the surface of its part. */
function step(name: string, at: Vec3, size: Vec3, color: string): Part {
  return { name, at, shape: { kind: "sphere", size }, color, outline: false };
}

function glint(name: string, at: Vec3, turn: number, length: number, radius: number): Part {
  return {
    name,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius, length },
    color: GLINT,
    surface: "flat",
    outline: false,
  };
}

/** A thin leg of two parts. The angles are for the right side: a negative angle points out to the right. */
function leg(prefix: string, at: Vec3, upper: number, lower: number): Part {
  return {
    name: `${prefix}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 1.1, length: 6 },
    shapeAt: [0, 3.5, 0],
    color: LEG,
    parts: [
      {
        name: `${prefix}-foot-right`,
        at: [0, 7, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 0.85, length: 6 },
        shapeAt: [0, 3.4, 0],
        color: LEG,
      },
    ],
  };
}

/** One segment of the ruby back part, in three steps of the metal. The segments overlap as plates of armor. */
function plate(number: number, at: Vec3, size: Vec3): Part {
  const [a, b, c] = size;
  const name = `plate-${String(number)}`;
  return {
    name,
    at,
    shape: { kind: "sphere", size },
    color: DEEP_RUBY,
    parts: [
      step(`${name}-ruby`, [0, 0.6, c * 0.3], [a * 0.84, b * 0.8, c * 0.78], RUBY),
      step(`${name}-bright`, [-a * 0.2, 1, c * 0.62], [a * 0.42, b * 0.5, c * 0.46], BRIGHT_RUBY),
    ],
  };
}

/** The flying wasp. */
const flying: Part = {
  name: "torso",
  parts: [
    ...pair(leg("front", [5, 8, -3], -0.9, 0.6)),
    ...pair(leg("mid", [7, 2, -3], -1.55, -0.3)),
    ...pair(leg("rear", [6, -3, -3], -2.2, -0.3)),
    {
      // The back part: short and round, without a long waist: it must close to a ball.
      name: "abdomen",
      at: [0, -4, 0],
      parts: [
        plate(3, [0, -17.5, -1], [7, 7, 5.6]),
        plate(2, [0, -12.5, 0.6], [9.8, 7.6, 7.4]),
        plate(1, [0, -6, 1.4], [10.6, 7.4, 8.2]),
        glint("ruby-glint", [-4.2, -9.5, 8.7], 0.2, 7, 1),
      ],
    },
    ...pair({
      name: "wing-right",
      at: [5.5, 5, 6],
      turn: [0, 0, -2.2],
      shape: { kind: "sphere", size: [5, 14.5, 0.5] },
      shapeAt: [0, 13.5, 0],
      color: WING,
      surface: "wing",
    }),
    ...pair({
      name: "hindwing-right",
      at: [5.5, 1, 5],
      turn: [0, 0, -2.65],
      shape: { kind: "sphere", size: [3.6, 9.5, 0.4] },
      shapeAt: [0, 9, 0],
      color: WING,
      surface: "wing",
    }),
    {
      // The thorax: a broad block of blue green metal, with a violet edge at its back.
      name: "thorax",
      at: [0, 5, 1],
      shape: { kind: "sphere", size: [10.6, 10, 8.6] },
      color: DEEP_TEAL,
      parts: [
        step("thorax-violet", [0, -5, 4.6], [7, 3.4, 3], VIOLET),
        step("thorax-teal", [0, 1.4, 2.6], [8.8, 7.6, 6.6], TEAL),
        step("thorax-bright", [-1.6, 2.6, 5.6], [5, 4.6, 3.8], BRIGHT_TEAL),
        glint("thorax-glint", [-3.6, 2.6, 9.4], 0.35, 4.4, 1.1),
        {
          // The seam between the neck shield and the middle of the thorax.
          name: "collar",
          at: [0, 5.4, 2.4],
          shape: { kind: "sphere", size: [8.6, 0.9, 5.6] },
          color: DEEP_TEAL,
          outline: false,
        },
      ],
    },
    {
      name: "head",
      at: [0, 16, 1.6],
      shape: { kind: "sphere", size: [8.4, 5.4, 5.6] },
      color: DEEP_TEAL,
      parts: [
        step("head-teal", [0, 0.4, 2.2], [6.2, 3.8, 3.9], TEAL),
        step("head-bright", [0, -0.4, 4.4], [2.8, 2, 1.6], BRIGHT_TEAL),
        ...pair({
          name: "eye-right",
          at: [5.6, 1.4, 2.8],
          shape: { kind: "sphere", size: [3, 3.3, 2.2] },
          color: EYE,
          surface: "flat",
          parts: [
            {
              name: "pupil-right",
              at: [-0.5, 1.2, 1.7],
              shape: { kind: "sphere", size: [1.5, 1.7, 0.7] },
              color: PUPIL,
              surface: "flat",
              outline: false,
            },
          ],
        }),
        ...pair({
          // The lid of a proud lady: it covers the back part of the eye.
          name: "lid-right",
          at: [5.6, -0.2, 4.6],
          turn: [0, 0, -1.35],
          shape: { kind: "capsule", radius: 1.4, length: 4.6 },
          color: VIOLET,
          outline: false,
        }),
        ...pair({
          name: "antenna-right",
          at: [2, 4, 1.6],
          turn: [0, 0, -0.4],
          shape: { kind: "capsule", radius: 0.8, length: 4 },
          shapeAt: [0, 2.4, 0],
          color: LEG,
          parts: [
            {
              name: "feeler-right",
              at: [0, 5, 0],
              turn: [0, 0, -0.8],
              shape: { kind: "capsule", radius: 0.75, length: 6 },
              shapeAt: [0, 3.4, 0],
              color: LEG,
            },
          ],
        }),
      ],
    },
  ],
};

/** The ball: about as big as in the sim, in the units of the figure. */
const BALL = 19;

/** A dark seam around the ball, at this place along its long axis. */
function seam(number: number, x: number): Part {
  return {
    name: `seam-${String(number)}`,
    at: [x, 0, 0],
    turn: [0, Math.PI / 2, 0],
    shape: { kind: "torus", radius: Math.sqrt(BALL * BALL - x * x) - 0.3, tube: 0.9 },
    color: "#1b1530",
    outline: false,
  };
}

/** A bright patch on the ball. They let the player see that it rolls. */
function patch(number: number, direction: Vec3, size: number, color: string): Part {
  const length = Math.hypot(...direction);
  const out = (value: number) => (value / length) * (BALL - 0.5);
  return {
    name: `patch-${String(number)}`,
    at: [out(direction[0]), out(direction[1]), out(direction[2])],
    face: direction,
    shape: { kind: "sphere", size: [size, size, 1.3] },
    color,
    outline: false,
  };
}

/** The ball of armor: one half blue green, one half ruby, with seams. It rolls; the light on it stays. */
const ball: Part = {
  name: "ball",
  parts: [
    {
      name: "ball-roll",
      parts: [
        {
          name: "ball-teal",
          shape: { kind: "half", size: [BALL, BALL, BALL] },
          color: TEAL,
          outline: false,
        },
        {
          name: "ball-ruby",
          shape: { kind: "half", size: [-BALL, BALL, BALL] },
          color: RUBY,
          outline: false,
        },
        seam(1, 0),
        seam(2, 10),
        seam(3, -8),
        seam(4, -14.5),
        ...[
          [4.5, 1, 1],
          [4.5, -1, -0.6],
          [4.5, 0.2, -1.2],
          [14, 1, 0.2],
        ].map(([x = 0, y = 0, z = 0], index) =>
          patch(index + 1, [x, y * 18, z * 18], 4.2, BRIGHT_TEAL),
        ),
        ...[
          [-4.5, 1, 0.8],
          [-4.5, -0.9, 0.7],
          [-4.5, 0, -1.2],
          [-11, 0.9, -0.5],
          [-11, -0.6, 1],
        ].map(([x = 0, y = 0, z = 0], index) =>
          patch(index + 5, [x, y * 18, z * 18], 3.8, BRIGHT_RUBY),
        ),
      ],
    },
    {
      // The dark edge of the ball. The two halves have no outline: it would show at their flat sides.
      name: "ball-edge",
      at: [0, 0, -1],
      shape: { kind: "torus", radius: BALL, tube: 1.5 },
      color: "#1b1530",
      outline: false,
    },
    glint("ball-glint", [-8, 9, BALL], -0.85, 6.5, 2.2),
    {
      name: "ball-spark",
      at: [-13.2, 2.4, BALL - 2],
      shape: { kind: "sphere", size: [1.8, 1.8, 0.5] },
      color: GLINT,
      surface: "flat",
      outline: false,
    },
    {
      // A bright ring that flashes out at each hit: the stone bounced off.
      name: "ball-ring",
      at: [0, 0, 2],
      shape: { kind: "torus", radius: BALL + 3, tube: 1.6 },
      color: GLINT,
      surface: "flat",
      outline: false,
    },
  ],
};

/** The dizzy wasp on its back: the soft, pale belly in a rim of armor, the legs in the air, and stars around it. */
const back: Part = {
  name: "back",
  parts: [
    ...pair({
      name: "limp-wing-right",
      at: [5, 5, -4],
      turn: [0, 0, -1.95],
      shape: { kind: "sphere", size: [5, 14, 0.5] },
      shapeAt: [0, 13.5, 0],
      color: WING,
      surface: "wing",
    }),
    {
      name: "back-abdomen",
      at: [0, -11, 0],
      shape: { kind: "sphere", size: [11.4, 12.5, 6.5] },
      color: RUBY,
      parts: [
        {
          name: "soft-belly",
          at: [0, 0.6, 3.6],
          shape: { kind: "sphere", size: [8.4, 9.6, 5] },
          color: BELLY,
          shine: 0,
        },
        ...[4.6, 0, -4.4].map((y, index): Part => ({
          name: `belly-line-${String(index + 1)}`,
          at: [0, y, 8],
          shape: { kind: "capsule", radius: 0.6, length: 8 - Math.abs(y) * 0.6 },
          shapeTurn: [0, 0, Math.PI / 2],
          color: BELLY_LINE,
          outline: false,
        })),
      ],
    },
    {
      name: "back-thorax",
      at: [0, 5, 0],
      shape: { kind: "sphere", size: [10.6, 9.6, 6.5] },
      color: TEAL,
      parts: [
        {
          name: "soft-chest",
          at: [0, -0.6, 3.6],
          shape: { kind: "sphere", size: [7, 6.6, 4.4] },
          color: BELLY,
          shine: 0,
        },
      ],
    },
    ...pair(leg("up-front", [4, 7, 8], -0.75, 1.1)),
    ...pair(leg("up-mid", [5.4, 2, 8], -1.4, 1.2)),
    ...pair(leg("up-rear", [5, -3, 8], -2.1, 1)),
    {
      name: "back-head",
      at: [0, 16, 1],
      shape: { kind: "sphere", size: [8.4, 6, 5.6] },
      color: TEAL,
      parts: [
        ...pair({
          name: "dizzy-eye-right",
          at: [4, 0.6, 4.4],
          shape: { kind: "sphere", size: [3.5, 3.6, 1.6] },
          color: EYE,
          surface: "flat",
          parts: [
            {
              name: "dizzy-pupil-right",
              at: [0, 0, 1.6],
              shape: { kind: "sphere", size: [1.1, 1.1, 0.5] },
              color: PUPIL,
              surface: "flat",
              outline: false,
            },
          ],
        }),
        ...pair({
          name: "limp-antenna-right",
          at: [2.4, 4.6, 0],
          turn: [0, 0, -0.9],
          shape: { kind: "capsule", radius: 0.8, length: 8 },
          shapeAt: [0, 4.6, 0],
          color: LEG,
        }),
      ],
    },
    {
      name: "stars",
      at: [0, 8, 14],
      parts: [0, 1, 2, 3].map((index): Part => ({
        name: `star-${String(index + 1)}`,
        at: [Math.cos((index * Math.PI) / 2) * 21, Math.sin((index * Math.PI) / 2) * 21, 0],
        parts: [0, 1].map((bar): Part => ({
          // Two thin diamonds, one across the other: a star with four points.
          name: `star-${String(index + 1)}-${String(bar + 1)}`,
          turn: [0, 0, (bar * Math.PI) / 2],
          shape: { kind: "sphere", size: [1.2, 5, 0.6] },
          color: STAR,
          surface: "flat",
          outline: false,
        })),
      })),
    },
  ],
};

const root: Part = { name: "body", parts: [flying, ball, back] };

/** The figure is this much larger than its parts: its ball has the radius of the ball in the sim. */
const SIZE = CUCKOO_WASP.ballRadius / BALL;

/** Shows the three pictures with these sizes: the flying wasp, the ball and the wasp on its back. */
function pictures(wasp: number, round: number, dizzy: number): Pose {
  return {
    torso: { grow: wasp * SIZE },
    ball: { grow: round * SIZE },
    back: { grow: dizzy * SIZE },
  };
}

/** The motion in the air: fast wings, and the light slides over the metal. */
function flight(input: FigureInput): Pose {
  const { time } = input;
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  const slide = wave(time, 0.8);
  const blink = (time + 0.7) % 3.1 < 0.1 ? 0.2 : 1;
  return addPoses(
    {
      torso: { turn: [0, wave(time, 0.8) * 0.22, 0] },
      abdomen: { turn: [0, 0, wave(time, 1.5) * 0.12], grow: [1, 1 + wave(time, 2.4) * 0.03, 1] },
      "ruby-glint": { move: [4 + slide * 4, slide * 1.5, 0] },
      "thorax-glint": { move: [3.4 + slide * 3.6, -slide, 0] },
      "thorax-bright": { move: [1.6 + slide * 1.8, 0, 0] },
    },
    bothSides("wing-right", { turn: [0, wave(time, 24) * 0.7, wave(time, 24, 0.25) * 0.18] }),
    bothSides("hindwing-right", {
      turn: [0, wave(time, 24, 0.1) * 0.6, wave(time, 24, 0.35) * 0.15],
    }),
    bothSides("eye-right", { grow: [1, blink, 1] }),
    bothSides("antenna-right", swing(2.2, 0, 0.14), swing(2.2, 0.4, 0.14)),
    bothSides("front-right", swing(1.2, 0, 0.1), swing(1.2, 0.5, 0.1)),
    bothSides("rear-right", swing(1.2, 0.5, 0.1), swing(1.2, 1, 0.1)),
  );
}

/** The dizzy wasp: it rocks on its back, its legs kick, its pupils go round, and the stars circle. */
function dizzyPose(t: number): Pose {
  const left = CUCKOO_WASP.dizzySeconds - t;
  // In the last part, it shakes itself awake.
  const shake = left < CUCKOO_WASP.shakeSeconds ? wave(t, 14) : 0;
  const kick = (phase: number): PartPose => ({ turn: [0, 0, wave(t, 2.6, phase) * 0.45] });
  const circle = (phase: number): PartPose => ({
    move: [Math.cos(t * 10 + phase) * 1.5, Math.sin(t * 10 + phase) * 1.5, 0],
  });
  const breath = wave(t, 1.8) * 0.04;
  return addPoses(
    {
      back: { turn: [0, 0, wave(t, 0.7) * 0.28 + shake * 0.12], move: [shake * 1.6, 0, 0] },
      "soft-belly": { grow: [1 + breath, 1 - breath, 1] },
      stars: { turn: [0, 0, t * 3.2] },
    },
    Object.fromEntries(
      [1, 2, 3, 4].map((star) => [
        `star-${String(star)}`,
        { turn: [0, 0, -t * 5], grow: 0.85 + 0.25 * wave(t, 1.6, star / 4) } satisfies PartPose,
      ]),
    ),
    bothSides("up-front-right", kick(0), kick(0.5)),
    bothSides("up-mid-right", kick(0.35), kick(0.85)),
    bothSides("up-rear-right", kick(0.7), kick(0.2)),
    bothSides("dizzy-pupil-right", circle(0), circle(2)),
    bothSides("limp-wing-right", { turn: [0, 0, wave(t, 0.7) * 0.1] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const flying = (motion: Pose, flash = 0): FigurePose => ({
    parts: addPoses(flight(input), pictures(1, 0, 0), motion),
    flash,
  });
  switch (input.motion) {
    case "fly":
      // In its fast flight, it is long and narrow.
      return flying({ torso: { grow: [0.94, 1.08, 1] } });
    case "aim": {
      // The warning: it brakes, spreads its wings, lifts its ruby back part, and shines brighter and brighter.
      const up = ease(t / 0.18);
      const shine = wave(t, 5, 0.25) > 0 ? 1 : 0;
      return flying(
        addPoses(
          {
            torso: { grow: [1 + 0.1 * up, 1 - 0.06 * up, 1], move: [wave(t, 19) * 0.5 * up, 0, 0] },
            abdomen: { grow: 1 + 0.16 * up },
          },
          bothSides("wing-right", { turn: [0, 0, 0.75 * up] }),
        ),
        0.65 * shine,
      );
    }
    case "roll": {
      // It snaps shut: the body shrinks to its middle, and the ball jumps out of it and swings to its size.
      const shut = ease(t / 0.09);
      const size = keys(
        [
          [0, 0.4],
          [0.09, 1.22],
          [0.18, 0.94],
          [0.26, 1],
        ],
        t,
      );
      const hurt = input.hurt ?? 0;
      return {
        parts: addPoses(pictures(1 - shut, size, 0), {
          "ball-roll": { turn: input.roll ?? [input.time * 5, 0, 0.5] },
          ball: { grow: [1 + 0.12 * hurt, 1 - 0.1 * hurt, 1] },
          "ball-ring": { grow: hurt > 0 ? 0.8 + 0.55 * (1 - hurt) : 0 },
          "ball-glint": { grow: 1 + 0.15 * wave(input.time, 2) },
        }),
        flash: 0.55 * hurt,
      };
    }
    case "dizzy": {
      // The ball pops open.
      const open = keys(
        [
          [0, 0.5],
          [0.12, 1.2],
          [0.24, 1],
        ],
        t,
      );
      return {
        parts: addPoses(pictures(0, 1 - ease(t / 0.08), open), dizzyPose(t)),
        flash: 0.5 * (1 - ease(t / 0.15)),
      };
    }
    case "hit": {
      // Only the soft, dizzy wasp shows a hit: the others roll up.
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(pictures(0, 0, 1), dizzyPose(input.time % 1.5), {
          back: { grow: [1 + 0.2 * squash, 1 - 0.16 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // It swells as glass under pressure, and breaks: the splinters are the effect.
      const size = keys(
        [
          [0, 1],
          [0.1, 1.35],
          [0.18, 0],
        ],
        t,
      );
      return { parts: addPoses(pictures(0, 0, size), dizzyPose(input.time % 1.5)), flash: 1 };
    }
    default:
      return flying({});
  }
}

export const cuckoowasp: Figure = {
  name: "cuckoowasp",
  label: "Goldwespe",
  spec: { root, shine: 0.9 },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "fly", label: "Fliegen", seconds: null },
    { name: "aim", label: "Zielen", seconds: null },
    { name: "roll", label: "Kugel", seconds: null },
    { name: "dizzy", label: "Benommen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
