import { BOSS_DEATH } from "../content/boss-death.ts";
import { GREEN_KNIGHT, KNIGHT_PLATES, type KnightPlateName } from "../content/greenknight.ts";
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
} from "./boss-face.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type PartPose, type Pose } from "./pose.ts";

// The Green Knight ("Der Grüne Ritter"), the boss of chapter 7: a giant great green bush-cricket (Tettigonia viridissima; its
// German name "Heupferd" means "hay horse"). The player sees him from above: a horse and its knight in one. His long head
// wears the helmet of a war horse with a spike and a crest of dried petals. His neck wears a saddle of old iron, his long
// green wing covers with the brown stripe wear a plate on each side, and the end of his back wears the last one. His hind
// legs are huge. His two antennae are longer than his body: his lances. The blade at his tail is his sword.
//
// Under each plate he is soft and light green. A plate shows its cracks, and after it broke off it is gone.
//
// His head is at -y: at rest he faces Seven, down the screen. The input `knight` gives the turn of his head, his height and
// the state of his plates.

const GREEN = "#4d7f31";
const GREEN_DARK = "#2c4a1c";
const GREEN_LIGHT = "#8fb356";
const SOFT = "#c3d68f";
const SOFT_DARK = "#93ab5f";
const IRON = "#3d4c2b";
const IRON_LIGHT = "#5f7045";
const GOLD = "#7d6430";
const BROWN = "#5b3f26";
const HIND_WING = "#b9cf9a";

/** The figure is this much larger than its parts: the field units of `GREEN_KNIGHT` are this many units of the figure. */
export const KNIGHT_SIZE = 2.7;
/** The size of his face. */
const FACE = 0.62;

/** The joint of his neck: his head turns there. */
const NECK_Y = -37;

/** His head is this much larger than its parts. */
const HEAD_SIZE = 1.14;

/** The number of pieces of a lance and the length of one: his lances reach `lance.length` beyond his head. */
const LANCE_PIECES = 5;
const LANCE_PIECE = (GREEN_KNIGHT.lance.length + 60) / KNIGHT_SIZE / HEAD_SIZE / LANCE_PIECES;
/** At rest, his lances bow far to the outside and back over his body. */
const LANCE_REST = { base: 1.0, piece: 0.33 } as const;

/** One piece of his right lance, and the ones behind it. The first two have cuffs of old gold. */
function lancePiece(index: number): Part {
  const radius = 1.75 - index * 0.27;
  const next = index + 1 < LANCE_PIECES ? [lancePiece(index + 1)] : [];
  return {
    name: `lance-${String(index)}-right`,
    at: index === 0 ? [3.4, -13, 7] : [0, LANCE_PIECE, 0],
    turn: [0, 0, index === 0 ? Math.PI + LANCE_REST.base : LANCE_REST.piece],
    shape: { kind: "capsule", radius, length: LANCE_PIECE - radius },
    shapeAt: [0, LANCE_PIECE / 2, 0],
    color: index < 2 ? IRON : index === LANCE_PIECES - 1 ? BROWN : GREEN_DARK,
    shine: 0.4,
    parts: [
      ...(index < 2
        ? [6, LANCE_PIECE - 3].map((y, cuff): Part => ({
            name: `cuff-${String(index)}-${String(cuff)}-right`,
            at: [0, y, 0],
            shape: { kind: "capsule", radius: radius + 0.7, length: 1.6 },
            color: GOLD,
            shine: 0.3,
            outline: false,
          }))
        : []),
      ...next,
    ],
  };
}

/** The rest turns of his front and middle legs (his right side; 0 is back, negative is to his right), and their lengths. */
const LEGS = {
  front: { at: [10, -28, 0], turns: [-2.35, 0.75, 0.3], long: [17, 18, 7] },
  mid: { at: [11, -14, 0], turns: [-1.75, 0.8, 0.35], long: [19, 20, 7] },
} as const;
type LegName = keyof typeof LEGS;

/** A leg: his right one, with a small plate on its knee. */
function leg(name: LegName): Part {
  const { at, turns, long } = LEGS[name];
  const [upper, lower, foot] = long;
  return {
    name: `leg-${name}-right`,
    at: [at[0], at[1], at[2]],
    turn: [0, 0, turns[0]],
    shape: { kind: "capsule", radius: 2.7, length: upper - 3 },
    shapeAt: [0, upper / 2, 0],
    color: GREEN,
    surface: "soft",
    shine: 0.12,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, upper, 0],
        turn: [0, 0, turns[1]],
        shape: { kind: "capsule", radius: 1.8, length: lower - 2 },
        shapeAt: [0, lower / 2, 0],
        color: GREEN,
        shine: 0.12,
        parts: [
          {
            name: `knee-${name}-right`,
            at: [0, 0, 1.6],
            shape: { kind: "sphere", size: [2.9, 3.6, 1.5] },
            color: IRON,
            shine: 0.25,
          },
          {
            name: `foot-${name}-right`,
            at: [0, lower, 0],
            turn: [0, 0, turns[2]],
            shape: { kind: "capsule", radius: 1, length: foot },
            shapeAt: [0, foot / 2, 0],
            color: GREEN_DARK,
            outline: false,
          },
        ],
      },
    ],
  };
}

/** The rest turns of his hind leg: the thigh out and back, the shin back along his body. */
const HIND = { thigh: -0.82, shin: 0.98, foot: -0.5 } as const;
const HIND_LONG = { thigh: 46, shin: 50, foot: 11 } as const;

