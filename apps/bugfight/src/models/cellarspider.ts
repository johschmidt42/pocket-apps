import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { clamp, ease, keys, wave, type PartPose, type Pose } from "./pose.ts";

// The cellar spider from above: +y is forward (its head). Its marks: a tiny pale body, two large eyes that shine in the
// dark, and eight very long, very thin legs with dark knees. Each foot stands on a thread of its web or on the floor. The
// body hangs between the knees and swings: the pose works out the two turns of each leg from the place of its foot.

const BODY = "#ecdcb9";
const BELLY = "#dcc79f";
const MARK = "#7d6450";
const LEG = "#b89a6e";
const KNEE = "#3a2430";
const RING = "#f5ead0";
const EYE = "#fff3cf";
const PUPIL = "#1a0c10";
const FANG = "#6b4436";

/** Its body is this much larger than its parts: the player must find it among the legs and the threads. */
const FAT = 1.3;
/** The length of its death. */
export const CELLAR_SPIDER_DEATH_SECONDS = 0.9;
/** The turns of its body in the whirl, in one second. */
const WHIRLS_PER_SECOND = 5.5;

type Place = readonly [number, number];

/** The legs of the right side, from the front to the back: the hip, the foot at rest, the side of the knee, and the length. */
const LEGS = [
  { name: "one", hip: [7, 14], foot: [50, 144], bend: -1, slack: 1.04 },
  { name: "two", hip: [11, 9], foot: [142, 44], bend: 1, slack: 1.07 },
  { name: "three", hip: [11, 3], foot: [130, -64], bend: -1, slack: 1.04 },
  { name: "four", hip: [7, -2], foot: [50, -140], bend: 1, slack: 1.04 },
] as const;
type Leg = (typeof LEGS)[number];

/** The lengths of the two halves of a leg: together, they are a little longer than its way at rest. */
const halves = ({ hip, foot, slack }: Leg) => {
  const long = Math.hypot(foot[0] - hip[0], foot[1] - hip[1]);
  return { thigh: long * slack * 0.47, shin: long * slack * 0.53 };
};

/** The turn (around z) that points the +y side of a part to this direction. */
const turnTo = (dx: number, dy: number) => Math.atan2(-dx, dy);

/** The two turns of a leg whose foot stands at `foot`, for the right side. `body` is the way of the body from its place. */
function bendLeg(leg: Leg, foot: Place, hip: Place = leg.hip): { hip: number; knee: number } {
  const { thigh, shin } = halves(leg);
  const dx = foot[0] - hip[0];
  const dy = foot[1] - hip[1];
  const far = clamp(Math.hypot(dx, dy), Math.abs(thigh - shin) + 1, thigh + shin - 0.5);
  const corner = (far ** 2 + thigh ** 2 - shin ** 2) / (2 * far * thigh);
  const aside = Math.acos(clamp(corner, -1, 1)) * leg.bend;
  const first = turnTo(dx, dy) + aside;
  const kneeX = hip[0] - Math.sin(first) * thigh;
  const kneeY = hip[1] + Math.cos(first) * thigh;
  return { hip: first, knee: turnTo(foot[0] - kneeX, foot[1] - kneeY) - first };
}

const REST = new Map(LEGS.map((leg) => [leg.name, bendLeg(leg, leg.foot)]));
const restOf = (leg: Leg) => REST.get(leg.name) ?? { hip: 0, knee: 0 };

function longLeg(leg: Leg): Part {
  const { thigh, shin } = halves(leg);
  const { name } = leg;
  const rest = restOf(leg);
  return {
    name: `leg-${name}-right`,
    at: [...leg.hip, 2],
    turn: [0, 0, rest.hip],
    shape: { kind: "capsule", radius: 2.1, length: thigh },
    shapeAt: [0, thigh / 2, 0],
    color: LEG,
    shine: 0,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, thigh, 1],
        turn: [0, 0, rest.knee],
        shape: { kind: "capsule", radius: 1.6, length: shin },
        shapeAt: [0, shin / 2, -2],
        color: LEG,
        shine: 0,
        parts: [
          {
            // The dark knee with its pale rim: the mark of the cellar spider.
            name: `knee-${name}-right`,
            shape: { kind: "sphere", size: [4.6, 5.8, 4.4] },
            color: KNEE,
            shine: 0.6,
          },
          {
            name: `band-${name}-right`,
            at: [0, 7.4, 0],
            shape: { kind: "sphere", size: [2.6, 1.9, 2.6] },
            color: RING,
            outline: false,
          },
          {
            name: `ankle-${name}-right`,
            at: [0, shin * 0.66, -1],
            shape: { kind: "sphere", size: [2.7, 3.6, 2.7] },
            color: KNEE,
            outline: false,
          },
          {
            name: `foot-${name}-right`,
            at: [0, shin, -2],
            shape: { kind: "sphere", size: [2.3, 3, 2] },
            color: KNEE,
          },
        ],
      },
    ],
  };
}

