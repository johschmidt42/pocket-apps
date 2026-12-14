import { ROACH_KING } from "../content/roachking.ts";
import { bossDeath, BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
import {
  ANGRY,
  bossFlash,
  DAZED,
  FURIOUS,
  mixMood,
  restMood,
  SURPRISED,
  type Mood,
} from "./boss-face.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type PartPose, type Pose } from "./pose.ts";
import {
  AMBER,
  BROWN,
  CHESTNUT,
  CLOAK_PICTURE,
  crown,
  DARK,
  KING_SIZE,
  kingFace,
  kingHead,
  LIT,
  moustache,
  PALE,
} from "./roachking-parts.ts";

// The Cockroach King ("Der Schabenkönig"), the second mini boss of chapter 5: a fat cockroach seen from above, with six legs
// full of spines, a shield like a mask, a torn bag of chips as his cloak and a crown cork as his crown. His front is at
// -y: at rest he looks down the screen, to Seven. In phase 2 his head is off (`follower` in the input): then the crown sits
// on his neck. In phase 3 (`wear` 1) his cloak is gone, and his head is on the wrong way round: the view turns the figure,
// and his face looks over his back. See `ROACH_KING`.

const LEG = "#7a3c1f";
const SPINE = "#4a2212";
const WING = "#d8a877";
const STAR = "#cfefff";

/** A leg of three parts with spines. The angles are for the right side. */
function leg(name: string, at: [number, number, number], upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 3.1, length: 11 },
    shapeAt: [0, 6, 0],
    color: LEG,
    shine: 0.5,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 13, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 2.1, length: 13 },
        shapeAt: [0, 7, 0],
        color: LEG,
        shine: 0.5,
        parts: [
          ...[3, 7, 11].flatMap((y, index): Part[] =>
            [-1, 1].map((side): Part => ({
              name: `spine-${name}-${String(index)}-${side > 0 ? "out" : "in"}-right`,
              at: [side * 1.5, y, 0],
              turn: [0, 0, -0.95 * side],
              shape: { kind: "cone", radius: 0.8, length: 5 },
              shapeAt: [0, 2.6, 0],
              color: SPINE,
              outline: false,
            })),
          ),
          {
            name: `foot-${name}-right`,
            at: [0, 14.5, 0],
            turn: [0, 0, lower * 0.4],
            shape: { kind: "capsule", radius: 1.3, length: 6 },
            shapeAt: [0, 3.2, 0],
            color: SPINE,
          },
        ],
      },
    ],
  };
}

/** The bands of his fat back part. */
const BANDS = [4, 11, 18, 24.5, 30];

const ABDOMEN: Part = {
  name: "abdomen",
  at: [0, 2, 0],
  shape: { kind: "sphere", size: [23, 25, 11] },
  shapeAt: [0, 15, 0],
  color: DARK,
  surface: "soft",
  shine: 0.8,
  parts: [
    {
      // His pale belly: it shows when he lies on his back.
      name: "belly",
      at: [0, 15, -5],
      shape: { kind: "sphere", size: [19, 21.5, 8.4] },
      color: PALE,
      surface: "soft",
      outline: false,
      parts: BANDS.slice(0, 4).map((y, index): Part => ({
        name: `fold-${String(index)}`,
        at: [0, y - 14, -7.6 + Math.abs(y - 14) * 0.16],
        turn: [0, 0, Math.PI / 2],
        shape: { kind: "capsule", radius: 0.7, length: 20 - Math.abs(y - 14) * 0.9 },
        color: "#b98a5c",
        outline: false,
      })),
    },
    ...BANDS.map((y, index): Part => {
      const part = (y - 15) / 25;
      const round = Math.sqrt(Math.max(1 - part * part, 0.05));
      return {
        name: `band-${String(index)}`,
        at: [0, y, 0.4],
        shape: { kind: "sphere", size: [23 * round + 0.8, 4.6, 11 * round + 0.7] },
        color: index % 2 === 0 ? BROWN : "#6d3219",
        surface: "soft",
        shine: 0.9,
      };
    }),
    ...pair({
      // The two bristles at his tail.
      name: "tail-right",
      at: [7, 36, 0],
      turn: [0, 0, -0.5],
      shape: { kind: "cone", radius: 2, length: 13 },
      shapeAt: [0, 5.5, 0],
      color: LEG,
    }),
  ],
};

