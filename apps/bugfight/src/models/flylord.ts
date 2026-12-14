import { FLYLORD } from "../content/flylord.ts";
import { bossDeath, BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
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
  SURPRISED,
  type Mood,
} from "./boss-face.ts";
import { flyWing, sponge, type SpongeLook } from "./fly-parts.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type PartPose, type Pose } from "./pose.ts";

// The Lord of the Flies ("Der Herr der Fliegen"), the first mini boss of chapter 3: a giant blow fly, the king on a cream
// cake, seen from above. He has the metal blue-black body of a real blow fly (Calliphora), its huge dark red eyes, its
// two wings (a fly has only two), the bristles, and the mouth like a sponge at the end of a trunk. His back part grows
// with his fat (`fat` in the input): then the light skin shows between its dark plates, as on a real fly that is full.
// He wears a crown of biscuit with icing and cherries (phase 1) and a collar of cake paper (phases 1 and 2). His head is
// at -y: at rest he faces Seven, down the screen. The view turns him (`seenFromAbove`). See `FLYLORD`.

const BLUE = "#1b2f5e";
const BLUE_DARK = "#0f1a36";
const BLUE_LIGHT = "#5f93d6";
const THORAX = "#202c47";
const STRIPE = "#7f97b8";
const SKIN = "#d8c9a8";
const EYE = "#9c1730";
const EYE_DARK = "#6d0c20";
const EYE_LIGHT = "#e8637a";
const FACE = "#b9c3d2";
const LEG = "#171b29";
const PAD = "#c9b489";
const BROW = "#0c101c";
const PAPER = "#f4f1ea";
const PAPER_DARK = "#c9c3b8";
const BISCUIT = "#b5753c";
const BISCUIT_DARK = "#7c4a22";
const ICING = "#fbf3e6";
const CHERRY = "#c4142c";
const CREAM = "#fdf1dc";
const SICK = "#8fb83e";

/** The figure is this much larger than its parts. */
const SIZE = 3.2;
/** The scale of the eyes of the bosses on his own huge eyes. */
const EYES = 0.78;

/** The middle of his back part, from its joint at its front. */
const BELLY = { y: 14, wide: 15.5, long: 15.5, high: 11 };

/** A dark plate of his back part: a band across it. While he is fat, the light skin shows between two of them. */
function plate(index: number, y: number): Part {
  const part = (y - BELLY.y) / BELLY.long;
  const round = Math.sqrt(Math.max(1 - part * part, 0.05));
  return {
    name: `plate-${String(index)}`,
    at: [0, y, 0],
    shape: {
      kind: "sphere",
      size: [BELLY.wide * round + 0.9, 5.4, BELLY.high * round + 1.1],
    },
    color: index % 2 === 0 ? BLUE : "#223b74",
    shine: 0.9,
    surface: "soft",
    parts: [
      // The gloss of the metal: a light arc on each plate.
      {
        name: `plate-light-${String(index)}`,
        at: [-BELLY.wide * round * 0.42, 0.6, BELLY.high * round * 0.93],
        turn: [0, 0, Math.PI / 2 + 0.12],
        shape: { kind: "capsule", radius: 0.8, length: BELLY.wide * round * 0.5 },
        color: BLUE_LIGHT,
        outline: false,
      },
    ],
  };
}

/** The heights of the plates on his back part. */
const PLATES = [3.2, 9.6, 16.4, 22.8, 27.6];

/** His back part: a light skin with dark plates of metal on it, and stains of cream. */
const BELLY_PART: Part = {
  name: "belly",
  at: [0, 4, 1],
  shape: { kind: "sphere", size: [BELLY.wide, BELLY.long, BELLY.high] },
  shapeAt: [0, BELLY.y, 0],
  color: SKIN,
  surface: "soft",
  shine: 0.5,
  parts: [
    ...PLATES.map((y, index) => plate(index, y)),
    ...[
      { x: 8, y: 21, size: 2.6 },
      { x: -9.5, y: 13, size: 2 },
      { x: 4.5, y: 10, size: 1.5 },
    ].map(({ x, y, size }, index): Part => ({
      name: `stain-${String(index)}`,
      at: [x, y, 10.2],
      shape: { kind: "sphere", size: [size, size * 0.8, 1.6] },
      color: CREAM,
      shine: 0.7,
      outline: false,
    })),
  ],
};

/** His breast: dark, with light stripes along it and short bristles at its sides. */
const THORAX_PART: Part = {
  name: "thorax",
  at: [0, 0, 5],
  shape: { kind: "sphere", size: [14.6, 12.6, 10] },
  color: THORAX,
  surface: "soft",
  shine: 0.7,
  parts: [
    ...[-5.6, -1.9, 1.9, 5.6].map((x, index): Part => ({
      name: `stripe-${String(index)}`,
      at: [x, 0.4, 9.5 - Math.abs(x) * 0.16],
      shape: { kind: "capsule", radius: 0.85, length: 12 - Math.abs(x) * 0.7 },
      color: STRIPE,
      outline: false,
    })),
    ...pair({
      name: "bristles-right",
      parts: [0, 1, 2, 3].map((index): Part => ({
        name: `bristle-${String(index)}-right`,
        at: [11.6 - Math.abs(index - 1.5) * 1.6, 7.5 - index * 4.4, 5],
        turn: [0, 0, -1.2 + index * -0.22],
        shape: { kind: "cone", radius: 0.75, length: 7 },
        shapeAt: [0, 3, 0],
        color: BLUE_DARK,
        outline: false,
      })),
    }),
  ],
};

