import { HARVESTMAN } from "../content/harvestman.ts";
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
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The body of the harvestman ("Der Weberknecht", as a Leiobunum), the second mini boss of chapter 3, seen from above: no
// spider, but one round rust-brown body with no waist, a dark saddle on its back, and a little turret with a crown of
// thorns that carries its two eyes. In front of it are two pincers and two short arms. A stink gland sits at each side: it
// swells and glows pink before it squirts. Its front is at -y: it looks at Seven. In the game, its eight long legs are
// drawn by `render/harvestman-legs-view.ts`; the figure shows legs of its own only in the gallery and on the title screen.

export const SHELL = "#b4602a";
export const SHELL_DARK = "#4f2313";
const SHELL_LIGHT = "#e59a55";
const SADDLE = "#6b2f17";
const CREAM = "#f0d6a4";
const TURRET = "#8a4420";
const THORN = "#2c120b";
const PINCER = "#d9a45c";
const PINCER_TIP = "#2a0f0a";
const THROAT = "#2a0710";
const GLAND = "#7c2340";
const STINK = "#ff2e88";
const DAZE = "#dfe8f0";
export const LEG = "#8f5228";
export const LEG_DARK = "#3d1d12";
export const LEG_CREAM = "#e8c98f";

/** The figure is this much larger than its parts. */
const SIZE = 3;
/** The size of its eyes (see `bossEye()`). */
const EYES = 0.78;

/** The place of a point on the rim of its body: at this angle from its right side, in the units of the parts. */
function onRim(angle: number, far: number, z: number): Vec3 {
  return [Math.cos(angle) * far, 2 + Math.sin(angle) * far * 1.06, z];
}

/** The angles at which its four right legs leave its body, from the front one to the back one. */
const HIP_ANGLES = [-0.62, -0.2, 0.2, 0.62] as const;
/** The roots of its right legs in field units, from the middle of its body. The view starts its legs there. */
export const HIPS = HIP_ANGLES.map((angle) => {
  const [x, y] = onRim(angle, 20, 0);
  return { x: x * SIZE, y: y * SIZE };
});

/** The thick roots of its legs: they stay at its body when a leg breaks off. */
const COXAE = HIP_ANGLES.flatMap((angle, index) =>
  pair({
    name: `coxa-${String(index)}-right`,
    at: onRim(angle, 18.6, 1),
    turn: [0, 0, angle - Math.PI / 2],
    shape: { kind: "sphere", size: [3.5, 5.2, 4] },
    color: SADDLE,
    shine: 0.3,
  }),
);

/** The points of each leg of the gallery: its knee, its ankle and its foot, from its root. */
const GALLERY_LEGS: readonly {
  knee: [number, number];
  ankle: [number, number];
  foot: [number, number];
}[] = [
  { knee: [26, -20], ankle: [30, -46], foot: [23, -58] },
  { knee: [38, -10], ankle: [62, -30], foot: [66, -44] },
  { knee: [40, 10], ankle: [68, 12], foot: [80, 6] },
  { knee: [28, 24], ankle: [44, 44], foot: [52, 50] },
];

/** A part of a gallery leg between two points. */
function stroke(
  name: string,
  from: [number, number],
  to: [number, number],
  radius: number,
  color: string,
): Part {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  return {
    name,
    at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0],
    turn: [0, 0, Math.atan2(dy, dx) - Math.PI / 2],
    shape: { kind: "capsule", radius, length: Math.hypot(dx, dy) },
    color,
    shine: 0.3,
  };
}

/** A whole leg for the gallery: the arch of the thigh, the dark knee, the thin shin and the pink foot. */
function galleryLeg(index: number): Part {
  const leg = GALLERY_LEGS[index] ?? { knee: [30, 0], ankle: [50, 0], foot: [60, 0] };
  const name = (part: string) => `leg-${String(index)}-${part}-right`;
  return {
    name: `leg-${String(index)}-right`,
    at: onRim(HIP_ANGLES[index] ?? 0, 20, -1),
    parts: [
      stroke(name("thigh"), [0, 0], leg.knee, 2.1, LEG),
      stroke(name("shin"), leg.knee, leg.ankle, 1.5, LEG_CREAM),
      stroke(name("foot"), leg.ankle, leg.foot, 1.3, STINK),
      {
        name: name("knee"),
        at: [leg.knee[0], leg.knee[1], 1],
        shape: { kind: "sphere", size: [2.9, 2.9, 2.9] },
        color: LEG_DARK,
      },
      {
        name: name("ankle"),
        at: [leg.ankle[0], leg.ankle[1], 1],
        shape: { kind: "sphere", size: [2, 2, 2] },
        color: LEG_DARK,
      },
    ],
  };
}