const root: Part = {
  name: "body",
  parts: [
    ...LEGS.flatMap((leg) => pair(longLeg(leg))),
    {
      name: "torso",
      at: [0, 0, 8],
      parts: [
        {
          name: "abdomen",
          at: [0, -3, 0],
          parts: [
            {
              name: "belly",
              at: [0, -19, 0],
              shape: { kind: "sphere", size: [12.5, 21, 11] },
              color: BELLY,
              shine: 0.2,
            },
            ...[0, 1, 2].flatMap((row) =>
              pair({
                name: `spot-${String(row)}-right`,
                at: [4.6 - row * 0.7, -11 - row * 8.5, 10 - row * 0.7],
                turn: [0, 0.3, -0.45],
                shape: { kind: "sphere", size: [2.9 - row * 0.4, 3.9 - row * 0.4, 1] },
                color: MARK,
                outline: false,
              }),
            ),
            {
              name: "spinner",
              at: [0, -40, -1],
              shape: { kind: "sphere", size: [4, 4.6, 4] },
              color: MARK,
            },
          ],
        },
        {
          name: "chest",
          at: [0, 8, 1],
          shape: { kind: "sphere", size: [14.5, 13, 9] },
          color: BODY,
          shine: 0.25,
          parts: [
            {
              name: "mark",
              at: [0, -3, 8.2],
              shape: { kind: "sphere", size: [5, 6.4, 1.4] },
              color: MARK,
              outline: false,
            },
            ...pair({
              name: "fang-right",
              at: [3.4, 13, -1],
              turn: [0, 0, 0.15],
              shape: { kind: "capsule", radius: 2.2, length: 5 },
              color: FANG,
            }),
            ...pair({
              name: "palp-right",
              at: [7.6, 11.5, 0],
              turn: [0, 0, -0.4],
              shape: { kind: "capsule", radius: 2, length: 7 },
              shapeAt: [0, 4, 0],
              color: LEG,
            }),
            ...pair({
              name: "eye-right",
              at: [6.4, 7.4, 6],
              shape: { kind: "sphere", size: [6.8, 7.4, 5] },
              color: EYE,
              shine: 0.8,
              shines: true,
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.6, 2, 4.2],
                  shape: { kind: "sphere", size: [2.7, 3.4, 1] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                  shines: true,
                },
              ],
            }),
          ],
        },
      ],
    },
  ],
};

/** What a motion does with the spider: the way of its body, and a way of each foot from its place at rest. */
type Stance = {
  body?: Place;
  /** The turn of the body. */
  turn?: number;
  /** The size of the body, to the side and along. */
  grow?: Place;
  /** The way of a foot: `side` is 1 on the right and -1 on the left. The x of the answer points away from the body. */
  foot?: (leg: Leg, side: 1 | -1, index: number) => Place;
  /** How far the eyes are crossed, from 0 to 1. */
  crossed?: number;
  /** The size of the eyes. */
  eyes?: number;
  flash?: number;
};

