import { DRILLMASTER } from "../content/drillmaster.ts";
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
import {
  DRILL_BACK,
  DRILL_FORE,
  DRILL_HELMET,
  DRILL_HIND,
  DRILL_TUBE,
  drillWingPicture,
} from "./drillwings.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose } from "./pose.ts";

// The Drillmaster ("Der Bohrmeister"), the first mini boss of chapter 9, seen from above: a giant wood wasp as an old,
// stubborn foreman. His body is a long tube in black and dull ochre. At its end is a mighty drill of steel that turns. He
// wears half a nutshell as a helmet, with a red pencil of a carpenter behind one antenna, and dust lies on his shoulders.
// His front is at -y. In the input, `open` is how fast his drill turns (0 to 1), and `ripe` is 1 when he sits in a hole up
// to his chest. See `DRILLMASTER` and `sim/drillmaster.ts`.

const BLACK = "#25201e";
const BLACK_LIT = "#4a413b";
const OCHRE = "#a98a47";
const OCHRE_DARK = "#7d6433";
const LEG = "#9a7b3e";
const LEG_DARK = "#2a2321";
const STEEL = "#77787f";
const STEEL_DARK = "#43434b";
const JAW = "#3a2620";
const LID = "#3b3230";
const BROW = "#b9ad9a";
const WOOD = "#b98d5c";
const PENCIL = "#8c3a30";

const EYES = 0.62;
/** The blades of the drill, from its root to its tip. */
const BLADES = 7;

/** One wing at its root, with its painted picture. The beat turns the joint. */
function wing(kind: "fore" | "hind", side: "right" | "left"): Part {
  const mirror = side === "right" ? 1 : -1;
  const frame = kind === "fore" ? DRILL_FORE : DRILL_HIND;
  const { width, height, middleAlong, middleBehind } = drillWingPicture(frame);
  return {
    name: `${kind}wing-${side}`,
    at: [mirror * 7, kind === "fore" ? -2 : 5, kind === "fore" ? 13 : 11.5],
    turn: [0, 0, mirror * (kind === "fore" ? 0.42 : 0.72)],
    parts: [
      {
        name: `${kind}wing-picture-${side}`,
        shape: { kind: "picture", picture: `drill-${kind}-${side}`, width, height },
        shapeAt: [mirror * middleAlong, middleBehind, 0],
        outline: false,
      },
    ],
  };
}

/** A long leg: a dark thigh, an ochre shin and a claw. The right one. */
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
    shape: { kind: "capsule", radius: 2.1, length: long[0] },
    shapeAt: [0, long[0] / 2, 0],
    color: LEG_DARK,
    shine: 0.3,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, long[0] + 0.4, 0],
        turn: [0, 0, bend],
        shape: { kind: "capsule", radius: 1.5, length: long[1] },
        shapeAt: [0, long[1] / 2, 0],
        color: LEG,
        shine: 0.2,
        parts: [
          {
            name: `claw-${name}-right`,
            at: [0, long[1] + 1.8, 0],
            shape: { kind: "cone", radius: 1.1, length: 4 },
            color: LEG_DARK,
            outline: false,
          },
        ],
      },
    ],
  };
}

const LEGS: Part[] = [
  ...pair(leg("front", [8, -8], -2.45, -0.5, [9, 9])),
  ...pair(leg("middle", [10, 0], -1.8, -0.9, [10, 11])),
  ...pair(leg("hind", [8, 7], -0.95, 0.35, [11, 14])),
];

/** The drill: a rod with slanted blades around it. The part "drill-turn" spins: the blades wander along it. */
const DRILL: Part = {
  name: "drill",
  at: [0, 34, -0.5],
  parts: [
    {
      // The collar that holds it, with two bolts.
      name: "drill-collar",
      at: [0, 0.8, 0],
      shape: { kind: "cylinder", radius: 5.4, length: 4.4 },
      color: STEEL_DARK,
      surface: "soft",
      shine: 0.6,
    },
    {
      name: "drill-turn",
      at: [0, 2, 0],
      shape: { kind: "cylinder", radius: 2, length: 19 },
      shapeAt: [0, 9.5, 0],
      color: STEEL_DARK,
      shine: 0.8,
      parts: [
        ...Array.from({ length: BLADES }, (_, blade): Part => {
          const size = 5.7 - blade * 0.5;
          return {
            name: `blade-${String(blade)}`,
            at: [0, 2.2 + blade * 2.7, 0],
            turn: [0, blade * 1.9, 0],
            shape: { kind: "sphere", size: [size, 0.95, size] },
            shapeTurn: [0, 0, 0.42],
            color: blade % 2 === 0 ? STEEL : "#8d8c90",
            surface: "soft",
            shine: 0.9,
            outline: false,
          };
        }),
        {
          name: "drill-tip",
          at: [0, 22, 0],
          shape: { kind: "cone", radius: 2.4, length: 7 },
          color: "#a3a2a6",
          shine: 1,
          outline: false,
        },
      ],
    },
  ],
};

