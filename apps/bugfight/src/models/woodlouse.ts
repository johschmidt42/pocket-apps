import { WOODLOUSE } from "../content/crawlers.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The woodlouse ("Assel"), a small knight: gray blue and shiny, 7 plates over its back, 14 short legs. The player sees it
// from above: +y is forward (the head), +z is up to the camera. The view turns the figure to its way. Thus no pose moves
// the top part "body".
//
// It has two pictures in one figure, and a pose shows one of them: the louse that walks ("torso"), and the ball ("ball").
// There are many of them at the same time. Thus it has few parts: the legs of one pair are one part, and only the body,
// the head and the ball have an outline.

const DARK = "#2b3854";
const PLATE = "#84a8cf";
const PLATE_TWO = "#678bb5";
const SPOT = "#ffe9a8";
const LEG = "#566b90";
const GLINT = "#f4fbff";
const EYE = "#fffdf2";
const PUPIL = "#14141a";
/** The pale cue ball: an albino. */
const PALE = "#f6efe4";
const PALE_TWO = "#e6dccb";
/** The sign of danger. */
const DANGER = "#ff4f93";

const SEGMENTS = [1, 2, 3, 4, 5, 6, 7] as const;

/** The middle of a segment along the body, and half its width: the middle ones are the widest. */
const yOf = (segment: number): number => 12.6 - (segment - 1) * 5.1;
const widthOf = (segment: number): number => 16.6 - 0.42 * (segment - 3.6) ** 2;

/** One plate of the back: a band from side to side with round ends. A dark seam stays between two of them. */
function plate(prefix: string, segment: number, color: string): Part {
  return {
    name: `${prefix}${String(segment)}`,
    at: [0, yOf(segment), 5.4 + 0.5 * Math.min(segment, 8 - segment)],
    shape: { kind: "capsule", radius: 2.75, length: 2 * widthOf(segment) - 4 },
    shapeTurn: [0, 0, Math.PI / 2],
    color,
    outline: false,
  };
}

/** The louse that walks. */
const walking: Part = {
  name: "torso",
  parts: [
    // The two legs of a segment are one part: it swings to and fro, so that the left one goes forward and the right one back.
    ...SEGMENTS.map((segment): Part => ({
      name: `legs-${String(segment)}`,
      at: [0, yOf(segment), -4],
      shape: { kind: "capsule", radius: 1.5, length: 2 * widthOf(segment) + 12 },
      shapeTurn: [0, 0, Math.PI / 2],
      color: LEG,
      outline: false,
    })),
    {
      name: "shell",
      at: [0, -2.4, 0],
      shape: { kind: "sphere", size: [17.8, 21.6, 7.2] },
      color: DARK,
      shine: 0,
    },
    {
      // The tail: a small round shield with two short tips.
      name: "tail",
      at: [0, -21.6, 0.6],
      shape: { kind: "sphere", size: [7.4, 4.2, 4.6] },
      color: PLATE_TWO,
      outline: false,
    },
    ...SEGMENTS.map((segment) => plate("plate-", segment, segment % 2 === 0 ? PLATE_TWO : PLATE)),
    ...SEGMENTS.map((segment) => plate("pale-", segment, segment % 2 === 0 ? PALE_TWO : PALE)),
    // The light on the back: one long glint and a short one, and pale yellow spots beside it.
    {
      name: "back-lit",
      at: [-7, 0.5, 11.5],
      turn: [0, 0, 0.12],
      shape: { kind: "capsule", radius: 1.1, length: 11 },
      color: GLINT,
      surface: "flat",
      outline: false,
      parts: [
        {
          name: "back-lit-end",
          at: [0.2, -10, 0],
          shape: { kind: "sphere", size: [1.1, 1.4, 0.6] },
          color: GLINT,
          surface: "flat",
          outline: false,
        },
      ],
    },
    ...[2, 4, 6].flatMap((segment) =>
      pair({
        name: `spot-right-${String(segment)}`,
        at: [8.6, yOf(segment), 8 + 0.5 * Math.min(segment, 8 - segment)],
        shape: { kind: "sphere", size: [1.9, 1.5, 0.8] },
        color: SPOT,
        surface: "flat",
        outline: false,
      }),
    ),
    {
      name: "head",
      at: [0, 18.6, 0.6],
      shape: { kind: "sphere", size: [9.4, 5.4, 5.6] },
      color: PLATE,
      shine: 0,
      parts: [
        ...pair({
          name: "eye-right",
          at: [4.6, 1.8, 4.2],
          shape: { kind: "sphere", size: [3, 3.1, 1.6] },
          color: EYE,
          surface: "flat",
          shines: true,
          parts: [
            {
              name: "pupil-right",
              at: [-0.4, 0.9, 1.4],
              shape: { kind: "sphere", size: [1.4, 1.6, 0.6] },
              color: PUPIL,
              surface: "flat",
              outline: false,
            },
          ],
        }),
        ...pair({
          name: "antenna-right",
          at: [4, 4, 0.6],
          turn: [0, 0, -0.75],
          shape: { kind: "capsule", radius: 1.1, length: 6 },
          shapeAt: [0, 3.6, 0],
          color: LEG,
          outline: false,
          parts: [
            {
              name: "feeler-right",
              at: [0, 7.4, 0],
              turn: [0, 0, 1],
              shape: { kind: "capsule", radius: 0.9, length: 6 },
              shapeAt: [0, 3.4, 0],
              color: LEG,
              outline: false,
            },
          ],
        }),
      ],
    },
  ],
};