/** His huge hind leg: his right one. The thigh is thick, with a plate on it. The shin has spines on its outer side. */
const HIND_LEG: Part = {
  name: "leg-hind-right",
  at: [10, -2, 2],
  turn: [0, 0, HIND.thigh],
  shape: { kind: "sphere", size: [9.6, 23, 7] },
  shapeAt: [-0.6, 17, 0],
  color: GREEN,
  surface: "soft",
  shine: 0.15,
  parts: [
    {
      name: "thigh-end-right",
      at: [0, 34, 0],
      shape: { kind: "capsule", radius: 3.4, length: 20 },
      color: GREEN,
      surface: "soft",
    },
    // The pattern of his thigh: pale ribs, as a fish bone.
    ...[0, 1, 2, 3, 4].map((rib): Part => ({
      name: `rib-${String(rib)}-right`,
      at: [4.4, 5 + rib * 6, 5.6 - Math.abs(rib - 1.5) * 0.5],
      turn: [0, 0, 0.95],
      shape: { kind: "capsule", radius: 0.7, length: 7 - rib * 0.7 },
      color: GREEN_LIGHT,
      outline: false,
    })),
    {
      name: "cuisse-right",
      at: [-3, 16, 5.4],
      shape: { kind: "sphere", size: [5.2, 15, 2.6] },
      color: IRON,
      surface: "soft",
      shine: 0.2,
      parts: [
        {
          name: "cuisse-rim-right",
          at: [0, 11.6, 1],
          turn: [0, 0, Math.PI / 2],
          shape: { kind: "capsule", radius: 1, length: 4.6 },
          color: GOLD,
          outline: false,
        },
      ],
    },
    {
      name: "shin-hind-right",
      at: [0, HIND_LONG.thigh, 0],
      turn: [0, 0, HIND.shin],
      shape: { kind: "capsule", radius: 2.4, length: HIND_LONG.shin - 3 },
      shapeAt: [0, HIND_LONG.shin / 2, 0],
      color: GREEN,
      surface: "soft",
      shine: 0.12,
      parts: [
        {
          name: "knee-hind-right",
          at: [0, 0, 2],
          shape: { kind: "sphere", size: [4.2, 5.4, 2.4] },
          color: IRON,
          shine: 0.25,
        },
        ...[0, 1, 2, 3, 4, 5].map((spine): Part => ({
          name: `spine-${String(spine)}-right`,
          at: [-2, 12 + spine * 6, 0],
          turn: [0, 0, 0.9],
          shape: { kind: "cone", radius: 1, length: 5.4 },
          shapeAt: [0, 2, 0],
          color: BROWN,
          outline: false,
        })),
        {
          name: "foot-hind-right",
          at: [0, HIND_LONG.shin, 0],
          turn: [0, 0, HIND.foot],
          shape: { kind: "capsule", radius: 1.2, length: HIND_LONG.foot },
          shapeAt: [0, HIND_LONG.foot / 2, 0],
          color: GREEN_DARK,
          outline: false,
        },
      ],
    },
  ],
};

const STAGES = ["0", "1", "2"] as const;

/** A plate in its three states: the pose shows one of them. */
function plate(name: KnightPlateName, at: [number, number, number], size: [number, number]): Part {
  return {
    name: `plate-${name}`,
    at,
    parts: STAGES.map((stage): Part => ({
      name: `plate-${name}-${stage}`,
      at: [0, 0, Number(stage) * 0.1],
      shape: {
        kind: "picture",
        picture: `knight-${name}-${stage}`,
        width: size[0],
        height: size[1],
      },
    })),
  };
}

/** His wing covers and the plate on each: they turn around his shoulders. Below them are his pale hind wings. */
function wing(side: "right" | "left"): Part {
  const sign = side === "right" ? 1 : -1;
  return {
    name: `cover-${side}`,
    at: [4 * sign, -9, side === "right" ? 9.2 : 9],
    parts: [
      {
        name: `cover-picture-${side}`,
        at: [3.6 * sign, 33, 0],
        turn: [0, 0, 0.02 * sign],
        shape: { kind: "picture", picture: `knight-wing-${side}`, width: 27, height: 80 },
      },
      plate(side, [8 * sign, 17, 1.6], [24, 49]),
    ],
  };
}

const HIND_WING_PART: Part = {
  name: "hindwing-right",
  at: [4, -8, 6.4],
  turn: [0, 0, -0.1],
  shape: { kind: "sphere", size: [15, 33, 0.6] },
  shapeAt: [5, 30, 0],
  color: HIND_WING,
  surface: "wing",
  parts: [0, 1, 2, 3].map((rib): Part => ({
    name: `wingrib-${String(rib)}-right`,
    at: [0.5 + rib * 0.6, 2, 0.6],
    turn: [0, 0, 0.12 - rib * 0.13],
    shape: { kind: "capsule", radius: 0.35, length: 50 - rib * 3 },
    shapeAt: [0, 27, 0],
    color: GREEN_LIGHT,
    outline: false,
  })),
};

