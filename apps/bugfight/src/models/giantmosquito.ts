import { BOSS_DEATH } from "../content/boss-death.ts";
import { GIANT_MOSQUITO } from "../content/giantmosquito.ts";
import { BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
import {
  ANGRY,
  bossEye,
  bossFlash,
  DAZED,
  face,
  FURIOUS,
  mixMood,
  PROUD,
  restMood,
} from "./boss-face.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import {
  addPoses,
  bothSides,
  clamp,
  ease,
  keys,
  wave,
  type PartPose,
  type Pose,
  type Vec3,
} from "./pose.ts";

// The giant mosquito ("Die Riesenmücke", Aedes: a yellow fever mosquito), the boss of chapter 4. The player sees her from
// above. She is slim and hunchbacked, black and silver: the silver lyre on her breast and the white bands on her six endless
// legs are the real signs of her kind. Two narrow wings with scales, feathered antennas, and a long needle in a sheath.
//
// Her head is at -y: at rest she faces Seven, down the screen. The tip of her needle is `GIANT_MOSQUITO.stab.reach` in front
// of her middle. Her belly is a thin skin between black plates. `ripe` fills it with red light, from 0 to 1: the skin
// swells out between the plates, as at a real mosquito that drank. `stolen`: the spots that she stole from Seven: they lie in
// her belly. `wear`: 1 = her eggs show in her belly (phase 2 and 3), 2 = she lost scales of her wings (phase 4), 3 = her
// wings are torn and a leg is broken (phase 5).

const BLACK = "#191c2b";
const BLACK_LIGHT = "#343a55";
const SILVER = "#dfe7f5";
const SILVER_DARK = "#8f9cba";
const WING = "#b9cbe6";
const VEIN = "#27304c";
const NEEDLE = "#f1f6ff";
const SKIN = "#5a3a52";
const BLOOD = "#d3122e";
const BLOOD_LIGHT = "#ff5b52";
const EGG = "#efe6cf";
const SWEAT = "#cdeeff";

/** The figure is this much larger than its parts. */
const SIZE = 2.6;
/** The size of her face. */
const FACE = 0.6;

/** The lengths of the four parts of a leg. */
const LEG = [23, 25, 17, 17] as const;

type Turns = readonly [number, number, number, number];

/** The six legs: their hip, and the directions of their four parts (0 is back, negative is to her right side). */
const LEGS = {
  rear: { at: [5.4, 5, -3], turns: [-1, -0.42, -0.62, -1.15], long: 1.14 },
  mid: { at: [7, 0, -3], turns: [-1.32, -1.86, -1.7, -1.2], long: 1 },
  front: { at: [5.6, -5.6, -2], turns: [-2.02, -2.78, -2.62, -2.1], long: 0.96 },
} as const satisfies Record<string, { at: Vec3; turns: Turns; long: number }>;
type LegName = keyof typeof LEGS;
const LEG_NAMES = ["rear", "mid", "front"] as const satisfies readonly LegName[];

/** An endless, thin leg with white bands at its joints. It bends as a bow. The angles are for the right side. */
function leg(name: LegName): Part {
  const { at, turns, long } = LEGS[name];
  const [upper, lower, foot, toe] = [LEG[0] * long, LEG[1] * long, LEG[2] * long, LEG[3] * long];
  const band = (part: string, y: number, length: number, radius: number): Part => ({
    name: `${part}-${name}-right`,
    at: [0, y, 0],
    shape: { kind: "capsule", radius, length },
    color: SILVER,
    outline: false,
  });
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turns[0]],
    shape: { kind: "capsule", radius: 1.35, length: upper - 2 },
    shapeAt: [0, upper / 2, 0],
    color: BLACK,
    parts: [
      band("knee", upper - 0.6, 1.6, 1.55),
      {
        name: `shin-${name}-right`,
        at: [0, upper, 0],
        turn: [0, 0, turns[1] - turns[0]],
        shape: { kind: "capsule", radius: 1.05, length: lower - 2 },
        shapeAt: [0, lower / 2, 0],
        color: BLACK,
        parts: [
          band("shinband", lower * 0.5, 3.2, 1.2),
          {
            name: `foot-${name}-right`,
            at: [0, lower, 0],
            turn: [0, 0, turns[2] - turns[1]],
            shape: { kind: "capsule", radius: 0.85, length: foot },
            shapeAt: [0, foot / 2, 0],
            color: BLACK,
            parts: [
              band("footband", foot * 0.12, 3.2, 1),
              {
                name: `toe-${name}-right`,
                at: [0, foot, 0],
                turn: [0, 0, turns[3] - turns[2]],
                shape: { kind: "capsule", radius: 0.7, length: toe },
                shapeAt: [0, toe / 2, 0],
                color: BLACK,
                parts: [band("toeband", toe * 0.1, 2.8, 0.88), band("tip", toe * 0.88, 3.4, 0.82)],
              },
            ],
          },
        ],
      },
    ],
  };
}