/** A wing: the hard brown cover, and the thin clear wing under it. They open in phase 3. */
const WINGS: Part[] = [
  ...pair({
    name: "hindwing-right",
    at: [6, 0, 11],
    turn: [0, 0, 0.1],
    shape: { kind: "sphere", size: [13, 25, 0.7] },
    shapeAt: [4, 20, 0],
    color: WING,
    surface: "wing",
    parts: [0, 1, 2].map((index): Part => ({
      name: `vein-${String(index)}-right`,
      at: [1 + index * 3, 4, 0.8],
      turn: [0, 0, -0.1 - index * 0.14],
      shape: { kind: "capsule", radius: 0.5, length: 28 - index * 4 },
      shapeAt: [0, 15 - index * 2, 0],
      color: "#8a5c38",
      outline: false,
    })),
  }),
  ...pair({
    name: "cover-right",
    at: [5, -1, 12.5],
    turn: [0, 0, 0.06],
    shape: { kind: "sphere", size: [12, 20, 3.6] },
    shapeAt: [4.2, 17, 0],
    color: BROWN,
    surface: "soft",
    shine: 1,
    parts: [
      {
        name: "cover-lit-right",
        at: [5, 15, 2.6],
        shape: { kind: "sphere", size: [7, 14, 1.8] },
        color: CHESTNUT,
        outline: false,
      },
    ],
  }),
];

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...pair(leg("rear", [12, 9, -3], -0.72, 0.42)),
        ...pair(leg("mid", [15, 0, -3], -1.5, -0.3)),
        ...pair(leg("front", [12, -9, -2], -2.4, -0.4)),
        ABDOMEN,
        ...WINGS,
        {
          // His cloak lies over his back and his wings.
          name: "cloak",
          at: [0, -10, 17],
          shape: { kind: "picture", picture: "roach-cloak", ...CLOAK_PICTURE },
          shapeAt: [0, 28, 0],
          outline: false,
        },
        {
          // Where his head was: a small pale neck.
          name: "stump",
          at: [0, -18, 5],
          shape: { kind: "sphere", size: [6.4, 4.6, 4.6] },
          color: PALE,
          parts: [
            {
              name: "stump-hole",
              at: [0, -2, 3.4],
              shape: { kind: "sphere", size: [3, 1.6, 1.2] },
              color: "#a0483c",
              outline: false,
            },
          ],
        },
        {
          name: "shield",
          at: [0, -9, 7],
          shape: { kind: "sphere", size: [19, 10.5, 7] },
          color: AMBER,
          surface: "soft",
          shine: 0.9,
          parts: [
            ...pair({
              name: "mark-right",
              at: [7, -0.6, 5.4],
              turn: [0, 0, -0.4],
              shape: { kind: "sphere", size: [3.8, 5.4, 1.6] },
              color: DARK,
              outline: false,
            }),
            {
              name: "shield-lit",
              at: [0, 4.6, 5.4],
              shape: { kind: "sphere", size: [8, 1.6, 1.3] },
              color: LIT,
              outline: false,
            },
          ],
        },
        kingHead([0, -15, 9]),
        crown("neck-crown", [0.5, -17, 20]),
        {
          // The stars around the body that ran against the boiler.
          name: "stars",
          at: [0, -14, 30],
          parts: [0, 1, 2, 3].map((index): Part => ({
            name: `star-${String(index)}`,
            at: [Math.cos((index * Math.PI) / 2) * 19, Math.sin((index * Math.PI) / 2) * 12, 0],
            parts: [0, 1].map((bar): Part => ({
              name: `star-${String(index)}-${String(bar)}`,
              turn: [0, 0, (bar * Math.PI) / 2],
              shape: { kind: "sphere", size: [1.5, 5.4, 0.6] },
              color: STAR,
              surface: "flat",
              outline: false,
              shines: true,
            })),
          })),
        },
      ],
    },
  ],
};