/** His back part: soft and pale, with segments. His wing covers lie on it. */
const ABDOMEN: Part = {
  name: "abdomen",
  at: [0, 0, 0],
  parts: [
    {
      name: "belly",
      at: [0, 24, 0],
      shape: { kind: "sphere", size: [15, 32, 7] },
      color: SOFT,
      surface: "soft",
      shine: 0.25,
    },
    ...[6, 15, 24, 33, 42, 50].map((y, index): Part => ({
      name: `segment-${String(index)}`,
      at: [0, y, 0.2],
      shape: {
        kind: "sphere",
        size: [15 * Math.sqrt(Math.max(1 - ((y - 24) / 32) ** 2, 0)) + 0.1, 0.9, 7],
      },
      color: SOFT_DARK,
      outline: false,
    })),
    {
      name: "sword",
      at: [0, 52, 3],
      parts: [
        {
          name: "sword-picture",
          at: [0, 36, 0],
          shape: { kind: "picture", picture: "knight-sword", width: 28, height: 76 },
        },
      ],
    },
  ],
};

/** His head: long as the head of a horse. Its joint is his neck. */
const HEAD: Part = {
  name: "head",
  at: [0, NECK_Y, 6],
  parts: [
    ...pair(lancePiece(0)),
    {
      name: "skull",
      at: [0, -9, 0],
      shape: { kind: "sphere", size: [10.4, 12, 7] },
      color: SOFT,
      surface: "soft",
      shine: 0.3,
    },
    {
      name: "muzzle",
      at: [0, -20, -0.6],
      shape: { kind: "sphere", size: [6.6, 12.5, 5.6] },
      color: SOFT,
      surface: "soft",
      shine: 0.3,
    },
    ...pair({
      name: "nostril-right",
      at: [2.4, -28.4, 3.4],
      turn: [0, 0, 0.5],
      shape: { kind: "sphere", size: [0.8, 1.5, 0.6] },
      color: GREEN_DARK,
      surface: "flat",
      outline: false,
    }),
    // His jaws: two dark hooks under his nose, and the two short feelers of his mouth.
    ...pair({
      name: "jaw-right",
      at: [2.6, -29.5, -1.6],
      turn: [0, 0, Math.PI - 0.15],
      shape: { kind: "capsule", radius: 1.7, length: 3.4 },
      shapeAt: [0, 2.2, 0],
      color: BROWN,
      parts: [
        {
          name: "fang-right",
          at: [0, 5, 0],
          turn: [0, 0, 0.5],
          shape: { kind: "cone", radius: 1.3, length: 4.4 },
          shapeAt: [0, 1.4, 0],
          color: "#2b1d12",
          outline: false,
        },
      ],
    }),
    ...pair({
      name: "palp-right",
      at: [5, -25, -1],
      turn: [0, 0, Math.PI + 0.6],
      shape: { kind: "capsule", radius: 0.9, length: 8 },
      shapeAt: [0, 4.6, 0],
      color: GREEN_LIGHT,
      outline: false,
    }),
    plate("helm", [0, -14, 8.2], [23, 41]),
    ...pair(bossEye([8.8, -10.4, 7.6], IRON, FACE)),
    ...pair({
      name: "brow-right",
      at: [7.4, -5.6, 12.6],
      turn: [0, 0, -1.05],
      shape: { kind: "capsule", radius: 1.3, length: 7.4 },
      color: "#26321a",
      outline: false,
    }),
    {
      name: "crest",
      at: [0, 8, 10.6],
      shape: { kind: "picture", picture: "knight-crest", width: 40, height: 48 },
    },
    // The spike of his helmet: it points up to the camera and to the front.
    {
      name: "spike",
      at: [0, -13, 9],
      turn: [-0.42, 0, Math.PI],
      shape: { kind: "cone", radius: 2.5, length: 17 },
      shapeAt: [0, 7, 0],
      color: IRON_LIGHT,
      shine: 0.8,
      parts: [
        {
          name: "spike-root",
          at: [0, 0, 0],
          shape: { kind: "sphere", size: [3.4, 2.6, 2.4] },
          color: GOLD,
          outline: false,
        },
      ],
    },
  ],
};

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...pair(leg("front")),
        ...pair(leg("mid")),
        ...pair(HIND_LEG),
        ABDOMEN,
        ...pair(HIND_WING_PART),
        wing("left"),
        wing("right"),
        plate("croup", [0, 45, 12.4], [36, 36]),
        {
          name: "thorax",
          at: [0, -22, 4],
          shape: { kind: "sphere", size: [16.4, 16.5, 8.4] },
          color: SOFT,
          surface: "soft",
          shine: 0.3,
          parts: [
            {
              name: "mane",
              at: [0, 0, 7.9],
              shape: { kind: "capsule", radius: 1.5, length: 16 },
              color: BROWN,
              outline: false,
            },
          ],
        },
        {
          name: "neck",
          at: [0, -36, 3],
          shape: { kind: "sphere", size: [8, 7, 6] },
          color: SOFT_DARK,
          surface: "soft",
        },
        plate("collar", [0, -22, 13.4], [46, 38]),
        HEAD,
      ],
    },
  ],
};

// The poses.

/** Turns the parts of a leg on both sides. `right` and `left` can be different: a step. */
function legs(name: LegName | "hind", upper: number, lower = 0, foot = 0, left = upper): Pose {
  return addPoses(
    bothSides(`leg-${name}-right`, { turn: [0, 0, upper] }, { turn: [0, 0, left] }),
    bothSides(`shin-${name}-right`, { turn: [0, 0, lower] }),
    bothSides(`foot-${name}-right`, { turn: [0, 0, foot] }),
  );
}

/** The turn of his lances away from their rest: the base, and each next piece. More: to the outside and back. */
type LanceTurn = { base: number; piece: number };