/** A narrow wing with dark veins, and silver scales along its rear edge. It points to +y: its tip can tear off. */
const WING_PART: Part = {
  name: "wing-right",
  at: [6, 1, 8],
  turn: [0, 0, -0.72],
  parts: [
    {
      name: "blade-right",
      at: [0, 20, 0],
      shape: { kind: "sphere", size: [6.2, 21, 0.5] },
      color: WING,
      surface: "wing",
    },
    ...[
      { name: "a", x: 4.6, y: 21, turn: 0.05, length: 36, radius: 0.8 },
      { name: "b", x: 0.4, y: 21, turn: 0.02, length: 34, radius: 0.42 },
      { name: "c", x: -2.7, y: 17, turn: -0.12, length: 24, radius: 0.38 },
    ].map(({ name, x, y, turn, length, radius }): Part => ({
      name: `vein-${name}-right`,
      at: [x, y, 0.5],
      turn: [0, 0, turn],
      shape: { kind: "capsule", radius, length },
      color: VEIN,
      outline: false,
    })),
    ...[10, 20, 30].map((y, index): Part => ({
      name: `scale-${String(index)}-right`,
      at: [-5.6, y, 0.4],
      turn: [0, 0, 0.5],
      shape: { kind: "sphere", size: [1.1, 3.2, 0.5] },
      color: SILVER,
      outline: false,
    })),
    {
      name: "wingtip-right",
      at: [0, 38, 0],
      shape: { kind: "sphere", size: [5.8, 14, 0.5] },
      shapeAt: [0, 6, 0],
      color: WING,
      surface: "wing",
      parts: [
        {
          name: "vein-d-right",
          at: [3.4, 7, 0.5],
          turn: [0, 0, 0.22],
          shape: { kind: "capsule", radius: 0.6, length: 15 },
          color: VEIN,
          outline: false,
        },
        {
          name: "vein-e-right",
          at: [-0.6, 6, 0.5],
          turn: [0, 0, -0.1],
          shape: { kind: "capsule", radius: 0.35, length: 14 },
          color: VEIN,
          outline: false,
        },
      ],
    },
  ],
};

/** Her belly: its middle is this far behind her waist, with this size while it is empty. */
const BELLY: Vec3 = [6, 24, 5.4];
const BELLY_MIDDLE = 25;
/** The plates on her back part: their place from the waist. */
const PLATES = [6, 14, 22, 30, 38, 44.5] as const;

/** A black plate with its silver edge, across the top of her belly. */
function plate(y: number, index: number): Part {
  const along = (y - BELLY_MIDDLE) / BELLY[1];
  const part = Math.sqrt(Math.max(1 - along * along, 0.12));
  const wide = BELLY[0] * part + 0.8;
  const high = BELLY[2] * part + 0.9;
  return {
    name: `plate-${String(index)}`,
    at: [0, y, 0],
    shape: { kind: "sphere", size: [wide, 3.9, high] },
    color: BLACK,
    shine: 0.6,
    parts: [
      {
        name: `stripe-${String(index)}`,
        at: [0, -2.2, 0.2],
        shape: { kind: "sphere", size: [wide * 0.97, 1.3, high] },
        color: SILVER,
        outline: false,
      },
    ],
  };
}

/** The places of the spots that she stole, in her belly. */
const STOLEN: readonly Vec3[] = [
  [0, 16, 0],
  [0.5, 27, 0],
  [-0.5, 37, 0],
];

const BELLY_PART: Part = {
  name: "belly",
  at: [0, 9, -1],
  parts: [
    {
      name: "skin",
      at: [0, BELLY_MIDDLE, 0],
      shape: { kind: "sphere", size: BELLY },
      color: SKIN,
      surface: "soft",
    },
    {
      name: "blood",
      at: [0, BELLY_MIDDLE, 0],
      shape: { kind: "sphere", size: [17, 25.5, 13] },
      color: BLOOD,
      surface: "soft",
      shine: 1,
      flash: false,
    },
    {
      name: "blood-light",
      at: [0, BELLY_MIDDLE - 1, 9],
      shape: { kind: "sphere", size: [9.5, 17.5, 4.8] },
      color: BLOOD_LIGHT,
      surface: "flat",
      outline: false,
      flash: false,
    },
    ...[0, 1, 2].flatMap((index) =>
      pair({
        name: `egg-${String(index)}-right`,
        at: [4.6 - index * 0.7, 18 + index * 8, 2.4],
        turn: [0, 0, -0.35],
        shape: { kind: "sphere", size: [2.5, 4.2, 2.4] },
        color: EGG,
      }),
    ),
    ...PLATES.map(plate),
    ...STOLEN.map((at, index): Part => ({
      name: `stolen-${String(index)}`,
      at: [at[0], at[1], 15],
      shape: { kind: "sphere", size: [4.2, 4.2, 1] },
      color: BLOOD_LIGHT,
      surface: "flat",
      parts: [
        {
          name: `stolen-dot-${String(index)}`,
          at: [0, 0, 1.2],
          shape: { kind: "sphere", size: [2.7, 2.7, 0.6] },
          color: "#14141a",
          surface: "flat",
          outline: false,
        },
      ],
    })),
    {
      name: "tail",
      at: [0, 48.5, 0],
      shape: { kind: "cone", radius: 2, length: 6 },
      shapeAt: [0, 1.5, 0],
      color: BLACK,
    },
  ],
};