/** True for his body without a head (phase 2), and true without his cloak and with his head the wrong way round (phase 3). */
const isBeheaded = (input: FigureInput): boolean =>
  input.follower ?? ["paw", "run", "dizzy", "scratch"].includes(input.motion);
const isBare = (input: FigureInput): boolean =>
  (input.wear ?? (["spread", "flutter", "upended"].includes(input.motion) ? 1 : 0)) >= 1;
const isTwisted = (input: FigureInput): boolean => isBare(input) && !isBeheaded(input);

/** The parts that show only in some phases. */
function dress(input: FigureInput, stars = 0): Pose {
  const beheaded = isBeheaded(input);
  const twisted = isTwisted(input);
  return addPoses(
    {
      head: {
        grow: beheaded ? 0 : 1,
        // His face looks over his back. It sits higher than the shield then.
        ...(twisted ? { turn: [0, 0, Math.PI], move: [0, -2, 13] } : {}),
      },
      stump: { grow: beheaded ? 1 : 0 },
      "neck-crown": { grow: beheaded ? 1 : 0 },
      cloak: { grow: isBare(input) ? 0 : 1 },
      // His wings lie under his cloak.
      "hindwing-right": { grow: isBare(input) ? 1 : 0 },
      "hindwing-left": { grow: isBare(input) ? 1 : 0 },
      stars: { grow: stars, turn: [0, 0, input.time * 4] },
    },
    { figure: { grow: KING_SIZE } },
  );
}