/** The right pincer in front of its mouth: an arm and two fingers. A positive turn of the finger opens it. */
const PINCER_RIGHT: Part = {
  name: "pincer-right",
  at: [4.2, -19, 3],
  turn: [0, 0, 0.16],
  parts: [
    {
      name: "pincer-arm-right",
      at: [0, -2.6, 0],
      shape: { kind: "sphere", size: [3, 4.6, 3.2] },
      color: PINCER,
      shine: 0.5,
    },
    {
      name: "finger-out-right",
      at: [1.2, -6, 0.4],
      turn: [0, 0, 0.1],
      shape: { kind: "cone", radius: 1.5, length: 7 },
      shapeAt: [0, -3, 0],
      shapeTurn: [0, 0, Math.PI],
      color: PINCER_TIP,
      shine: 0.5,
    },
    {
      name: "finger-in-right",
      at: [-1.1, -6, 0.4],
      turn: [0, 0, -0.1],
      shape: { kind: "cone", radius: 1.2, length: 5.6 },
      shapeAt: [0, -2.4, 0],
      shapeTurn: [0, 0, Math.PI],
      color: PINCER_TIP,
      shine: 0.5,
    },
  ],
};

/** Its right short arm (a pedipalp): it feels, and it trembles in its anger. */
const ARM_RIGHT: Part = {
  name: "arm-right",
  at: [10.5, -14.5, 1.5],
  turn: [0, 0, 0.62],
  parts: [
    {
      name: "arm-upper-right",
      at: [0, -4, 0],
      shape: { kind: "capsule", radius: 1.6, length: 6.5 },
      color: SHELL_LIGHT,
    },
    {
      name: "arm-lower-right",
      at: [0, -8.4, 0.4],
      turn: [0, 0, -1],
      parts: [
        {
          name: "arm-lower-shape-right",
          at: [0, -3.6, 0],
          shape: { kind: "capsule", radius: 1.3, length: 6 },
          color: CREAM,
        },
        {
          name: "arm-claw-right",
          at: [0, -8, 0],
          shape: { kind: "sphere", size: [1.2, 1.8, 1.2] },
          color: THORN,
        },
      ],
    },
  ],
};

/** The stink gland at its right side, between its first two legs. It swells and glows before it squirts. */
const GLAND_RIGHT: Part = {
  name: "gland-right",
  at: [20.6, 1.4, 4],
  shape: { kind: "sphere", size: [3.4, 4, 3.4] },
  color: GLAND,
  shine: 0.8,
  parts: [
    {
      name: "gland-glow-right",
      at: [0.8, 0, 1.6],
      shape: { kind: "sphere", size: [2.7, 3.2, 2.5] },
      color: STINK,
      surface: "flat",
      outline: false,
      parts: [
        {
          name: "gland-light-right",
          at: [0.7, 1, 2],
          shape: { kind: "sphere", size: [0.9, 1.1, 0.6] },
          color: "#ffe3f0",
          surface: "flat",
          outline: false,
        },
      ],
    },
  ],
};

/** The dark saddle on its back, with a light rim: wide, narrow, wide. */
const SADDLE_PARTS: Part[] = [
  { y: 4.5, wide: 9.2, long: 5.4, z: 12.6 },
  { y: 11, wide: 6.2, long: 5.4, z: 12.6 },
  { y: 17, wide: 8.4, long: 4.4, z: 9.2 },
].flatMap(({ y, wide, long, z }, index): Part[] => [
  {
    name: `saddle-rim-${String(index)}`,
    at: [0, y, z - 0.5],
    shape: { kind: "sphere", size: [wide + 1.1, long + 1.1, 3.4] },
    color: SHELL_LIGHT,
    outline: false,
  },
  {
    name: `saddle-${String(index)}`,
    at: [0, y, z],
    shape: { kind: "sphere", size: [wide, long, 3.6] },
    color: SADDLE,
    outline: false,
    shine: 0.35,
  },
]);

