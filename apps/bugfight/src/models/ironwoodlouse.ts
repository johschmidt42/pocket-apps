import { BOSS_DEATH } from "../content/boss-death.ts";
import {
  IRON_PLATES,
  IRON_WOODLOUSE,
  ironPlatePlaces,
  type IronLook,
  type IronPlateLook,
} from "../content/ironwoodlouse.ts";
import {
  ANGRY,
  bossEye,
  bossFlash,
  DAZED,
  face,
  FURIOUS,
  restMood,
  SURPRISED,
} from "./boss-face.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The Iron Woodlouse ("Die Eiserne Assel"), the boss of chapter 5: an old knight. The player sees it from above: +y is
// its head, +z is up to the camera. The view turns it (`seenFromAbove`). All lengths are in field units.
// It has three pictures in one figure, and a pose shows one of them: the animal on its legs ("torso": seven painted plates
// over a soft body, each on its own joint), the ball ("ball": a globe with a painted skin), and the animal on its back
// ("back": its pale belly, when it is dizzy). And a tiny one, what is left of it at its end ("tiny").
// The plates are painted pictures (`render/iron-painter.ts`). Their places come from `ironPlatePlaces()`, as in the sim.

const STEEL = "#7d97b4";
const STEEL_DARK = "#3c4a60";
const LEG = "#55667f";
const FLESH = "#ffb493";
const FLESH_LIGHT = "#ffd9bd";
const BROW = "#e3eaf2";
const DARK = "#141a28";
const GLINT = "#f4fbff";
const EMBER = "#ff3a3f";
const PALE = "#ffe6d6";
const BLUSH = "#ff8fa8";

const PLATES = Array.from({ length: IRON_PLATES }, (_, plate) => plate);
const { radii, gap } = IRON_WOODLOUSE.body;
const BALL = IRON_WOODLOUSE.radius;
/** The painted plates are this many times as wide as high (`PLATE` in the painter). */
const PLATE_SHAPE = 2.1;

const radiusOf = (plate: number): number => radii[plate] ?? BALL;
const restY = (plate: number): number => ((IRON_PLATES - 1) / 2 - plate) * gap;

/** A painted plate of a segment, or something that lies on it. `up` is its height over the plate. */
function plated(
  name: string,
  plate: number,
  up: number,
  picture: "steel" | "pale" | "1" | "2" | "3",
): Part {
  const form = plate === 0 ? "head" : plate === IRON_PLATES - 1 ? "tail" : "plate";
  const width = 2.22 * radiusOf(plate);
  return {
    name: `${name}-${String(plate)}`,
    at: [0, 0, 30 - 2 * plate + up],
    shape: {
      kind: "picture",
      picture:
        picture === "steel"
          ? `iron-${form}`
          : picture === "pale"
            ? `iron-${form}-pale`
            : `iron-cracks-${picture}`,
      width,
      height: width / PLATE_SHAPE,
    },
  };
}

/** A leg of a segment: a thick thigh and a thin foot. */
function leg(plate: number): Part {
  const out = radiusOf(plate) * 0.82;
  return {
    name: `leg-right-${String(plate)}`,
    at: [out, 0, -12],
    turn: [0, 0, -Math.PI / 2 + (plate - 2.6) * -0.13],
    shape: { kind: "capsule", radius: 6.2, length: 22 },
    shapeAt: [0, 14, 0],
    color: LEG,
    parts: [
      {
        name: `foot-right-${String(plate)}`,
        at: [0, 28, 0],
        turn: [0, 0, -0.5],
        shape: { kind: "capsule", radius: 3.8, length: 18 },
        shapeAt: [0, 11, 0],
        color: STEEL_DARK,
        outline: false,
      },
    ],
  };
}