/** His six legs walk: three and three. */
function gait(time: number, perSecond: number, size: number): Pose {
  const swing = (phase: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  return addPoses(
    bothSides("leg-front-right", swing(0), swing(0)),
    bothSides("leg-mid-right", swing(0.5), swing(0.5)),
    bothSides("leg-rear-right", swing(0), swing(0)),
    bothSides("shin-rear-right", swing(0.2), swing(0.2)),
  );
}

/** He breathes, and his fat back part swings. All motions lie on top of it. */
function alive(input: FigureInput, stars = 0): Pose {
  const { time } = input;
  const breath = wave(time, 0.55);
  return addPoses(
    dress(input, stars),
    moustache(time),
    {
      abdomen: { grow: [1 + 0.022 * breath, 1 - 0.012 * breath, 1] },
      cloak: { grow: [1 + 0.016 * breath, 1, 1], turn: [0, 0, 0.02 * wave(time, 0.8)] },
    },
    bothSides("tail-right", { turn: [0, 0, 0.12 * wave(time, 1.7)] }),
  );
}

/** Wings: 0 lie on his back, 1 are open. `beat` is their beat. */
function wings(open: number, beat = 0): Pose {
  return addPoses(
    bothSides("cover-right", { turn: [0, -0.3 * open, -1.05 * open + 0.1 * beat] }),
    bothSides("hindwing-right", {
      turn: [0, 0.5 * beat, -0.75 * open + 0.28 * beat],
      grow: [1 + 0.35 * open, 1 + 0.25 * open, 1],
    }),
  );
}

/** He struts, vain: his back part swings, his head is high, his cloak waves. */
function strut(input: FigureInput): Pose {
  const { time } = input;
  const swing = wave(time, 1.5);
  return addPoses(alive(input), gait(time, 1.5, 0.22), kingFace(input, restMood(input)), {
    body: { turn: [0, 0, 0.05 * swing], move: [0.8 * swing, 0.8 * Math.abs(swing), 0] },
    abdomen: { turn: [0, 0, 0.06 * swing] },
    head: { turn: [0, 0, -0.08 * swing] },
    cloak: { turn: [0, 0, 0.07 * wave(time, 1.5, -0.12)] },
    crown: { turn: [0, 0, 0.05 * wave(time, 1.5, 0.3)] },
  });
}

/** He sleeps under his cloak: only his crown looks out, and the bag goes up and down. */
function sleep(input: FigureInput): Pose {
  const breath = wave(input.time, 0.42);
  return addPoses(
    alive(input),
    kingFace(input, DAZED),
    {
      cloak: { grow: [1.1 + 0.05 * breath, 1.06 + 0.04 * breath, 1], move: [0, -15, 22] },
      head: { move: [0, 13, 0] },
      crown: { move: [0, -8, 30], turn: [0, 0, -0.35] },
    },
    bothSides("eye-right", { grow: [1, 0.1, 1] }),
    ...["front", "mid", "rear"].map((name) =>
      bothSides(`leg-${name}-right`, { turn: [0, 0, name === "rear" ? -0.3 : 0.3], grow: 0.72 }),
    ),
  );
}

/** He wakes up with a jerk: his head comes out, his eyes go wide, then his face turns furious. */
function wake(input: FigureInput): Pose {
  const t = input.motionTime;
  const up = ease(t / 0.22);
  const anger = ease((t - ROACH_KING.entrance.noticeSeconds * 0.5) / 0.3);
  return addPoses(
    alive(input),
    kingFace(input, mixMood(SURPRISED, FURIOUS, anger), 0.35 * (1 - anger) * up),
    moustache(input.time, 0.8 * up * (1 - anger)),
    {
      cloak: {
        grow: [1.1 - 0.1 * up, 1.06 - 0.06 * up, 1],
        move: [0, -15 * (1 - up), 22 * (1 - up)],
      },
      head: { move: [0, 13 * (1 - up), 0], grow: 1 + 0.1 * Math.sin(up * Math.PI) },
      crown: {
        move: [0, -8 * (1 - up) + 6 * up * (1 - anger), 30 * (1 - up)],
        turn: [0, 0, -0.35 * (1 - up)],
      },
    },
  );
}

/** He rears up and screams: his mouth is wide open, his front legs fly up, his cloak shakes. */
function scream(input: FigureInput, up: number): Pose {
  const shake = wave(input.time, 17) * up;
  const beheaded = isBeheaded(input);
  return addPoses(
    alive(input),
    kingFace(input, mixMood(restMood(input), FURIOUS, up), up),
    moustache(input.time, up, 9),
    isTwisted(input) ? wings(0.7 * up, 0.5 * wave(input.time, 15) * up) : {},
    {
      body: { grow: 1 + 0.08 * up, move: [shake, 3 * up, 0] },
      head: beheaded ? {} : { grow: 1 + 0.14 * up, turn: [0, 0, 0.05 * shake] },
      crown: { move: [0, 2 * Math.abs(shake), 0], turn: [0, 0, 0.16 * shake] },
      cloak: { grow: [1 + 0.1 * up, 1, 1], turn: [0, 0, 0.05 * shake] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.75 * up + 0.1 * shake] }),
    bothSides("shin-front-right", { turn: [0, 0, 0.6 * up] }),
  );
}

const pulse = (t: number, seconds: number): number =>
  keys(
    [
      [0, 0],
      [0.22, 1],
      [seconds - 0.3, 1],
      [seconds, 0],
    ],
    t,
  );