/** The radius of the ball in the units of the figure: as large as in the sim. */
const BALL = WOODLOUSE.ball.radius;

/** A dark seam between two plates of the ball: from pole to pole, as on an orange. */
const seam = (index: number): Part => ({
  name: `seam-${String(index + 1)}`,
  turn: [(index * Math.PI) / 4, 0, 0],
  shape: { kind: "torus", radius: BALL - 0.5, tube: 1.15 },
  color: DARK,
  outline: false,
});

/** A pale spot on the ball: the player sees that it rolls. */
function ballSpot(index: number): Part {
  // Two spots on every plate, on both sides of the middle.
  const around = ((Math.floor(index / 2) + 0.5) * Math.PI) / 4;
  const side = index % 2 === 0 ? 0.42 : -0.42;
  const direction: Vec3 = [
    Math.sin(side),
    Math.cos(side) * Math.cos(around),
    Math.cos(side) * Math.sin(around),
  ];
  return {
    name: `ball-spot-${String(index + 1)}`,
    at: [direction[0] * (BALL - 0.4), direction[1] * (BALL - 0.4), direction[2] * (BALL - 0.4)],
    face: direction,
    shape: { kind: "sphere", size: [3, 3, 1.1] },
    color: SPOT,
    outline: false,
  };
}

const ball: Part = {
  name: "ball",
  parts: [
    {
      name: "danger",
      at: [0, 0, -3],
      shape: { kind: "torus", radius: BALL + 1.9, tube: 1.9 },
      color: DANGER,
      surface: "flat",
      outline: false,
      shines: true,
    },
    {
      name: "ball-roll",
      parts: [
        {
          name: "ball-plates",
          shape: { kind: "sphere", size: [BALL, BALL, BALL] },
          color: PLATE,
          // The glint on it is a part of its own: it does not roll.
          shine: 0,
        },
        {
          name: "ball-pale",
          shape: { kind: "sphere", size: [BALL + 0.15, BALL + 0.15, BALL + 0.15] },
          color: PALE,
          outline: false,
        },
        ...[0, 1, 2, 3].map(seam),
        // The poles: here the head and the tail meet.
        ...pair({
          name: "pole-right",
          at: [BALL - 1, 0, 0],
          shape: { kind: "sphere", size: [2, 5.4, 5.4] },
          color: DARK,
          outline: false,
        }),
        ...Array.from({ length: 16 }, (_, index) => index)
          .filter((index) => index % 4 < 2)
          .map(ballSpot),
      ],
    },
    {
      name: "ball-glint",
      at: [-8.6, 9.4, BALL],
      turn: [0, 0, -0.85],
      shape: { kind: "capsule", radius: 2.3, length: 6.5 },
      color: GLINT,
      surface: "flat",
      outline: false,
    },
    {
      // A ring that flashes out at each hit.
      name: "ball-ring",
      at: [0, 0, 2],
      shape: { kind: "torus", radius: BALL + 3, tube: 1.5 },
      color: GLINT,
      surface: "flat",
      outline: false,
    },
    {
      // It looks out of the ball: is the danger over?
      name: "peek",
      at: [0, BALL - 6, BALL - 2],
      parts: pair({
        name: "peek-eye-right",
        at: [4.4, 0, 0],
        shape: { kind: "sphere", size: [3.8, 4.1, 1.6] },
        color: EYE,
        surface: "flat",
        shines: true,
        parts: [
          {
            name: "peek-pupil-right",
            at: [0, 0.8, 1.6],
            shape: { kind: "sphere", size: [1.7, 1.9, 0.6] },
            color: PUPIL,
            surface: "flat",
            outline: false,
          },
        ],
      }),
    },
  ],
};