/** One segment: its two legs, its soft body, and its plate in all its states. A pose moves it as a whole. */
function segment(plate: number): Part {
  return {
    name: `segment-${String(plate)}`,
    at: [0, restY(plate), 0],
    parts: [
      ...pair(leg(plate)),
      {
        name: `flesh-${String(plate)}`,
        at: [0, 0, 0],
        shape: { kind: "sphere", size: [radiusOf(plate) * 0.87, 30, 13] },
        color: FLESH,
        shine: 0.2,
        parts: [
          {
            name: `flesh-light-${String(plate)}`,
            at: [0, 2, 10],
            shape: { kind: "sphere", size: [radiusOf(plate) * 0.6, 15, 5] },
            color: FLESH_LIGHT,
            surface: "flat",
            outline: false,
          },
        ],
      },
      {
        name: `plate-${String(plate)}`,
        parts: [
          plated("steel", plate, 0, "steel"),
          plated("pale", plate, 0.4, "pale"),
          plated("crack-one", plate, 0.8, "1"),
          plated("crack-two", plate, 0.8, "2"),
          plated("crack-three", plate, 0.8, "3"),
        ],
      },
    ],
  };
}

/** A long antenna in three parts, or a short one in two. */
function antenna(name: string, at: Vec3, turn: number, long: number): Part {
  const piece = (index: number, radius: number): Part => ({
    name: `${name}-${String(index)}-right`,
    at: index === 0 ? at : [0, long, 0],
    turn: [0, 0, index === 0 ? turn : index === 1 ? 0.75 : -0.5],
    shape: { kind: "capsule", radius, length: long - radius },
    shapeAt: [0, long / 2, 0],
    color: index === 2 ? STEEL : STEEL_DARK,
    outline: index < 2,
  });
  return { ...piece(0, 5), parts: [{ ...piece(1, 4), parts: [piece(2, 3)] }] };
}

/** Its head in front of the helmet: small wise eyes under white brows, and two pairs of antennas. */
const head: Part = {
  name: "head",
  at: [0, restY(0) + 30, 34],
  parts: [
    ...pair(antenna("antenna", [20, 12, -8], -0.8, 34)),
    ...pair(antenna("feeler", [9, 20, -8], -0.25, 12)),
    {
      name: "skull",
      shape: { kind: "sphere", size: [35, 24, 17] },
      color: STEEL,
      surface: "soft",
      shine: 0.5,
    },
    {
      name: "mouth",
      at: [0, 20, 6],
      shape: { kind: "sphere", size: [12, 5, 6] },
      color: DARK,
      outline: false,
      parts: pair({
        name: "jaw-right",
        at: [6, 4, 2],
        turn: [0, 0, 0.5],
        shape: { kind: "cone", radius: 4, length: 11 },
        color: BROW,
      }),
    },
    ...pair(bossEye([14, 2, 14], STEEL_DARK, 1.05)),
    ...pair({
      name: "brow-right",
      at: [15, 15, 20],
      shape: { kind: "capsule", radius: 3.4, length: 13 },
      shapeTurn: [0, 0, Math.PI / 2],
      color: BROW,
      shine: 0,
    }),
  ],
};

const torso: Part = { name: "torso", parts: PLATES.map(segment) };

/** The animal on its back: the painted belly, and its legs that kick over it. */
const back: Part = {
  name: "back",
  parts: [
    {
      name: "belly",
      at: [0, -6, 8],
      shape: { kind: "picture", picture: "iron-belly", width: 226, height: 355 },
    },
    ...PLATES.flatMap((plate) =>
      pair({
        name: `kick-right-${String(plate)}`,
        at: [64 - Math.abs(plate - 3) * 5, 98 - plate * 34, 18],
        turn: [0, 0, -Math.PI / 2],
        shape: { kind: "capsule", radius: 6.4, length: 24 },
        shapeAt: [0, 15, 0],
        color: LEG,
        parts: [
          {
            name: `kick-foot-right-${String(plate)}`,
            at: [0, 30, 4],
            turn: [0, 0, 0.9],
            shape: { kind: "capsule", radius: 4, length: 18 },
            shapeAt: [0, 11, 0],
            color: STEEL_DARK,
          },
        ],
      }),
    ),
    ...[0, 1, 2].map((star): Part => ({
      name: `star-${String(star)}`,
      at: [0, 150, 60],
      shape: { kind: "sphere", size: [9, 9, 4] },
      color: GLINT,
      surface: "flat",
    })),
  ],
};

/** The place on the ball in the middle of a plate: the plates lie around it as the slices of an orange. */
function onBall(plate: number): Vec3 {
  // The globe has its first seam at -x before its turn: see `SphereGeometry`.
  const angle = ((plate + 0.5) / 8) * 2 * Math.PI;
  return [0, Math.cos(angle), Math.sin(angle)];
}