function lances(right: LanceTurn, left: LanceTurn = right): Pose {
  return addPoses(
    ...Array.from({ length: LANCE_PIECES }, (_, index) =>
      bothSides(
        `lance-${String(index)}-right`,
        { turn: [0, 0, index === 0 ? right.base : right.piece] },
        { turn: [0, 0, index === 0 ? left.base : left.piece] },
      ),
    ),
  );
}

/** His lances straight to the front, each beside its line: `part` 1 is locked. */
function lockedLances(part: number, tremble = 0): Pose {
  const out = 0.42;
  return addPoses(
    lances({ base: (out - LANCE_REST.base) * part + tremble, piece: -LANCE_REST.piece * part }),
    // The second piece turns back: from there on the two lances run side by side.
    bothSides("lance-1-right", { turn: [0, 0, -out * part] }),
  );
}

/** His lances cross in front of his face (`part` 1): the start of his salute. */
function crossedLances(part: number): Pose {
  return lances({
    base: (-0.26 - LANCE_REST.base) * part,
    piece: (-0.02 - LANCE_REST.piece) * part,
  });
}

/** His lances open wide to both sides: the end of his salute, and his cry. */
function openLances(part: number): Pose {
  return lances({
    base: (0.85 - LANCE_REST.base) * part,
    piece: (-0.05 - LANCE_REST.piece) * part,
  });
}

/** His wings: `cover` turns the wing covers out, `spread` the hind wings. */
function wings(cover: number, spread: number): Pose {
  const open = Math.min(spread / 1.2, 1);
  return addPoses(
    bothSides("cover-right", { turn: [0, 0, -cover], move: [0, 0, 2 * cover] }),
    bothSides("hindwing-right", {
      turn: [0, 0, -spread],
      grow: spread <= 0.01 ? 0 : [0.3 + 0.7 * open, 0.75 + 0.25 * open, 1],
    }),
  );
}

/** His jaws: 0 shut, 1 wide open. */
function jaws(open: number): Pose {
  return bothSides("jaw-right", { turn: [0, 0, 0.65 * open] });
}

/** He is alive: he breathes, his lances feel in the air, his sword sways. */
function alive(input: FigureInput, amount = 1): Pose {
  const { time } = input;
  const breath = wave(time, input.angry === true ? 0.75 : 0.45);
  const chew = Math.max(wave(time, 1.3), 0) * 0.35 * amount;
  return addPoses(
    {
      belly: { grow: [1 + 0.03 * breath, 1, 1] },
      thorax: { grow: [1 + 0.02 * breath, 1, 1] },
      sword: { turn: [0, 0, 0.05 * wave(time, 0.4) * amount] },
      head: { move: [0, 0.5 * breath * amount, 0] },
    },
    bothSides(
      "lance-0-right",
      { turn: [0, 0, 0.07 * wave(time, 0.5) * amount] },
      { turn: [0, 0, 0.07 * wave(time, 0.5, 0.3) * amount] },
    ),
    bothSides(
      "lance-2-right",
      { turn: [0, 0, 0.09 * wave(time, 0.7, 0.2) * amount] },
      { turn: [0, 0, 0.09 * wave(time, 0.7, 0.55) * amount] },
    ),
    jaws(chew),
  );
}

/** The steps of his four thin legs, and small steps of his hind legs. */
function steps(time: number, perSecond: number, wide: number): Pose {
  const step = (phase: number) => wave(time, perSecond, phase) * wide;
  return addPoses(
    legs("front", 0.34 * step(0), 0, 0, -0.34 * step(0)),
    legs("mid", 0.3 * step(0.5), 0, 0, -0.3 * step(0.5)),
    legs("hind", 0.1 * step(0.1), -0.1 * step(0.1), 0, -0.1 * step(0.1)),
    { body: { move: [0.6 * step(0.2), 0, 0.8 * Math.abs(step(0))], turn: [0, 0, 0.02 * step(0)] } },
  );
}

/** His stand: he paces, sure of himself. */
function guard(input: FigureInput): Pose {
  return addPoses(alive(input), face(input, restMood(input), FACE), steps(input.time, 1.5, 0.7));
}

/** He folds his wings after his landing. Then he sees Seven: his eyes open wide. */
function notice(input: FigureInput): Pose {
  const { motionTime } = input;
  const fold = 1 - ease(motionTime / 0.5);
  const wide = keys(
    [
      [0.35, 0],
      [0.6, 1],
      [1.1, 0.2],
    ],
    motionTime,
  );
  return addPoses(
    alive(input),
    face(input, mixMood(PROUD, SURPRISED, wide), FACE),
    wings(0.75 * fold, 1.3 * fold),
    { head: { grow: 1 + 0.05 * wide } },
  );
}

/**
 * His salute: his lances cross in front of his face, and he bows. Then they open wide with a snap. It is the warning of each
 * large attack. `seconds` is its length.
 */
function salutePose(input: FigureInput, seconds: number): Pose {
  const part = input.motionTime / seconds;
  const cross = ease(part / 0.34) * (1 - ease((part - 0.55) / 0.22));
  const open = ease((part - 0.55) / 0.22);
  return addPoses(
    alive(input, 0.2),
    face(input, mixMood(restMood(input), FURIOUS, 0.5 * open), FACE),
    crossedLances(cross),
    openLances(open),
    {
      head: { move: [0, -2.5 * cross + 1.5 * open, 0], grow: 1 + 0.05 * open },
      body: { move: [0, 2 * cross, 2 * open], grow: [1, 1 - 0.03 * cross, 1] },
    },
    legs("front", -0.35 * cross, 0.5 * cross),
  );
}