/** A feathered antenna: a curved shaft with fine hairs. */
const ANTENNA: Part = {
  name: "antenna-right",
  at: [3.4, -5, 4],
  turn: [0, 0, -2.5],
  shape: { kind: "capsule", radius: 0.65, length: 15 },
  shapeAt: [0, 7.5, 0],
  color: BLACK_LIGHT,
  parts: [
    ...[4, 8.5, 13].map((y, index): Part => ({
      name: `hair-${String(index)}-right`,
      at: [0, y, 0],
      turn: [0, 0, Math.PI / 2 + 0.25],
      shape: { kind: "capsule", radius: 0.32, length: 9 - index },
      color: SILVER_DARK,
      outline: false,
    })),
    {
      name: "antenna-end-right",
      at: [0, 15.5, 0],
      turn: [0, 0, 0.5],
      shape: { kind: "capsule", radius: 0.5, length: 12 },
      shapeAt: [0, 6, 0],
      color: BLACK_LIGHT,
      parts: [2, 6, 10].map((y, index): Part => ({
        name: `hair-${String(index + 3)}-right`,
        at: [0, y, 0],
        turn: [0, 0, Math.PI / 2 + 0.25],
        shape: { kind: "capsule", radius: 0.3, length: 6 - index * 1.3 },
        color: SILVER_DARK,
        outline: false,
      })),
    },
  ],
};

/** The needle starts this far in front of her middle, and it is this long: its tip is the point of her stab. */
const NEEDLE_FROM = 22;
const NEEDLE_LONG = GIANT_MOSQUITO.stab.reach / SIZE - NEEDLE_FROM;
/** The angles of her six needles, when they are open. */
const FAN = [-1.05, -0.63, -0.21, 0.21, 0.63, 1.05] as const;

/** Her needle: a dark sheath that can bend back, and six fine needles in it. */
const PROBOSCIS: Part = {
  name: "proboscis",
  at: [0, -6.4, 1],
  turn: [0, 0, Math.PI],
  parts: [
    ...FAN.map((_, index): Part => ({
      name: `needle-${String(index)}`,
      shape: { kind: "capsule", radius: 0.62, length: NEEDLE_LONG - 6 },
      shapeAt: [0, NEEDLE_LONG / 2 - 2, 0],
      color: NEEDLE,
      surface: "flat",
      parts: [
        {
          name: `needle-tip-${String(index)}`,
          at: [0, NEEDLE_LONG - 6, 0],
          shape: { kind: "cone", radius: 0.8, length: 7 },
          shapeAt: [0, 2.6, 0],
          color: NEEDLE,
          surface: "flat",
          outline: false,
        },
      ],
    })),
    {
      name: "sheath",
      shape: { kind: "capsule", radius: 1.7, length: NEEDLE_LONG * 0.42 },
      shapeAt: [0, NEEDLE_LONG * 0.23, 0.6],
      color: BLACK,
      parts: [
        {
          name: "sheath-band",
          at: [0, NEEDLE_LONG * 0.28, 0.6],
          shape: { kind: "capsule", radius: 1.95, length: 4 },
          color: SILVER,
          outline: false,
        },
        {
          name: "sheath-end",
          at: [0, NEEDLE_LONG * 0.46, 0.6],
          shape: { kind: "capsule", radius: 1.35, length: NEEDLE_LONG * 0.3 },
          shapeAt: [0, NEEDLE_LONG * 0.16, 0],
          color: BLACK,
        },
      ],
    },
  ],
};

const HEAD: Part = {
  name: "head",
  at: [0, -15.4, 1],
  parts: [
    {
      name: "skull",
      shape: { kind: "sphere", size: [9, 7.6, 7] },
      color: BLACK,
      shine: 0.5,
    },
    {
      name: "forehead",
      at: [0, 3.2, 5.4],
      shape: { kind: "sphere", size: [1.5, 3.6, 1.8] },
      color: SILVER,
      outline: false,
    },
    ...pair(bossEye([6.1, -1.4, 4.6], BLACK_LIGHT, FACE)),
    ...pair({
      name: "brow-right",
      at: [6.2, 4.4, 10],
      turn: [0, 0, -1.12],
      shape: { kind: "capsule", radius: 1.2, length: 7 },
      color: SILVER,
      outline: false,
    }),
    ...pair(ANTENNA),
    ...pair({
      name: "palp-right",
      at: [2.4, -6.4, 2],
      turn: [0, 0, -2.86],
      shape: { kind: "capsule", radius: 0.95, length: 9 },
      shapeAt: [0, 4.6, 0],
      color: BLACK,
      parts: [
        {
          name: "palp-tip-right",
          at: [0, 9.4, 0],
          shape: { kind: "capsule", radius: 1.15, length: 1.6 },
          color: SILVER,
          outline: false,
        },
      ],
    }),
    PROBOSCIS,
    ...pair({
      name: "sweat-right",
      at: [12, 3, 9],
      turn: [0, 0, 0.5],
      shape: { kind: "sphere", size: [1.5, 2.6, 1.2] },
      color: SWEAT,
      surface: "flat",
    }),
  ],
};

/** A stroke of the silver lyre on her breast. */
const stroke = (name: string, at: Vec3, turn: number, length: number, radius: number): Part => ({
  name: `${name}-right`,
  at,
  turn: [0, 0, turn],
  shape: { kind: "capsule", radius, length },
  color: SILVER,
  outline: false,
});