const skin = (heat: "cold" | "warm" | "hot", more: number): Part => ({
  name: `skin-${heat}`,
  shape: { kind: "globe", picture: `iron-ball-${heat}`, radius: BALL + more },
  // Its poles are at its left and its right side.
  shapeTurn: [0, 0, Math.PI / 2],
  outline: heat === "cold",
});

const ball: Part = {
  name: "ball",
  parts: [
    {
      name: "ember",
      at: [0, 0, -30],
      shape: { kind: "torus", radius: BALL + 3, tube: 8 },
      color: EMBER,
      surface: "flat",
      outline: false,
      shines: true,
    },
    {
      name: "ball-roll",
      parts: [
        skin("cold", 0),
        skin("warm", 0.3),
        skin("hot", 0.6),
        // A place without a plate: the soft body bulges out.
        ...PLATES.map((plate): Part => {
          const [x, y, z] = onBall(plate);
          const far = BALL * 0.86;
          return {
            name: `ball-bare-${String(plate)}`,
            at: [x * far, y * far, z * far],
            face: [x, y, z],
            shape: { kind: "sphere", size: [66, 33, 22] },
            color: FLESH,
            outline: false,
          };
        }),
        // The gaps that open when it brakes.
        ...[0, 1, 2, 3].map((seam): Part => ({
          name: `ball-gap-${String(seam)}`,
          turn: [(seam * Math.PI) / 4, 0, 0],
          shape: { kind: "torus", radius: BALL - 1, tube: 3.4 },
          color: FLESH_LIGHT,
          surface: "flat",
          outline: false,
        })),
      ],
    },
    {
      name: "ball-glint",
      at: [-42, 46, BALL],
      turn: [0, 0, -0.85],
      shape: { kind: "capsule", radius: 8, length: 30 },
      color: GLINT,
      surface: "flat",
      outline: false,
    },
  ],
};

/** What is left of it: a tiny, pale, embarrassed woodlouse. */
const tiny: Part = {
  name: "tiny",
  at: [0, 0, 60],
  parts: [
    ...[0, 1, 2].flatMap((index) =>
      pair({
        name: `tiny-leg-right-${String(index)}`,
        at: [9, 8 - index * 9, -4],
        turn: [0, 0, -Math.PI / 2],
        shape: { kind: "capsule", radius: 2, length: 9 },
        shapeAt: [0, 5, 0],
        color: FLESH,
      }),
    ),
    {
      name: "tiny-body",
      shape: { kind: "sphere", size: [17, 23, 11] },
      color: PALE,
      parts: [0, 1, 2, 3].map((index): Part => ({
        name: `tiny-line-${String(index)}`,
        at: [0, 8 - index * 8, 10.4 - Math.abs(index - 1) * 0.8],
        shape: { kind: "capsule", radius: 0.9, length: 16 - Math.abs(index - 1) * 2 },
        shapeTurn: [0, 0, Math.PI / 2],
        color: FLESH,
        surface: "flat",
        outline: false,
      })),
    },
    {
      name: "tiny-head",
      at: [0, 22, 4],
      shape: { kind: "sphere", size: [14, 11, 10] },
      color: PALE,
      parts: [
        ...pair({
          name: "tiny-eye-right",
          at: [6.5, 2, 8],
          shape: { kind: "sphere", size: [5.6, 6.4, 3] },
          color: "#fffdf2",
          surface: "flat",
          parts: [
            {
              name: "tiny-pupil-right",
              at: [0, 1, 3],
              shape: { kind: "sphere", size: [2.6, 3, 1] },
              color: DARK,
              surface: "flat",
              outline: false,
            },
          ],
        }),
        ...pair({
          name: "tiny-cheek-right",
          at: [9.5, -5, 7],
          shape: { kind: "sphere", size: [4.4, 3, 2] },
          color: BLUSH,
          surface: "flat",
          outline: false,
        }),
        ...pair({
          name: "tiny-antenna-right",
          at: [5, 9, 2],
          turn: [0, 0, -0.5],
          shape: { kind: "capsule", radius: 1.4, length: 11 },
          shapeAt: [0, 6, 0],
          color: FLESH,
          outline: false,
        }),
      ],
    },
  ],
};

const root: Part = {
  name: "body",
  parts: [{ name: "figure", parts: [torso, back, ball, head] }, tiny],
};

