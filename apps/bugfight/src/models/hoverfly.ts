import { HOVERFLY } from "../content/enemies.ts";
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

// The hover fly ("Schwebfliege"), the base enemy of chapter 3. The player sees it from above, as the wasp: +y is forward
// (its head), +z is up to the camera. The view turns the whole figure. Thus no pose moves the top part "body". The
// poses move "torso" and the parts under it.
//
// It is dressed as a wasp, and the details show that it is a fly: two huge red brown eyes that meet on its head, one
// pair of clear wings (with the two small knobs of a fly behind them), no waist, short feelers, and a flat back part
// in orange with black bands, a wide one and a thin one in turns. It does not bob: it stands still in the air. When it
// dies, its costume flies off: the bands.

const ORANGE = "#ffb21e";
const BLACK = "#1e1a1c";
const BRONZE = "#6f6a2c";
const BRONZE_LIGHT = "#b5ab52";
const LEMON = "#ffe04a";
const EYE = "#b5341c";
const EYE_LIGHT = "#ff8a5a";
const EYE_DARK = "#6e1a10";
const LEG = "#4a3416";
const WING = "#eaf6ff";
const PALE = "#f6ecc4";

/** The back part is a flat ellipsoid with this size, and its middle is this far behind the thorax. */
const ABDOMEN: Vec3 = [8.2, 11.5, 4.6];
const ABDOMEN_MIDDLE = -9.5;

/** The numbers of its bands, from the thorax back: the height `y`, and half of their width along the body. */
const BANDS = [
  { y: -2.8, wide: 1.6 },
  { y: -7.4, wide: 2.2 },
  { y: -10.6, wide: 0.7 },
  { y: -13.8, wide: 2 },
  { y: -16.8, wide: 0.6 },
  { y: -19, wide: 1.3 },
] as const;

/** A black band of the costume around the back part, a little larger than the back part there. */
function band(number: number, y: number, wide: number): Part {
  const along = (y - ABDOMEN_MIDDLE) / ABDOMEN[1];
  const part = Math.sqrt(Math.max(1 - along * along, 0.05));
  return {
    name: `band-${String(number)}`,
    at: [0, y, 0],
    shape: { kind: "sphere", size: [ABDOMEN[0] * part + 0.25, wide, ABDOMEN[2] * part + 0.3] },
    color: BLACK,
    outline: false,
  };
}

