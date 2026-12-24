import { BOSS_DEATH } from "../content/boss-death.ts";
import { GREAT_WEAVER, WEAVER_FEET, WEAVER_LEGS, type WeaverLook } from "../content/greatweaver.ts";
import { bossDeath, BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
import {
  ANGRY,
  bossEye,
  bossFlash,
  DAZED,
  face,
  FURIOUS,
  mixMood,
  restMood,
  SURPRISED,
  type Mood,
} from "./boss-face.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose } from "./pose.ts";

// The Great Weaver ("Die Große Weberin"), the boss of chapter 8: a huge, very old orb weaver, seen from above. Her back is a
// painted picture: a pale leaf with a mark as an old skull. Her eight hairy legs are banded, and they really walk: the sim
// tells where each foot stands on a thread, and the pose bends the leg to it (the input `weaver`). In phase 4 her young ride on
// her back.
//
// Her head is at -y: at rest she faces Seven, down the screen.

const HIDE = "#4b382c";
const HIDE_DARK = "#241a15";
const PALE = "#a3917a";
const PALP = "#6d5642";
const FANG = "#7d2f1c";
const FANG_TIP = "#1a100c";
const BEAD = "#c43a22";
const GLINT = "#ffe3c8";

/** The figure is this much larger than its parts: the field units of `GREAT_WEAVER` are this many units of the figure. */
export const WEAVER_SIZE = 2.6;
/** The size of her face. */
const FACE = 0.7;

/** The three pieces of a leg, in units of the figure. The pictures of the pieces are this long, too. */
const LONG = { femur: 42, tibia: 40, tarsus: 28 } as const;
/** The last piece bends in by this angle. */
const ANKLE = 0.42;
/** A leg with a bent ankle: from the knee to the claw it is this long, and it turns by this angle from the shin. */
const LOWER = Math.hypot(LONG.tibia + Math.cos(ANKLE) * LONG.tarsus, Math.sin(ANKLE) * LONG.tarsus);
const LOWER_TURN = Math.atan2(
  Math.sin(ANKLE) * LONG.tarsus,
  LONG.tibia + Math.cos(ANKLE) * LONG.tarsus,
);

/** The root of each right leg, and the length of the leg as a part of the whole length. The third pair is short. */
const HIPS = [
  { x: 9.5, y: -27, long: 1 },
  { x: 13.6, y: -21, long: 0.95 },
  { x: 14, y: -13, long: 0.84 },
  { x: 10.4, y: -6, long: 1.08 },
] as const;

/** One leg of eight. Its joints turn to the foot in each pose. */
function leg(number: number): Part {
  const right = number < WEAVER_LEGS / 2;
  const hip = HIPS[number % (WEAVER_LEGS / 2)] ?? HIPS[0];
  const name = String(number);
  const piece = (
    part: "femur" | "tibia" | "tarsus",
    wide: number,
    high: number,
    z: number,
  ): Part => ({
    name: `${part}-${name}`,
    at: [0, LONG[part] / 2, z],
    shape: { kind: "picture", picture: `weaver-${part}`, width: wide, height: high },
  });
  return {
    name: `leg-${name}`,
    at: [right ? hip.x : -hip.x, hip.y, 2 + (number % 4) * 0.5],
    parts: [
      piece("femur", 16, 48, 0),
      {
        name: `knee-${name}`,
        at: [0, LONG.femur, 2.4],
        parts: [
          piece("tibia", 13, 46, 0),
          {
            name: `foot-${name}`,
            at: [0, LONG.tibia, -1.4],
            parts: [piece("tarsus", 9, 32, 0)],
          },
        ],
      },
    ],
  };
}

/** One small red eye. */
const bead = (name: string, x: number, y: number, size: number): Part => ({
  name: `${name}-right`,
  at: [x, y, 9.4],
  shape: { kind: "sphere", size: [size, size, size * 0.7] },
  color: BEAD,
  shine: 1,
  shines: true,
  parts: [
    {
      name: `${name}-glint-right`,
      at: [-size * 0.25, size * 0.35, size * 0.6],
      shape: { kind: "sphere", size: [size * 0.3, size * 0.3, size * 0.2] },
      color: GLINT,
      surface: "flat",
      outline: false,
      shines: true,
    },
  ],
});

/** Her fangs and the short feelers beside them. */
const JAWS: Part[] = [
  ...pair({
    name: "jaw-right",
    at: [4.6, -38, 5],
    turn: [0, 0, Math.PI + 0.05],
    shape: { kind: "sphere", size: [4.6, 9, 5] },
    shapeAt: [0, 5, 0],
    color: FANG,
    surface: "soft",
    shine: 0.5,
    parts: [
      {
        name: "jaw-band-right",
        at: [0, 7, 4.2],
        turn: [0, 0, Math.PI / 2],
        shape: { kind: "capsule", radius: 0.7, length: 5 },
        color: PALE,
        outline: false,
      },
      {
        name: "fang-right",
        at: [-0.8, 12.4, 0.6],
        turn: [0, 0, -0.5],
        shape: { kind: "cone", radius: 2, length: 11 },
        shapeAt: [0, 4.4, 0],
        color: FANG_TIP,
        shine: 0.9,
        outline: false,
      },
    ],
  }),
  ...pair({
    name: "palp-right",
    at: [9.6, -33, 3],
    turn: [0, 0, Math.PI + 0.55],
    shape: { kind: "capsule", radius: 2, length: 11 },
    shapeAt: [0, 6, 0],
    color: HIDE,
    surface: "soft",
    parts: [
      {
        name: "palp-end-right",
        at: [0, 13, 0],
        turn: [0, 0, -0.75],
        shape: { kind: "capsule", radius: 2.2, length: 9 },
        shapeAt: [0, 5, 0],
        color: PALP,
        surface: "soft",
      },
    ],
  }),
];

const CHEST: Part = {
  name: "chest",
  at: [0, -20, 4],
  parts: [
    {
      name: "chest-round",
      shape: { kind: "sphere", size: [16.4, 17.6, 6] },
      color: HIDE_DARK,
      surface: "soft",
      shine: 0,
    },
    {
      name: "chest-picture",
      at: [0, 0, 6.4],
      shape: { kind: "picture", picture: "weaver-chest", width: 46, height: 52 },
    },
  ],
};

const BACK: Part = {
  name: "back",
  at: [0, 2, 8],
  parts: [
    {
      name: "back-round",
      at: [0, 27, 0],
      shape: { kind: "sphere", size: [29, 32.5, 9] },
      color: HIDE_DARK,
      surface: "soft",
      shine: 0,
    },
    {
      name: "back-picture",
      at: [0, 27, 9.6],
      shape: { kind: "picture", picture: "weaver-back", width: 79, height: 90 },
    },
    ...(["weaver-riders-0", "weaver-riders-1"] as const).map((picture, layer): Part => ({
      name: `riders-${String(layer)}`,
      at: [0, 26, 10.4 + layer * 1.2],
      shape: { kind: "picture", picture, width: 65, height: 69 },
    })),
  ],
};

const root: Part = {
  name: "figure",
  parts: [
    ...Array.from({ length: WEAVER_LEGS }, (_, number) => leg(number)),
    {
      name: "body",
      parts: [
        ...JAWS,
        CHEST,
        BACK,
        {
          name: "head",
          at: [0, 0, 0],
          parts: [
            ...pair(bossEye([6, -33.4, 11], HIDE, FACE)),
            ...pair({
              name: "brow-right",
              at: [6.2, -26.6, 15.6],
              turn: [0, 0, -1.8],
              shape: { kind: "capsule", radius: 1.5, length: 8.6 },
              color: HIDE_DARK,
              outline: false,
            }),
            ...pair(bead("bead-a", 12.6, -30.4, 2.1)),
            ...pair(bead("bead-b", 10.4, -24.6, 1.8)),
            ...pair(bead("bead-c", 3.6, -23.6, 1.6)),
          ],
        },
      ],
    },
  ],
};

// The poses.

/** The place of a foot, in units of the figure, and how high it is. */
type Foot = { x: number; y: number; lift: number };

/** The feet at rest: for the gallery, and for her death. */
const REST: readonly Foot[] = Array.from({ length: WEAVER_LEGS }, (_, number) => {
  const { along, across } = WEAVER_FEET[number % (WEAVER_LEGS / 2)] ?? WEAVER_FEET[0];
  const side = number < WEAVER_LEGS / 2 ? 1 : -1;
  return { x: (side * across) / WEAVER_SIZE, y: -along / WEAVER_SIZE, lift: 0 };
});

/** Where her feet are: the sim knows it, or they are at rest. */
function feetOf(look: WeaverLook | undefined): readonly Foot[] {
  if (look === undefined || look.feet.length < WEAVER_LEGS) return REST;
  return look.feet.map(({ x, y, lift }) => ({ x: x / WEAVER_SIZE, y: y / WEAVER_SIZE, lift }));
}

/** The angle of a way: 0 is to +y, as the parts at rest, and more turns to -x. */
const angleOf = (x: number, y: number) => Math.atan2(-x, y);

/**
 * Bends one leg so that its claw comes to the foot: the knee points out, as the knees of a real spider do.
 */
function legTo(number: number, foot: Foot): Pose {
  const pairOf = number % (WEAVER_LEGS / 2);
  const side = number < WEAVER_LEGS / 2 ? 1 : -1;
  const hip = HIPS[pairOf] ?? HIPS[0];
  const dx = foot.x - hip.x * side;
  const dy = foot.y - hip.y;
  const upper = LONG.femur * hip.long;
  const lower = LOWER * hip.long;
  const far = clamp(Math.hypot(dx, dy), Math.abs(upper - lower) + 2, upper + lower - 0.4);
  const straight = angleOf(dx, dy);
  // The two angles of the triangle hip, knee, claw.
  const atHip = Math.acos(clamp((upper ** 2 + far ** 2 - lower ** 2) / (2 * upper * far), -1, 1));
  const atKnee = Math.acos(
    clamp((upper ** 2 + lower ** 2 - far ** 2) / (2 * upper * lower), -1, 1),
  );
  // The knees of the three front pairs point to the back, the ones of the last pair to the front: no leg crosses another one.
  const bow = (pairOf < 3 ? 1 : -1) * side;
  const name = String(number);
  const { lift } = foot;
  return {
    [`leg-${name}`]: {
      turn: [0, 0, straight + bow * atHip],
      move: [0, 0, 3 * lift],
      grow: hip.long,
    },
    [`knee-${name}`]: { turn: [0, 0, -bow * (Math.PI - atKnee) + bow * LOWER_TURN] },
    [`foot-${name}`]: {
      turn: [0, 0, -bow * ANKLE],
      grow: [1 + 0.14 * lift, 1, 1],
    },
  };
}

/** What a motion does with a foot. */
type FootMove = (foot: Foot, number: number) => Foot;

const pairOf = (number: number) => number % (WEAVER_LEGS / 2);
const sideOf = (number: number) => (number < WEAVER_LEGS / 2 ? 1 : -1);

/** The front legs go up to the camera, wide and near her head. `part`: how far. */
function raised(part: number, time: number): FootMove {
  return (foot, number) => {
    const side = sideOf(number);
    const shake = wave(time, 6.3, side * 0.2) * 2.4 * part;
    const goals = [
      { x: 27 * side + shake, y: -122 },
      { x: 88 * side, y: -92 + shake },
    ];
    const goal = goals[pairOf(number)];
    if (goal === undefined) return foot;
    return {
      x: foot.x + (goal.x - foot.x) * part,
      y: foot.y + (goal.y - foot.y) * part,
      lift: Math.max(foot.lift, part),
    };
  };
}

/** All feet come nearer to her body: she gathers. */
function gathered(part: number): FootMove {
  return ({ x, y, lift }) => ({
    x: x * (1 - 0.3 * part),
    y: -8 + (y + 8) * (1 - 0.3 * part),
    lift: Math.max(lift, 0),
  });
}

/** One front leg plucks a thread: it goes in and snaps back. */
function plucks(motionTime: number, seconds: number): FootMove {
  return (foot, number) => {
    if (pairOf(number) !== 0) return foot;
    const beat = motionTime / seconds + (sideOf(number) === 1 ? 0 : 0.5);
    const part = beat - Math.floor(beat);
    const pull = part < 0.62 ? ease(part / 0.62) : 1 - ease((part - 0.62) / 0.12);
    return {
      x: foot.x * (1 - 0.35 * pull),
      y: foot.y + 20 * pull,
      lift: 0.25 + 0.75 * pull,
    };
  };
}

/** The hind legs spin: they go round behind her in turns. */
function spins(time: number): FootMove {
  return (foot, number) => {
    if (pairOf(number) !== 3) return foot;
    const side = sideOf(number);
    const phase = side === 1 ? 0 : 0.5;
    return {
      x: side * (13 + 9 * wave(time, 2.6, phase)),
      y: 70 + 10 * wave(time, 2.6, phase + 0.25),
      lift: 0.8,
    };
  };
}

/** She hangs in a hole: some legs hold the edges, and the others kick in the air. */
function hangs(time: number): FootMove {
  return (foot, number) => {
    if (number !== 1 && number !== 4 && number !== 7) return foot;
    return {
      x: foot.x * (0.72 + 0.12 * wave(time, 2.2, number * 0.3)),
      y: foot.y * 0.8 + 9 * wave(time, 1.9, number * 0.21),
      lift: 0.7,
    };
  };
}

/** The pose of her legs. */
function legs(input: FigureInput, ...moves: FootMove[]): Pose {
  return addPoses(
    ...feetOf(input.weaver).map((foot, number) =>
      legTo(
        number,
        moves.reduce((at, move) => move(at, number), foot),
      ),
    ),
  );
}

/** Her young on her back: they crawl over each other. Without the input, there are none. */
function riders(input: FigureInput): Pose {
  const part = input.weaver?.young ?? 0;
  const { time } = input;
  const crawl = (layer: number): Pose[string] => ({
    grow: part <= 0.02 ? 0 : 0.7 + 0.3 * part,
    move: [0.9 * wave(time, 1.7, layer * 0.4), 0.8 * wave(time, 2.3, layer * 0.3), 0],
    turn: [0, 0, 0.035 * wave(time, 1.3, layer * 0.5)],
  });
  return { "riders-0": crawl(0), "riders-1": crawl(1) };
}

/** Her fangs: 0 shut, 1 wide open. */
function jaws(open: number): Pose {
  return addPoses(
    bothSides("jaw-right", { turn: [0, 0, 0.42 * open] }),
    bothSides("fang-right", { turn: [0, 0, 0.55 * open] }),
  );
}

/** She is alive: her back swells, her fangs and her feelers move. */
function alive(input: FigureInput, amount = 1): Pose {
  const { time } = input;
  const breath = wave(time, input.angry === true ? 0.7 : 0.42);
  return addPoses(
    riders(input),
    {
      back: { grow: [1 + 0.022 * breath, 1 + 0.014 * breath, 1] },
      body: { move: [0, 0.6 * breath * amount, 0] },
    },
    jaws(0.12 + 0.16 * Math.max(wave(time, 0.9), 0) * amount),
    bothSides(
      "palp-right",
      { turn: [0, 0, 0.16 * wave(time, 1.4) * amount] },
      { turn: [0, 0, 0.16 * wave(time, 1.4, 0.37) * amount] },
    ),
  );
}

/** At rest too, her large eyes are red: she is old, and she is hungry. */
const atRest = (input: FigureInput): Mood => {
  const rest = restMood(input);
  return { ...rest, rage: Math.max(rest.rage, 0.85) };
};

const mood = (input: FigureInput, to: Mood, part: number) =>
  face(input, mixMood(atRest(input), to, part), FACE);

/** A pose of hers without a move of her legs. */
const still = (input: FigureInput, to: Mood = FURIOUS, part = 0) =>
  addPoses(alive(input), mood(input, to, part), legs(input));

/** Her cry: her front legs go up to the camera, her fangs open wide, her back swells. */
function cry(input: FigureInput, seconds: number): Pose {
  const up = keys(
    [
      [0, 0],
      [0.32, 1],
      [seconds - 0.35, 1],
      [seconds, 0],
    ],
    input.motionTime,
  );
  const shake = wave(input.time, 18) * up;
  return addPoses(
    alive(input, 1 - up),
    mood(input, FURIOUS, up),
    legs(input, raised(up, input.time)),
    jaws(1.15 * up + 0.08 * shake),
    {
      body: { move: [shake * 0.9, 4 * up, 4 * up], grow: 1 + 0.07 * up },
      back: { grow: [1 + 0.05 * up, 1 - 0.03 * up, 1], turn: [0, 0, 0.02 * shake] },
      head: { grow: 1 + 0.08 * up, move: [0, 2.6 * up, 0] },
    },
    bothSides("palp-right", { turn: [0, 0, 0.7 * up] }),
  );
}

/** What she does in each motion. */
function motionOf(input: FigureInput): Pose {
  const { motion, motionTime, time } = input;
  switch (motion) {
    case "roar":
      return cry(input, GREAT_WEAVER.roarSeconds);
    case "rage":
      return cry(input, GREAT_WEAVER.rageSeconds);
    case "notice": {
      const wide = keys(
        [
          [0.05, 0],
          [0.3, 1],
          [0.9, 0.1],
        ],
        motionTime,
      );
      return addPoses(alive(input), mood(input, SURPRISED, wide), legs(input), {
        head: { grow: 1 + 0.06 * wide },
      });
    }
    case "pluck":
      return addPoses(
        alive(input, 0.5),
        mood(input, ANGRY, 0.6),
        legs(input, plucks(motionTime, 0.96)),
      );
    case "brace": {
      const set = ease(motionTime / 0.28);
      const tremble = wave(time, 25) * set;
      return addPoses(
        alive(input, 0.2),
        mood(input, FURIOUS, set),
        legs(input, gathered(0.35 * set)),
        jaws(0.75 * set),
        { body: { move: [0.5 * tremble, 6 * set, 0], grow: [1 + 0.04 * set, 1 - 0.05 * set, 1] } },
      );
    }
    case "rush": {
      const sway = wave(time, 7);
      return addPoses(alive(input, 0), mood(input, FURIOUS, 1), legs(input), jaws(1), {
        body: { grow: [0.97, 1.05, 1], turn: [0, 0, 0.03 * sway] },
        back: { turn: [0, 0, -0.05 * sway] },
      });
    }
    case "pant": {
      const pant = wave(time, 2.8);
      return addPoses(
        alive(input, 0.2),
        mood(input, DAZED, 0.75),
        legs(input),
        jaws(0.45 + 0.3 * pant),
        {
          back: { grow: [1 + 0.05 * pant, 1 + 0.02 * pant, 1] },
          head: { move: [0, 0.8 * pant, 0] },
        },
      );
    }
    case "hang": {
      const kick = wave(time, 1.6);
      return addPoses(
        alive(input, 0.2),
        mood(input, mixMood(SURPRISED, DAZED, ease((motionTime - 0.4) / 0.6)), 1),
        legs(input, hangs(time)),
        jaws(0.5 + 0.4 * wave(time, 2.3)),
        {
          body: { turn: [0, 0, 0.1 * kick], move: [1.6 * kick, 2, 0] },
          back: { turn: [0, 0, 0.09 * wave(time, 1.6, 0.2)] },
        },
      );
    }
    case "throw":
      return addPoses(alive(input, 0.4), mood(input, ANGRY, 0.5), legs(input, spins(time * 1.6)), {
        back: { move: [0, -1.5 * Math.max(wave(motionTime, 4.1), 0), 0], grow: [1, 0.96, 1] },
      });
    case "spin":
      return addPoses(alive(input, 0.4), mood(input, ANGRY, 0.2), legs(input, spins(time)), {
        back: { turn: [0, 0, 0.07 * wave(time, 1.3)] },
      });
    case "crouch": {
      const set = ease(motionTime / (GREAT_WEAVER.climb.crouchSeconds * 0.8));
      return addPoses(
        alive(input, 0.2),
        mood(input, FURIOUS, 0.6 * set),
        legs(input, gathered(0.8 * set)),
        {
          body: {
            grow: [1 + 0.05 * set, 1 - 0.07 * set, 1],
            move: [0.5 * wave(time, 22) * set, 0, 0],
          },
        },
      );
    }
    case "soar":
      // She hangs on her thread near the camera, and her legs feel for the air.
      return addPoses(
        alive(input, 1),
        mood(input, FURIOUS, 0.7),
        legs(input, (foot, number) => ({
          x: foot.x + 3 * wave(time, 1.1, number * 0.27),
          y: foot.y + 3 * wave(time, 1.3, number * 0.19),
          lift: 1,
        })),
        jaws(0.6),
        { body: { turn: [0, 0, 0.05 * wave(time, 0.6)] } },
      );
    case "land": {
      const flat = keys(
        [
          [0, 1],
          [0.1, 1],
          [0.4, 0],
        ],
        motionTime,
      );
      return addPoses(alive(input, 1 - flat), mood(input, FURIOUS, flat), legs(input), jaws(flat), {
        body: { grow: [1 + 0.12 * flat, 1 - 0.08 * flat, 1] },
      });
    }
    case "shake": {
      const shake =
        wave(time, 9) *
        keys(
          [
            [0, 0],
            [0.15, 1],
            [0.7, 1],
            [1, 0],
          ],
          motionTime,
        );
      return addPoses(alive(input, 0.3), mood(input, FURIOUS, 0.6), legs(input), {
        body: { turn: [0, 0, 0.05 * shake] },
        back: { turn: [0, 0, 0.13 * shake], move: [1.4 * shake, 0, 0] },
      });
    }
    default:
      return still(input);
  }
}

/** A hit throws her back a little: her body goes back, and her eyes shut. */
function flinch(input: FigureInput): Pose {
  const hurt = (input.hurt ?? 0) ** 2;
  return {
    body: { move: [0, 2.6 * hurt, 0], grow: [1 + 0.025 * hurt, 1 - 0.02 * hurt, 1] },
    head: { move: [0, 1.4 * hurt, 0] },
  };
}

function pose(input: FigureInput): FigurePose {
  const { parts, flash } =
    input.motion === "death"
      ? death(input)
      : { parts: addPoses(motionOf(input), flinch(input)), flash: bossFlash(0, input) };
  return { parts: addPoses(parts, { figure: { grow: WEAVER_SIZE } }), flash };
}

/**
 * Her death: she shakes, her legs let go of the threads one after the other, and she falls into the shaft: smaller and
 * smaller, she turns, and the dark takes her. The effects tear her web at the same time.
 */
function death(input: FigureInput): FigurePose {
  const { motionTime, time } = input;
  const fall = clamp(
    (motionTime - DEATH_FALL.from) / (BOSS_DEATH.blastSeconds - DEATH_FALL.from),
    0,
    1,
  );
  const lets: FootMove = (foot, number) => {
    const free = ease((motionTime - 0.12 * ((number * 3) % 8)) / 0.3);
    return {
      x: foot.x * (1 - 0.42 * free) + 8 * free * wave(time, 2.4, number * 0.31),
      y: foot.y * (1 - 0.3 * free) + 8 * free * wave(time, 2.1, number * 0.17),
      lift: free,
    };
  };
  const dying = addPoses(alive(input, 0), face(input, SURPRISED, FACE), legs(input, lets), jaws(1));
  const shaken = bossDeath(input, dying);
  if (motionTime < DEATH_FALL.from) return shaken;
  if (fall >= 1) return { parts: addPoses(dying, { figure: { grow: 0 } }), flash: 0 };
  return {
    parts: addPoses(dying, {
      figure: {
        grow: 1 - 0.9 * fall ** 1.25,
        turn: [0, 0, 2.7 * fall * fall],
        move: [10 * wave(fall, 0.6), 0, -120 * fall],
      },
    }),
    flash: 0.22 * (1 - fall) ** 4,
  };
}

/** The time in her death at which the last thread lets her go. */
export const DEATH_FALL = { from: 0.75 } as const;

const { climb, hang, rush } = GREAT_WEAVER;

export const greatWeaver: Figure = {
  name: "greatweaver",
  label: "Große Weberin",
  spec: { root, shine: 0.05 },
  motions: [
    { name: "stand", label: "Lauern", seconds: null },
    { name: "notice", label: "Bemerken", seconds: 1.1 },
    { name: "roar", label: "Schrei", seconds: GREAT_WEAVER.roarSeconds },
    { name: "rage", label: "Wut", seconds: GREAT_WEAVER.rageSeconds },
    { name: "pluck", label: "Harfe", seconds: null },
    { name: "brace", label: "Anspannen", seconds: 0.85 },
    { name: "rush", label: "Jagd", seconds: null },
    { name: "pant", label: "Keuchen", seconds: rush.pantSeconds },
    { name: "hang", label: "Hängen", seconds: hang.seconds },
    { name: "throw", label: "Wurf", seconds: 1.2 },
    { name: "spin", label: "Spinnen", seconds: null },
    { name: "crouch", label: "Ducken", seconds: climb.crouchSeconds },
    { name: "soar", label: "Unter der Decke", seconds: null },
    { name: "land", label: "Landung", seconds: climb.riseSeconds },
    { name: "shake", label: "Schütteln", seconds: 1 },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