const WHOLE: IronPlateLook = { cracks: 0, bare: false, soft: 0 };
const REST: IronLook = {
  ...{ curl: 0, bend: 0, spread: 0, open: 0, heat: 0 },
  plates: PLATES.map(() => WHOLE),
};

/** The state of its body: from the game, or (in the gallery) what its motion shows. */
function lookOf(input: FigureInput): IronLook {
  if (input.iron !== undefined) return input.iron;
  const t = input.motionTime;
  switch (input.motion) {
    case "turn": {
      const bow = Math.sin(Math.PI * Math.min(t / 1.15, 1));
      return { ...REST, bend: bow, open: bow };
    }
    case "curl":
      return { ...REST, curl: ease(t / 0.45) };
    case "ball":
      return { ...REST, curl: 1, heat: clamp(t - 2, 0, 1) };
    case "wall":
      return { ...REST, spread: ease(t / 0.8) };
    case "spike":
    case "rear":
      return { ...REST, open: ease(t / 0.4) };
    case "moult": {
      const soft = t < 1.5 ? 0 : 1;
      return {
        ...REST,
        open: t < 1.5 ? ease(t) : 0,
        plates: PLATES.map((plate) => ({ ...WHOLE, soft: plate > 2 ? soft : 0 })),
      };
    }
    case "worn":
      return {
        ...REST,
        plates: PLATES.map((plate) => ({ ...WHOLE, cracks: plate % 4, bare: plate === 4 })),
      };
    default:
      return REST;
  }
}

const shown = (on: boolean): { grow: number } => ({ grow: on ? 1 : 0 });

/** The plates and the segments at their places, with the cracks and the pale skin. */
function bodyPose(input: FigureInput, look: IronLook): Pose {
  const { curl, bend, spread, open } = look;
  const pose: Pose = {};
  // Before it is a ball, it pulls its plates together and gets round.
  const places = ironPlatePlaces({ curl: curl * 1.2, bend, spread });
  const size = 1 - 0.25 * curl;
  places.forEach((place, plate) => {
    const state = look.plates[plate] ?? WHOLE;
    pose[`segment-${String(plate)}`] = {
      move: [-place.y, place.x - restY(plate), 0],
      turn: [0, 0, place.angle],
      grow: [size, 1, 1],
    };
    // A wall: each plate turns and stands beside the next one.
    const stand = 1 - 0.53 * spread;
    // Open gaps: the plates lift and get narrow, and the soft body shows between them.
    const lift = 1 - 0.46 * open * (1 - spread);
    const breath = 1 + 0.015 * wave(input.time, 0.5, plate * 0.1);
    pose[`plate-${String(plate)}`] = {
      turn: [0, 0, (spread * Math.PI) / 2],
      grow: [stand * breath, stand * lift * (1 + spread), 1],
      move: [0, 0, 6 * open],
    };
    const iron = !state.bare;
    // After the moult it is pale. The iron comes back from its spine to its sides: the player sees how long it is still soft.
    const pale = iron && state.soft > 0;
    const hard = pale ? Math.max(0.94 - state.soft, 0) : 1;
    pose[`steel-${String(plate)}`] = {
      grow: iron && hard > 0.04 ? [hard, 1, 1] : 0,
      move: [0, 0, pale ? 0.8 : 0],
    };
    pose[`pale-${String(plate)}`] = shown(pale);
    const cracks = pale || state.bare ? 0 : state.cracks;
    pose[`crack-one-${String(plate)}`] = shown(cracks === 1);
    pose[`crack-two-${String(plate)}`] = shown(cracks === 2);
    pose[`crack-three-${String(plate)}`] = shown(cracks >= 3);
    const flesh = 1 - 0.72 * spread;
    pose[`flesh-${String(plate)}`] = { grow: [flesh, 1 + 0.7 * spread, 1] };
    const step = wave(input.time, 1.5, plate * 0.16);
    const tuck = (1 - curl) * (1 - 0.75 * spread);
    pose[`leg-right-${String(plate)}`] = { turn: [0, 0, 0.24 * step], grow: tuck };
    pose[`leg-left-${String(plate)}`] = { turn: [0, 0, 0.24 * step], grow: tuck };
  });
  return pose;
}