/** His cry of rage: his head shakes harder and harder until it is off (or it lands on his neck with a jerk). */
function rage(input: FigureInput): Pose {
  const t = input.motionTime;
  const { rageSeconds, plopPart } = ROACH_KING;
  const plop = rageSeconds * plopPart;
  if (t < plop) {
    const more = ease(t / plop);
    return addPoses(scream(input, pulse(t, plop + 0.3)), {
      head: { turn: [0, 0, 0.35 * more * wave(t, 8)], move: [0, -3 * more, 4 * more] },
      "neck-crown": { turn: [0, 0, 0.3 * more * wave(t, 8)] },
    });
  }
  const after = t - plop;
  const jerk = Math.exp(-after * 5) * wave(after, 5);
  return addPoses(scream(input, pulse(after, rageSeconds - plop)), gait(input.time, 5, 0.3), {
    "neck-crown": { move: [0, 12 * Math.exp(-after * 4), 0], turn: [0, 0, 0.5 * jerk] },
    body: { grow: [1 + 0.16 * jerk, 1 - 0.16 * jerk, 1] },
  });
}

/** He lifts one antenna: he leans to its side, his head goes back. `tilt` in the input is the side: 1 or -1. */
function windUp(input: FigureInput, whips: boolean): Pose {
  const side = input.tilt ?? 1;
  const t = input.motionTime;
  const lean = whips
    ? keys(
        [
          [0, 1],
          [0.2, -1],
          [0.48, -0.7],
        ],
        t,
      )
    : ease(t / 0.35);
  const shake = whips ? 0 : wave(t, 15) * ease(t / 0.5);
  return addPoses(
    alive(input),
    kingFace(input, mixMood(ANGRY, FURIOUS, 0.6), whips ? 0.7 : 0.25),
    moustache(input.time, whips ? 1 : 0.4, 6),
    {
      body: { turn: [0, 0, 0.16 * lean * side], move: [0.6 * shake, 0, 0] },
      head: { turn: [0, 0, 0.3 * lean * side], move: [0.7 * shake, 1.5 * lean, 0] },
      cloak: { turn: [0, 0, -0.1 * lean * side] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.3] }),
  );
}

/** His antennas are in a knot: he pulls at them with his front legs, and his eyes look at his nose. */
function tangled(input: FigureInput): Pose {
  const t = input.motionTime;
  const pull = wave(t, 2.6);
  const out: Mood = mixMood(SURPRISED, DAZED, 0.35);
  return addPoses(
    alive(input, ease(t / 0.2) * 0.8),
    kingFace(input, out, 0.45),
    moustache(input.time, 0.6, 7),
    bothSides("pupil-right", { move: [-2.6, -2.2, 0] }),
    {
      head: { turn: [0, 0, 0.16 * pull], move: [0, -1.5 * Math.abs(pull), 0] },
      body: { turn: [0, 0, 0.06 * wave(t, 1.3)] },
      crown: { turn: [0, 0, 0.4 + 0.1 * pull], move: [2, -1, 0] },
    },
    bothSides(
      "leg-front-right",
      { turn: [0, 0, -0.35 + 0.16 * pull], move: [-3, -3, 14] },
      { turn: [0, 0, -0.35 - 0.16 * pull], move: [-3, -3, 14] },
    ),
    bothSides("shin-front-right", { turn: [0, 0, 1.5] }),
  );
}

/** He looks for something under his cloak with one leg. Then he throws it with a swing of his whole body. */
function rummage(input: FigureInput): Pose {
  const t = input.motionTime;
  const dig = wave(t, 5);
  return addPoses(alive(input), kingFace(input, restMood(input)), {
    body: { turn: [0, 0, -0.1] },
    head: { turn: [0, 0, -0.4 + 0.08 * dig] },
    cloak: { grow: [1.08 + 0.05 * dig, 1, 1], turn: [0, 0, 0.1 + 0.04 * dig] },
    "leg-front-left": { turn: [0, 0, 1.5 + 0.2 * dig], move: [6, 8, 0] },
  });
}