const root: Part = { name: "body", parts: [walking, ball] };

/** The sizes of the parts of the ball that only some motions show. The sizes of poses multiply: 0 hides a part. */
type Extra = { danger?: number; peek?: number; ring?: number };

/** Shows the two pictures with these sizes, and the pale or the blue plates. */
function pictures(
  louse: number,
  round: number | Vec3,
  input: FigureInput,
  extra: Extra = {},
): Pose {
  const pale = input.pale === true;
  return {
    torso: { grow: louse * 1.06 },
    ball: { grow: round },
    "ball-pale": { grow: pale ? 1 : 0 },
    ...Object.fromEntries(
      SEGMENTS.flatMap((segment) => [
        [`plate-${String(segment)}`, { grow: pale ? 0 : 1 }],
        [`pale-${String(segment)}`, { grow: pale ? 1 : 0 }],
      ]),
    ),
    danger: { grow: extra.danger ?? 0 },
    peek: { grow: extra.peek ?? 0 },
    "ball-ring": { grow: extra.ring ?? 0 },
  };
}

/** The walk: a wave runs through the legs from the tail to the head, and the body rolls a little from side to side. */
function walk(input: FigureInput): Pose {
  const { time } = input;
  const blink = (time + 0.9) % 3.4 < 0.1 ? 0.15 : 1;
  return addPoses(
    Object.fromEntries(
      SEGMENTS.map((segment) => [
        `legs-${String(segment)}`,
        { turn: [0, 0, wave(time, 3.4, segment * 0.17) * 0.24] },
      ]),
    ),
    {
      shell: { grow: [1 + wave(time, 3.4) * 0.012, 1, 1] },
      head: { turn: [0, 0, wave(time, 0.8) * 0.12] },
      "back-lit": { move: [wave(time, 0.5) * 0.8, 0, 0] },
    },
    bothSides("antenna-right", { turn: [0, 0, wave(time, 2.3) * 0.22] }),
    bothSides(
      "feeler-right",
      { turn: [0, 0, wave(time, 2.3, 0.3) * 0.3] },
      { turn: [0, 0, wave(time, 2.3, 0.75) * 0.3] },
    ),
    bothSides("eye-right", { grow: [1, blink, 1] }),
  );
}

/** The ball: its turn from the sim, and the squash and the ring of a hit. */
function ballPose(input: FigureInput, size: number, extra: Extra, more: Pose = {}): FigurePose {
  const hurt = input.hurt ?? 0;
  const ring = hurt > 0 ? 0.8 + 0.5 * (1 - hurt) : 0;
  return {
    parts: addPoses(
      pictures(0, [size * (1 + 0.14 * hurt), size * (1 - 0.12 * hurt), size], input, {
        ring,
        ...extra,
      }),
      { "ball-roll": { turn: input.roll ?? [input.time * 5, 0, 0.5] } },
      more,
    ),
    flash: 0.45 * hurt,
  };
}