/** Rows of pale grains on its back. */
const GRAINS: Part[] = [
  { x: 12.6, y: 5, size: 1.1 },
  { x: 14.6, y: 10, size: 0.9 },
  { x: 11.6, y: 14.6, size: 1 },
  { x: 15.4, y: 0, size: 0.8 },
  { x: 3.6, y: 5, size: 0.8 },
  { x: 2.6, y: 11, size: 0.75 },
  { x: 3.2, y: 17, size: 0.8 },
].flatMap(({ x, y, size }, index) =>
  pair({
    name: `grain-${String(index)}-right`,
    at: [
      x,
      y,
      x > 9 ? 14.2 - (x - 9) * 0.95 - Math.abs(y - 4) * 0.3 : 15.9 - Math.abs(y - 8) * 0.36,
    ],
    shape: { kind: "sphere", size: [size, size, size * 0.7] },
    color: CREAM,
    outline: false,
    shine: 0,
  }),
);

/** The little turret on its front, with its eyes and a crown of thorns. */
const TURRET_PART: Part = {
  name: "head",
  at: [0, -9.5, 11],
  parts: [
    {
      name: "turret",
      shape: { kind: "sphere", size: [12.4, 8.6, 6.2] },
      color: TURRET,
      surface: "soft",
      shine: 0.5,
    },
    // The thorns of its crown stand up behind its eyes.
    ...[-2, -1, 0, 1, 2].map((place): Part => ({
      name: `thorn-${String(place + 2)}`,
      at: [place * 3.9, 6.6 - Math.abs(place) * 1.4, 3],
      turn: [0, 0, -place * 0.3],
      shape: { kind: "cone", radius: 1.35, length: 7.4 - Math.abs(place) * 0.9 },
      shapeAt: [0, 2.2, 0],
      color: THORN,
      shine: 0.4,
    })),
    ...pair(bossEye([6.4, -1.4, 4.4], TURRET, EYES)),
    ...pair({
      name: "brow-right",
      at: [7, 6.2, 11.6],
      turn: [0, 0, -1.62],
      shape: { kind: "capsule", radius: 1.8, length: 10.6 },
      color: THORN,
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
        {
          name: "legs",
          parts: HIP_ANGLES.flatMap((_, index) => pair(galleryLeg(index))),
        },
        ...COXAE,
        ...pair(ARM_RIGHT),
        {
          name: "mouth",
          at: [0, -18.4, 1],
          shape: { kind: "sphere", size: [6, 4.6, 3.4] },
          color: THROAT,
          surface: "flat",
        },
        ...pair(PINCER_RIGHT),
        ...pair(GLAND_RIGHT),
        {
          name: "shell",
          at: [0, 2, 0],
          parts: [
            {
              name: "shell-round",
              shape: { kind: "sphere", size: [20.4, 21.4, 14.6] },
              color: SHELL,
              surface: "soft",
              shine: 0.55,
            },
            // The rings of its back end.
            ...[0, 1, 2].map((ring): Part => ({
              name: `ring-${String(ring)}`,
              at: [0, 13.4 + ring * 2.9, 8.4 - ring * 2.5],
              shape: { kind: "sphere", size: [13.6 - ring * 2.8, 0.75, 1.4] },
              color: SHELL_DARK,
              outline: false,
            })),
            ...pair({
              name: "shell-light-right",
              at: [-14.2, 1, 9.6],
              turn: [0, 0, -0.18],
              shape: { kind: "capsule", radius: 1, length: 8 },
              color: SHELL_LIGHT,
              outline: false,
            }),
          ],
        },
        ...SADDLE_PARTS,
        ...GRAINS,
        TURRET_PART,
        {
          // Small pale lights that circle over its eyes while it sits low, dazed from its drop.
          name: "daze",
          at: [0, -8, 30],
          parts: [0, 1, 2, 3].map((index): Part => ({
            name: `daze-${String(index)}`,
            at: [Math.cos((index * Math.PI) / 2) * 19, Math.sin((index * Math.PI) / 2) * 15, 0],
            shape: { kind: "sphere", size: [2, 2, 1.2] },
            color: DAZE,
            surface: "flat",
          })),
        },
      ],
    },
  ],
};

