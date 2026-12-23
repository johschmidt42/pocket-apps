import { BLACK_BIKER } from "../content/blackbiker.ts";
import {
  BIKER_BACK,
  BIKER_FORE,
  BIKER_FOREHEAD,
  BIKER_HIND,
  BIKER_TANK,
  bikerWingPicture,
} from "./bikerwings.ts";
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
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose } from "./pose.ts";

// The Black Biker ("Der Schwarze Brummer"), the second mini boss of chapter 7, seen from above: a giant violet carpenter
// bee as a rocker. Deep black fur, an abdomen as a tank in black lacquer with a dull violet shine, a harness of leather
// with studs and an emblem on its back, a bald forehead of steel, a scar over one eye, and antennas as the handlebars of a
// heavy motorbike. Its front is at -y. In the input, `tilt` is its lean into a curve (more than 0: to the left), `wear` how
// near it is to a skid (0 to 1: it wobbles). See `BLACK_BIKER` and `sim/blackbiker.ts`.

const FUR = "#211c2b";
const FUR_DARK = "#15121c";
const FUR_LIT = "#423a56";
const LACQUER = "#1b1726";
const STEEL = "#6d6a86";
const LEG = "#1a1621";
const JAW = "#2c2130";
const JAW_EDGE = "#8a5a4a";
const SCAR = "#d98f8f";
const LID = "#4d4468";
const BROW = "#a9a2b8";

const EYES = 0.66;

/** Tufts of fur around an oval, each one a short cone that points to the outside and a little back. */
function fur(
  name: string,
  count: number,
  from: number,
  to: number,
  size: [number, number],
  z: number,
  color: string,
): Part[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = from + ((to - from) * index) / (count - 1);
    const long = index % 2 === 0 ? 0.6 : -0.5;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    return {
      name: `${name}-${String(index)}`,
      at: [x * (size[0] + long), y * (size[1] + long), z],
      turn: [0, 0, angle - Math.PI / 2 + 0.22 * Math.sign(x || 1)],
      shape: { kind: "cone", radius: 1.9, length: 5.4 },
      color,
      outline: false,
    } satisfies Part;
  });
}

/** One wing at its root, with its painted picture. The beat turns the joint. */
function wing(kind: "fore" | "hind", side: "right" | "left"): Part {
  const mirror = side === "right" ? 1 : -1;
  const frame = kind === "fore" ? BIKER_FORE : BIKER_HIND;
  const { width, height, middleAlong, middleBehind } = bikerWingPicture(frame);
  return {
    name: `${kind}wing-${side}`,
    at: [mirror * (kind === "fore" ? 9 : 8), kind === "fore" ? -1 : 6, kind === "fore" ? 13 : 11.5],
    turn: [0, 0, mirror * (kind === "fore" ? 0.34 : 0.66)],
    parts: [
      {
        name: `${kind}wing-picture-${side}`,
        shape: { kind: "picture", picture: `biker-${kind}-${side}`, width, height },
        shapeAt: [mirror * middleAlong, middleBehind, 0],
        outline: false,
      },
    ],
  };
}

/** A thick hairy leg: a thigh and a shin with a comb of hair and a claw. The right one. */
function leg(
  name: string,
  at: [number, number],
  angle: number,
  bend: number,
  long: [number, number],
): Part {
  return {
    name: `leg-${name}-right`,
    at: [at[0], at[1], 3],
    turn: [0, 0, angle],
    shape: { kind: "capsule", radius: 2.7, length: long[0] },
    shapeAt: [0, long[0] / 2, 0],
    color: LEG,
    shine: 0.15,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, long[0] + 0.6, 0],
        turn: [0, 0, bend],
        shape: { kind: "capsule", radius: 2, length: long[1] },
        shapeAt: [0, long[1] / 2, 0],
        color: LEG,
        shine: 0.15,
        parts: [
          ...[0.25, 0.5, 0.75].flatMap((part) =>
            [-1, 1].map((side): Part => ({
              name: `hair-${name}-${String(part)}-${side > 0 ? "out" : "in"}-right`,
              at: [side * 2.4, long[1] * part, 0.4],
              turn: [0, 0, -side * 0.9],
              shape: { kind: "cone", radius: 0.9, length: 4 },
              color: FUR_LIT,
              outline: false,
            })),
          ),
          {
            name: `claw-${name}-right`,
            at: [0, long[1] + 2.4, 0],
            shape: { kind: "cone", radius: 1.3, length: 4.4 },
            color: STEEL,
            outline: false,
          },
        ],
      },
    ],
  };
}