/** Her breast: a high hump, with the silver lyre of her kind. */
const BREAST: Part = {
  name: "breast",
  at: [0, 0, 3],
  shape: { kind: "sphere", size: [10.4, 12.6, 11] },
  color: BLACK,
  shine: 0.55,
  parts: [
    ...pair(stroke("lyre-a", [5.6, -6.6, 7.4], 0.75, 4, 0.95)),
    ...pair(stroke("lyre-b", [6.9, -0.6, 8], -0.06, 6.4, 0.95)),
    ...pair(stroke("lyre-c", [4.9, 6, 8], 0.6, 4.6, 0.95)),
    ...pair(stroke("lyre-d", [1.7, 0.4, 10.6], 0, 8.6, 0.5)),
    ...pair({
      name: "patch-right",
      at: [9.4, 2.6, 4],
      shape: { kind: "sphere", size: [1.5, 2.4, 2] },
      color: SILVER,
      outline: false,
    }),
  ],
};

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...LEG_NAMES.flatMap((name) => pair(leg(name))),
        BELLY_PART,
        ...pair({
          // The small knob behind each wing, with which a mosquito keeps its balance.
          name: "knob-right",
          at: [6.4, 7.4, 4],
          turn: [0, 0, -1.2],
          shape: { kind: "capsule", radius: 0.6, length: 4 },
          shapeAt: [0, 2, 0],
          color: SILVER_DARK,
        }),
        ...pair(WING_PART),
        HEAD,
        BREAST,
      ],
    },
  ],
};

/** Turns the parts of a leg on both sides. Without its own turn, the toe follows the foot. */
function legs(name: LegName, upper: number, lower = 0, foot = 0, toe = foot * 0.5): Pose {
  return addPoses(
    bothSides(`leg-${name}-right`, { turn: [0, 0, upper] }),
    bothSides(`shin-${name}-right`, { turn: [0, 0, lower] }),
    bothSides(`foot-${name}-right`, { turn: [0, 0, foot] }),
    bothSides(`toe-${name}-right`, { turn: [0, 0, toe] }),
  );
}

/** Her wings: `spread` turns them to the front (0 = folded to the side and back), `beat` is how far they beat. */
function wings(input: FigureInput, spread: number, beat: number): Pose {
  const buzz = wave(input.time, 17) * beat;
  return bothSides("wing-right", { turn: [0, buzz * 0.5, -0.55 * beat - spread + buzz * 0.12] });
}

/** She floats as if the air carried her: her body rocks, her long legs swing after it, her antennas feel the air. */
function alive(input: FigureInput, beat = 1): Pose {
  const { time } = input;
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  return addPoses(
    wings(input, 0, beat),
    {
      body: { move: [0, wave(time, 0.8) * 1.4, 0], turn: [0, 0, input.lean[0] * -0.2] },
      head: { turn: [0, 0, wave(time, 0.45, 0.2) * 0.05] },
      belly: { turn: [0, 0, wave(time, 0.6, 0.3) * 0.06 + input.lean[0] * -0.12] },
    },
    bothSides("antenna-right", swing(0.8, 0, 0.1), swing(0.8, 0.3, 0.1)),
    bothSides("antenna-end-right", swing(1.1, 0.1, 0.16), swing(1.1, 0.5, 0.16)),
    ...LEG_NAMES.flatMap((name, index) => [
      bothSides(
        `leg-${name}-right`,
        swing(0.5, index * 0.22, 0.06),
        swing(0.5, index * 0.22 + 0.2, 0.06),
      ),
      bothSides(
        `shin-${name}-right`,
        swing(0.5, index * 0.22 + 0.12, 0.09),
        swing(0.5, index * 0.22 + 0.34, 0.09),
      ),
      bothSides(
        `foot-${name}-right`,
        swing(0.5, index * 0.22 + 0.24, 0.13),
        swing(0.5, index * 0.22 + 0.46, 0.13),
      ),
    ]),
  );
}

/** At rest: proud and calm. */
function hover(input: FigureInput): Pose {
  return addPoses(alive(input), face(input, restMood(input), FACE));
}

/** Her six needles open as a fan while the sheath bends back (0 to 1). */
function openFan(part: number, time: number): Pose {
  return addPoses(
    Object.fromEntries(
      FAN.map((turn, index) => [
        `needle-${String(index)}`,
        { turn: [0, 0, turn * part + wave(time, 19, index * 0.17) * 0.012 * part] satisfies Vec3 },
      ]),
    ),
    {
      sheath: { grow: [1, 1 - 0.45 * part, 1] },
      "sheath-end": { turn: [0, 0, 1.9 * part], grow: [1, 1 - 0.3 * part, 1] },
    },
  );
}