/** The long tube of his belly: rings in black and ochre under a painted skin. */
const TUBE: Part = {
  name: "tube",
  at: [0, 8, 6],
  parts: [
    ...[0, 1, 2, 3, 4, 5].map((ring): Part => {
      const wide = 10 - 0.28 * ring * ring * 0.6;
      return {
        name: `ring-${String(ring)}`,
        at: [0, 2 + ring * 5.6, 0],
        shape: { kind: "sphere", size: [wide, 5.2, 8 - ring * 0.35] },
        color: ring % 2 === 0 ? BLACK : OCHRE_DARK,
        surface: "soft",
        shine: 0.1,
      };
    }),
    {
      name: "tube-skin",
      at: [0, 16, 8.4],
      shape: { kind: "picture", picture: "drill-tube", ...DRILL_TUBE },
      outline: false,
    },
    DRILL,
  ],
};

const THORAX: Part = {
  name: "thorax",
  shape: { kind: "sphere", size: [12.6, 12, 9.4] },
  at: [0, -1, 8],
  color: BLACK,
  surface: "soft",
  shine: 0,
  parts: [
    ...Array.from({ length: 18 }, (_, tuft): Part => {
      const angle = (tuft / 18) * Math.PI * 2;
      const far = tuft % 2 === 0 ? 0.6 : -0.3;
      return {
        name: `tuft-${String(tuft)}`,
        at: [Math.cos(angle) * (12 + far), Math.sin(angle) * (11.4 + far), 0],
        turn: [0, 0, angle - Math.PI / 2 + 0.2 * Math.sign(Math.cos(angle))],
        shape: { kind: "cone", radius: 1.6, length: 4.4 },
        color: tuft % 3 === 0 ? BLACK_LIT : BLACK,
        outline: false,
      };
    }),
    {
      name: "back",
      at: [0, 0, 9.8],
      shape: { kind: "picture", picture: "drill-back", ...DRILL_BACK },
      outline: false,
    },
  ],
};