const LEGS: Part[] = [
  // The front legs hold the handlebars, the hind legs lie back on the pegs.
  ...pair(leg("front", [10, -8], -2.25, -0.75, [9, 8])),
  ...pair(leg("middle", [13, 1], -1.75, -0.85, [10, 9])),
  ...pair(leg("hind", [11, 9], -1.05, -0.2, [12, 14])),
];

/** The abdomen: a tank in black lacquer with a violet shine and dark rings. Its end is the exhaust. */
const ABDOMEN: Part = {
  name: "abdomen",
  at: [0, 10, 6],
  shape: { kind: "sphere", size: [15.4, 18, 11] },
  shapeAt: [0, 13, 0],
  color: LACQUER,
  surface: "soft",
  shine: 0,
  parts: [
    {
      name: "tank",
      at: [0, 13, 11.2],
      shape: { kind: "picture", picture: "biker-tank", ...BIKER_TANK },
      outline: false,
    },
    ...fur("flank", 15, -0.35, Math.PI + 0.35, [14.6, 17.4], 0, FUR_DARK).map((part) => ({
      ...part,
      at: [part.at?.[0] ?? 0, (part.at?.[1] ?? 0) + 13, 0] satisfies [number, number, number],
    })),
    ...pair({
      // Two dark exhaust pipes at its end.
      name: "pipe-right",
      at: [4.4, 29.5, 1.5],
      turn: [0, 0, 0.12],
      shape: { kind: "cylinder", radius: 2.5, length: 7 },
      color: STEEL,
      shine: 0.8,
      parts: [
        {
          name: "pipe-mouth-right",
          at: [0, 3.4, 0.6],
          shape: { kind: "sphere", size: [2, 0.9, 2.2] },
          color: "#0a0709",
          outline: false,
        },
        {
          name: "pipe-heat-right",
          at: [0, 4.1, 0.9],
          shape: { kind: "sphere", size: [1.8, 1.5, 1.8] },
          color: "#ff8a3a",
          surface: "flat",
          outline: false,
          shines: true,
        },
      ],
    }),
  ],
};

const THORAX: Part = {
  name: "thorax",
  at: [0, 0, 8],
  shape: { kind: "sphere", size: [16, 15.6, 10] },
  color: FUR,
  surface: "soft",
  shine: 0,
  parts: [
    ...fur("mane", 26, 0, (2 * Math.PI * 25) / 26, [15.4, 15], 0, FUR),
    ...fur("collar", 13, -Math.PI * 0.86, -Math.PI * 0.14, [12.4, 12.2], 5, FUR_LIT),
    {
      name: "back",
      at: [0, 0, 10.6],
      shape: { kind: "picture", picture: "biker-back", ...BIKER_BACK },
      outline: false,
    },
  ],
};