/** A leg of three parts. At its end is a light pad: he tastes with his feet. The angles are for the right side. */
function leg(name: string, at: [number, number, number], upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 2.5, length: 10 },
    shapeAt: [0, 5.5, 0],
    color: LEG,
    shine: 0.5,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 11.5, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 1.8, length: 10 },
        shapeAt: [0, 5.5, 0],
        color: LEG,
        shine: 0.5,
        parts: [
          ...[3.5, 7].map((y, index): Part => ({
            name: `hair-${name}-${String(index)}-right`,
            at: [1.4, y, 0],
            turn: [0, 0, -1],
            shape: { kind: "cone", radius: 0.6, length: 4 },
            shapeAt: [0, 2, 0],
            color: LEG,
            outline: false,
          })),
          {
            name: `foot-${name}-right`,
            at: [0, 11.5, 0],
            turn: [0, 0, lower * 0.35],
            shape: { kind: "capsule", radius: 1.3, length: 5 },
            shapeAt: [0, 2.6, 0],
            color: LEG,
            parts: [
              {
                name: `pad-${name}-right`,
                at: [0, 6.2, 0],
                shape: { kind: "sphere", size: [2.2, 1.8, 1.6] },
                color: PAD,
                outline: false,
              },
            ],
          },
        ],
      },
    ],
  };
}

/** The points of his crown, from its middle: the angle of each one, and its length. */
const CROWN_POINTS = [-0.62, -0.31, 0, 0.31, 0.62];

/**
 * His crown: a ring of biscuit with a band of icing and five points, a cherry on each second one. It stands up on the
 * top of his head: from above and from Seven, its shape is the one of a crown in a picture book.
 */
const CROWN: Part = {
  name: "crown",
  at: [0, -11.5, 15],
  turn: [0, 0, 0.1],
  parts: [
    ...CROWN_POINTS.map((angle, index): Part => ({
      name: `crown-point-${String(index)}`,
      at: [Math.sin(angle) * 12.4, 1 + Math.cos(angle) * 1.2, 0],
      turn: [0, 0, -angle * 0.62],
      shape: { kind: "cone", radius: 3.1, length: 11 - Math.abs(index - 2) * 0.8 },
      shapeAt: [0, 5, 0],
      color: BISCUIT,
      shine: 0.1,
      parts: [
        {
          name: `crown-cherry-${String(index)}`,
          at: [0, 11.2 - Math.abs(index - 2) * 0.8, 1],
          shape: {
            kind: "sphere",
            size: index % 2 === 0 ? [2.3, 2.3, 2.2] : [1.5, 1.5, 1.5],
          },
          color: index % 2 === 0 ? CHERRY : ICING,
          shine: 1,
        },
      ],
    })),
    {
      name: "crown-band",
      at: [0, 0.6, 1],
      turn: [0, 0, Math.PI / 2],
      shape: { kind: "capsule", radius: 3, length: 15.5 },
      color: BISCUIT,
      shine: 0.1,
      parts: [
        {
          name: "crown-icing",
          at: [-1.2, 0, 2.4],
          shape: { kind: "capsule", radius: 1.1, length: 15 },
          color: ICING,
          outline: false,
        },
        ...[-5, 0, 5].map((along, index): Part => ({
          name: `crown-hole-${String(index)}`,
          at: [1.3, along, 2.7],
          shape: { kind: "sphere", size: [0.7, 0.7, 0.5] },
          color: BISCUIT_DARK,
          outline: false,
        })),
      ],
    },
  ],
};

/** The folds of his collar around his neck: from side to side behind his head. */
const FOLDS = 13;

/** His collar of cake paper: white folds around his neck, each with a hole, as the paper under a cake. */
const COLLAR: Part = {
  name: "collar",
  at: [0, -14, 1.5],
  parts: Array.from({ length: FOLDS }, (_, index): Part => {
    const angle = -2 + (index / (FOLDS - 1)) * 4;
    return {
      name: `fold-${String(index)}`,
      at: [Math.sin(angle) * 17.5, Math.cos(angle) * 11.5, 0],
      turn: [0, 0, -angle * 0.86],
      shape: { kind: "sphere", size: [4.9, 6.4, 2.2] },
      color: index % 2 === 0 ? PAPER : "#e3ded4",
      shine: 0,
      parts: [
        {
          name: `fold-hole-${String(index)}`,
          at: [0, 2.6, 2],
          shape: { kind: "sphere", size: [1.3, 1.5, 0.4] },
          color: PAPER_DARK,
          outline: false,
        },
      ],
    };
  }),
};