/** His cry: he rears up as a horse, his front legs high, his wings half open, his lances wide. */
function roar(input: FigureInput, seconds: number): Pose {
  const up = keys(
    [
      [0, 0],
      [0.26, 1],
      [seconds - 0.3, 1],
      [seconds, 0],
    ],
    input.motionTime,
  );
  const shake = wave(input.time, 17) * up;
  return addPoses(
    alive(input, 1 - up),
    face(input, mixMood(restMood(input), FURIOUS, up), FACE),
    openLances(up),
    wings(0.42 * up + 0.03 * shake, 0.85 * up),
    jaws(1.15 * up),
    legs("front", -0.75 * up + 0.12 * shake, 1.0 * up),
    legs("mid", -0.3 * up, 0.2 * up),
    legs("hind", 0.22 * up, -0.25 * up),
    {
      body: { move: [shake * 1.3, 3 * up, 6 * up], grow: 1 + 0.09 * up },
      head: { grow: 1 + 0.13 * up, move: [0, -2 * up, 2 * up] },
    },
  );
}

/** The warning of a ride: his lances sink and lock, he digs in his hind legs, and he scrapes the ground as a horse. */
function level(input: FigureInput): Pose {
  const set = ease(input.motionTime / 0.24);
  const scrape = Math.max(wave(input.motionTime, 2.6), 0) * set;
  const tremble = 0.012 * wave(input.time, 23) * set;
  return addPoses(
    alive(input, 0.2),
    face(input, mixMood(restMood(input), FURIOUS, set), FACE),
    lockedLances(set, tremble),
    legs("hind", 0.4 * set, -0.75 * set),
    legs("front", -0.2 * set - 0.4 * scrape, 0.3 * scrape, 0, -0.2 * set),
    {
      body: { move: [0, 4 * set, 0], grow: [1 + 0.03 * set, 1 - 0.05 * set, 1] },
      head: { move: [0, 2.5 * set, -1 * set], grow: 1 + 0.04 * set },
    },
    jaws(0.4 * set),
  );
}

/** His gallop: long and low, his lances fixed, his hind legs push in one beat. */
function ride(input: FigureInput): Pose {
  const { time } = input;
  const beat = wave(time, 4.4);
  return addPoses(
    alive(input, 0),
    face(input, FURIOUS, FACE),
    lockedLances(1, 0.008 * wave(time, 29)),
    legs("hind", 0.1 + 0.42 * beat, -0.2 - 0.62 * beat),
    legs("front", -0.15 - 0.5 * beat, 0.4 * beat),
    legs("mid", 0.4 * beat, -0.2 * beat),
    wings(0.07 + 0.03 * beat, 0),
    jaws(0.8),
    {
      body: { grow: [1 - 0.05 * beat, 1.05 + 0.05 * beat, 1], move: [0, 0, 1.5 + 1.5 * beat] },
      sword: { turn: [0, 0, 0.06 * wave(time, 6)] },
    },
  );
}

/** Tired after a ride: his lances hang, his head is low, he pants. */
function tired(input: FigureInput): Pose {
  const pant = wave(input.time, 2.7);
  return addPoses(
    alive(input, 0.4),
    face(input, mixMood(restMood(input), DAZED, 0.6), FACE),
    steps(input.time, 2.4, 1),
    lances({ base: 0.3, piece: 0.05 }),
    jaws(0.35 + 0.25 * pant),
    {
      body: { grow: [1 + 0.03 * pant, 1, 1] },
      head: { move: [0, 1.5 + 0.7 * pant, -2] },
    },
  );
}

/** A crack caught his foot: he turns over in the air. */
function tumble(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / GREEN_KNIGHT.crack.tumbleSeconds, 1);
  return addPoses(
    face(input, SURPRISED, FACE),
    lances(
      { base: 0.7 * part, piece: 0.2 * wave(input.time, 5) },
      { base: -0.5 * part, piece: 0.25 * wave(input.time, 4, 0.4) },
    ),
    legs("front", 0.6 * part, 0.5 * part),
    legs("mid", 0.5 * part, 0.4 * part),
    legs("hind", -0.5 * part, 0.5 * part),
    wings(0.35 * part, 0.6 * part),
    jaws(1),
    { body: { turn: [0, 0, 2 * Math.PI * ease(part)] } },
  );
}

/** He lies flat on the disc with all legs out, his wings open: his soft back shows. */
function fallen(input: FigureInput): Pose {
  const { time, motionTime } = input;
  const rise = ease((motionTime - (GREEN_KNIGHT.crack.lieSeconds - 0.4)) / 0.4);
  const lie = 1 - rise;
  const kick = wave(time, 1.7) * lie;
  const pant = wave(time, 2.4);
  return addPoses(
    alive(input, 0.2),
    face(input, mixMood(DAZED, ANGRY, 0.8 * rise), FACE),
    lances(
      { base: 0.75 * lie, piece: 0.05 + 0.06 * kick },
      { base: 0.2 * lie, piece: -0.18 * lie },
    ),
    legs("front", (0.5 + 0.15 * kick) * lie, -0.5 * lie, 0, (0.2 - 0.1 * kick) * lie),
    legs("mid", (0.2 - 0.15 * kick) * lie, -0.5 * lie),
    legs("hind", (-0.65 + 0.08 * kick) * lie, (-0.55 + 0.1 * kick) * lie),
    wings(0.42 * lie, 0.95 * lie),
    jaws(0.5 + 0.2 * pant),
    {
      body: { turn: [0, 0, 0.1 * lie], grow: [1 + 0.03 * pant, 1 - 0.03 * lie, 1] },
      head: { turn: [0, 0, (0.3 + 0.06 * wave(time, 0.8)) * lie] },
    },
  );
}