const HEAD: Part = {
  name: "head",
  at: [0, -16.5, 9],
  shape: { kind: "sphere", size: [11.4, 8.6, 8] },
  color: BLACK,
  surface: "soft",
  shine: 0.1,
  parts: [
    ...pair({
      // An ochre cheek behind each eye.
      name: "cheek-right",
      at: [8.4, -0.6, 2.6],
      shape: { kind: "sphere", size: [3.4, 4.4, 4] },
      color: OCHRE,
      surface: "soft",
      shine: 0.1,
      outline: false,
    }),
    ...pair({
      name: "jaw-right",
      at: [4.6, -7.4, 1.4],
      turn: [0, 0, 2.7],
      shape: { kind: "capsule", radius: 2.2, length: 4 },
      shapeAt: [0, 2.2, 0],
      color: JAW,
      shine: 0.7,
      parts: [
        {
          name: "jaw-tip-right",
          at: [-0.5, 5, 0.2],
          turn: [0, 0, 0.8],
          shape: { kind: "cone", radius: 1.8, length: 5 },
          shapeAt: [0, 1.6, 0],
          color: OCHRE_DARK,
          outline: false,
        },
      ],
    }),
    ...pair(bossEye([5, -3.4, 5.4], LID, EYES)),
    ...pair({
      // Heavy gray brows.
      name: "brow-right",
      at: [5.3, 1.3, 11.6],
      turn: [0, 0, -1.3],
      shape: { kind: "capsule", radius: 1.55, length: 7.2 },
      color: BROW,
      outline: false,
      parts: [-2.6, 0, 2.6].map((y): Part => ({
        name: `brow-hair-${String(y)}-right`,
        at: [0.9, y, 0],
        turn: [0, 0, -1.2],
        shape: { kind: "cone", radius: 0.8, length: 2.8 },
        color: BROW,
        outline: false,
      })),
    }),
    ...pair({
      name: "antenna-right",
      at: [3.6, -5.8, 2.6],
      turn: [0, 0, -2.45],
      shape: { kind: "capsule", radius: 0.85, length: 8 },
      shapeAt: [0, 4, 0],
      color: LEG,
      outline: false,
      parts: [
        {
          name: "feeler-right",
          at: [0, 8.2, 0],
          turn: [0, 0, 0.75],
          shape: { kind: "capsule", radius: 0.75, length: 8.5 },
          shapeAt: [0, 4.2, 0],
          color: LEG_DARK,
          outline: false,
        },
      ],
    }),
    {
      // Half a nutshell on his head: the helmet of the foreman.
      name: "helmet",
      at: [0, 4.4, 5.4],
      shape: { kind: "sphere", size: [9.6, 6.8, 6] },
      color: "#7a5936",
      surface: "soft",
      shine: 0.1,
      parts: [
        {
          name: "helmet-skin",
          at: [0, 0, 6.6],
          shape: { kind: "picture", picture: "drill-helmet", ...DRILL_HELMET },
          outline: false,
        },
      ],
    },
    {
      // The flat red pencil of a carpenter, behind one antenna.
      name: "pencil",
      at: [9.4, 1.6, 9.4],
      turn: [0, 0, 0.32],
      shape: { kind: "capsule", radius: 1.25, length: 11 },
      color: PENCIL,
      outline: false,
      parts: [
        {
          name: "pencil-wood",
          at: [0, -7, 0],
          turn: [0, 0, Math.PI],
          shape: { kind: "cone", radius: 1.25, length: 3 },
          color: WOOD,
          outline: false,
        },
        {
          name: "pencil-tip",
          at: [0, -8.4, 0],
          shape: { kind: "sphere", size: [0.5, 0.8, 0.5] },
          color: LEG_DARK,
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
        ...LEGS,
        TUBE,
        wing("hind", "right"),
        wing("hind", "left"),
        THORAX,
        wing("fore", "right"),
        wing("fore", "left"),
        HEAD,
      ],
    },
  ],
};

/** The wings: they beat fast. `power` 0 lets them hang, 1 is a full flight. `sweep` lays them back. */
function hum(time: number, power: number, sweep = 0): Pose {
  const beat = wave(time, 15) * power;
  return addPoses(
    bothSides("forewing-right", {
      turn: [0, -0.26 * power - 0.36 * beat, sweep + 0.1 * beat],
    }),
    bothSides("hindwing-right", { turn: [0, -0.2 * power + 0.3 * beat, sweep * 0.7] }),
  );
}

/** His face, and his jaws: 0 is shut, 1 is wide open. His lids are always heavy, and his iris is always red. */
function sternFace(input: FigureInput, mood: Mood, open = 0): Pose {
  const calm = mood.browDown > 0;
  return addPoses(
    face(
      input,
      { ...mood, lid: mood.lid - (calm ? 1.5 : 0), rage: Math.max(mood.rage, 0.7) },
      EYES,
    ),
    bothSides("jaw-right", { turn: [0, 0, -0.7 * open], move: [0.5 * open, -0.5 * open, 0] }),
  );
}

/** He breathes, and his drill turns. All motions lie on top of it. */
function alive(input: FigureInput): Pose {
  const breath = wave(input.time, 0.5);
  const turns = clamp(input.open ?? 0.15, 0, 1);
  return {
    figure: { grow: DRILLMASTER.size },
    "drill-turn": { turn: [0, input.time * (2 + 34 * turns), 0] },
    tube: {
      grow: [1 + 0.018 * breath, 1 - 0.01 * breath, 1],
      turn: [0, 0, 0.035 * wave(input.time, 0.4)],
    },
  };
}

/** His arms on his hips: the front legs are bent, the hind legs hang. */
function idle(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    sternFace(input, restMood(input)),
    hum(input.time, 1),
    {
      body: {
        move: [0, 0.7 * wave(input.time, 0.8), 0],
        turn: [0, 0.06 * wave(input.time, 0.42), 0],
      },
      head: { turn: [0, 0, 0.05 * wave(input.time, 0.6)] },
    },
    bothSides(
      "leg-hind-right",
      { turn: [0, 0, 0.1 * wave(input.time, 0.6)] },
      { turn: [0, 0, 0.1 * wave(input.time, 0.6, 0.4)] },
    ),
  );
}