/** It snaps shut: the ball jumps out of the louse and swings to its size. */
const snap = (t: number): number =>
  keys(
    [
      [0, 0.55],
      [0.08, 1.2],
      [0.17, 0.93],
      [0.25, 1],
    ],
    t,
  );

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "roll":
      return ballPose(input, snap(t), {});
    case "bowl":
      return ballPose(input, 1, { danger: 1 + 0.05 * wave(t, 7) });
    case "windup": {
      // The warning: it shakes more and more, and the pink rim grows out of it.
      const up = ease(t / 0.5);
      const danger = 0.9 + 0.14 * up + 0.05 * wave(t, 6);
      return ballPose(
        input,
        snap(t) * (1 + 0.08 * up),
        { danger },
        { ball: { move: [wave(t, 17) * 2.2 * up, wave(t, 13, 0.3) * 1.2 * up, 0] } },
      );
    }
    case "balled": {
      // After a moment, two eyes look out of it: to the left, to the right. Then it is brave enough.
      const out = ease((t - 0.55) / 0.2);
      const aside = t < 1.05 ? -1 : 1;
      const blink = (t + 0.15) % 0.8 < 0.08 ? 0.15 : 1;
      return ballPose(
        input,
        1 + 0.015 * wave(t, 1.6),
        { peek: out },
        addPoses(
          { peek: { move: [0, 3 * out, 0] } },
          bothSides("peek-eye-right", { grow: [1, blink, 1] }),
          bothSides(
            "peek-pupil-right",
            { move: [aside * 1.3, 0, 0] },
            { move: [-aside * 1.3, 0, 0] },
          ),
        ),
      );
    }
    case "unroll": {
      // It pops open and stretches.
      const shut = 1 - ease(t / 0.1);
      const size = keys(
        [
          [0, 0.4],
          [0.12, 1.16],
          [0.24, 0.94],
          [0.36, 1],
        ],
        t,
      );
      return {
        parts: addPoses(pictures(1, shut, input), walk(input), {
          torso: { grow: [size, 2 - size, 1] },
        }),
        flash: 0,
      };
    }
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(pictures(1, 0, input), walk(input), {
          torso: { grow: [1 + 0.16 * squash, 1 - 0.14 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // The plates of the knight fly apart, one after the other from the middle.
      const fly = ease(t / 0.42);
      const small = 1 - ease((t - 0.2) / 0.28);
      const plates = Object.fromEntries(
        SEGMENTS.flatMap((segment) => {
          const side = segment % 2 === 0 ? 1 : -1;
          const away = {
            move: [side * 26 * fly, (4 - segment) * 10 * fly, 14 * fly] satisfies Vec3,
            turn: [2.4 * fly * side, 0, 1.9 * fly * side] satisfies Vec3,
            grow: small,
          };
          return [
            [`plate-${String(segment)}`, away],
            [`pale-${String(segment)}`, away],
          ];
        }),
      );
      const rest = 1 - ease(t / 0.16);
      return {
        parts: addPoses(pictures(1, 0, input), walk(input), plates, {
          shell: { grow: rest },
          tail: { grow: rest, move: [0, -20 * fly, 0] },
          "back-lit": { grow: rest },
          head: { move: [0, 22 * fly, 10 * fly], grow: small, turn: [0, 0, 1.6 * fly] },
          ...Object.fromEntries(
            SEGMENTS.map((segment) => [`legs-${String(segment)}`, { grow: rest }]),
          ),
          ...Object.fromEntries(
            [2, 4, 6].flatMap((segment) => [
              [`spot-right-${String(segment)}`, { grow: rest }],
              [`spot-left-${String(segment)}`, { grow: rest }],
            ]),
          ),
        }),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: addPoses(pictures(1, 0, input), walk(input)), flash: 0 };
  }
}

export const woodlouse: Figure = {
  name: "woodlouse",
  label: "Assel",
  spec: { root, shine: 0.75 },
  motions: [
    { name: "walk", label: "Laufen", seconds: null },
    { name: "windup", label: "Ausholen", seconds: null },
    { name: "bowl", label: "Angriff", seconds: null },
    { name: "roll", label: "Kugel", seconds: null },
    { name: "balled", label: "Ruhen", seconds: null },
    { name: "unroll", label: "Aufrollen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