const HEAD: Part = {
  name: "head",
  at: [0, -17, 10],
  shape: { kind: "sphere", size: [12.4, 10, 9] },
  color: FUR,
  surface: "soft",
  shine: 0,
  parts: [
    ...fur("cheek", 9, -0.15, Math.PI + 0.15, [11.4, 7.6], 0.5, FUR),
    {
      // The bald forehead of steel: the light glances off it.
      name: "forehead",
      at: [0, 3.4, 9.3],
      shape: { kind: "picture", picture: "biker-forehead", ...BIKER_FOREHEAD },
      outline: false,
    },
    ...pair(bossEye([5.5, -3.6, 5.8], LID, EYES)),
    ...pair({
      name: "brow-right",
      at: [5.8, 1.6, 12],
      turn: [0, 0, -1.3],
      shape: { kind: "capsule", radius: 1.35, length: 7.4 },
      color: BROW,
      outline: false,
    }),
    {
      // The scar over its left eye, from the forehead to the cheek.
      name: "scar",
      at: [-7.4, -1.6, 12.6],
      turn: [0, 0, 0.32],
      shape: { kind: "capsule", radius: 0.5, length: 11 },
      color: SCAR,
      outline: false,
      parts: [-3.4, 0, 3.4].map((y): Part => ({
        name: `stitch-${String(y)}`,
        at: [0, y, 0.1],
        turn: [0, 0, Math.PI / 2],
        shape: { kind: "capsule", radius: 0.4, length: 2.6 },
        color: SCAR,
        outline: false,
      })),
    },
    ...pair({
      // Strong jaws for the wood: they cross at their tips.
      name: "jaw-right",
      at: [5.6, -8, 1.6],
      turn: [0, 0, 2.75],
      shape: { kind: "capsule", radius: 2.6, length: 4.6 },
      shapeAt: [0, 2.6, 0],
      color: JAW,
      shine: 0.8,
      parts: [
        {
          name: "jaw-tip-right",
          at: [-0.6, 6, 0.2],
          turn: [0, 0, 0.75],
          shape: { kind: "cone", radius: 2.2, length: 6.6 },
          shapeAt: [0, 2, 0],
          color: JAW_EDGE,
          shine: 0.6,
          outline: false,
        },
      ],
    }),
    ...pair({
      // The antennas as handlebars: out and back, with a grip at the end.
      name: "antenna-right",
      at: [3.6, 3.4, 7.6],
      turn: [0, 0, -2.2],
      shape: { kind: "capsule", radius: 1.15, length: 8 },
      shapeAt: [0, 4, 0],
      color: STEEL,
      shine: 1,
      outline: false,
      parts: [
        {
          name: "bar-right",
          at: [0, 8.2, 0],
          turn: [0, 0, 1.15],
          shape: { kind: "capsule", radius: 1.15, length: 9 },
          shapeAt: [0, 4.4, 0],
          color: STEEL,
          shine: 1,
          outline: false,
          parts: [
            {
              name: "grip-right",
              at: [0, 10.5, 0],
              shape: { kind: "capsule", radius: 1.9, length: 5 },
              color: FUR_DARK,
              shine: 0.5,
            },
          ],
        },
      ],
    }),
  ],
};

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...LEGS,
        wing("hind", "right"),
        wing("hind", "left"),
        ABDOMEN,
        THORAX,
        wing("fore", "right"),
        wing("fore", "left"),
        HEAD,
      ],
    },
  ],
};

/** The wings: they beat fast around their place. `power` 0 lets them hang, 1 is a full flight. `sweep` lays them back. */
function buzz(time: number, power: number, sweep = 0, spread = 0): Pose {
  const beat = wave(time, 17) * power;
  return addPoses(
    bothSides("forewing-right", {
      turn: [0, -0.3 * power - 0.34 * beat, sweep - spread + 0.1 * beat],
    }),
    bothSides("hindwing-right", {
      turn: [0, -0.2 * power + 0.3 * beat, sweep * 0.7 - spread * 0.6],
    }),
  );
}

/**
 * Its face, and its jaws: 0 is shut, 1 is wide open. It has heavier lids than the other bosses and always a red iris: it
 * looks at Seven as if he was too small for it. Only a skid opens its eyes wide.
 */
function bikerFace(input: FigureInput, mood: Mood, open = 0): Pose {
  const calm = mood.browDown > 0;
  return addPoses(
    face(
      input,
      { ...mood, lid: mood.lid - (calm ? 1.9 : 0), rage: Math.max(mood.rage, 0.72) },
      EYES,
    ),
    bothSides("jaw-right", { turn: [0, 0, -0.75 * open], move: [0.6 * open, -0.6 * open, 0] }),
  );
}