/** The motions in which the parts show that are hidden else. */
const ONLY_IN: Record<string, readonly string[]> = {
  mouth: ["roar", "spit", "sit", "drop"],
  daze: ["sit"],
};

function atRest(motion: string): Pose {
  return Object.fromEntries(
    Object.entries(ONLY_IN).map(([name, motions]) => [
      name,
      { grow: motions.includes(motion) ? 1 : 0 },
    ]),
  );
}

const look = (input: FigureInput, mood: Mood): Pose => face(input, mood, EYES);

/** Its pincers: 1 is wide open, 0 is shut. */
function pincers(open: number): Pose {
  return addPoses(
    bothSides("finger-out-right", { turn: [0, 0, 0.7 * open] }),
    bothSides("finger-in-right", { turn: [0, 0, -0.5 * open] }),
    bothSides("pincer-right", { turn: [0, 0, 0.16 * open], move: [0.8 * open, -1.2 * open, 0] }),
  );
}

/** Its short arms: they feel around. `up` lifts them to the sides. */
function arms(input: FigureInput, fast: number, wide: number, up = 0): Pose {
  return addPoses(
    bothSides(
      "arm-right",
      { turn: [0, 0, wave(input.time, fast) * wide + up] },
      { turn: [0, 0, wave(input.time, fast, 0.4) * wide + up] },
    ),
    bothSides(
      "arm-lower-right",
      { turn: [0, 0, wave(input.time, fast, 0.2) * wide * 1.4 + up * 0.8] },
      { turn: [0, 0, wave(input.time, fast, 0.6) * wide * 1.4 + up * 0.8] },
    ),
  );
}

/** Its glands: 0 is at rest, 1 is swollen and full of light. */
function glands(input: FigureInput, full: number): Pose {
  const throb = 1 + 0.1 * full * wave(input.time, 5);
  return addPoses(
    bothSides("gland-right", { grow: (1 + 0.75 * full) * throb, move: [1.6 * full, 0, 0] }),
    bothSides("gland-glow-right", { grow: 0.25 + 0.75 * full }),
  );
}

/** It hangs between its knees and bobs up and down. In its anger, it bobs faster. */
function hang(input: FigureInput): Pose {
  const fury = input.angry === true ? 1 : 0;
  const bob = wave(input.time, 0.8 + 0.35 * fury);
  return addPoses(
    look(input, restMood(input)),
    arms(input, 0.9 + 0.8 * fury, 0.2),
    pincers(0.2 + 0.2 * wave(input.time, 0.9 + fury)),
    glands(input, 0.15 + 0.2 * fury),
    {
      body: { move: [wave(input.time, 0.4) * 0.8, bob * 1.1, 0], grow: 1 + 0.02 * bob },
      shell: { grow: [1 + 0.012 * bob, 1 - 0.012 * bob, 1] },
    },
  );
}

/** It comes down and sees Seven: its eyes go wide, then its face turns furious. */
function notice(input: FigureInput): Pose {
  const { descendSeconds } = HARVESTMAN.entrance;
  const t = input.motionTime;
  const anger = ease(Math.min(Math.max((t - descendSeconds * 0.72) / 0.35, 0), 1));
  return addPoses(
    look(input, mixMood(SURPRISED, FURIOUS, anger)),
    arms(input, 2.5, 0.2, 0.5 * (1 - anger)),
    pincers(0.3 + 0.6 * anger),
    glands(input, 0.2 * anger),
    { body: { move: [0, wave(input.time, 1.1) * 1.5, 0] } },
  );
}

/** It cries out: its pincers and its arms tear wide open, its whole body shakes between its knees. */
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
  const shake = wave(input.time, 17) * up;
  return addPoses(
    look(input, mixMood(restMood(input), FURIOUS, up)),
    arms(input, 9, 0.12 * up, 0.95 * up),
    pincers(1.3 * up + 0.1 * shake),
    glands(input, 0.8 * up),
    {
      mouth: { grow: [0.5 + 0.8 * up, 0.5 + 1.2 * up, 1], move: [0, -2.5 * up, 0] },
      body: { move: [shake * 1.4, 0, 0], grow: 1 + 0.09 * up },
      head: { grow: 1 + 0.06 * up },
    },
  );
}