/** She comes down out of the dark, folded up, and unfolds her legs, one pair after the other. */
function unfold(input: FigureInput): Pose {
  const part = input.motionTime / GIANT_MOSQUITO.entrance.downSeconds;
  const folded = (from: number) => 1 - ease((part - from) / 0.42);
  const rear = folded(0.1);
  const mid = folded(0.3);
  const front = folded(0.5);
  return addPoses(
    alive(input),
    face(input, PROUD, FACE),
    legs("rear", 0.75 * rear, 0.45 * rear, 0.9 * rear),
    legs("mid", 1.1 * mid, 1.3 * mid, -0.2 * mid),
    legs("front", -0.75 * front, -0.2 * front, -0.6 * front),
    bothSides("lid-right", { move: [0, -7 * FACE * folded(0.55), 0] }),
  );
}

/** Her cry: her wings spread wide, her legs arch, her needle opens. */
function roar(input: FigureInput, seconds: number): Pose {
  const up = keys(
    [
      [0, 0],
      [0.24, 1],
      [seconds - 0.3, 1],
      [seconds, 0],
    ],
    input.motionTime,
  );
  const shake = wave(input.time, 18) * up;
  return addPoses(
    alive(input),
    face(input, mixMood(restMood(input), FURIOUS, up), FACE),
    wings(input, 0.75 * up, 0.5 * up),
    openFan(0.62 * up, input.time),
    legs("rear", -0.3 * up, 0.35 * up, -0.3 * up),
    legs("mid", 0.28 * up, -0.35 * up, 0.4 * up),
    legs("front", 0.32 * up, -0.3 * up, 0.5 * up),
    {
      body: { move: [shake * 1.2, 2 * up, 4 * up], grow: 1 + 0.09 * up },
      head: { grow: 1 + 0.14 * up },
    },
    bothSides("antenna-right", { turn: [0, 0, 0.5 * up + 0.08 * shake] }),
  );
}

/** She aims: high over the mark, her body straight behind her needle, her legs drawn up. */
function aim(input: FigureInput): Pose {
  const set = ease(input.motionTime / 0.3);
  const shake = wave(input.time, 23) * 0.5 * set;
  return addPoses(
    alive(input),
    face(input, mixMood(restMood(input), ANGRY, set), FACE),
    wings(input, 0.35 * set, 0.4 * set),
    legs("rear", -0.2 * set, 0.3 * set),
    legs("mid", 0.5 * set, -0.4 * set, 0.3 * set),
    legs("front", 0.85 * set, -0.75 * set, 0.2 * set),
    { body: { move: [shake, 4 * set, 0], grow: [1 + 0.03 * set, 1 - 0.05 * set, 1] } },
  );
}

/** Her stab: she is one long line from her rear legs to the tip of her needle. */
function stab(input: FigureInput): Pose {
  const hit = 1 - ease(input.motionTime / 0.3);
  return addPoses(
    alive(input, 0.4),
    face(input, FURIOUS, FACE),
    wings(input, -0.5, 0),
    legs("rear", 0.6, 0, 0.6),
    legs("mid", 1, 0.8, 0.2),
    legs("front", 1.6, 0.6, 0.2),
    {
      body: { grow: [1 - 0.1 * hit, 1 + 0.06 * hit, 1] },
      belly: { turn: [0, 0, wave(input.motionTime, 12) * 0.08 * hit] },
    },
  );
}

/** Her needle sticks: she braces all legs, pulls, and beats her wings. Nothing helps. */
function stuck(input: FigureInput): Pose {
  const { time, motionTime } = input;
  const pull = Math.max(wave(motionTime, 1.5), 0);
  const jerk = wave(time, 13) * pull;
  return addPoses(
    alive(input, 1 + pull),
    face(input, mixMood(DAZED, FURIOUS, 0.35 + 0.65 * pull), FACE),
    wings(input, 0.35 * pull, pull),
    legs("rear", -0.4 * pull, -0.5 * pull, 0.4),
    legs("mid", 0.35, -0.7 - 0.3 * pull, 0.2),
    legs("front", 0.6, -0.5 - 0.3 * pull, 0.3),
    {
      body: { grow: [1 + 0.05 * pull, 1 - 0.06 * pull, 1], turn: [0, 0, 0.07 * jerk] },
      belly: { turn: [0, 0, 0.16 * wave(motionTime, 1.5, 0.2)] },
      // The needle does not move: her head gives way.
      proboscis: { turn: [0, 0, -0.07 * jerk], grow: [1, 1 + 0.08 * pull, 1] },
      "sweat-right": { move: [4 * ((time * 1.5) % 1), 7 * ((time * 1.5) % 1), 0] },
    },
  );
}

/** Her sheath bends back, and her six needles open in front of her. */
function open(input: FigureInput): Pose {
  const part = ease(input.motionTime / (GIANT_MOSQUITO.needles.nextSeconds * 0.7));
  return addPoses(
    alive(input),
    face(input, mixMood(restMood(input), ANGRY, part), FACE),
    openFan(part, input.time),
    legs("front", 0.5 * part, -0.3 * part),
    { head: { move: [0, 2 * part, 0] }, body: { move: [0, 3 * part, 0] } },
  );
}

/** Her needles flew: she kicks back, and new ones grow. */
function shoot(input: FigureInput): Pose {
  const kick = 1 - ease(input.motionTime / 0.32);
  return addPoses(
    alive(input),
    face(input, ANGRY, FACE),
    openFan(0.9 * kick, input.time),
    wings(input, 0.4 * kick, 0.4),
    Object.fromEntries(
      FAN.map((_, index) => [`needle-${String(index)}`, { grow: [1, 1 - 0.85 * kick, 1] }]),
    ),
    { body: { move: [0, 7 * kick, 0], grow: [1 + 0.07 * kick, 1 - 0.08 * kick, 1] } },
  );
}