/** The warning of a leap: his hind legs fold tight, his body sinks and trembles. */
function crouch(input: FigureInput): Pose {
  const set = ease(input.motionTime / (GREEN_KNIGHT.leap.crouchSeconds * 0.7));
  const tremble = wave(input.time, 24) * set;
  return addPoses(
    alive(input, 0.2),
    face(input, mixMood(restMood(input), FURIOUS, set), FACE),
    lances({ base: 0.35 * set, piece: 0.12 * set }),
    legs("hind", 0.5 * set, -0.95 * set),
    legs("front", 0.25 * set, 0.2 * set),
    legs("mid", 0.2 * set),
    wings(0.12 * set, 0),
    {
      body: {
        move: [0.7 * tremble, 6 * set, -2 * set],
        grow: [1 + 0.07 * set, 1 - 0.1 * set, 1],
      },
    },
  );
}

/** In the air: his hind legs are long behind him, his wings hum. */
function fly(input: FigureInput, spread = 1): Pose {
  const hum = wave(input.time, 21);
  return addPoses(
    alive(input, 0),
    face(input, mixMood(restMood(input), FURIOUS, 0.6), FACE),
    lances({ base: 0.4, piece: 0.02 }),
    wings(0.75 * spread + 0.03 * hum, (1.3 + 0.12 * hum) * spread),
    legs("hind", 0.45, -0.75, 0.3),
    legs("front", 0.55, 0.4),
    legs("mid", 0.7, 0.2),
  );
}

/** He hits the disc: his legs give way, then he gets up. */
function landed(input: FigureInput): Pose {
  const flat = keys(
    [
      [0, 1],
      [0.12, 1],
      [0.5, 0],
    ],
    input.motionTime,
  );
  const fold = 1 - ease(input.motionTime / 0.35);
  return addPoses(
    alive(input, 0.4),
    face(input, mixMood(restMood(input), FURIOUS, flat), FACE),
    lances({ base: 0.45 * flat, piece: -0.14 * flat }),
    legs("front", -0.3 * flat, -0.3 * flat),
    legs("mid", 0.1 * flat, -0.4 * flat),
    legs("hind", -0.35 * flat, 0.2 * flat),
    wings(0.6 * fold, 1.1 * fold),
    { body: { grow: [1 + 0.14 * flat, 1 - 0.09 * flat, 1], move: [0, 0, -2 * flat] } },
  );
}

/** The warning of a swing: his back part lifts his sword, he looks back over his shoulder. */
function wind(input: FigureInput): Pose {
  const set = ease(input.motionTime / 0.25);
  return addPoses(
    alive(input, 0.2),
    face(input, mixMood(restMood(input), FURIOUS, set), FACE),
    lances({ base: 0.25 * set, piece: 0.04 * set }),
    legs("hind", -0.25 * set, 0.1 * set),
    {
      sword: { grow: 1 + 0.1 * set, turn: [0, 0, 0.05 * wave(input.time, 13) * set] },
      body: { move: [0, 0, 2 * set] },
    },
  );
}

/** The swing: his sword is long and flat, his legs hold him. */
function swing(input: FigureInput): Pose {
  return addPoses(
    alive(input, 0),
    face(input, FURIOUS, FACE),
    lances({ base: 0.5, piece: 0.08 }),
    legs("hind", -0.25, 0.1),
    { sword: { grow: [1.1, 1.14, 1] } },
    jaws(1),
  );
}

/** His blade sticks in the disc: he pulls at it. */
function stuck(input: FigureInput): Pose {
  const pull = Math.max(wave(input.motionTime, 2.8), 0);
  return addPoses(
    alive(input, 0.2),
    face(input, mixMood(ANGRY, SURPRISED, 0.35), FACE),
    legs("hind", 0.12 * pull, -0.2 * pull),
    legs("front", 0.3 * pull, -0.2 * pull),
    {
      body: { move: [0, -4 * pull, 0], grow: [1, 1 + 0.05 * pull, 1] },
      sword: { turn: [0, 0, 0.05 * wave(input.motionTime, 9)], move: [0, 3.4 * pull, 0] },
    },
  );
}

/** Stones threw his sword back, or his shield broke: he staggers, and he is dizzy. */
function reel(input: FigureInput): Pose {
  const { time, motionTime } = input;
  const rise = ease((motionTime - (GREEN_KNIGHT.sword.reelSeconds - 0.35)) / 0.35);
  const weak = 1 - rise;
  const sway = wave(time, 0.9) * weak;
  return addPoses(
    alive(input, 0.5),
    face(input, mixMood(DAZED, ANGRY, rise), FACE),
    lances(
      { base: (0.45 + 0.2 * sway) * weak, piece: 0.1 * sway },
      { base: (0.45 - 0.2 * sway) * weak, piece: -0.1 * sway },
    ),
    legs("front", 0.35 * weak, -0.25 * weak),
    legs("mid", -0.2 * weak, -0.2 * weak),
    legs("hind", (-0.4 + 0.1 * sway) * weak, 0),
    wings(0.3 * weak, 0.55 * weak),
    jaws(0.6 * weak),
    {
      body: { turn: [0, 0, 0.13 * sway], move: [2.4 * sway, 0, 0] },
      head: { turn: [0, 0, -0.22 * sway] },
      sword: { turn: [0, 0, 0.35 * weak + 0.1 * sway] },
    },
  );
}