/** It stamps: it stares at Seven, its body jerks with each foot. */
function stamp(input: FigureInput): Pose {
  return addPoses(
    look(input, mixMood(ANGRY, FURIOUS, 0.6)),
    arms(input, 3.2, 0.16, 0.2),
    pincers(0.5 + 0.3 * wave(input.time, 2.6)),
    glands(input, 0.2),
    { body: { move: [wave(input.time, 1.25) * 1.6, wave(input.time, 2.5) * 1.2, 0] } },
  );
}

/** A long leg sweeps: its whole body swings against it. */
function sweep(input: FigureInput): Pose {
  return addPoses(
    look(input, FURIOUS),
    arms(input, 2, 0.1, 0.4),
    pincers(0.7),
    glands(input, 0.25),
    { body: { turn: [0, 0, wave(input.time, 0.55) * 0.1], move: [0, 1, 0] } },
  );
}

/** It walks: its body sways from side to side between its legs. */
function run(input: FigureInput): Pose {
  return addPoses(
    look(input, FURIOUS),
    arms(input, 2.4, 0.22),
    pincers(0.4 + 0.3 * wave(input.time, 1.7)),
    glands(input, 0.3),
    {
      body: {
        move: [wave(input.time, 0.83) * 2, wave(input.time, 1.67) * 1.7, 0],
        turn: [0, 0, wave(input.time, 0.83) * 0.08],
      },
    },
  );
}

/** It hunts Seven from above: its arms and its pincers hang open, it trembles more and more. */
function hunt(input: FigureInput): Pose {
  const { huntSeconds, lockSeconds } = HARVESTMAN.plunge;
  const part = Math.min(input.motionTime / (huntSeconds + lockSeconds), 1);
  const quiver = wave(input.time, 21) * part;
  return addPoses(
    look(input, mixMood(ANGRY, FURIOUS, part)),
    arms(input, 4, 0.1, 0.3 + 0.5 * part),
    pincers(0.4 + 0.8 * part),
    glands(input, 0.3 + 0.4 * part),
    { body: { move: [quiver * 1.1, 0, 0], grow: 1 + 0.07 * ease(part) } },
  );
}

/** It drops: its body gets small and long, far from the camera. */
function drop(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / HARVESTMAN.plunge.dropSeconds, 1);
  return addPoses(look(input, FURIOUS), arms(input, 4, 0.05, 1), pincers(1.2), glands(input, 0.6), {
    body: { grow: [1 - 0.08 * part, 1 + 0.08 * part, 1] },
  });
}

/** It sits low on the ground: it is squashed for a moment, then it pants, dazed. Pale lights circle over it. */
function sit(input: FigureInput): Pose {
  const squash = 1 - ease(Math.min(input.motionTime / 0.32, 1));
  const heave = wave(input.time, 1.6);
  return addPoses(
    look(input, { ...mixMood(DAZED, SURPRISED, squash), pupil: 0.7 }),
    arms(input, 0.8, 0.2, -0.25),
    pincers(0.6 + 0.2 * heave),
    glands(input, 0.1),
    {
      mouth: { grow: 0.8 + 0.2 * heave },
      head: {
        turn: [0, 0, wave(input.time, 0.8) * 0.16],
        move: [wave(input.time, 0.8) * 1.8, wave(input.time, 0.8, 0.25) * 1.1, 0],
      },
      body: {
        grow: [1 + 0.2 * squash + 0.025 * heave, 1 - 0.14 * squash + 0.025 * heave, 1],
      },
      daze: { turn: [0, 0, input.time * 4] },
    },
  );
}

/** Its glands swell: it crouches and rocks faster and faster. */
function swell(input: FigureInput): Pose {
  const part = Math.min(input.motionTime / HARVESTMAN.stink.warnSeconds, 1);
  return addPoses(
    look(input, mixMood(ANGRY, FURIOUS, part)),
    arms(input, 3, 0.12, -0.2 * part),
    pincers(0.3),
    glands(input, part),
    {
      shell: { grow: [1 + 0.07 * part, 1 - 0.04 * part, 1] },
      body: { move: [wave(input.time, 4 + 5 * part) * 1.2 * part, 0, 0] },
    },
  );
}