/** His big eye: a dark red dome with rows of fine dots, its facets. The eye of the bosses lies on it. */
const DOME: Part = {
  name: "dome-right",
  at: [10.6, -7.4, 0.5],
  turn: [0, 0, -0.22],
  shape: { kind: "sphere", size: [10.4, 12.6, 9] },
  color: EYE,
  surface: "soft",
  shine: 1,
  parts: [
    ...[
      [4.6, 6.6],
      [7.2, 2.4],
      [7.7, -2.4],
      [6.2, -6.8],
      [1.4, 8.6],
    ].map(([x = 0, y = 0], index): Part => ({
      name: `facet-${String(index)}-right`,
      at: [x, y, 6.4 - index * 0.1],
      shape: { kind: "sphere", size: [1.2, 1.2, 0.9] },
      color: EYE_LIGHT,
      outline: false,
    })),
  ],
};

/** His mouth: a trunk with a sponge at its end. */
const SPONGE: SpongeLook = { trunk: "#3a3346", pad: "#a56a5c", rim: "#6b3b36", throat: "#2a0a12" };

/** His head: the two huge eyes, the silver face, the brows, the feelers, the trunk and the crown. */
const HEAD_PART: Part = {
  name: "head",
  at: [0, -13, 6],
  parts: [
    sponge(SPONGE, [0, -15, 1]),
    {
      name: "skull",
      at: [0, -7, -1],
      shape: { kind: "sphere", size: [13, 11.5, 8] },
      color: THORAX,
    },
    ...pair(DOME),
    {
      name: "snout",
      at: [0, -11, 3],
      shape: { kind: "sphere", size: [5, 8.4, 7] },
      color: FACE,
      surface: "soft",
      shine: 0.5,
    },
    // His cheeks: they get thick and green while he chokes.
    ...pair({
      name: "cheek-right",
      at: [6.6, -15.6, 6.4],
      shape: { kind: "sphere", size: [4.6, 3.8, 3] },
      color: SICK,
      shine: 0.6,
    }),
    ...pair(bossEye([7.6, -9, 9.4], EYE_DARK, EYES)),
    ...pair({
      name: "brow-right",
      at: [8.4, -1, 17],
      turn: [0, 0, -1.12],
      shape: { kind: "capsule", radius: 1.9, length: 10 },
      color: BROW,
      outline: false,
    }),
    ...pair({
      name: "feeler-right",
      at: [2, -12.6, 9.4],
      turn: [0, 0, Math.PI + 0.42],
      shape: { kind: "capsule", radius: 1.1, length: 4.6 },
      shapeAt: [0, 2.6, 0],
      color: LEG,
      parts: [
        {
          name: "feeler-hair-right",
          at: [0.6, 3.6, 0.4],
          turn: [0, 0, -0.7],
          shape: { kind: "capsule", radius: 0.35, length: 5 },
          shapeAt: [0, 2.5, 0],
          color: LEG,
          outline: false,
        },
      ],
    }),
    // Cream around his mouth: it shows while he eats and after it.
    ...pair({
      name: "beard-right",
      at: [3.4, -18.6, 4],
      shape: { kind: "sphere", size: [3.6, 2.6, 2.4] },
      color: CREAM,
      shine: 0.7,
      outline: false,
    }),
    CROWN,
  ],
};

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...pair(leg("rear", [8, 8, -3], -0.95, 0.5)),
        ...pair(leg("mid", [11.5, 1, -3], -1.6, -0.25)),
        ...pair(leg("front", [9, -8, -2], -2.35, -0.45)),
        BELLY_PART,
        THORAX_PART,
        ...pair(flyWing({ at: [9.5, 1, 13], length: 33, width: 10.5 })),
        COLLAR,
        HEAD_PART,
      ],
    },
  ],
};

/** How fat each motion is in the gallery: the game gives his fat. */
const FAT_OF: Record<string, number> = {
  dash: 0,
  twitch: 0,
  aim: 0,
  knock: 0.2,
  sick: 0.4,
  sweep: 0,
};

const fatOf = (input: FigureInput): number => input.fat ?? FAT_OF[input.motion] ?? 0.85;

/** The parts that show only in some motions: at other times they have no size. */
function dress(input: FigureInput): Pose {
  const wear = input.wear ?? 0;
  const eats = ["feast", "slurp", "burp", "choke", "sick", "notice"].includes(input.motion);
  return addPoses(
    { crown: { grow: wear >= 0.5 ? 0 : 1 }, collar: { grow: wear >= 1 ? 0 : 1 } },
    bothSides("beard-right", { grow: eats ? 1 : 0 }),
  );
}

/**
 * His body with this much fat: his back part grows to all sides, its plates slip apart, and his legs and wings lie
 * farther out. Thin, it is narrow. `round` makes it as high as it is wide: for his roll.
 */
function fatPose(fat: number, jiggle = 0, round = 0): Pose {
  const wide = 0.94 + 1.16 * fat + jiggle * 0.12;
  const long = 0.92 + 0.42 * fat - jiggle * 0.08;
  const high = 0.9 + 0.5 * fat + round * 1.1;
  const plates = Object.fromEntries(
    PLATES.map((_, index): [string, PartPose] => [
      `plate-${String(index)}`,
      { grow: [1, 1 - 0.36 * fat, 1] },
    ]),
  );
  return addPoses(
    plates,
    {
      body: { move: [0, -5 * fat, 0] },
      belly: { grow: [wide, long, high], move: [0, -2 * fat, 0] },
      thorax: { grow: [1 + 0.16 * fat, 1 + 0.04 * fat, 1] },
      collar: { grow: 1 + 0.08 * fat },
    },
    bothSides("wing-right", { move: [2 * fat, 0, 6 * fat] }),
    bothSides("leg-rear-right", { move: [9 * fat, 5 * fat, 0] }),
    bothSides("leg-mid-right", { move: [5 * fat, 2 * fat, 0] }),
  );
}