/** She glides over the water on still wings, her belly bent down. */
function glide(input: FigureInput): Pose {
  const press = Math.max(wave(input.motionTime, 1.2, 0.6), 0);
  return addPoses(
    alive(input, 0.5),
    face(input, mixMood(restMood(input), PROUD, 0.5), FACE),
    wings(input, 0.6, 0.2),
    legs("rear", 0.35, 0.2, 0.4),
    legs("mid", 0.6, 0.5),
    legs("front", 0.9, 0.4),
    { belly: { grow: [1 + 0.12 * press, 1 - 0.1 * press, 1] } },
  );
}

/** The directions of her legs in the fan, from straight to the front. */
const RAISED = { front: 0.25, mid: 0.75, rear: 1.25 } as const satisfies Record<LegName, number>;

/** Her legs stretch to the front as a fan. `part`: from rest to the fan. `low`: they lie on the water. */
function fan(part: number, low: number): Pose {
  return addPoses(
    ...LEG_NAMES.map((name) => {
      const [upper, lower, foot, toe] = LEGS[name].turns;
      const to = -(Math.PI - RAISED[name]);
      const arch = 0.45 * (1 - low);
      return addPoses(
        legs(
          name,
          (to - upper + arch) * part,
          (upper - lower - arch * 1.5) * part,
          (lower - foot - arch * 0.5) * part,
          (foot - toe + arch) * part,
        ),
        bothSides(`leg-${name}-right`, { grow: [1, 1 + (0.25 + 0.4 * low) * part, 1] }),
      );
    }),
  );
}

/** She raises her legs: a slap comes. */
function raise(input: FigureInput): Pose {
  const part = ease(input.motionTime / 0.45);
  const tremble = wave(input.time, 21) * 0.02 * part;
  return addPoses(
    alive(input),
    face(input, mixMood(restMood(input), ANGRY, part), FACE),
    wings(input, 0.5 * part, 0.3),
    fan(part, 0),
    { body: { turn: [0, 0, tremble], move: [0, 4 * part, 0], grow: 1 + 0.04 * part } },
  );
}

/** Her legs lie stretched on the water. */
function slap(input: FigureInput): Pose {
  const down = ease(input.motionTime / 0.1);
  return addPoses(
    alive(input),
    face(input, FURIOUS, FACE),
    wings(input, 0.5 - 0.7 * down, 0),
    fan(1, down),
    { body: { move: [0, 4 - 6 * down, 0], grow: [1.04, 1.04 - 0.08 * down, 1] } },
  );
}

/** She breathes in: her breast swells, her wings lift. */
function breathe(input: FigureInput): Pose {
  const part = ease(input.motionTime / GIANT_MOSQUITO.whine.breathSeconds);
  return addPoses(
    alive(input),
    face(input, mixMood(restMood(input), PROUD, part), FACE),
    wings(input, 0.95 * part, 0.15),
    { breast: { grow: 1 + 0.14 * part }, body: { move: [0, 3 * part, 0] } },
    bothSides("lid-right", { move: [0, -4 * FACE * part, 0] }),
    legs("front", 0.3 * part),
  );
}

/** She sings: her wings stand wide and tremble so fast that they look as a veil. */
function sing(input: FigureInput): Pose {
  const tremble = wave(input.time, 31);
  return addPoses(
    alive(input),
    face(input, mixMood(restMood(input), PROUD, 1), FACE),
    wings(input, 0.95, 0.3),
    bothSides("wing-right", { turn: [0, 0.6 * tremble, 0.06 * tremble], grow: [1.25, 1.06, 1] }),
    bothSides("antenna-right", { turn: [0, 0, 0.25 + 0.05 * tremble] }),
    bothSides("lid-right", { move: [0, -3 * FACE, 0] }),
    { breast: { grow: 1.1 + 0.02 * tremble }, body: { move: [0.4 * tremble, 3, 0] } },
    legs("front", 0.3),
  );
}

/** Dazed: her wings hang, her legs dangle, sweat drips. `sag`: how far she hangs. */
function dizzy(input: FigureInput): Pose {
  const { time, motionTime } = input;
  const down = ease(motionTime / 0.25);
  const breath = wave(time, 1.8);
  const drip = (time * 1.4) % 1;
  return addPoses(
    alive(input, 1 - 0.7 * down),
    face(input, mixMood(restMood(input), DAZED, down), FACE),
    bothSides("lid-right", { move: [0, (-3.2 - 0.6 * breath) * FACE * down, 0] }),
    wings(input, -0.3 * down, 0),
    legs("rear", 0.3 * down, 0.3 * down, 0.2 * down),
    legs("mid", 0.4 * down, 0.4 * down, -0.2 * down),
    legs("front", 0.7 * down, 0.4 * down, 0.2 * down),
    {
      body: {
        turn: [0, 0, 0.12 * wave(time, 0.55) * down],
        grow: [1 + 0.04 * breath * down, 1 - 0.03 * breath * down, 1],
      },
      head: { turn: [0, 0, 0.18 * wave(time, 0.5, 0.2) * down] },
      proboscis: { turn: [0, 0, 0.22 * wave(time, 0.5, 0.3) * down] },
      "sweat-right": { move: [4 * drip, 8 * drip, 0], grow: Math.sin(drip * Math.PI) },
      "sweat-left": {
        move: [-4 * ((drip + 0.5) % 1), 8 * ((drip + 0.5) % 1), 0],
        grow: Math.sin(((drip + 0.5) % 1) * Math.PI),
      },
    },
  );
}