/** His tail points down into the wood: from above, his tube is short, and the drill is gone. `deep` hides the tube too. */
function planted(deep: number): Pose {
  return {
    tube: { grow: [1.04 - 0.5 * deep, 0.42 - 0.34 * deep, 1], move: [0, -2 - 3 * deep, 0] },
    drill: { grow: 0.001 },
  };
}

/** His legs brace against the wood around the hole. */
function braced(power: number): Pose {
  return addPoses(
    bothSides("leg-front-right", { turn: [0, 0, 0.35 * power] }),
    bothSides("leg-middle-right", { turn: [0, 0, 0.12 * power] }),
    bothSides("leg-hind-right", { turn: [0, 0, -0.7 * power] }),
  );
}

/** A shake of the whole body by a heavy machine. */
function rattle(time: number, power: number): Pose {
  return {
    body: {
      move: [power * 0.7 * wave(time, 21), power * 0.6 * wave(time, 27, 0.3), 0],
      turn: [0, 0, 0.03 * power * wave(time, 19)],
    },
  };
}

/** He sets his tail on the wood, then he turns himself in: faster and faster. */
function bore(input: FigureInput): Pose {
  const { setSeconds } = DRILLMASTER.bore;
  const t = input.motionTime;
  const down = ease(t / 0.18);
  const into = ease((t - setSeconds * 0.4) / (setSeconds * 0.6));
  const tail = planted(0.7 * into);
  return addPoses(
    alive(input),
    sternFace(input, FURIOUS, 0.3),
    hum(input.time, 1 - 0.7 * into, 0.5 * down + 0.5 * into),
    down < 1 ? { tube: { grow: [1, 1 - 0.58 * down, 1] }, drill: { grow: 1 - 0.99 * down } } : tail,
    braced(1 - into),
    rattle(input.time, down),
    { body: { turn: [0, 0, 9 * into * into] } },
  );
}

/** He bursts out: he stretches, all legs and wings spread. */
function burst(input: FigureInput): Pose {
  const t = input.motionTime;
  const wide = keys(
    [
      [0, 0.4],
      [0.12, 1],
      [0.5, 0],
    ],
    t,
  );
  return addPoses(
    alive(input),
    sternFace(input, FURIOUS, wide),
    hum(input.time, 1.2, -0.3 * wide),
    {
      body: { grow: 1 + 0.12 * wide, turn: [0, 0, 5 * (1 - ease(t / 0.34))] },
      tube: { grow: [1, 0.6 + 0.4 * ease(t / 0.3), 1] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.5 * wide] }),
    bothSides("leg-middle-right", { turn: [0, 0, 0.4 * wide] }),
    bothSides("leg-hind-right", { turn: [0, 0, -0.5 * wide] }),
  );
}

/** His drill sticks: he pulls again and again, his wings whirr without a use, his eyes are wide. */
function stuck(input: FigureInput): Pose {
  const t = input.motionTime;
  // Three pulls, each one with a pause.
  const pull = Math.max(wave(t, 1.15), 0);
  const deep = clamp(input.ripe ?? 0, 0, 1);
  const squash = keys(
    [
      [0, 1],
      [0.2, -0.3],
      [0.36, 0],
    ],
    t,
  );
  return addPoses(
    alive({ ...input, open: 0 }),
    sternFace(input, mixMood(DAZED, SURPRISED, pull), 0.3 + 0.6 * pull),
    hum(input.time, 0.5 + 1.1 * pull, 0.2 - 0.34 * pull),
    planted(deep),
    braced(1),
    rattle(input.time, 1.2 * pull),
    {
      body: { grow: [1 + 0.14 * squash, 1 - 0.1 * squash, 1] },
      thorax: { move: [0, -1.8 * pull, 0] },
      head: { move: [0, -3.2 * pull, 0], turn: [0, 0, 0.2 * wave(t, 1.9)] },
      helmet: { turn: [0, 0, 0.22 * wave(t, 1.15, 0.2)], move: [1.2 * pull, 0.6 * pull, 0] },
    },
  );
}