/** His green cheeks: 0 for none, 1 just before he throws up. */
function sickPose(input: FigureInput, sick: number): Pose {
  const pump = 1 + 0.12 * wave(input.time, 6) * sick;
  return bothSides("cheek-right", { grow: sick <= 0 ? 0 : (0.5 + 0.9 * sick) * pump });
}

/** The trunk: 1 is its length at rest. `open` shows the throat in the sponge. */
function trunk(long: number, open = 0): Pose {
  return {
    trunk: { grow: [1, long, 1] },
    pad: { grow: [1 + 0.55 * open, 1 + 0.55 * open, 1] },
    throat: { grow: open },
  };
}

/** His wings in the flight: spread and fast, a blur from above. */
function buzz(input: FigureInput, perSecond: number, size = 1): Pose {
  return bothSides("wing-right", {
    turn: [
      0,
      wave(input.time, perSecond) * 0.5 * size,
      -0.45 * size + wave(input.time, perSecond, 0.2) * 0.2 * size,
    ],
  });
}

/** He breathes, his feelers feel the air, his legs hang. All motions lie on top of it. */
function alive(input: FigureInput, fat = fatOf(input), jiggle = 0): Pose {
  const { time } = input;
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  const breath = wave(time, 0.6);
  return addPoses(
    dress(input),
    fatPose(fat, jiggle + 0.18 * breath),
    sickPose(input, input.sick ?? 0),
    { throat: { grow: 0 } },
    bothSides("feeler-right", swing(1.9, 0, 0.14), swing(1.9, 0.35, 0.14)),
    bothSides("leg-mid-right", swing(0.9, 0.1, 0.08), swing(0.9, 0.5, 0.08)),
    bothSides("leg-rear-right", swing(0.8, 0.3, 0.1), swing(0.8, 0.7, 0.1)),
  );
}

/** He rubs his front legs: they come together before his face, as each fly cleans its feet. */
function rub(input: FigureInput, strength = 1): Pose {
  const { time } = input;
  const slide = (phase: number): PartPose => ({
    turn: [0, 0, (-0.32 + 0.1 * wave(time, 3.6, phase)) * strength],
    move: [-1.5 * strength, 1.8 * wave(time, 3.6, phase) * strength, 4 * strength],
  });
  return addPoses(
    bothSides("leg-front-right", slide(0), slide(0.5)),
    bothSides("shin-front-right", { turn: [0, 0, 1.15 * strength] }),
  );
}

const look = (input: FigureInput, mood: Mood): Pose => face(input, mood, EYES);

/** He hovers over Seven. Fat: he sways heavily and rubs his front legs, sure of himself. Thin: he jitters. */
function idle(input: FigureInput): Pose {
  const { time } = input;
  const fat = fatOf(input);
  const thin = 1 - fat;
  const [side] = input.lean;
  return addPoses(
    alive(input, fat, 0.3 * wave(time, 1.5) * fat),
    buzz(input, 17 + 9 * thin),
    rub(input, 1),
    trunk(0.7 + 0.1 * wave(time, 0.8)),
    look(input, restMood(input)),
    {
      body: {
        move: [0.7 * thin * wave(time, 19), 2.2 * fat * wave(time, 1.5), 0],
        turn: [0, 0.16 * side, 0.1 * side + 0.05 * fat * wave(time, 0.75)],
      },
      head: { turn: [0, 0, 0.06 * wave(time, 0.75) + 0.07 * thin * wave(time, 7)] },
    },
  );
}

/** He sits on his cake and eats: his trunk dabs at the cream, his wings lie on his back. He has not seen Seven. */
function feast(input: FigureInput): Pose {
  const { time } = input;
  const dab = Math.max(wave(time, 2.1), 0);
  // Now and then he stops and rubs his front legs.
  const rubs = ease(Math.min(Math.max(wave(time, 0.4, 0.3) * 3, 0), 1));
  return addPoses(
    alive(input, fatOf(input), 0.5 * wave(time, 2.1)),
    rub(input, rubs),
    trunk(0.75 + 0.55 * dab * (1 - rubs), 0.2 * dab),
    look(input, mixMood(PROUD, DAZED, 0.7)),
    {
      head: { move: [0, -1.6 * dab * (1 - rubs), 0], turn: [0, 0, 0.09 * wave(time, 0.7)] },
      body: { turn: [0, 0, 0.035 * wave(time, 1.05)] },
    },
  );
}