/** The ball: its turn from the sim, its glow, the places without a plate, and the gaps that open when it brakes. */
function ballPose(input: FigureInput, look: IronLook): Pose {
  const { curl, heat, open } = look;
  const grown = clamp((curl - 0.5) * 2, 0, 1);
  // It snaps shut: a little too large, then it swings to its size.
  const size = 0.86 + 0.14 * grown + 0.07 * Math.sin(Math.PI * grown);
  const flicker = 0.5 + 0.5 * wave(input.time, 9);
  return {
    ball: { grow: [size * (1 + 0.05 * open), size * (1 - 0.05 * open), size] },
    "ball-roll": { turn: input.roll ?? [input.time * -5, 0, 0] },
    "skin-warm": shown(heat > 0.25 && heat <= 0.65),
    "skin-hot": shown(heat > 0.65),
    ember: { grow: heat > 0.25 ? 1 + 0.035 * flicker * heat : 0 },
    ...Object.fromEntries(
      PLATES.map((plate) => [
        `ball-bare-${String(plate)}`,
        shown(look.plates[plate]?.bare === true && heat < 0.65),
      ]),
    ),
    ...Object.fromEntries(
      [0, 1, 2, 3].map((seam) => [
        `ball-gap-${String(seam)}`,
        { grow: open > 0.05 ? 1 + 0.012 * open : 0 },
      ]),
    ),
  };
}

/** On its back: it rocks, and all its legs kick. */
function backPose(input: FigureInput): Pose {
  const { time } = input;
  const stars = [0, 1, 2].map((star) => {
    const angle = time * 3.4 + (star / 3) * 2 * Math.PI;
    const move: Vec3 = [Math.cos(angle) * 58, Math.sin(angle) * 20 + 14, 0];
    return { [`star-${String(star)}`]: { move } };
  });
  return addPoses(
    ...stars,
    ...PLATES.map((plate) =>
      bothSides(
        `kick-right-${String(plate)}`,
        { turn: [0, 0, 0.55 * wave(time, 2.6, plate * 0.23)] },
        { turn: [0, 0, 0.55 * wave(time, 2.6, plate * 0.23 + 0.4)] },
      ),
    ),
  );
}

/** Which of its pictures shows, and where its head is. */
function stage(look: IronLook, onBack: boolean): Pose {
  const round = look.curl > 0.5;
  return {
    tiny: { grow: 0 },
    torso: shown(!round && !onBack),
    back: shown(onBack),
    ...(round ? {} : { ball: { grow: 0 } }),
    head: { grow: round ? 0 : 1 },
  };
}

/** Its head is on its first segment: it goes where this one goes. */
function headPose(input: FigureInput, look: IronLook): Pose {
  const [first] = ironPlatePlaces({ curl: look.curl * 1.2, bend: look.bend, spread: look.spread });
  const { time } = input;
  return addPoses(
    {
      head: {
        move: [
          first === undefined ? 0 : -first.y - Math.sin(first.angle) * 24,
          first === undefined ? 0 : first.x - restY(0),
          0,
        ],
        turn: [0, 0, (first?.angle ?? 0) + 0.07 * wave(time, 0.45)],
      },
    },
    bothSides("antenna-0-right", { turn: [0, 0, 0.16 * wave(time, 0.8)] }),
    bothSides(
      "antenna-1-right",
      { turn: [0, 0, 0.22 * wave(time, 0.8, 0.25)] },
      { turn: [0, 0, 0.22 * wave(time, 0.8, 0.55)] },
    ),
    bothSides("feeler-0-right", { turn: [0, 0, 0.3 * wave(time, 2.1)] }),
  );
}

/** The shine of a hit: its closed plates stop most stones, and a long fire on them must not make the steel white. */
function ironFlash(input: FigureInput): number {
  return 0.4 * bossFlash(0, { ...input, blocked: 0.5 * (input.blocked ?? 0) });
}

/** The figure on its legs, with one more pose on top. */
function standing(
  input: FigureInput,
  mood: Parameters<typeof face>[1],
  more: Pose = {},
): FigurePose {
  const look = lookOf(input);
  const hurt = input.hurt ?? 0;
  const parts = addPoses(
    stage(look, false),
    bodyPose(input, look),
    look.curl > 0.5 ? ballPose(input, look) : {},
    headPose(input, look),
    face(input, mood, 1.05),
    // A hit makes it flinch: a heavy animal gives way only a little.
    { figure: { move: [0, -3 * hurt, 0], grow: [1 + 0.02 * hurt, 1 - 0.02 * hurt, 1] } },
    more,
  );
  return { parts, flash: ironFlash(input) };
}