/** It squirts: its body rocks from side to side with its two jets. */
function spit(input: FigureInput): Pose {
  const { swingSeconds, everySeconds } = HARVESTMAN.stink;
  const jerk = Math.max(wave(input.motionTime, 1 / (everySeconds * 2)), 0);
  return addPoses(
    look(input, FURIOUS),
    arms(input, 5, 0.12, 0.3),
    pincers(0.8),
    glands(input, 0.8 + 0.3 * jerk),
    {
      mouth: { grow: 0.9 },
      body: {
        turn: [0, 0, wave(input.motionTime, 1 / swingSeconds, 0.25) * 0.14],
        grow: 1 + 0.02 * jerk,
      },
    },
  );
}

/**
 * Its legs give way one after the other: its body sinks down in jerks, dazed. Then it shakes and bursts, as each boss.
 */
function death(input: FigureInput): FigurePose {
  const sunk = keys(
    [
      [0, 0],
      [0.22, 0.25],
      [0.42, 0.25],
      [0.6, 0.55],
      [0.8, 0.55],
      [1, 1],
    ],
    input.motionTime,
  );
  return bossDeath(
    input,
    addPoses(hang(input), look(input, mixMood(FURIOUS, DAZED, sunk)), {
      body: { grow: 1.18 - 0.26 * sunk, turn: [0, 0, 0.16 * sunk * wave(input.motionTime, 1.3)] },
    }),
  );
}

function motionPose(input: FigureInput): FigurePose {
  switch (input.motion) {
    case "notice":
      return { parts: notice(input), flash: 0 };
    case "roar":
      return { parts: roar(input, HARVESTMAN.roarSeconds), flash: 0 };
    case "stamp":
      return { parts: stamp(input), flash: 0 };
    case "sweep":
      return { parts: sweep(input), flash: 0 };
    case "run":
      return { parts: run(input), flash: 0 };
    case "hunt":
      return { parts: hunt(input), flash: 0 };
    case "drop":
      return { parts: drop(input), flash: 0 };
    case "sit":
      return { parts: sit(input), flash: 0 };
    case "swell":
      return { parts: swell(input), flash: 0 };
    case "spit":
      return { parts: spit(input), flash: 0 };
    case "death":
      return death(input);
    default:
      return { parts: hang(input), flash: 0 };
  }
}

/** Its flinch after a hit (`hurt` from 1 to 0): its turret jerks back, it squeezes its eyes shut. */
function flinch(hurt: number): Pose {
  return addPoses(
    { head: { move: [0, 2.2 * hurt, 0] }, shell: { grow: 1 - 0.03 * hurt } },
    bothSides("lid-right", { move: [0, -5 * hurt, 0] }),
    bothSides("brow-right", { move: [0, -1.6 * hurt, 0] }),
  );
}

/** The legs of the gallery: they step a little. In the game (`follower` is known there) they have no size. */
function galleryLegs(input: FigureInput): Pose {
  if (input.follower !== undefined) return { legs: { grow: 0 } };
  return addPoses(
    ...HIP_ANGLES.map((_, index) =>
      bothSides(
        `leg-${String(index)}-right`,
        { turn: [0, 0, wave(input.time, 0.5, index * 0.5) * 0.05] },
        { turn: [0, 0, wave(input.time, 0.5, index * 0.5 + 0.5) * 0.05] },
      ),
    ),
  );
}

function pose(input: FigureInput): FigurePose {
  const { parts, flash } = motionPose(input);
  return {
    parts: addPoses(atRest(input.motion), galleryLegs(input), parts, flinch(input.hurt ?? 0), {
      figure: { grow: SIZE },
    }),
    // A part of the flash of the other bosses: its face stays clear under a stream of hits.
    flash: 0.5 * bossFlash(flash, input),
  };
}

export const harvestman: Figure = {
  name: "harvestman",
  label: "Weberknecht",
  spec: { root, shine: 0.4 },
  motions: [
    { name: "hang", label: "Hängen", seconds: null },
    { name: "notice", label: "Bemerken", seconds: null },
    { name: "roar", label: "Schrei", seconds: HARVESTMAN.roarSeconds },
    { name: "stamp", label: "Stampfen", seconds: null },
    { name: "sweep", label: "Fegen", seconds: null },
    { name: "run", label: "Gehen", seconds: null },
    { name: "hunt", label: "Jagen", seconds: null },
    { name: "drop", label: "Fallen", seconds: null },
    { name: "sit", label: "Sitzen", seconds: null },
    { name: "swell", label: "Aufblähen", seconds: null },
    { name: "spit", label: "Spritzen", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
