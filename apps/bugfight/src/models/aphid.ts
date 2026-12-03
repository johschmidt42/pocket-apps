import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import {
  addPoses,
  bothSides,
  ease,
  keys,
  wave,
  type PartPose,
  type Pose,
  type Vec3,
} from "./pose.ts";

// The aphid ("Blattlaus"), the target of the first lesson of the tutorial: ladybugs eat aphids. It is the winged form
// of the aphid (it exists in nature: the rule "who does not fly needs a carrier"). It is round, green and soft, with
// big worried eyes: prey, not an enemy that attacks. +y is up, +z is to the camera, as the flying ant.

const GREEN = "#9ad45a";
const GREEN_DARK = "#6fae3a";
const BELLY = "#c9ec8f";
const LEG = "#4d7a2a";
const EYE = "#fffdf2";
const PUPIL = "#14141a";
const WING = "#eef8ff";

/** A thin leg of two parts. The angles are for the right side. */
function leg(name: string, at: Vec3, upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 0.8, length: 5 },
    shapeAt: [0, 3, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 6, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 0.7, length: 5 },
        shapeAt: [0, 3, 0],
        color: LEG,
      },
    ],
  };
}

const root: Part = {
  name: "body",
  parts: [
    ...pair({
      name: "wing-right",
      at: [3, 4, -6],
      turn: [0, 0, -0.9],
      shape: { kind: "sphere", size: [5.5, 15, 0.5] },
      shapeAt: [0, 14, 0],
      color: WING,
      surface: "wing",
    }),
    {
      // The round, soft back part: most of the aphid.
      name: "abdomen",
      at: [0, -4, 0],
      shape: { kind: "sphere", size: [12, 13, 11] },
      shapeAt: [0, -4, 0],
      color: GREEN,
      surface: "soft",
      parts: [
        {
          name: "belly",
          at: [0, -4, 6.5],
          shape: { kind: "sphere", size: [7.5, 8.5, 4] },
          color: BELLY,
          surface: "soft",
          outline: false,
        },
        // The two small tubes at its back end (the cornicles).
        ...pair({
          name: "tube-right",
          at: [5, -13, -3],
          turn: [0.6, 0, -0.5],
          shape: { kind: "capsule", radius: 1, length: 4 },
          shapeAt: [0, -2, 0],
          color: GREEN_DARK,
        }),
      ],
    },
    ...pair(leg("front", [4, 1, 4], -2.1, 1.2)),
    ...pair(leg("mid", [5, -3, 3], -1.8, -0.8)),
    ...pair(leg("rear", [5, -7, 2], -2.5, -0.5)),
    {
      name: "head",
      at: [0, 5, 1],
      shape: { kind: "sphere", size: [8.5, 7.5, 7.5] },
      shapeAt: [0, 5, 2],
      color: GREEN,
      surface: "soft",
      parts: [
        ...pair({
          name: "eye-right",
          at: [3.6, 6.4, 8.2],
          turn: [0, 0.3, 0],
          shape: { kind: "sphere", size: [3.6, 4.4, 2.2] },
          color: EYE,
          surface: "flat",
          parts: [
            {
              name: "pupil-right",
              at: [-0.4, -0.4, 1.8],
              shape: { kind: "sphere", size: [1.9, 2.3, 1] },
              color: PUPIL,
              surface: "flat",
              outline: false,
              parts: [
                {
                  name: "shine-right",
                  at: [0.5, 0.8, 0.6],
                  shape: { kind: "sphere", size: [0.7, 0.7, 0.4] },
                  color: "#ffffff",
                  surface: "flat",
                  outline: false,
                },
              ],
            },
          ],
        }),
        ...pair({
          // A worried brow: high at the nose, low at the side.
          name: "brow-right",
          at: [3.8, 11.2, 8.8],
          turn: [0, 0, 1.25],
          shape: { kind: "capsule", radius: 0.7, length: 3.5 },
          color: LEG,
          outline: false,
        }),
        ...pair({
          // A long, thin antenna that bends back.
          name: "antenna-right",
          at: [3, 11, 4],
          turn: [-0.3, 0, -0.35],
          shape: { kind: "capsule", radius: 0.6, length: 9 },
          shapeAt: [0, 5, 0],
          color: LEG,
          parts: [
            {
              name: "antenna-end-right",
              at: [0, 10, 0],
              turn: [-0.4, 0, -0.6],
              shape: { kind: "capsule", radius: 0.5, length: 8 },
              shapeAt: [0, 4.5, 0],
              color: LEG,
            },
          ],
        }),
      ],
    },
  ],
};

/** The motion in the air: its wings beat, it bobs, and its antennae twitch nervously. */
function hover(input: FigureInput): Pose {
  const { time } = input;
  const [lookX, lookY] = input.look;
  const wing: PartPose = { turn: [0, wave(time, 14) * 0.5, wave(time, 14, 0.25) * 0.1] };
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  // It blinks more often than an ant: it is nervous.
  const blink = (time + 0.9) % 2.2 < 0.12 ? 0.15 : 1;
  return addPoses(
    {
      body: { move: [0, wave(time, 1.3) * 2, 0], turn: [0, 0, wave(time, 0.7) * 0.06] },
      head: { turn: [0.1 - lookY * 0.12, lookX * 0.18, 0] },
      abdomen: { grow: [1 + wave(time, 1.3) * 0.02, 1 - wave(time, 1.3) * 0.02, 1] },
      "pupil-right": { move: [lookX * 1.1, lookY * 1.1, 0] },
      "pupil-left": { move: [lookX * 1.1, lookY * 1.1, 0] },
    },
    bothSides("eye-right", { grow: [1, blink, 1] }),
    bothSides("wing-right", wing),
    bothSides("antenna-right", swing(3.1, 0, 0.12), swing(3.1, 0.4, 0.12)),
    bothSides("antenna-end-right", swing(3.1, 0.2, 0.2), swing(3.1, 0.6, 0.2)),
    bothSides("leg-front-right", swing(2.6, 0, 0.12), swing(2.6, 0.5, 0.12)),
    bothSides("leg-mid-right", swing(2.6, 0.25, 0.12), swing(2.6, 0.75, 0.12)),
    bothSides("leg-rear-right", swing(2.6, 0.5, 0.12), swing(2.6, 1, 0.12)),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(hover(input), {
          body: { grow: [1 + 0.25 * squash, 1 - 0.2 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // It pops as a soft berry: it swells for a moment and is gone.
      const size = keys(
        [
          [0, 1],
          [0.1, 1.4],
          [0.3, 0],
        ],
        t,
      );
      return {
        parts: addPoses(hover(input), { body: { grow: size } }),
        flash: 1 - ease(t / 0.15),
      };
    }
    default:
      return { parts: hover(input), flash: 0 };
  }
}

export const aphid: Figure = {
  name: "aphid",
  label: "Blattlaus",
  spec: { root },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    // As long as the dead figure stays (`DEATH_SECONDS` in `render/enemies-view.ts`): it stays gone after its pop.
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