/** He sees Seven: his trunk stops, his eyes go wide. Then his face turns furious, and his wings start. */
function notice(input: FigureInput): Pose {
  const t = input.motionTime;
  const { noticeSeconds } = FLYLORD.entrance;
  const up = ease(Math.min(t / 0.18, 1));
  const anger = ease(Math.min(Math.max((t - noticeSeconds * 0.5) / (noticeSeconds * 0.35), 0), 1));
  return addPoses(
    alive(input, fatOf(input), 0.8 * wave(t, 5) * (1 - anger)),
    buzz(input, 20, anger),
    trunk(0.9 - 0.4 * up),
    look(input, mixMood(SURPRISED, FURIOUS, anger)),
    {
      head: { grow: 1 + 0.1 * up * (1 - anger) },
      crown: { move: [0, 5 * up * (1 - anger), 0], turn: [0, 0, -0.2 * up * (1 - anger)] },
    },
  );
}

/** He takes off: heavy, his wings beat hard, his legs hang down. */
function rise(input: FigureInput): Pose {
  return addPoses(
    alive(input, fatOf(input), 0.6 * wave(input.time, 4)),
    buzz(input, 24, 1.15),
    trunk(0.6),
    look(input, FURIOUS),
  );
}

/** He trumpets: he rears up, his trunk stretches and its end opens wide, his back part shakes. */
function trumpet(input: FigureInput, up: number): Pose {
  const shake = wave(input.time, 17) * up;
  return addPoses(
    alive(input, fatOf(input), 0.9 * shake),
    buzz(input, 24, 1 + 0.3 * up),
    trunk(0.7 + 0.65 * up, 1.1 * up),
    look(input, mixMood(restMood(input), FURIOUS, up)),
    {
      body: { grow: 1 + 0.07 * up, move: [shake * 1.1, 4 * up, 0] },
      head: { grow: 1 + 0.1 * up, move: [0, -1.5 * up, 5 * up], turn: [0, 0, 0.03 * shake] },
      crown: { move: [0, 1.5 * Math.abs(shake), 0], turn: [0, 0, 0.1 * shake] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.8 * up] }),
    bothSides("shin-front-right", { turn: [0, 0, -0.5 * up] }),
  );
}

/** His cry: at his entrance, and for the first half of his cry of rage. */
function roar(input: FigureInput, seconds: number): Pose {
  const up = keys(
    [
      [0, 0],
      [0.25, 1],
      [seconds - 0.3, 1],
      [seconds, 0],
    ],
    input.motionTime,
  );
  return trumpet(input, up);
}

/** His cry of rage: he trumpets. Then he sucks in a piece of his cake with a long trunk: his back part swells. */
function gorge(input: FigureInput): Pose {
  const { rageSeconds, gorgeFrom } = FLYLORD;
  const t = input.motionTime;
  if (t < rageSeconds * gorgeFrom) return roar(input, rageSeconds * gorgeFrom);
  const part = (t - rageSeconds * gorgeFrom) / (rageSeconds * (1 - gorgeFrom));
  const suck = Math.sin(Math.min(part, 1) * Math.PI);
  return addPoses(
    alive(input, fatOf(input), 1.2 * wave(input.time, 6) * suck),
    buzz(input, 22),
    trunk(0.8 + 0.9 * suck, 0.7 * suck),
    bothSides("cheek-right", { grow: 0 }),
    look(input, FURIOUS),
    {
      head: { move: [0, -3 * suck, 0], grow: 1 + 0.08 * suck },
      body: { move: [0.8 * wave(input.time, 15) * suck, 0, 0] },
    },
  );
}

/** He crouches for his jump: he gets flat and wide, then he trembles. */
function squat(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / FLYLORD.flop.squatSeconds, 1);
  const down = ease(part * 1.4);
  return addPoses(
    alive(input),
    buzz(input, 24, 1.1),
    trunk(0.5),
    look(input, mixMood(ANGRY, FURIOUS, down)),
    {
      body: {
        grow: [1 + 0.12 * down, 1 - 0.16 * down, 1],
        move: [wave(input.time, 20) * part, 5 * down, 0],
      },
    },
    bothSides("leg-rear-right", { turn: [0, 0, 0.5 * down] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.3 * down] }),
  );
}

/** He is in the air, his six legs stretched out to all sides: he will land on his belly. */
function leap(input: FigureInput): Pose {
  const { time } = input;
  const part = Math.min(input.motionTime / FLYLORD.flop.flightSeconds, 1);
  const spread = ease(part * 3);
  const row = wave(time, 5) * 0.15;
  return addPoses(
    alive(input, fatOf(input), 0.8 * wave(time, 4)),
    buzz(input, 10, 1.4 * spread),
    trunk(1.1, 0.5),
    look(input, mixMood(FURIOUS, SURPRISED, ease(part * 1.4 - 0.5))),
    { body: { grow: [1 + 0.06 * spread, 1 + 0.04 * spread, 1] } },
    bothSides("leg-front-right", { turn: [0, 0, 0.75 * spread + row] }),
    bothSides("shin-front-right", { turn: [0, 0, 0.45 * spread] }),
    bothSides("leg-mid-right", { turn: [0, 0, row] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.4 * spread - row] }),
  );
}