function throwPose(input: FigureInput): Pose {
  const t = input.motionTime % ROACH_KING.rummage.everySeconds;
  const swing = keys(
    [
      [0, 1],
      [0.12, -1],
      [0.3, 0],
    ],
    t,
  );
  return addPoses(alive(input), kingFace(input, FURIOUS, 0.6), moustache(input.time, 0.7, 6), {
    body: { turn: [0, 0, 0.16 * swing], grow: [1 - 0.04 * swing, 1 + 0.05 * swing, 1] },
    cloak: { turn: [0, 0, -0.14 * swing] },
    "leg-front-right": { turn: [0, 0, 0.9 * swing] },
    "leg-front-left": { turn: [0, 0, 0.9 * swing] },
  });
}

/** He points at Seven with a front leg and shouts: his court must come. */
function command(input: FigureInput): Pose {
  const t = input.motionTime;
  const up = keys(
    [
      [0, 0],
      [0.2, 1],
      [0.85, 1],
      [1.1, 0],
    ],
    t,
  );
  const jab = wave(t, 4) * up;
  return addPoses(
    alive(input),
    kingFace(input, FURIOUS, 0.35 + 0.4 * Math.abs(jab)),
    moustache(input.time, up, 8),
    {
      body: { move: [0, 2 * up, 0], turn: [0, 0, -0.05 * up] },
      head: { turn: [0, 0, 0.06 * jab], move: [0, -2 * up, 2 * up] },
      "leg-front-right": { turn: [0, 0, -0.55 * up + 0.12 * jab], move: [0, -3 * up, 6 * up] },
      "shin-front-right": { turn: [0, 0, 0.4 * up] },
    },
  );
}

/** He stamps on the hot pipes with all his legs, three times. */
function stamp(input: FigureInput): Pose {
  const t = input.motionTime;
  const beat = Math.abs(wave(t, 1.6)) * (t < 1 ? 1 : 0);
  return addPoses(
    alive(input),
    kingFace(input, FURIOUS, 0.5 * beat),
    {
      figure: { grow: 1 + 0.11 * beat },
      body: { grow: [1 - 0.05 * beat, 1 + 0.04 * beat, 1] },
      crown: { move: [0, 4 * beat, 0] },
      cloak: { grow: [1 + 0.07 * beat, 1, 1] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.45 * beat] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.2 * beat] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.3 * beat] }),
  );
}

/** The light: he makes himself small and flat, and covers his eyes with his front legs. He trembles. */
function cower(input: FigureInput): Pose {
  const t = input.motionTime;
  const down = ease(t / 0.18);
  const shake = wave(t, 13) * down;
  return addPoses(
    alive(input),
    kingFace(input, DAZED, 0.3 * Math.abs(wave(t, 1.7))),
    moustache(input.time, -0.5 * down, 8),
    {
      body: { grow: [1 + 0.05 * down, 1 - 0.13 * down, 1], move: [0.9 * shake, 4 * down, 0] },
      head: { move: [0, 6 * down, 0], turn: [0, 0, 0.05 * shake] },
      crown: { turn: [0, 0, 0.3 * down], move: [1.5, -1, 0] },
      cloak: { move: [0, -9 * down, 0], grow: [1.08, 1, 1] },
    },
    bothSides("eye-right", { grow: [1, 1 - 0.8 * down, 1] }),
    bothSides("leg-front-right", { turn: [0, 0, -0.5 * down], move: [-3 * down, 2 * down, 24] }),
    bothSides("shin-front-right", { turn: [0, 0, 2.05 * down] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.4 * down], grow: 1 - 0.15 * down }),
  );
}

/** The body without a head waits for an order: it scrapes with its front legs, as a bull. */
function paw(input: FigureInput): Pose {
  const t = input.motionTime;
  const part = ease(t / ROACH_KING.order.seconds);
  const scrape = (phase: number): PartPose => ({
    turn: [0, 0, 0.5 * Math.max(wave(t, 3.2, phase), 0) * (0.5 + part)],
  });
  return addPoses(
    alive(input),
    gait(input.time, 2, 0.06),
    bothSides("leg-front-right", scrape(0), scrape(0.5)),
    {
      body: {
        grow: [1 + 0.06 * part, 1 - 0.1 * part, 1],
        move: [wave(t, 16) * part, 4 * part, 0],
      },
      "neck-crown": { turn: [0, 0, 0.14 * wave(t, 3.2)] },
    },
  );
}