/** The glow of the exhaust: dark in phase 1, it burns in phase 3 (`open` in the input). */
function exhaust(input: FigureInput): Pose {
  const heat = clamp(input.open ?? 0, 0, 1);
  const flicker = 1 + 0.5 * wave(input.time, 11) * wave(input.time, 7.3);
  return bothSides("pipe-heat-right", { grow: Math.max(heat * flicker * 1.4, 0.001) });
}

/** It breathes. All motions lie on top of it. */
function alive(input: FigureInput): Pose {
  const breath = wave(input.time, 0.6);
  return addPoses(exhaust(input), {
    figure: { grow: BLACK_BIKER.size },
    abdomen: {
      grow: [1 + 0.02 * breath, 1 - 0.012 * breath, 1],
      turn: [0, 0, 0.03 * wave(input.time, 0.45)],
    },
    thorax: { grow: 1 + 0.012 * breath },
  });
}

/** It hangs on its line and hums. */
function idle(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    bikerFace(input, restMood(input)),
    buzz(input.time, 1),
    {
      body: {
        move: [0, 0.5 * wave(input.time, 1.1), 0],
        turn: [0, 0.05 * wave(input.time, 0.5), 0],
      },
    },
    bothSides(
      "leg-hind-right",
      { turn: [0, 0, 0.08 * wave(input.time, 0.7)] },
      { turn: [0, 0, 0.08 * wave(input.time, 0.7, 0.4)] },
    ),
  );
}

/** The kicks of a heavy engine: two strong strokes, then a pause. More and more with `power`. */
function engine(time: number, power: number): number {
  return power * (0.65 * wave(time, 19) + 0.35 * wave(time, 27, 0.2));
}

/** It revs up: its front goes down, its back shakes, its wings roar behind it. */
function rev(input: FigureInput, mood: Mood = FURIOUS): Pose {
  const t = input.motionTime;
  // Two bursts of gas, each stronger.
  const gas = 0.45 + 0.55 * Math.abs(wave(t, 1.25)) * ease(t / 0.3);
  const shake = engine(input.time, gas);
  return addPoses(
    alive(input),
    bikerFace(input, mood, 0.25 * gas),
    buzz(input.time, 1, 0.24 * gas),
    {
      body: { move: [0.7 * shake, 1.6 * gas, 0], turn: [0, 0, 0.02 * shake] },
      abdomen: { turn: [0, 0, 0.08 * shake], grow: [1 + 0.05 * gas, 1 - 0.03 * gas, 1] },
      head: { move: [0, 1.4 * gas, 0], turn: [0, 0, -0.03 * shake] },
    },
    // The feet scrape over the ground.
    bothSides(
      "leg-hind-right",
      { turn: [0, 0, 0.3 * wave(t, 3)] },
      { turn: [0, 0, 0.3 * wave(t, 3, 0.5)] },
    ),
  );
}

/** Full speed: low over its handlebars, it leans into the curves. In a curve, its inner hind leg slides as a third wheel. */
function race(input: FigureInput, mood: Mood = FURIOUS): Pose {
  const lean = clamp(input.tilt ?? 0, -1, 1);
  const wobble = (input.wear ?? 0) * wave(input.time, 6.5);
  const shake = engine(input.time, 0.3);
  const left = Math.max(lean, 0);
  const right = Math.max(-lean, 0);
  return addPoses(
    alive(input),
    bikerFace(input, mood, 0.15 + 0.35 * Math.abs(lean)),
    buzz(input.time, 1, 0.5),
    {
      body: {
        turn: [0, 0.62 * lean + 0.12 * wobble, 0.2 * wobble],
        move: [0.3 * shake, 0, 0],
        grow: [1 - 0.05 * Math.abs(lean), 1 + 0.03 * (1 - Math.abs(lean)), 1],
      },
      abdomen: { turn: [0, 0, -0.2 * lean + 0.16 * wobble] },
      head: { turn: [0, 0, 0.2 * lean], move: [0, 1, 0] },
    },
    bothSides("antenna-right", { turn: [0, 0, 0.16] }),
    // In the figure, its left side is at the right: a curve to the left stretches that leg.
    bothSides(
      "leg-hind-right",
      { turn: [0, 0, -0.75 * left], move: [3 * left, 0, 0] },
      { turn: [0, 0, -0.75 * right], move: [3 * right, 0, 0] },
    ),
    bothSides("leg-middle-right", { turn: [0, 0, 0.35] }),
  );
}