/** Its front lifts: the first segments come nearer to the camera and slide back. */
function reared(amount: number, time: number): Pose {
  return addPoses(
    ...[0, 1, 2].map((plate) => ({
      [`segment-${String(plate)}`]: {
        move: [0, (-13 * (3 - plate) + 5) * amount, 26 * (3 - plate) * amount] satisfies Vec3,
        grow: 1 + 0.1 * (3 - plate) * amount,
      },
    })),
    {
      head: {
        move: [0, -22 * amount, 90 * amount] satisfies Vec3,
        grow: 1 + 0.32 * amount,
      },
    },
    ...[0, 1].map((plate) =>
      bothSides(`leg-right-${String(plate)}`, {
        turn: [0, 0, 0.5 * amount * wave(time, 4, plate * 0.4)],
        grow: 1 + 0.3 * amount,
      }),
    ),
  );
}

const JAWS_OPEN = bothSides("jaw-right", { turn: [0, 0, -0.7] });

/** Its end: its plates burst one by one. Then a tiny, pale woodlouse sits there. It blinks, blushes and runs away. */
function death(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const { blastSeconds } = BOSS_DEATH;
  if (t < blastSeconds) {
    const part = t / blastSeconds;
    const stroke = blastSeconds / (IRON_PLATES + 0.5);
    const since = t % stroke;
    const plates = PLATES.map((plate) => ({
      cracks: 3,
      // From the tail to the head.
      bare: IRON_PLATES - 1 - plate < Math.floor(t / stroke),
      soft: 0,
    }));
    const shake = 2 + 4 * part;
    const dying = { ...input, iron: { ...REST, open: part, plates }, motion: "walk" };
    const pose = standing(dying, DAZED, {
      figure: {
        move: [shake * wave(t, 21), shake * wave(t, 17, 0.3), 0],
        grow: 1 + 0.05 * ease(1 - since / stroke),
      },
    });
    return { parts: pose.parts, flash: since < 0.07 ? 0.3 : 0.08 * part };
  }
  const now = t - blastSeconds;
  const run = Math.max(now - 1.15, 0);
  const look = keys(
    [
      [0.35, 0],
      [0.45, -1],
      [0.7, -1],
      [0.78, 1],
      [1.05, 1],
    ],
    now,
  );
  const hop = Math.abs(wave(now, run > 0 ? 5 : 0.8));
  return {
    parts: addPoses(
      {
        figure: { grow: 0 },
        tiny: {
          grow: 1.5 * ease(now / 0.25) * (1 + 0.1 * hop),
          move: [Math.sin(run * 9) * 10, 120 * run + 560 * run * run, 0],
          turn: [0, 0, 0.16 * wave(now, 3) * (run > 0 ? 1 : 0)],
        },
      },
      bothSides("tiny-cheek-right", { grow: ease((now - 0.5) / 0.3) }),
      bothSides("tiny-eye-right", { grow: [1, now % 0.62 > 0.55 ? 0.12 : 1, 1] }),
      {
        "tiny-pupil-right": { move: [look * 2, 0, 0] },
        "tiny-pupil-left": { move: [look * 2, 0, 0] },
      },
      ...[0, 1, 2].map((index) =>
        bothSides(`tiny-leg-right-${String(index)}`, {
          turn: [0, 0, (run > 0 ? 0.7 : 0.1) * wave(now, 9, index * 0.3)],
        }),
      ),
    ),
    flash: 0,
  };
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  const rest = restMood(input);
  switch (input.motion) {
    case "notice": {
      // It unrolls, shakes its head and looks: who wakes it?
      const shake = t < 0.8 ? wave(t, 4) * 0.16 * (1 - t / 0.8) : 0;
      return standing(input, t < 0.75 ? DAZED : SURPRISED, { head: { turn: [0, 0, shake] } });
    }
    case "roar": {
      const up = ease(t / 0.25) * (1 - ease((t - 1.55) / 0.3));
      return standing(
        input,
        FURIOUS,
        addPoses(reared(0.75 * up, time), JAWS_OPEN, {
          figure: { move: [2.5 * up * wave(time, 19), 2.5 * up * wave(time, 23), 0] },
          mouth: { grow: 1 + 1.1 * up },
        }),
      );
    }
    case "rear":
      return standing(input, ANGRY, reared(ease(t / 0.6), time));
    case "slam": {
      const down = 1 - ease(t / IRON_WOODLOUSE.slam.fallSeconds);
      const squash = Math.max(1 - Math.abs(t - 0.26) / 0.18, 0);
      return standing(
        input,
        ANGRY,
        addPoses(reared(down, time), {
          figure: { grow: [1 + 0.09 * squash, 1 - 0.06 * squash, 1] },
        }),
      );
    }
    case "spike":
    case "brace": {
      const shake = input.motion === "brace" ? ease(t / 0.5) : 1;
      return standing(input, ANGRY, {
        figure: {
          move: [2.4 * shake * wave(time, 17), 1.6 * shake * wave(time, 13), 0],
          grow: 1 - 0.03 * shake,
        },
      });
    }
    case "moult":
      return standing(input, DAZED, {
        figure: {
          move: [3 * wave(time, 11), 0, 0],
          grow: [1 + 0.05 * wave(time, 2.4), 1 - 0.04 * wave(time, 2.4), 1],
        },
      });
    case "knock": {
      // It knocks on the ground with its head: three times, hard.
      const beat = t < 0.9 ? Math.max(wave(t, 1 / 0.3), 0) : 0;
      return standing(input, ANGRY, {
        head: { move: [0, 14 * beat, 20 * beat], grow: 1 + 0.12 * beat },
      });
    }
    case "drink":
      return standing(input, rest, {
        head: { move: [0, 5 * wave(time, 2.2), 0] },
        mouth: { grow: 1.2 + 0.3 * wave(time, 2.2) },
      });
    case "choke":
      return standing(
        input,
        SURPRISED,
        addPoses(JAWS_OPEN, {
          head: { move: [4 * wave(time, 7), 0, 0], turn: [0, 0, 0.12 * wave(time, 6)] },
          figure: { move: [0, 4 * Math.abs(wave(time, 3)), 0] },
        }),
      );
    case "dizzy": {
      const look = lookOf(input);
      return {
        parts: addPoses(
          stage(look, true),
          backPose(input),
          face(input, DAZED, 1.05),
          { head: { move: [0, 18, 0], turn: [0, 0, 0.2 * wave(time, 0.9)] } },
          {
            figure: {
              turn: [0, 0, 0.07 * wave(time, 0.8)],
              grow: keys(
                [
                  [0, 0.8],
                  [0.14, 1.07],
                  [0.28, 1],
                ],
                t,
              ),
            },
          },
        ),
        flash: ironFlash(input),
      };
    }
    case "death":
      return death(input);
    default:
      return standing(input, rest);
  }
}