/** It runs: long and narrow, its legs are a blur, its cloak flies behind it, and its crown hops. */
function run(input: FigureInput): Pose {
  const { time } = input;
  return addPoses(alive(input), gait(time, 7, 0.55), {
    body: { grow: [0.93, 1.09, 1], turn: [0, 0, 0.07 * wave(time, 3.5)] },
    cloak: { grow: [0.86 + 0.06 * wave(time, 9), 1.16, 1], turn: [0, 0, 0.09 * wave(time, 4.4)] },
    "neck-crown": {
      move: [0, 2.5 * Math.abs(wave(time, 5)), 0],
      turn: [0, 0, 0.2 * wave(time, 5)],
    },
  });
}

/** It ran against the boiler: it sways in a circle, stars turn around its neck. */
function dizzy(input: FigureInput): Pose {
  const t = input.motionTime;
  const bang = Math.exp(-t * 5);
  const round = wave(t, 0.8);
  const across = wave(t, 0.8, 0.25);
  return addPoses(
    alive(input, ease(t / 0.25)),
    {
      body: {
        grow: [1 + 0.3 * bang, 1 - 0.28 * bang, 1],
        move: [4 * round, 3 * across, 0],
        turn: [0, 0, 0.26 * round],
      },
      "neck-crown": { turn: [0, 0, 0.5 * across], move: [3 * round, 0, 0] },
    },
    bothSides("leg-front-right", { turn: [0, 0, 0.5 + 0.2 * across] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.3 + 0.15 * round] }),
    bothSides("leg-mid-right", { turn: [0, 0, 0.2 * across] }),
  );
}

/** The head curses, and the body scratches itself with a rear leg, as a dog. */
function scratch(input: FigureInput): Pose {
  const rub = wave(input.time, 7);
  return addPoses(alive(input), {
    body: { turn: [0, 0, 0.12] },
    abdomen: { turn: [0, 0, 0.08 * rub] },
    "leg-rear-right": { turn: [0, 0, 1.1 + 0.2 * rub], move: [0, -6, 8] },
    "shin-rear-right": { turn: [0, 0, 0.9] },
  });
}

/** He spreads his wings: they rattle, faster and faster. */
function spread(input: FigureInput): Pose {
  const part = ease(input.motionTime / (ROACH_KING.flutter.spreadSeconds * 0.5));
  return addPoses(
    alive(input),
    kingFace(input, mixMood(SURPRISED, FURIOUS, 0.6), 0.4),
    wings(part, wave(input.time, 16) * part),
    {
      figure: { grow: 1 + 0.06 * part },
      body: { move: [wave(input.time, 18) * part, 0, 0] },
    },
  );
}

/** He flies, and he does not know how: his legs row, his body rolls from side to side. */
function flutter(input: FigureInput): Pose {
  const { time } = input;
  return addPoses(
    alive(input),
    kingFace(input, SURPRISED, 0.8),
    moustache(time, 1, 9),
    wings(1.1, wave(time, 15)),
    gait(time, 4, 0.5),
    {
      figure: { grow: 1.14 + 0.06 * wave(time, 1.6) },
      body: { turn: [0.15 * wave(time, 2.1), 0.3 * wave(time, 1.6), 0.2 * wave(time, 2.7)] },
    },
  );
}