/** He lies on his belly: he splashed flat, his fat waves, his legs stretch out. He is out of breath. */
function flop(input: FigureInput): Pose {
  const t = input.motionTime;
  const hit = Math.exp(-t * 3.2);
  const jelly = wave(t, 4.2) * hit;
  const pant = Math.max(wave(t, 1.7), 0) * (1 - hit);
  return addPoses(
    alive(input, fatOf(input), 2.2 * jelly + 0.8 * pant),
    buzz(input, 3, 1.5),
    trunk(1.1 + 0.25 * pant, 0.6),
    look(input, mixMood(SURPRISED, DAZED, ease(Math.min(Math.max(t - 0.25, 0) / 0.4, 1)))),
    {
      body: { grow: [1 + 0.2 * hit + 0.05 * jelly, 1 + 0.06 * hit - 0.06 * jelly, 1] },
      head: { move: [0, -2.5 * hit, 0] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.85] }),
    bothSides("shin-front-right", { turn: [0, 0, 0.4 + 0.1 * pant] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.35] }),
  );
}

/** His legs and his head are tucked in: he is a ball. `part` 1 is all in. */
function tucked(part: number): Pose {
  const fold: PartPose = { turn: [0, 0, 0.5 * part], grow: 1 - 0.55 * part };
  return addPoses(
    bothSides("leg-front-right", fold),
    bothSides("leg-mid-right", fold),
    bothSides("leg-rear-right", fold),
    bothSides("wing-right", { turn: [0, 0, 0.42 * part], grow: 1 - 0.35 * part }),
    { head: { move: [0, 5 * part, 0] } },
  );
}

/** He tucks in his head and his legs, and he rocks from side to side, more and more: he will roll. */
function tuck(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / FLYLORD.roll.tuckSeconds, 1);
  const rock = Math.sin(part * part * 22) * 0.45 * part;
  return addPoses(
    addPoses(dress(input), fatPose(fatOf(input), 0, part), sickPose(input, 0)),
    { throat: { grow: 0 } },
    tucked(ease(part * 1.6)),
    trunk(0.5),
    look(input, mixMood(ANGRY, FURIOUS, part)),
    { figure: { turn: [0, rock, rock * 0.15] } },
  );
}

/** He rolls: a ball of fat that turns around its length (`rollX` in the input). */
function roll(input: FigureInput): Pose {
  return addPoses(
    addPoses(dress(input), fatPose(fatOf(input), 0, 1), sickPose(input, 0)),
    { throat: { grow: 0 } },
    tucked(1),
    trunk(0.5),
    look(input, FURIOUS),
    { figure: { turn: [0, input.rollX ?? input.motionTime * 5, 0] } },
  );
}

/** He is dizzy: he sways in a circle, his eyes are half shut, his head goes round. */
function dizzy(input: FigureInput): Pose {
  const t = input.motionTime;
  const round = wave(t, 0.9);
  const across = wave(t, 0.9, 0.25);
  return addPoses(
    alive(input, fatOf(input), 0.7 * wave(t, 2.4)),
    buzz(input, 5, 0.8),
    trunk(0.9 + 0.2 * round, 0.3),
    look({ ...input, look: [across, round] }, DAZED),
    {
      body: { move: [5 * round, 3 * across, 0], turn: [0, 0, 0.22 * round] },
      head: { turn: [0, 0, -0.35 * across] },
      crown: { turn: [0, 0, 0.3 * round] },
    },
  );
}

/** He pumps himself up: his back part squeezes, his cheeks swell. Then he spits, again and again (`lobbing`). */
function gulp(input: FigureInput, lobbing: boolean): Pose {
  const { gulpSeconds, everySeconds } = FLYLORD.lob;
  const t = input.motionTime;
  const full = lobbing ? 0.7 : ease(Math.min(t / gulpSeconds, 1));
  const spit = lobbing ? Math.max(1 - (t % everySeconds) / (everySeconds * 0.7), 0) : 0;
  return addPoses(
    alive(input, fatOf(input), -1.1 * full + 1.8 * spit),
    buzz(input, 20),
    trunk(0.55 + 0.6 * spit, 0.8 * spit + 0.2 * full),
    look(input, mixMood(ANGRY, FURIOUS, full)),
    {
      head: { grow: 1 + 0.1 * full - 0.06 * spit, move: [0, 4 * full - 5 * spit, 0] },
      body: { move: [wave(input.time, 18) * 0.6 * full, 2 * full - 3 * spit, 0] },
    },
  );
}

/** He trembles before his dash: he crouches back, his legs at his body, his wings scream. */
function twitch(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / FLYLORD.dash.twitchSeconds, 1);
  const tremble = wave(input.time, 23) * part;
  return addPoses(
    alive(input),
    buzz(input, 27, 1.1),
    trunk(0.45),
    look(input, mixMood(ANGRY, FURIOUS, part)),
    {
      body: {
        move: [1.6 * tremble, 4 * part, 0],
        turn: [0, 0, 0.07 * wave(input.time, 13) * part],
        grow: [1 + 0.06 * part, 1 - 0.08 * part, 1],
      },
    },
    bothSides("leg-rear-right", { turn: [0, 0, 0.7 * part] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.5 * part] }),
  );
}