/** A thin leg of two parts, pulled in under the body. The angles are for the right side. */
function leg(name: string, at: Vec3, upper: number, lower: number, length: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 0.75, length },
    shapeAt: [0, length / 2 + 0.6, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, length + 1, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 0.6, length },
        shapeAt: [0, length / 2 + 0.5, 0],
        color: LEG,
      },
    ],
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [4.5, 6, -3], -0.95, 1.3, 5)),
        ...pair(leg("mid", [5.5, 1.5, -3], -1.6, -0.7, 5.5)),
        ...pair(leg("rear", [5, -2.5, -3], -2.1, -0.6, 7)),
        {
          // No waist: the flat back part sits close at the thorax.
          name: "abdomen",
          at: [0, -4, -0.4],
          shape: { kind: "sphere", size: ABDOMEN },
          shapeAt: [0, ABDOMEN_MIDDLE, 0],
          color: ORANGE,
          parts: BANDS.map(({ y, wide }, index) => band(index + 1, y, wide)),
        },
        {
          name: "thorax",
          at: [0, 1.5, 0],
          shape: { kind: "sphere", size: [8, 8, 6.4] },
          color: BRONZE,
          parts: [
            ...pair({
              // Two light stripes on the bronze back.
              name: "stripe-right",
              at: [2.5, 1.4, 5.2],
              turn: [0.05, 0, 0.06],
              shape: { kind: "capsule", radius: 0.8, length: 5.5 },
              color: BRONZE_LIGHT,
              outline: false,
            }),
            {
              // The yellow shield at the back edge of the thorax.
              name: "shield",
              at: [0, -6, 2.6],
              shape: { kind: "sphere", size: [4.8, 2.3, 2.6] },
              color: LEMON,
              outline: false,
            },
          ],
        },
        ...pair({
          // The knob of a fly, in place of a second wing.
          name: "knob-right",
          at: [6.4, -3.2, 3],
          turn: [0, 0, -2.1],
          shape: { kind: "capsule", radius: 0.5, length: 2.4 },
          shapeAt: [0, 1.6, 0],
          color: PALE,
          outline: false,
          parts: [
            {
              name: "knob-end-right",
              at: [0, 3.8, 0],
              shape: { kind: "sphere", size: [1.2, 1.2, 1.2] },
              color: PALE,
              outline: false,
            },
          ],
        }),
        ...pair({
          // The only pair of wings: clear, and spread wide to the sides.
          name: "wing-right",
          at: [5, 3.6, 4.6],
          turn: [0, 0, -1.85],
          shape: { kind: "sphere", size: [5, 13.5, 0.4] },
          shapeAt: [0, 13.2, 0],
          color: WING,
          surface: "wing",
        }),
        {
          name: "head",
          at: [0, 10.2, 0.4],
          shape: { kind: "sphere", size: [7.4, 4.6, 4.8] },
          color: LEMON,
          parts: [
            ...pair({
              // A huge eye: the two meet in the middle of the head.
              name: "eye-right",
              at: [4.2, 0.2, 1.8],
              turn: [0, 0, -0.18],
              shape: { kind: "sphere", size: [4.6, 5.2, 4.4] },
              color: EYE,
              shine: 1,
              parts: [
                {
                  name: "eye-shade-right",
                  at: [0.4, -1.6, 3],
                  turn: [0.35, 0.1, 0.2],
                  shape: { kind: "sphere", size: [2.7, 2, 1.5] },
                  color: EYE_DARK,
                  outline: false,
                },
                {
                  name: "eye-glint-right",
                  at: [0.2, 2, 3.7],
                  shape: { kind: "sphere", size: [1.5, 1.1, 0.7] },
                  color: EYE_LIGHT,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              // A short, thick feeler, as flies have.
              name: "feeler-right",
              at: [1.3, 4.6, 1.6],
              turn: [0, 0, -0.4],
              shape: { kind: "capsule", radius: 0.9, length: 1.8 },
              shapeAt: [0, 1.2, 0],
              color: BLACK,
            }),
            {
              // Its spout: from here come the drops.
              name: "spout",
              at: [0, 4.2, -0.6],
              shape: { kind: "capsule", radius: 1.1, length: 2 },
              shapeAt: [0, 1.2, 0],
              color: LEG,
            },
          ],
        },
      ],
    },
  ],
};

/** The hover fly is this much bigger than its parts. */
const SIZE = 1.32 * (HOVERFLY.radius / 19);

/**
 * The motion in the air: the body stands still, only the wings flicker. In a dart, it stretches along its way to the
 * side (`lean`), and the smear shows how fast it is.
 */
function hover(input: FigureInput): Pose {
  const { time } = input;
  const fast = Math.abs(input.lean[0]) ** 2;
  const blur = (phase: number): PartPose => ({
    turn: [0, wave(time, 31, phase) * 0.7, wave(time, 23, phase + 0.25) * 0.2],
  });
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  return addPoses(
    {
      torso: { grow: [SIZE * (1 + 0.32 * fast), SIZE * (1 - 0.14 * fast), SIZE] },
      // It steers with its back part: small, quick corrections.
      abdomen: { turn: [0, 0, wave(time, 0.7) * 0.06 + wave(time, 1.9, 0.3) * 0.03] },
      // It turns its head a little, then holds it: it looks around.
      head: {
        turn: [
          0,
          0,
          keys(
            [
              [0, -0.1],
              [0.12, 0.1],
              [1.4, 0.1],
              [1.52, -0.1],
            ],
            time % 2.8,
          ),
        ],
      },
    },
    bothSides("wing-right", blur(0)),
    bothSides("knob-right", swing(17, 0, 0.3), swing(17, 0.5, 0.3)),
    bothSides("feeler-right", swing(2.3, 0, 0.12), swing(2.3, 0.4, 0.12)),
    bothSides("leg-rear-right", swing(0.8, 0, 0.06), swing(0.8, 0.5, 0.06)),
  );
}