/** It brakes: its back rises and slides, all feet push forward. */
function brake(input: FigureInput, mood: Mood): Pose {
  const t = input.motionTime;
  const hard = 1 - ease((t - 0.1) / 0.45);
  return addPoses(
    alive(input),
    bikerFace(input, mood, 0.2),
    buzz(input.time, 1, -0.28 * hard),
    {
      body: { move: [0.5 * engine(input.time, hard), -2.4 * hard, 0] },
      abdomen: {
        turn: [0, 0, 0.3 * hard * wave(t, 2.2)],
        grow: [1 + 0.06 * hard, 1 - 0.09 * hard, 1],
      },
    },
    bothSides("leg-front-right", { turn: [0, 0, -0.35 * hard] }),
    bothSides("leg-middle-right", { turn: [0, 0, -0.5 * hard] }),
  );
}

/** Its entrance: it brakes with a slide, then it turns its head to Seven and lets its engine roar. */
function arrive(input: FigureInput): Pose {
  const { brakeSeconds, lookSeconds } = BLACK_BIKER.entrance;
  const t = input.motionTime;
  if (t < brakeSeconds) return brake(input, PROUD);
  const look = t - brakeSeconds;
  if (look < lookSeconds * 0.42)
    return addPoses(idle(input), bikerFace(input, PROUD), {
      // The head turns before the body does.
      head: { turn: [0, 0, 0.3 * (1 - ease(look / 0.35))] },
    });
  return rev({ ...input, motionTime: look - lookSeconds * 0.42 }, mixMood(PROUD, ANGRY, 0.7));
}

/** It slipped: legs and wings fly around, its eyes are wide open. */
function skid(input: FigureInput): Pose {
  const t = input.motionTime;
  return addPoses(
    alive(input),
    bikerFace(input, SURPRISED, 0.9),
    buzz(input.time, 0.7, -0.3 + 0.3 * wave(t, 3)),
    { body: { turn: [0, 0.5 * wave(t, 2.3), 0], grow: 1 + 0.06 * wave(t, 2.6) } },
    flail(t, 0.6),
  );
}

/** All legs swing without a hold. */
function flail(time: number, power: number): Pose {
  const swing = (phase: number) => ({
    turn: [0, 0, power * wave(time, 3.1, phase)] satisfies [number, number, number],
  });
  return addPoses(
    bothSides("leg-front-right", swing(0), swing(0.45)),
    bothSides("leg-middle-right", swing(0.3), swing(0.8)),
    bothSides("leg-hind-right", swing(0.6), swing(0.15)),
  );
}

/** It lies on the ground, dizzy: its wings hang, its eyes roll, one leg twitches. The impact squashes it first. */
function crashed(input: FigureInput): Pose {
  const t = input.motionTime;
  const squash = keys(
    [
      [0, 1],
      [0.09, 1],
      [0.24, -0.35],
      [0.4, 0],
    ],
    t,
  );
  const sway = wave(t, 0.8);
  const roll: [number, number] = [Math.cos(t * 7) * 0.9, Math.sin(t * 7) * 0.9];
  return addPoses(
    alive(input),
    bikerFace({ ...input, look: roll }, DAZED, 0.5),
    buzz(input.time, 0.08, 0.1, 0.24),
    {
      body: { grow: [1 + 0.16 * squash, 1 - 0.12 * squash, 1] },
      head: { turn: [0, 0, 0.16 * sway], move: [0.8 * sway, 0, 0] },
    },
    bothSides("leg-front-right", { turn: [0, 0, -0.3] }),
    bothSides("leg-middle-right", { turn: [0, 0, -0.25] }),
    bothSides(
      "leg-hind-right",
      { turn: [0, 0, -0.3 + 0.12 * Math.max(wave(t, 2.4), 0) * wave(t, 11)] },
      { turn: [0, 0, -0.3] },
    ),
  );
}