/** His song: his wing covers stand up and rub each other, faster at each beat. */
function sing(input: FigureInput, up: number): Pose {
  const rub = wave(input.time, 15) * up;
  return addPoses(
    alive(input, 0.4),
    face(input, mixMood(restMood(input), PROUD, 0.5), FACE),
    lances({ base: 0.2 * up + 0.05 * rub, piece: 0.05 * up }),
    wings(0.26 * up, 0.4 * up),
    {
      "cover-right": { turn: [0, 0, 0.16 * rub], move: [-1.6 * rub, 0, 3 * up] },
      "cover-left": { turn: [0, 0, 0.16 * rub], move: [1.6 * rub, 0, 3 * up] },
      body: { grow: 1 + 0.03 * up, move: [0.5 * rub, 0, 0] },
    },
    legs("hind", -0.15 * up, 0),
  );
}

/** He calls his squires: he rears up and points a lance to each side. */
function call(input: FigureInput): Pose {
  const up = keys(
    [
      [0, 0],
      [0.2, 1],
      [0.6, 1],
      [0.8, 0],
    ],
    input.motionTime,
  );
  return addPoses(
    alive(input, 0.3),
    face(input, mixMood(restMood(input), FURIOUS, up), FACE),
    lances({ base: (1.4 - LANCE_REST.base) * up, piece: (-0.02 - LANCE_REST.piece) * up }),
    legs("front", -0.7 * up, 0.8 * up),
    jaws(up),
    { body: { move: [0, 2 * up, 4 * up], grow: 1 + 0.06 * up }, head: { grow: 1 + 0.08 * up } },
  );
}

/** He aims his shield: he turns it back as a disc, his front legs hold it. */
function aim(input: FigureInput): Pose {
  const set = ease(input.motionTime / 0.4);
  return addPoses(
    alive(input, 0.2),
    face(input, mixMood(restMood(input), FURIOUS, set), FACE),
    lances({ base: 0.3 * set, piece: 0 }),
    legs("front", -0.7 * set, 0.4 * set),
    { body: { move: [0, 5 * set, 0], grow: [1, 1 - 0.04 * set, 1] } },
  );
}

/** He kneels: his front legs are folded, his head is on the ground, his lances lie down. He has no breath left. */
function kneelPose(input: FigureInput, down: number): Pose {
  const pant = wave(input.time, 2.9);
  return addPoses(
    alive(input, 0.3),
    face(input, mixMood(restMood(input), DAZED, down), FACE),
    lances({ base: -0.35 * down, piece: -0.12 * down }),
    legs("front", 0.8 * down, 1.2 * down),
    legs("mid", 0.35 * down, 0.5 * down),
    legs("hind", 0.28 * down, -0.5 * down),
    jaws((0.5 + 0.35 * pant) * down),
    {
      body: { move: [0, -2 * down, -2 * down], grow: [1 + 0.04 * pant * down, 1 - 0.05 * down, 1] },
      head: { move: [0, 2.5 * down + 0.8 * pant * down, -3 * down] },
    },
  );
}

function kneel(input: FigureInput): Pose {
  const { motionTime } = input;
  const down =
    ease(motionTime / 0.35) * (1 - ease((motionTime - (GREEN_KNIGHT.kneelSeconds - 0.4)) / 0.4));
  return kneelPose(input, down);
}

/**
 * His death: he goes down on his knees. Then he salutes Seven one more time. Then his strength is gone: he shakes until the
 * blast of the effects covers him.
 */
function death(input: FigureInput): FigurePose {
  const time = input.motionTime;
  const down = ease(time / 0.4);
  const cross = ease((time - 0.4) / 0.24) * (1 - ease((time - 0.82) / 0.16));
  const open = ease((time - 0.82) / 0.16) * (1 - 0.7 * ease((time - 1.3) / 0.4));
  const still = {
    ...input,
    mad: 0,
    motionTime:
      Math.max(time - 0.95, 0) * (BOSS_DEATH.blastSeconds / (BOSS_DEATH.blastSeconds - 0.95)),
  };
  const pose = addPoses(
    kneelPose({ ...still, angry: false }, down),
    crossedLances(cross),
    openLances(open),
    // The lances of his salute start from their rest.
    lances({ base: 0.35 * Math.max(cross, open), piece: 0.12 * Math.max(cross, open) }),
    { head: { move: [0, -2 * cross, 0] } },
  );
  return bossDeath(still, pose);
}