/** He saws: his tail is in front, the drill screams over the field. (The view turns him around: his aim is up.) */
function saw(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    sternFace(input, FURIOUS, 0.4),
    hum(input.time, 1.1, 0.12),
    rattle(input.time, 0.9),
    {
      tube: { turn: [0, 0, 0.12 * wave(input.motionTime, 1.6)] },
      head: { turn: [0, 0, -0.12 * wave(input.motionTime, 1.6)] },
    },
    bothSides("leg-hind-right", { turn: [0, 0, 0.4] }),
  );
}

/** He drills a core out of the wood: his tail is in the hole, and each core gives him a jerk. */
function load(input: FigureInput): Pose {
  const { loadSeconds, eachSeconds } = DRILLMASTER.cores;
  const t = input.motionTime;
  const jerk = t < loadSeconds ? 0 : 1 - ease((((t - loadSeconds) / eachSeconds) % 1) / 0.5);
  return addPoses(
    alive(input),
    sternFace(input, FURIOUS, 0.2 + 0.7 * jerk),
    hum(input.time, 0.8, 0.3 - 0.4 * jerk),
    planted(0),
    braced(1),
    rattle(input.time, 0.8),
    { body: { move: [0, 3 * jerk, 0], grow: 1 + 0.06 * jerk } },
  );
}

/** Three knocks with his helmet on the wood, and he listens after each one. */
function knock(input: FigureInput): Pose {
  const each = DRILLMASTER.wake.seconds / 3;
  const part = (input.motionTime % each) / each;
  const hit = keys(
    [
      [0, 1],
      [0.3, 0],
      [0.65, -0.6],
      [1, 1],
    ],
    part,
  );
  return addPoses(
    alive(input),
    sternFace(input, mixMood(PROUD, ANGRY, 0.7)),
    hum(input.time, 0.8),
    {
      head: { move: [0, -4.6 * hit, 0], turn: [0, 0, 0.14 * (1 - part)] },
      thorax: { move: [0, -1.4 * hit, 0] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.3 * hit] }),
  );
}

/** He pries the pile apart: his tail is under the top log, his whole body heaves. Then he hangs over the trunks. */
function pry(input: FigureInput): Pose {
  const { breakSeconds } = DRILLMASTER.trunks;
  const t = input.motionTime;
  if (t > breakSeconds + 0.3) return addPoses(idle(input), sternFace(input, FURIOUS, 0.5));
  const heave = ease(t / breakSeconds) * (0.6 + 0.4 * Math.abs(wave(t, 1.6)));
  const free = ease((t - breakSeconds) / 0.25);
  return addPoses(
    alive(input),
    sternFace(input, FURIOUS, 0.8 * heave),
    hum(input.time, 1.2, -0.25 * heave),
    rattle(input.time, 1.4 * heave * (1 - free)),
    braced(heave * (1 - free)),
    {
      body: { grow: 1 + 0.08 * heave, turn: [0, 0, 0.16 * heave * wave(t, 1.6)] },
      tube: { turn: [0, 0, 0.3 * heave * wave(t, 1.6)] },
    },
  );
}

/** The dive: he pulls in his legs and stands on his drill in the air. */
function dive(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    sternFace(input, FURIOUS, 0.7),
    hum(input.time, 1.2, 0.5),
    planted(0),
    { body: { turn: [0, 0, 6 * input.motionTime] } },
    bothSides("leg-front-right", { turn: [0, 0, -0.5] }),
    bothSides("leg-hind-right", { turn: [0, 0, 0.5] }),
  );
}