/** The burnout: it stands on its front legs, its back slides around, its wings throw the splinters. */
function burn(input: FigureInput): Pose {
  const { gustSeconds } = BLACK_BIKER.burnout;
  const kick = 1 - ((input.motionTime / gustSeconds) % 1);
  const shake = engine(input.time, 0.8);
  return addPoses(
    alive(input),
    bikerFace(input, FURIOUS, 0.55),
    buzz(input.time, 1.3, -0.12, 0.16 * kick),
    {
      body: { move: [0.8 * shake, 0, 0], grow: 1 + 0.035 * kick },
      abdomen: { turn: [0, 0, 0.16 * wave(input.motionTime, 1.7)], grow: [1 + 0.05 * kick, 1, 1] },
    },
    bothSides("leg-hind-right", { turn: [0, 0, -0.35 - 0.12 * kick] }),
  );
}

/** It gnaws: its jaws work, its whole body presses into the wood and turns as a drill. */
function gnaw(input: FigureInput): Pose {
  const t = input.motionTime;
  const bite = 0.5 + 0.5 * wave(t, 8);
  const into = ease((t - BLACK_BIKER.drill.gnawSeconds * 0.55) / 0.3);
  return addPoses(
    alive(input),
    bikerFace(input, FURIOUS, bite),
    buzz(input.time, 0.6 * (1 - into), 0.6 + 0.3 * into),
    {
      body: {
        grow: 1 - 0.6 * into,
        turn: [0, 0, 0.2 * wave(t, 5) + 3 * into],
        move: [0, -4 * into, 0],
      },
      head: { move: [0, -1.4 * bite, 0] },
    },
  );
}

/** Its head and its shoulders look out of the hole. It pushes out, and spits. */
function peek(input: FigureInput): Pose {
  const t = input.motionTime;
  const { spitSeconds } = BLACK_BIKER.drill;
  const spit = keys(
    [
      [spitSeconds - 0.16, 0],
      [spitSeconds, 1],
      [spitSeconds + 0.28, 0],
    ],
    t,
  );
  return addPoses(
    alive(input),
    bikerFace(input, mixMood(ANGRY, FURIOUS, 0.6), 0.2 + 0.8 * spit),
    buzz(input.time, 0.25, 0.8),
    {
      // The abdomen stays in the wood.
      abdomen: { grow: 0.001 },
      thorax: { grow: 0.92 },
      head: { move: [0, -1.5 * spit, 0], turn: [0, 0, 0.08 * wave(t, 1.3)] },
    },
    bothSides("leg-hind-right", { grow: 0.001 }),
    bothSides("leg-middle-right", { grow: 0.001 }),
    bothSides("hindwing-right", { grow: 0.001 }),
    bothSides("forewing-right", { grow: 0.001 }),
  );
}

/** It lifts its head and whistles for its gang, with one front leg at its mouth. */
function whistle(input: FigureInput): Pose {
  const t = input.motionTime;
  const up = keys(
    [
      [0, 0],
      [0.16, 1],
      [BLACK_BIKER.gang.whistleSeconds - 0.15, 1],
      [BLACK_BIKER.gang.whistleSeconds, 0],
    ],
    t,
  );
  return addPoses(idle(input), bikerFace(input, FURIOUS, 0.35 * up), {
    head: { move: [0, 1.6 * up, 0], grow: 1 + 0.07 * up },
    body: { grow: 1 + 0.04 * up * (1 + 0.4 * wave(t, 9)) },
    "leg-front-right": { turn: [0, 0, -0.62 * up] },
    "shin-front-right": { turn: [0, 0, -0.7 * up] },
  });
}