/** She drinks: her needle stands in the moon, her body pumps. */
function drink(input: FigureInput): Pose {
  const gulp = Math.max(wave(input.time, 1.6), 0);
  return addPoses(
    alive(input, 0.5),
    face(input, mixMood(restMood(input), PROUD, 0.6), FACE),
    wings(input, 0.2, 0.2),
    legs("mid", 0.3, -0.3),
    legs("front", 0.45, -0.5, 0.2),
    {
      head: { grow: [1 + 0.07 * gulp, 1 - 0.04 * gulp, 1] },
      breast: { grow: [1 + 0.05 * gulp, 1, 1] },
      belly: { grow: [1 + 0.05 * gulp, 1 - 0.03 * gulp, 1] },
    },
    bothSides("lid-right", { move: [0, -3 * FACE, 0] }),
  );
}

/** She sews: straight and narrow, her needle goes up and down as the needle of a sewing machine. */
function sew(input: FigureInput): Pose {
  const peck = Math.abs(wave(input.time, 6));
  return addPoses(
    alive(input, 1),
    face(input, FURIOUS, FACE),
    wings(input, 0.5, 0.6),
    legs("rear", 0.4, 0.2, 0.4),
    legs("mid", 0.8, 0.5),
    legs("front", 1.2, 0.5),
    { proboscis: { grow: [1, 0.86 + 0.14 * peck, 1] }, body: { grow: [0.97, 1.02, 1] } },
  );
}

/** The seconds after which her belly bursts in her death. */
export const BELLY_BURST_SECONDS = 0.8;

/**
 * Her death: her belly swells and swells, and bursts (the effects draw the fountain). Then she folds her legs and her wings
 * together and sinks into her own mirror image.
 */
function death(input: FigureInput): FigurePose {
  const time = input.motionTime;
  const length = BOSS_DEATH.blastSeconds;
  if (time >= length) return { parts: { figure: { grow: 0 } }, flash: 0 };
  const swell = clamp(time / BELLY_BURST_SECONDS, 0, 1);
  const burst = time >= BELLY_BURST_SECONDS;
  const fold = ease((time - BELLY_BURST_SECONDS) / 0.5);
  const sink = ease((time - BELLY_BURST_SECONDS - 0.1) / (length - BELLY_BURST_SECONDS - 0.1));
  const shake = burst ? 0 : wave(time, 21) * (0.5 + 1.8 * swell);
  return {
    parts: addPoses(
      alive({ ...input, lean: [0, 0] }, 1 - swell),
      face({ ...input, mad: 0 }, mixMood(FURIOUS, DAZED, fold), FACE),
      bothSides("lid-right", { move: [0, -7 * FACE * fold, 0] }),
      wings(input, 0.5 * swell * (1 - fold) - 0.5 * fold, 0),
      legs("rear", 0.75 * fold, 0.45 * fold, 0.9 * fold),
      legs("mid", 1.1 * fold, 1.3 * fold, -0.2 * fold),
      legs("front", -0.75 * fold, -0.2 * fold, -0.6 * fold),
      {
        body: {
          move: [shake, 0, 0],
          turn: [0, 0, 1.1 * sink],
          grow: 1 - 0.62 * sink,
        },
        belly: burst ? { grow: [0.55, 0.7, 0.6] } : { grow: 1 + 0.5 * swell * swell },
      },
    ),
    flash: burst ? 0 : 0.25 * swell * Math.max(wave(time, 7), 0),
  };
}

/** The pose of each motion, without the size and the wear. */
function motionPose(input: FigureInput): FigurePose {
  const live = (parts: Pose): FigurePose => ({ parts, flash: 0 });
  switch (input.motion) {
    case "descend":
      return live(unfold(input));
    case "roar":
      return live(roar(input, GIANT_MOSQUITO.roarSeconds));
    case "aim":
      return live(aim(input));
    case "stab":
      return live(stab(input));
    case "trapped":
      return live(stuck(input));
    case "needles":
      return live(open(input));
    case "shoot":
      return live(shoot(input));
    case "glide":
      return live(glide(input));
    case "fan":
      return live(raise(input));
    case "slap":
      return live(slap(input));
    case "breathe":
      return live(breathe(input));
    case "sing":
      return live(sing(input));
    case "dizzy":
      return live(dizzy(input));
    case "drink":
      return live(drink(input));
    case "sew":
      return live(sew(input));
    case "death":
      return death(input);
    default:
      return live(hover(input));
  }
}

const NONE: PartPose = { grow: 0 };