/** He lies on his back: his pale belly shows, and his six legs kick. */
function upended(input: FigureInput): Pose {
  const t = input.motionTime;
  const bang = Math.exp(-t * 4);
  const kick = (phase: number): PartPose => ({ turn: [0, 0, 0.5 * wave(t, 2.6, phase)] });
  return addPoses(
    alive(input, ease(t / 0.3) * 0.9),
    kingFace(input, mixMood(SURPRISED, DAZED, ease(t - 0.4)), 0.6),
    moustache(input.time, 0.4, 5),
    wings(0.75, 0.15 * wave(t, 5)),
    {
      // His back is under him: his whole body is turned over, his head is not (he looks at Seven).
      abdomen: { turn: [0, Math.PI, 0] },
      shield: { turn: [0, Math.PI, 0] },
      body: {
        grow: [1 + 0.22 * bang, 1 - 0.12 * bang, 1],
        turn: [0, 0, 0.16 * wave(t, 0.9)],
      },
      stars: { move: [0, 0, 10] },
    },
    bothSides("cover-right", { move: [0, 0, -22] }),
    bothSides("hindwing-right", { move: [0, 0, -22] }),
    bothSides("leg-front-right", addMove(kick(0)), addMove(kick(0.5))),
    bothSides("leg-mid-right", addMove(kick(0.3)), addMove(kick(0.8))),
    bothSides("leg-rear-right", addMove(kick(0.6)), addMove(kick(0.1))),
  );
}

/** On his back, his legs are over his belly and nearer to his middle. */
const addMove = (pose: PartPose): PartPose => ({ ...pose, move: [-5, 0, 16] });

function poseOf(input: FigureInput): Pose {
  switch (input.motion) {
    case "sleep":
      return sleep(input);
    case "wake":
      return wake(input);
    case "roar":
      return scream(input, pulse(input.motionTime, ROACH_KING.roarSeconds));
    case "rage":
      return rage(input);
    case "lift":
      return windUp(input, false);
    case "whip":
      return windUp(input, true);
    case "tangled":
      return tangled(input);
    case "rummage":
      return rummage(input);
    case "throw":
      return throwPose(input);
    case "command":
      return command(input);
    case "stamp":
      return stamp(input);
    case "cower":
      return cower(input);
    case "paw":
      return paw(input);
    case "run":
      return run(input);
    case "dizzy":
      return dizzy(input);
    case "scratch":
      return scratch(input);
    case "spread":
      return spread(input);
    case "flutter":
      return flutter(input);
    case "upended":
      return upended(input);
    default:
      return strut(input);
  }
}

function pose(input: FigureInput): FigurePose {
  if (input.motion === "death") {
    return bossDeath(input, addPoses(alive(input), kingFace(input, SURPRISED, 1)));
  }
  return { parts: poseOf(input), flash: bossFlash(0, input) };
}

export const roachKing: Figure = {
  name: "roachking",
  label: "Schabenkönig",
  spec: { root, shine: 0.7 },
  motions: [
    { name: "strut", label: "Stolzieren", seconds: null },
    { name: "sleep", label: "Schlafen", seconds: null },
    { name: "wake", label: "Aufwachen", seconds: ROACH_KING.entrance.noticeSeconds },
    { name: "roar", label: "Schrei", seconds: ROACH_KING.roarSeconds },
    { name: "rage", label: "Wutschrei", seconds: ROACH_KING.rageSeconds },
    { name: "lift", label: "Ausholen", seconds: null },
    { name: "whip", label: "Peitschen", seconds: null },
    { name: "tangled", label: "Verknotet", seconds: null },
    { name: "rummage", label: "Kramen", seconds: null },
    { name: "throw", label: "Werfen", seconds: null },
    { name: "command", label: "Befehl", seconds: null },
    { name: "stamp", label: "Stampfen", seconds: null },
    { name: "cower", label: "Ducken", seconds: null },
    { name: "paw", label: "Scharren", seconds: null },
    { name: "run", label: "Rennen", seconds: null },
    { name: "dizzy", label: "Schwindlig", seconds: null },
    { name: "scratch", label: "Kratzen", seconds: null },
    { name: "spread", label: "Flügel spreizen", seconds: null },
    { name: "flutter", label: "Flattern", seconds: null },
    { name: "upended", label: "Auf dem Rücken", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