/** Its cry: its body rises, its jaws open wide, its wings and its legs spread, and it shakes. */
function scream(input: FigureInput, seconds: number): Pose {
  const t = input.motionTime;
  const up = keys(
    [
      [0, 0],
      [0.22, 1],
      [seconds - 0.35, 1],
      [seconds, 0],
    ],
    t,
  );
  const shake = engine(input.time, up);
  return addPoses(
    alive(input),
    bikerFace(input, mixMood(restMood(input), FURIOUS, up), up),
    buzz(input.time, 1.2, -0.3 * up, 0.12 * up),
    {
      body: { grow: 1 + 0.12 * up, move: [shake, 1.6 * up, 0] },
      head: { turn: [0, 0, 0.05 * shake], move: [0, -1.6 * up, 0] },
      abdomen: { grow: [1 + 0.05 * up, 1, 1], turn: [0, 0, 0.05 * shake] },
    },
    bothSides("leg-front-right", { turn: [0, 0, -0.4 * up] }),
    bothSides("leg-middle-right", { turn: [0, 0, -0.35 * up] }),
    bothSides("antenna-right", { turn: [0, 0, 0.3 * up + 0.05 * shake] }),
  );
}

function poseOf(input: FigureInput): Pose {
  switch (input.motion) {
    case "arrive":
      return arrive(input);
    case "roar":
      return scream(input, BLACK_BIKER.roarSeconds);
    case "rage":
      return scream(input, BLACK_BIKER.rageSeconds);
    case "rev":
      return rev(input);
    case "race":
    case "ram":
      return race(input);
    case "brake":
      return brake(input, restMood(input));
    case "skid":
      return skid(input);
    case "crash":
      return crashed(input);
    case "burn":
      return burn(input);
    case "gnaw":
      return gnaw(input);
    case "peek":
      return peek(input);
    case "whistle":
      return whistle(input);
    default:
      return idle(input);
  }
}

function pose(input: FigureInput): FigurePose {
  if (input.motion === "death") {
    // It loses its hold: it spins faster and faster until the blast.
    const t = input.motionTime;
    const death = bossDeath(
      input,
      addPoses(
        alive(input),
        bikerFace(input, SURPRISED, 1),
        buzz(input.time, 0.8, -0.2),
        flail(t, 0.7),
      ),
    );
    return {
      ...death,
      parts: addPoses(death.parts, { body: { turn: [0, 0.25 * wave(t, 1.6), 3.2 * t * t] } }),
    };
  }
  return { parts: poseOf(input), flash: bossFlash(0, input) };
}

export const blackBiker: Figure = {
  name: "blackbiker",
  label: "Schwarzer Brummer",
  spec: { root, shine: 0.3 },
  motions: [
    { name: "idle", label: "Schweben", seconds: null },
    {
      name: "arrive",
      label: "Ankunft",
      seconds: BLACK_BIKER.entrance.brakeSeconds + BLACK_BIKER.entrance.lookSeconds,
    },
    { name: "roar", label: "Schrei", seconds: BLACK_BIKER.roarSeconds },
    { name: "rage", label: "Wutschrei", seconds: BLACK_BIKER.rageSeconds },
    { name: "rev", label: "Gas geben", seconds: null },
    { name: "race", label: "Rasen", seconds: null },
    { name: "ram", label: "Rammen", seconds: null },
    { name: "brake", label: "Bremsen", seconds: null },
    { name: "skid", label: "Schleudern", seconds: null },
    { name: "crash", label: "Benommen", seconds: null },
    { name: "burn", label: "Burnout", seconds: null },
    { name: "gnaw", label: "Nagen", seconds: null },
    { name: "peek", label: "Aus dem Loch", seconds: null },
    { name: "whistle", label: "Pfiff", seconds: BLACK_BIKER.gang.whistleSeconds },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