/** The pose of each motion, without the size, the turn of his head and his armor. */
function motionPose(input: FigureInput): FigurePose {
  const live = (parts: Pose): FigurePose => ({ parts, flash: 0 });
  switch (input.motion) {
    case "notice":
      return live(notice(input));
    case "greet":
      return live(salutePose(input, GREEN_KNIGHT.entrance.greetSeconds));
    case "salute":
      return live(salutePose(input, GREEN_KNIGHT.phases[1].saluteSeconds));
    case "salute-fast":
      return live(salutePose(input, GREEN_KNIGHT.phases[4].saluteSeconds));
    case "roar":
      return live(roar(input, GREEN_KNIGHT.roarSeconds));
    case "rage":
      return live(roar(input, GREEN_KNIGHT.rageSeconds));
    case "level":
      return live(level(input));
    case "ride":
      return live(ride(input));
    case "tired":
      return live(tired(input));
    case "tumble":
      return live(tumble(input));
    case "fallen":
      return live(fallen(input));
    case "crouch":
      return live(crouch(input));
    case "fly":
      return live(fly(input));
    case "hop":
      return live(fly(input, 0.35));
    case "land":
      return live(landed(input));
    case "wind":
      return live(wind(input));
    case "swing":
      return live(swing(input));
    case "stuck":
      return live(stuck(input));
    case "reel":
      return live(reel(input));
    case "lift":
      return live(sing(input, 0.6 * ease(input.motionTime / GREEN_KNIGHT.song.liftSeconds)));
    case "sing":
      return live(sing(input, 1));
    case "call":
      return live(call(input));
    case "aim":
      return live(aim(input));
    case "kneel":
      return live(kneel(input));
    case "death":
      return death(input);
    default:
      return live(guard(input));
  }
}

const NONE: PartPose = { grow: 0 };

/** The state of his plates: one of the three pictures of each one, or none after it broke off. */
function armor(input: FigureInput): Pose {
  const pose: Pose = {};
  // He dies without his armor: his last plates burst off at the start of phase 5.
  const none = input.motion === "death" ? 3 : 0;
  for (const name of KNIGHT_PLATES) {
    const now = input.knight?.plates[name] ?? none;
    for (const stage of STAGES) if (Number(stage) !== now) pose[`plate-${name}-${stage}`] = NONE;
  }
  // The spike is a part of his helmet.
  if ((input.knight?.plates.helm ?? none) >= 3) pose.spike = NONE;
  return pose;
}

/** In phase 5 one of his lances is broken, and his crest lost its form. */
function wearOf(input: FigureInput): Pose {
  if ((input.wear ?? 0) < 1) return {};
  return { "lance-2-left": NONE, crest: { grow: [0.8, 0.86, 1], turn: [0, 0, 0.12] } };
}

/** His flinch after a hit (`hurt` from 1 to 0): his head jerks back, he squeezes his eyes shut. */
function flinch(hurt: number): Pose {
  return addPoses(
    {
      head: { move: [0, 2.2 * hurt, 0], turn: [0, 0, 0.05 * hurt] },
      body: { move: [0, 1.2 * hurt, 0] },
    },
    bothSides("lid-right", { move: [0, -6 * FACE * hurt, 0] }),
  );
}

/** The part of the flash of a hit that he shows. */
const DIM = 0.7;

/** The pose with its size. */
function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  const folded = parts["hindwing-right"] === undefined ? wings(0, 0) : {};
  return {
    parts: addPoses(
      parts,
      folded,
      armor(input),
      wearOf(input),
      { head: { turn: [0, 0, input.knight?.head ?? 0], grow: HEAD_SIZE } },
      flinch(input.hurt ?? 0),
      parts.figure?.grow === 0 ? {} : { figure: { grow: KNIGHT_SIZE } },
    ),
    flash: bossFlash(flash, { ...input, hurt: (input.hurt ?? 0) * DIM }),
  };
}

export const greenKnight: Figure = {
  name: "greenknight",
  label: "Grüner Ritter",
  spec: { root },
  motions: [
    { name: "guard", label: "Wache", seconds: null },
    { name: "notice", label: "Bemerken", seconds: GREEN_KNIGHT.entrance.noticeSeconds },
    { name: "greet", label: "Großer Gruß", seconds: GREEN_KNIGHT.entrance.greetSeconds },
    { name: "salute", label: "Gruß", seconds: GREEN_KNIGHT.phases[1].saluteSeconds },
    { name: "salute-fast", label: "Schneller Gruß", seconds: GREEN_KNIGHT.phases[4].saluteSeconds },
    { name: "roar", label: "Schrei", seconds: GREEN_KNIGHT.roarSeconds },
    { name: "rage", label: "Wut", seconds: GREEN_KNIGHT.rageSeconds },
    { name: "level", label: "Lanzen senken", seconds: null },
    { name: "ride", label: "Ritt", seconds: null },
    { name: "tired", label: "Müde", seconds: null },
    { name: "tumble", label: "Überschlag", seconds: GREEN_KNIGHT.crack.tumbleSeconds },
    { name: "fallen", label: "Gestürzt", seconds: GREEN_KNIGHT.crack.lieSeconds },
    { name: "crouch", label: "Ducken", seconds: null },
    { name: "fly", label: "Sprung", seconds: null },
    { name: "hop", label: "Kleiner Sprung", seconds: null },
    { name: "land", label: "Landung", seconds: GREEN_KNIGHT.leap.riseSeconds },
    { name: "wind", label: "Schwert heben", seconds: null },
    { name: "swing", label: "Schwerthieb", seconds: null },
    { name: "stuck", label: "Schwert steckt", seconds: null },
    { name: "reel", label: "Taumeln", seconds: GREEN_KNIGHT.sword.reelSeconds },
    { name: "lift", label: "Flügel heben", seconds: GREEN_KNIGHT.song.liftSeconds },
    { name: "sing", label: "Lied", seconds: null },
    { name: "call", label: "Knappen rufen", seconds: GREEN_KNIGHT.squires.callSeconds },
    { name: "aim", label: "Schild zielen", seconds: null },
    { name: "kneel", label: "Knien", seconds: GREEN_KNIGHT.kneelSeconds },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