/** His entrance: he pushes himself out of the round lid, shakes off the dust like a dog, and looks up: Seven. */
function climb(input: FigureInput): Pose {
  const { shakeSeconds } = DRILLMASTER.entrance;
  const t = input.motionTime / shakeSeconds;
  const out = ease(t / 0.32);
  const shake = keys(
    [
      [0.34, 0],
      [0.42, 1],
      [0.58, 1],
      [0.68, 0],
    ],
    t,
  );
  const sees = ease((t - 0.72) / 0.1);
  const stare = ease((t - 0.88) / 0.1);
  return addPoses(
    alive({ ...input, open: 0.1 }),
    sternFace(
      input,
      sees < 1 ? mixMood(DAZED, SURPRISED, sees) : mixMood(SURPRISED, PROUD, stare),
      0.3 * sees * (1 - stare),
    ),
    hum(input.time, 0.1 + 0.9 * sees + 0.6 * shake, 0.6 * (1 - out)),
    out < 1
      ? { tube: { grow: [1, 0.2 + 0.8 * out, 1] }, drill: { grow: Math.max(out, 0.001) } }
      : {},
    braced(1 - sees),
    {
      body: {
        grow: 0.62 + 0.38 * out,
        turn: [0, 0.5 * shake * wave(input.time, 6), 0.16 * shake * wave(input.time, 6, 0.2)],
      },
      head: { turn: [0, 0, 0.3 * shake * wave(input.time, 6, 0.4)], move: [0, -1.5 * sees, 0] },
      helmet: { turn: [0, 0, 0.3 * shake * wave(input.time, 6)] },
    },
  );
}

/** His cry: he rises, his jaws open wide, his drill screams with him. */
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
  return addPoses(
    alive({ ...input, open: up }),
    sternFace(input, mixMood(restMood(input), FURIOUS, up), up),
    hum(input.time, 1.2, -0.3 * up),
    rattle(input.time, up),
    {
      body: { grow: 1 + 0.12 * up },
      head: { move: [0, -2 * up, 0] },
      tube: { turn: [0, 0, 0.14 * up * wave(input.time, 2.4)] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.55 * up] }),
    bothSides("leg-middle-right", { turn: [0, 0, 0.4 * up] }),
    bothSides("antenna-right", { turn: [0, 0, 0.35 * up] }),
  );
}

function poseOf(input: FigureInput): Pose {
  switch (input.motion) {
    case "climb":
      return climb(input);
    case "roar":
      return scream(input, DRILLMASTER.roarSeconds);
    case "rage":
      return scream(input, DRILLMASTER.rageSeconds);
    case "bore":
      return bore(input);
    case "burst":
      return burst(input);
    case "stuck":
      return stuck(input);
    case "saw":
      return saw(input);
    case "load":
      return load(input);
    case "knock":
      return knock(input);
    case "pry":
      return pry(input);
    case "dive":
      return dive(input);
    default:
      return idle(input);
  }
}

function pose(input: FigureInput): FigurePose {
  if (input.motion === "death") {
    // His own drill runs away with him: he turns around it faster and faster until the blast.
    const t = input.motionTime;
    const death = bossDeath(
      input,
      addPoses(
        alive({ ...input, open: 1 }),
        sternFace(input, SURPRISED, 1),
        hum(input.time, 0.7, -0.2),
        rattle(input.time, 1),
      ),
    );
    return {
      ...death,
      parts: addPoses(death.parts, {
        body: { turn: [0, 0, -3.6 * t * t] },
        helmet: { move: [0, 9 * ease(t / 0.8), 4 * ease(t / 0.8)], turn: [0, 0, 5 * t] },
      }),
    };
  }
  return { parts: poseOf(input), flash: bossFlash(0, input) };
}

export const drillmaster: Figure = {
  name: "drillmaster",
  label: "Bohrmeister",
  spec: { root, shine: 0.25 },
  motions: [
    { name: "idle", label: "Schweben", seconds: null },
    { name: "climb", label: "Ankunft", seconds: DRILLMASTER.entrance.shakeSeconds },
    { name: "roar", label: "Schrei", seconds: DRILLMASTER.roarSeconds },
    { name: "rage", label: "Wutschrei", seconds: DRILLMASTER.rageSeconds },
    { name: "bore", label: "Einbohren", seconds: DRILLMASTER.bore.setSeconds },
    { name: "burst", label: "Ausbruch", seconds: DRILLMASTER.bore.outSeconds },
    { name: "stuck", label: "Klemmt", seconds: null },
    { name: "saw", label: "Sägen", seconds: null },
    { name: "load", label: "Bohrkerne", seconds: null },
    { name: "knock", label: "Klopfen", seconds: DRILLMASTER.wake.seconds },
    { name: "pry", label: "Stapel aufbrechen", seconds: null },
    { name: "dive", label: "Sturz", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