/** The length of its motion "death": the plates burst, then the tiny one runs away. */
export const IRON_DEATH_SECONDS = BOSS_DEATH.blastSeconds + 2.8;

export const ironWoodlouse: Figure = {
  name: "ironwoodlouse",
  label: "Die Eiserne Assel",
  spec: { root, shine: 0.4 },
  motions: [
    { name: "walk", label: "Laufen", seconds: null },
    { name: "worn", label: "Risse", seconds: null },
    { name: "turn", label: "Umdrehen", seconds: null },
    { name: "curl", label: "Einrollen", seconds: null },
    { name: "ball", label: "Kugel", seconds: null },
    { name: "dizzy", label: "Auf dem Rücken", seconds: null },
    { name: "notice", label: "Aufwachen", seconds: null },
    { name: "roar", label: "Schrei", seconds: null },
    { name: "rear", label: "Aufbäumen", seconds: null },
    { name: "slam", label: "Aufstampfen", seconds: null },
    { name: "brace", label: "Anspannen", seconds: null },
    { name: "spike", label: "Rost schießen", seconds: null },
    { name: "wall", label: "Wand", seconds: null },
    { name: "moult", label: "Häutung", seconds: null },
    { name: "knock", label: "Klopfen", seconds: null },
    { name: "drink", label: "Trinken", seconds: null },
    { name: "choke", label: "Verschlucken", seconds: null },
    { name: "death", label: "Tod", seconds: IRON_DEATH_SECONDS },
  ],
  pose,
};