/** How full her belly is: in her death it swells full, then it is empty. */
function bellyOf(input: FigureInput): number {
  if (input.motion !== "death") return input.ripe ?? 0;
  if (input.motionTime >= BELLY_BURST_SECONDS) return 0;
  return Math.max(input.ripe ?? 0, ease(input.motionTime / (BELLY_BURST_SECONDS * 0.6)));
}

/** Her belly with its light, her eggs, the stolen spots, and what she lost in the fight. */
function changes(input: FigureInput): Pose {
  // She dies in the look of her last phase.
  const wear = input.motion === "death" ? 3 : (input.wear ?? 0);
  const full = bellyOf(input);
  const pulse = 1 + 0.04 * wave(input.time, 1.6) * full;
  const eggs = wear === 1 ? 1 : 0;
  const stolen = Math.min(input.stolen ?? 0, STOLEN.length);
  const wet = input.motion === "dizzy" || input.motion === "trapped";
  return addPoses(
    {
      // Inside the empty skin nothing of the light shows.
      blood: {
        grow: full <= 0.02 ? 0 : [(0.3 + 0.7 * full) * pulse, 0.9 + 0.1 * full, 0.35 + 0.65 * full],
      },
      "blood-light": {
        grow: full <= 0.1 ? 0 : [full * pulse, 0.6 + 0.4 * full, 1],
        move: [0, 0, -7 * (1 - full)],
      },
      skin: { grow: [1 + 0.35 * eggs, 1, 1 + 0.2 * eggs] },
    },
    // The plates lie on the swollen belly: they do not grow wide, so the light shows at both sides.
    Object.fromEntries(
      PLATES.map((_, index) => [
        `plate-${String(index)}`,
        {
          move: [0, 0, 8.6 * full * (index === 0 || index === PLATES.length - 1 ? 0.3 : 1)],
          grow: [1 + 0.15 * full, 1 - 0.36 * full, 1],
        } satisfies PartPose,
      ]),
    ),
    Object.fromEntries(
      STOLEN.map((_, index) => [`stolen-${String(index)}`, index < stolen ? {} : NONE]),
    ),
    ...[0, 1, 2].map((index) =>
      bothSides(
        `egg-${String(index)}-right`,
        eggs === 0 ? NONE : { grow: 1 + 0.05 * wave(input.time, 1.2, index * 0.2) },
      ),
    ),
    wet ? {} : { "sweat-right": NONE },
    input.motion === "dizzy" ? {} : { "sweat-left": NONE },
    wear >= 2
      ? {
          "scale-1-right": NONE,
          "scale-0-left": NONE,
          "scale-2-left": NONE,
        }
      : {},
    wear >= 3
      ? {
          "wingtip-left": NONE,
          "wingtip-right": { grow: [0.7, 0.62, 1], turn: [0, 0, 0.2] },
          "scale-0-right": NONE,
          // One of her legs is broken at its knee.
          "foot-mid-left": NONE,
          "shin-mid-left": { grow: [1, 0.55, 1] },
          "antenna-end-right": NONE,
        }
      : {},
  );
}

/** Her flinch after a hit (`hurt` from 1 to 0): her head jerks back, she squeezes her eyes shut. */
function flinch(hurt: number): Pose {
  return addPoses(
    { head: { move: [0, 2 * hurt, 0], turn: [0, 0, 0.05 * hurt] } },
    bothSides("lid-right", { move: [0, -6 * FACE * hurt, 0] }),
  );
}

/** The part of the flash of a hit that she shows. */
const DIM = 0.7;

/** The pose with its size. */
function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  const grown = parts["figure"]?.grow === 0 ? {} : { figure: { grow: SIZE } };
  return {
    parts: addPoses(parts, changes(input), flinch(input.hurt ?? 0), grown),
    flash: bossFlash(flash, { ...input, hurt: (input.hurt ?? 0) * DIM }),
  };
}

export const giantMosquito: Figure = {
  name: "giantmosquito",
  label: "Riesenmücke",
  spec: { root },
  motions: [
    { name: "idle", label: "Ruhe", seconds: null },
    { name: "descend", label: "Entfalten", seconds: GIANT_MOSQUITO.entrance.downSeconds },
    { name: "roar", label: "Schrei", seconds: GIANT_MOSQUITO.roarSeconds },
    { name: "aim", label: "Zielen", seconds: null },
    { name: "stab", label: "Stechen", seconds: null },
    { name: "trapped", label: "Feststecken", seconds: null },
    { name: "needles", label: "Nadeln öffnen", seconds: GIANT_MOSQUITO.needles.openSeconds },
    { name: "shoot", label: "Nadeln schießen", seconds: GIANT_MOSQUITO.needles.afterSeconds },
    { name: "glide", label: "Gleiten", seconds: null },
    { name: "fan", label: "Beine heben", seconds: GIANT_MOSQUITO.legs.raiseSeconds },
    { name: "slap", label: "Beine schlagen", seconds: 0.5 },
    { name: "breathe", label: "Einatmen", seconds: GIANT_MOSQUITO.whine.breathSeconds },
    { name: "sing", label: "Sirren", seconds: null },
    { name: "dizzy", label: "Benommen", seconds: null },
    { name: "drink", label: "Trinken", seconds: null },
    { name: "sew", label: "Nähen", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