/** He darts: long and narrow, his wings back, his legs along his body. */
function dash(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    bothSides("wing-right", { turn: [0, wave(input.time, 27) * 0.5, 0.28] }),
    trunk(0.45),
    look(input, FURIOUS),
    { body: { grow: [0.88, 1.2, 1] } },
    bothSides("leg-front-right", { turn: [0, 0, 1.7] }),
    bothSides("leg-mid-right", { turn: [0, 0, 1.1] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.6] }),
  );
}

/** He aims: his trunk stretches to Seven, his throat glows. Then he spits. */
function aim(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / FLYLORD.spit.aimSeconds, 1);
  const kick = 1 - ease(Math.min(input.motionTime / 0.1, 1));
  return addPoses(
    idle(input),
    trunk(1 + 0.5 * part - 0.5 * kick, 0.35 + 0.55 * part),
    look(input, FURIOUS),
    { head: { move: [0, 2.5 * part - 3 * kick, 0], grow: 1 + 0.06 * part } },
  );
}

/** He knocks on the cake: his front legs drum, his wings buzz up. */
function knock(input: FigureInput): Pose {
  const beat = (phase: number): PartPose => ({
    turn: [0, 0, 0.5 + 0.45 * wave(input.motionTime, 5, phase)],
  });
  return addPoses(
    alive(input),
    buzz(input, 24, 1.2),
    trunk(0.6),
    look(input, FURIOUS),
    { body: { move: [0, 2 * Math.abs(wave(input.motionTime, 5)), 0] } },
    bothSides("leg-front-right", beat(0), beat(0.5)),
    bothSides("leg-mid-right", beat(0.3), beat(0.8)),
  );
}

/** He turns over in the flight and lands on the cake, as a fly lands on a ceiling. */
function land(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / FLYLORD.meal.landSeconds, 1);
  const over = ease(part * 1.25);
  const settle = Math.max(part - 0.8, 0) / 0.2;
  return addPoses(
    alive(input, fatOf(input), 1.5 * Math.sin(settle * Math.PI)),
    buzz(input, 22, 1 - 0.8 * settle),
    trunk(0.7),
    look(input, mixMood(PROUD, SURPRISED, 0.3)),
    { figure: { turn: [-2 * Math.PI * over, 0, 0], grow: 1 + 0.14 * Math.sin(over * Math.PI) } },
  );
}

/** His meal: he sucks up cream in greedy pulls, his eyes shut with joy. Under fire, his cheeks get thick and green. */
function slurp(input: FigureInput): Pose {
  const { time } = input;
  const pull = Math.max(wave(time, 2.6), 0);
  const sick = input.sick ?? 0;
  return addPoses(
    alive(input, fatOf(input), 0.9 * wave(time, 2.6, -0.2)),
    trunk(0.85 + 0.6 * pull, 0.35),
    look(input, mixMood(mixMood(PROUD, DAZED, 0.6), SURPRISED, sick)),
    {
      head: { move: [0, -2.5 * pull, 0], grow: [1 + 0.05 * pull, 1, 1] },
      body: { turn: [0, 0, 0.04 * wave(time, 1.3)], move: [1.4 * sick * wave(time, 14), 0, 0] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.25] }),
  );
}

/** He is full: he leans back, and a big burp comes out of his trunk. */
function burp(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / FLYLORD.meal.burpSeconds, 1);
  const back = ease(Math.min(part / 0.3, 1));
  const out = part < 0.3 ? 0 : 1 - ease((part - 0.3) / 0.7);
  return addPoses(
    alive(input, fatOf(input), 1.6 * out * wave(input.time, 9)),
    trunk(0.6 + 0.7 * out, 1.2 * out),
    look(input, mixMood(PROUD, DAZED, 1 - out)),
    { head: { move: [0, 4 * back - 6 * out, 0], grow: 1 + 0.12 * back } },
  );
}

/** The cream sticks in his throat: his eyes pop out, his cheeks are green and thick, he shakes. */
function choke(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / FLYLORD.meal.chokingSeconds, 1);
  const shake = wave(input.time, 15);
  return addPoses(
    alive({ ...input, sick: 1 }, fatOf(input), 1.2 * shake),
    trunk(0.45),
    look(input, SURPRISED),
    {
      body: { move: [2 * shake, 0, 0] },
      head: { grow: 1 + 0.16 * part, turn: [0, 0, 0.08 * shake] },
      crown: { move: [0, 3 * part, 0], turn: [0, 0, 0.2 * shake] },
    },
    bothSides("eye-right", { grow: 1.1 + 0.2 * part }),
    bothSides("leg-front-right", { turn: [0, 0, 0.9 + 0.2 * shake] }),
  );
}

/** He throws up the cream: three pulls, and his back part gets thin. Then he is worn out. */
function sick(input: FigureInput): Pose {
  const t = input.motionTime;
  const heave = t < 1.1 ? Math.max(Math.sin(t * 2.75 * Math.PI), 0) : 0;
  const spent = ease(Math.min(Math.max(t - 0.9, 0) / 0.5, 1));
  return addPoses(
    alive({ ...input, sick: 0.7 * (1 - spent) }, fatOf(input), -1.4 * heave),
    buzz(input, 3, 0.8),
    trunk(0.9 + 0.5 * heave, 1.1 * heave + 0.25),
    look(input, mixMood(SURPRISED, DAZED, Math.max(spent, 0.4))),
    {
      head: {
        move: [0, -5 * heave, 0],
        turn: [0, 0, 0.16 * spent * wave(t, 0.8)],
      },
      body: { move: [0, 4 * heave, 0], turn: [0, 0, 0.08 * spent * wave(t, 0.8)] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.5 + 0.4 * heave] }),
  );
}