/**
 * It copies Seven: its legs hang out, its back part is up, and its eyes are wide. It is nearer to the player than its
 * block: a little larger. `amount`: from 0 to 1.
 */
function copying(amount: number): Pose {
  return addPoses(
    { torso: { grow: 1 + 0.14 * amount } },
    { abdomen: { turn: [0.25 * amount, 0, 0], grow: [1, 1 - 0.08 * amount, 1] } },
    bothSides("eye-right", { grow: 1 + 0.08 * amount }),
    bothSides("leg-front-right", { turn: [0, 0, 0.35 * amount] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.3 * amount] }),
  );
}

/** It pumps itself up for the string: the back part swells, the spout comes out. */
function loaded(amount: number): Pose {
  return addPoses(copying(1), {
    abdomen: { grow: [1 + 0.28 * amount, 1 + 0.04 * amount, 1 + 0.3 * amount] },
    spout: { grow: [1 + 0.5 * amount, 1 + 0.9 * amount, 1 + 0.5 * amount] },
  });
}

/** The bands of the costume fly off, each one in its own direction. `t`: the seconds since the death. */
function costumeOff(t: number): Pose {
  const off = ease(t / 0.45);
  return Object.fromEntries(
    BANDS.map((_, index) => {
      const side = index % 2 === 0 ? 1 : -1;
      const pose: PartPose = {
        move: [side * (9 + 3 * index) * off, (14 - 7 * index) * off, 6 * off],
        turn: [0, 0, side * 2.4 * off],
        grow: 1 + 0.35 * off,
      };
      return [`band-${String(index + 1)}`, pose];
    }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "enter":
      return {
        parts: addPoses(
          hover(input),
          bothSides("leg-front-right", { turn: [0, 0, -0.5] }),
          bothSides("leg-rear-right", { turn: [0, 0, -0.4] }),
        ),
        flash: 0,
      };
    case "shadow":
      return { parts: addPoses(hover(input), copying(ease(t / 0.2))), flash: 0 };
    case "warn": {
      // It blinks faster and faster, and it swells.
      const amount = ease(t / HOVERFLY.warnSeconds);
      const on = wave(t, 6 + 5 * amount, 0.25) > 0 ? 1 : 0;
      return { parts: addPoses(hover(input), loaded(amount)), flash: 0.8 * on };
    }
    case "shoot": {
      // Each drop pushes it: it jerks back, and its back part gets smaller.
      const { firstSeconds, everySeconds, drops } = HOVERFLY.string;
      const shot = (t - firstSeconds) / everySeconds;
      const left = 1 - Math.min(Math.max(shot / drops, 0), 1);
      const kick = shot >= 0 && shot < drops ? 1 - (shot % 1) : 0;
      return {
        parts: addPoses(hover(input), loaded(left), {
          torso: { move: [0, -2.4 * kick, 0] },
          spout: { grow: [1, 1 + 0.4 * kick, 1] },
        }),
        flash: 0,
      };
    }
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(hover(input), {
          torso: { grow: [1 + 0.25 * squash, 1 - 0.2 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // The costume bursts off. The fly without it spins away and gets small.
      const size = keys(
        [
          [0, 1],
          [0.1, 1.3],
          [0.2, 1.1],
          [0.6, 0],
        ],
        t,
      );
      const splay = ease(t / 0.15);
      return {
        parts: addPoses(
          hover(input),
          { torso: { turn: [0, 0, t * t * 26], grow: size } },
          costumeOff(t),
          bothSides("wing-right", { turn: [0, 0, 0.7 * splay] }),
          bothSides("leg-front-right", { turn: [0, 0, 0.6 * splay] }),
          bothSides("leg-rear-right", { turn: [0, 0, 0.6 * splay] }),
        ),
        flash: 1 - ease(t / 0.15),
      };
    }
    default:
      return { parts: hover(input), flash: 0 };
  }
}

export const hoverfly: Figure = {
  name: "hoverfly",
  label: "Schwebfliege",
  spec: { root },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "enter", label: "Einfliegen", seconds: null },
    { name: "shadow", label: "Nachahmen", seconds: null },
    { name: "warn", label: "Blinken", seconds: null },
    { name: "shoot", label: "Schießen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.6 },
  ],
  pose,
};