/** Its eight legs hold on to the places of their feet while its body moves. */
function stand(stance: Stance): FigurePose {
  const { body = [0, 0], turn = 0, grow = [1, 1], crossed = 0, eyes = 1 } = stance;
  const parts: Pose = {
    torso: {
      move: [body[0], body[1], 0],
      turn: [0, 0, turn],
      grow: [grow[0] * FAT, grow[1] * FAT, FAT],
    },
  };
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  LEGS.forEach((leg, index) => {
    const rest = restOf(leg);
    for (const side of [1, -1] as const) {
      const [outX, outY] = stance.foot?.(leg, side, index) ?? [0, 0];
      // The hips move with the body. For the left side, all is in the mirror.
      const hipX = side * leg.hip[0] * grow[0];
      const hipY = leg.hip[1] * grow[1];
      const hip: Place = [
        side * (body[0] + hipX * cos - hipY * sin),
        body[1] + hipX * sin + hipY * cos,
      ];
      const bent = bendLeg(leg, [leg.foot[0] + outX, leg.foot[1] + outY], hip);
      const name = side === 1 ? "right" : "left";
      const pose = (angle: number): PartPose => ({ turn: [0, 0, side * angle] });
      parts[`leg-${leg.name}-${name}`] = {
        ...pose(bent.hip - rest.hip),
        move: [side * (hip[0] - leg.hip[0]), hip[1] - leg.hip[1], 0],
      };
      parts[`shin-${leg.name}-${name}`] = pose(bent.knee - rest.knee);
    }
  });
  // Crossed eyes look at its own fangs.
  const pupil = (side: 1 | -1): PartPose => ({
    move: [-side * crossed * 2.6, crossed * 0.8, 0],
  });
  parts["pupil-right"] = pupil(1);
  parts["pupil-left"] = pupil(-1);
  parts["eye-right"] = { grow: eyes };
  parts["eye-left"] = { grow: eyes };
  return { parts, flash: stance.flash ?? 0 };
}

/** It hangs in its web: its body swings between the knees, and now and then a foot feels its thread. */
function hang(time: number): Stance {
  return {
    body: [wave(time, 0.42) * 4.5, wave(time, 0.63, 0.2) * 5],
    turn: wave(time, 0.3, 0.1) * 0.07,
    grow: [1 + 0.03 * wave(time, 0.84), 1 - 0.03 * wave(time, 0.84)],
    foot: (_, side, index) => {
      const feels = Math.max(wave(time, 0.31, index * 0.27 + side * 0.13), 0) ** 6;
      return [wave(time, 7, index * 0.2) * 3.5 * feels, 9 * feels];
    },
  };
}

/** On its thread: all legs pulled up over it. Near the floor, they open as an umbrella. */
function lower(time: number, t: number): Stance {
  const open = ease((t - 0.55) / 0.5);
  const land = keys(
    [
      [1.05, 0],
      [1.14, 1],
      [1.3, 0],
    ],
    t,
  );
  return {
    turn: (1 - open) * wave(time, 0.5) * 0.35,
    grow: [1 + 0.14 * land, 1 - 0.1 * land],
    foot: (leg, _side, index) => {
      const fold = (1 - open) * (0.62 + 0.06 * wave(time, 2, index * 0.25));
      return [-leg.foot[0] * fold, -leg.foot[1] * fold];
    },
  };
}

/** It walks on its stilts: four feet carry it, the other four swing far ahead. Its body dips at each step. */
function stride(time: number): Stance {
  const pace = 2.1;
  return {
    body: [wave(time, pace) * 5, wave(time, pace * 2) * 4],
    turn: wave(time, pace) * 0.08,
    foot: (_, side, index) => {
      const own = (time * pace + (index % 2 === 0 ? 0 : 0.5) + (side === 1 ? 0 : 0.5)) % 1;
      // A third of the time, the foot is in the air: it swings to the front, near to the body.
      const air = own < 0.36;
      const part = air ? own / 0.36 : (own - 0.36) / 0.64;
      const along = air ? -46 + 92 * ease(part) : 46 - 92 * part;
      return [air ? -22 * Math.sin(Math.PI * part) : 0, along];
    },
  };
}

/** Its body whirls in a circle, faster than the eye. Its feet hold on to the web. */
function whirl(t: number, spin = 1): Stance {
  const wide = keys(
    [
      [0, 0],
      [0.12, 25],
      [1.02, 25],
      [1.25, 8],
    ],
    t,
  );
  const angle = t * WHIRLS_PER_SECOND * 2 * Math.PI * spin;
  return {
    body: [Math.cos(angle) * wide, Math.sin(angle) * wide],
    turn: Math.sin(angle) * 0.5,
    eyes: 1.12,
    foot: (_, side, index) => [
      Math.cos(angle + index + side) * 5,
      Math.sin(angle + index + side) * 5,
    ],
    flash: t < 0.1 ? 1 - t / 0.1 : 0,
  };
}

/** It is dizzy: it hangs deep, sways, its legs are slack, and its eyes are crossed. */
function dizzy(time: number, t: number): Stance {
  const slack = ease(t / 0.2);
  const shake = Math.max(t - 1.6, 0);
  return {
    body: [
      Math.cos(t * 3.4) * 13 * slack + wave(time, 16) * 4 * shake,
      Math.sin(t * 3.4) * 9 * slack,
    ],
    turn: wave(t, 0.55) * 0.42 * slack,
    crossed: slack,
    eyes: 1 + 0.16 * slack,
    foot: (leg, side, index) => [
      -leg.foot[0] * 0.16 * slack + wave(time, 0.9, index * 0.3 + side) * 5,
      -leg.foot[1] * 0.2 * slack + wave(time, 0.7, index * 0.4) * 5,
    ],
  };
}