/** His death: he swells up like a balloon, rounder and rounder, his eyes pop. Then he bursts. */
function burst(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const part = Math.min(t / BOSS_DEATH_MOTION_SECONDS, 1);
  const puff = ease(part * 1.15);
  const gasp = 0.12 * Math.abs(wave(t, 3.2)) * (1 - part);
  const balloon = addPoses(
    alive({ ...input, sick: puff }, fatOf(input) + (1.55 - fatOf(input)) * puff + gasp, 0),
    trunk(0.5 + 0.4 * wave(t, 6)),
    look(input, SURPRISED),
    { head: { grow: 1 + 0.12 * puff } },
    bothSides("eye-right", { grow: 1 + 0.4 * puff }),
    bothSides("leg-front-right", { turn: [0, 0, 0.8 + 0.3 * wave(t, 7)] }),
  );
  return bossDeath(input, balloon);
}

function animate(input: FigureInput): Pose {
  switch (input.motion) {
    case "feast":
      return feast(input);
    case "notice":
      return notice(input);
    case "takeoff":
      return rise(input);
    case "roar":
      return roar(input, FLYLORD.roarSeconds);
    case "gorge":
      return gorge(input);
    case "squat":
      return squat(input);
    case "leap":
      return leap(input);
    case "flop":
      return flop(input);
    case "tuck":
      return tuck(input);
    case "roll":
      return roll(input);
    case "stuck":
      return dizzy(input);
    case "gulp":
      return gulp(input, false);
    case "lob":
      return gulp(input, true);
    case "twitch":
      return twitch(input);
    case "dash":
      return dash(input);
    case "aim":
      return aim(input);
    case "knock":
      return knock(input);
    case "land":
      return land(input);
    case "slurp":
      return slurp(input);
    case "burp":
      return burp(input);
    case "choke":
      return choke(input);
    case "sick":
      return sick(input);
    default:
      return idle(input);
  }
}

/** The Lord of the Flies as a figure for the view, the viewer and the tests. */
export const flylord: Figure = {
  name: "flylord",
  label: "Der Herr der Fliegen",
  spec: { root, shine: 0.5 },
  motions: [
    { name: "idle", label: "Schweben", seconds: null },
    { name: "feast", label: "Schlemmen", seconds: null },
    { name: "notice", label: "Bemerken", seconds: FLYLORD.entrance.noticeSeconds },
    { name: "takeoff", label: "Abheben", seconds: null },
    { name: "roar", label: "Schrei", seconds: FLYLORD.roarSeconds },
    { name: "gorge", label: "Verschlingen", seconds: FLYLORD.rageSeconds },
    { name: "squat", label: "Ducken", seconds: FLYLORD.flop.squatSeconds },
    { name: "leap", label: "Sprung", seconds: FLYLORD.flop.flightSeconds },
    { name: "flop", label: "Bauchklatscher", seconds: FLYLORD.flop.flatSeconds },
    { name: "tuck", label: "Einrollen", seconds: FLYLORD.roll.tuckSeconds },
    { name: "roll", label: "Rollen", seconds: null },
    { name: "stuck", label: "Benommen", seconds: FLYLORD.roll.dizzySeconds },
    { name: "gulp", label: "Aufpumpen", seconds: FLYLORD.lob.gulpSeconds },
    { name: "lob", label: "Sahne spucken", seconds: FLYLORD.lob.everySeconds * 3 },
    { name: "twitch", label: "Zittern", seconds: FLYLORD.dash.twitchSeconds },
    { name: "dash", label: "Sausen", seconds: null },
    { name: "aim", label: "Zielen", seconds: FLYLORD.spit.aimSeconds },
    { name: "knock", label: "Klopfen", seconds: FLYLORD.knock.knockSeconds },
    { name: "land", label: "Landen", seconds: FLYLORD.meal.landSeconds },
    { name: "slurp", label: "Schlürfen", seconds: null },
    { name: "burp", label: "Rülpsen", seconds: FLYLORD.meal.burpSeconds },
    { name: "choke", label: "Verschlucken", seconds: FLYLORD.meal.chokingSeconds },
    { name: "sick", label: "Übel", seconds: FLYLORD.meal.sickSeconds },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose: (input) => {
    const { parts, flash } =
      input.motion === "death" ? burst(input) : { parts: animate(input), flash: 0 };
    // A hit makes his fat wobble.
    const hurt = input.hurt ?? 0;
    return {
      parts: addPoses(parts, {
        figure: { grow: SIZE },
        belly: { grow: [1 + 0.05 * hurt, 1 - 0.04 * hurt, 1] },
      }),
      flash: bossFlash(flash, input),
    };
  },
};