/** The front legs go up over its head and whirl the loop: its body leans back against it. After the throw, they hold. */
function wind(time: number, t: number): Stance {
  const up = ease(t / 0.16);
  const thrown = ease((t - 0.68) / 0.1);
  const angle = t * 3.4 * 2 * Math.PI;
  const pull = up * (1 - thrown);
  return {
    body: [Math.cos(angle) * 3 * pull, -9 * up + 15 * thrown + Math.sin(angle) * 3 * pull],
    eyes: 1 + 0.12 * up,
    foot: (_, side, index) =>
      index === 0
        ? [
            -34 * up + Math.cos(angle) * 16 * pull * side,
            -26 * up + 36 * thrown + Math.sin(angle) * 16 * pull,
          ]
        : [wave(time, 0.6, index * 0.3) * 2, -5 * up],
    flash: Math.max(wave(t * t * 2.2 + t * 2, 1), 0) * 0.24 * (1 - thrown),
  };
}

/** Its front legs swing the rope in a circle, and its whole body goes with it. */
function rope(time: number): Stance {
  const angle = time * 2 * Math.PI * 0.6;
  return {
    body: [Math.cos(angle) * 6, 5 + Math.sin(angle) * 7],
    turn: Math.sin(angle) * 0.1,
    foot: (_, side, index) =>
      index === 0
        ? [-26 + Math.cos(angle) * 22 * side, -14 + Math.sin(angle) * 24]
        : [0, Math.sin(angle) * 3],
  };
}

/** The legs fold up over the body, as of each dead spider. It turns on its back and gets small. */
function death(t: number): FigurePose {
  const fold = ease((t - 0.1) / 0.4);
  const twitch = wave(t, 9) * 0.1 * (1 - ease(t / CELLAR_SPIDER_DEATH_SECONDS));
  const pose = stand({
    turn: t * 2.2,
    grow: [1 + 0.25 * (1 - ease(t / 0.18)), 1 - 0.12 * (1 - ease(t / 0.18))],
    crossed: 1,
    eyes: 1.2 * (1 - 0.5 * fold),
    foot: (leg, _side, index) => [
      -leg.foot[0] * (0.86 * fold + twitch),
      -leg.foot[1] * (0.86 * fold - twitch * (index % 2 === 0 ? 1 : -1)),
    ],
    flash: 1 - ease(t / 0.15),
  });
  const size = keys(
    [
      [0, 1],
      [0.08, 1.12],
      [0.5, 0.9],
      [CELLAR_SPIDER_DEATH_SECONDS, 0],
    ],
    t,
  );
  return { ...pose, parts: { ...pose.parts, body: { grow: size, turn: [0, 0, -t * 1.5] } } };
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "lower":
      return stand(lower(time, t));
    case "stride":
      return stand(stride(time));
    case "whirl":
      return stand(whirl(t));
    case "dizzy":
      return stand(dizzy(time, t));
    case "lasso":
      return stand(wind(time, t));
    case "rope":
      return stand(rope(time));
    case "hit": {
      const squash = 1 - ease(t / 0.22);
      return stand({
        ...hang(time),
        body: [wave(t, 11) * 7 * squash, -10 * squash],
        grow: [1 + 0.16 * squash, 1 - 0.12 * squash],
        flash: squash,
      });
    }
    case "death":
      return death(t);
    default:
      return stand(hang(time));
  }
}

export const cellarspider: Figure = {
  name: "cellarspider",
  label: "Zitterspinne",
  spec: { root, shine: 0.25 },
  motions: [
    { name: "hover", label: "Hängen", seconds: null },
    { name: "lower", label: "Abseilen", seconds: null },
    { name: "stride", label: "Staksen", seconds: null },
    { name: "whirl", label: "Wirbeln", seconds: null },
    { name: "dizzy", label: "Schwindlig", seconds: null },
    { name: "lasso", label: "Lasso", seconds: null },
    { name: "rope", label: "Springseil", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.22 },
    { name: "death", label: "Tod", seconds: CELLAR_SPIDER_DEATH_SECONDS },
  ],
  pose,
};
