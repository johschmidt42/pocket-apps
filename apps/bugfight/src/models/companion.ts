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

// The little firefly that flies with Seven: the gift of the mentor in chapter 3 (`sim/companion.ts`). It is a child: a large
// round head, big eyes, short feelers with round tips, small wings, and a fat lantern that is larger than its body. Seen
// from above, as Seven: +y is forward, +z is up to the camera. The enemy firefly (`firefly.ts`) is long and dark, with
// a pink shield. This one is brown and round, and it wears a red scarf with black dots, in the colors of Seven: the player
// sees at once that it is a friend. The other companion, the little blue
// butterfly, is in `butterfly.ts`: it looks and moves in another way.

const BODY = "#8a5a34";
const BELLY = "#b57d48";
const COVER = "#5f3a24";
const LANTERN = "#ffe27a";
const LIT = "#fff6b0";
const SCARF = "#d8322c";
const DOT = "#1d1012";
const EYE = "#fffdf2";
const PUPIL = "#17131a";
const CHEEK = "#f08a5c";

/** The time of its turn for joy. */
const JOY_SECONDS = 0.9;

/** A short leg on the right side. */
function companionFoot(name: string, at: Vec3, turn: number, color: string): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 1, length: 3.4 },
    shapeAt: [0, 2.2, 0],
    color,
  };
}

/** A clear wing on the right side. `far`: the middle of the wing, behind its joint. */
function companionWing(color: string, size: Vec3, far: number): Part {
  return {
    name: "wing-right",
    at: [2.4, 0.5, 4],
    turn: [0, 0, 1.15],
    shape: { kind: "sphere", size },
    shapeAt: [0, far, 0],
    color,
    surface: "wing",
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      shape: { kind: "sphere", size: [5.6, 6, 4.6] },
      color: BODY,
      parts: [
        ...pair(companionFoot("front", [4, 2.6, -1.5], -1.1, COVER)),
        ...pair(companionFoot("rear", [4.2, -2.6, -1.5], -1.9, COVER)),
        {
          name: "abdomen",
          at: [0, -4, 0],
          shape: { kind: "sphere", size: [5.4, 5, 4.4] },
          shapeAt: [0, -2, 0],
          color: BELLY,
          parts: [
            {
              name: "lantern",
              at: [0, -9, 0.4],
              shape: { kind: "sphere", size: [6.6, 7, 5.4] },
              color: LANTERN,
              surface: "flat",
              parts: [
                {
                  // The light in the lantern: it grows until the next shot.
                  name: "lantern-lit",
                  at: [0, -0.4, 2.6],
                  shape: { kind: "sphere", size: [4.8, 5.2, 3.4] },
                  color: LIT,
                  surface: "flat",
                  outline: false,
                },
              ],
            },
          ],
        },
        ...pair(companionWing("#fff4d6", [3.6, 8, 0.4], -7.5)),
        ...pair({
          // A short wing cover, open as in each flight.
          name: "cover-right",
          at: [2, 1.2, 3.6],
          turn: [0, 0.2, 0.75],
          shape: { kind: "sphere", size: [3, 6, 1.6] },
          shapeAt: [0, -5, 0],
          color: COVER,
        }),
        // The scarf: a thick ring around its neck, and one end that blows in the wind.
        {
          name: "scarf",
          at: [0, 5, 1.4],
          shape: { kind: "sphere", size: [5.8, 2.7, 4.4] },
          color: SCARF,
          parts: [
            ...pair({
              name: "scarf-dot-right",
              at: [2.9, -0.2, 3.7],
              shape: { kind: "sphere", size: [1, 0.9, 0.5] },
              color: DOT,
              surface: "flat",
              outline: false,
            }),
            {
              name: "scarf-end",
              at: [-4.4, -0.6, 2],
              turn: [0, 0, -0.75],
              shape: { kind: "sphere", size: [1.9, 5, 0.9] },
              shapeAt: [0, -4.4, 0],
              color: SCARF,
              parts: [
                {
                  name: "scarf-end-dot",
                  at: [0, -6, 0.8],
                  shape: { kind: "sphere", size: [0.9, 0.9, 0.4] },
                  color: DOT,
                  surface: "flat",
                  outline: false,
                },
              ],
            },
          ],
        },
        {
          name: "head",
          at: [0, 11.4, 1.2],
          shape: { kind: "sphere", size: [7.6, 6.8, 6] },
          color: BODY,
          parts: [
            ...pair({
              name: "eye-right",
              at: [3.4, 1.4, 4],
              shape: { kind: "sphere", size: [3.2, 3.7, 2.4] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.5, 0.7, 1.9],
                  shape: { kind: "sphere", size: [2, 2.5, 0.8] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                  parts: [
                    {
                      name: "spark-right",
                      at: [0.6, 1, 0.8],
                      shape: { kind: "sphere", size: [0.7, 0.7, 0.3] },
                      color: EYE,
                      surface: "flat",
                      outline: false,
                    },
                  ],
                },
              ],
            }),
            ...pair({
              name: "cheek-right",
              at: [5.2, -2.4, 3.4],
              shape: { kind: "sphere", size: [1.4, 1, 0.8] },
              color: CHEEK,
              surface: "flat",
              outline: false,
            }),
            ...pair({
              name: "antenna-right",
              at: [2.6, 5.4, 1.5],
              turn: [0, 0, -0.45],
              shape: { kind: "capsule", radius: 0.7, length: 4.4 },
              shapeAt: [0, 2.8, 0],
              color: COVER,
              parts: [
                {
                  name: "antenna-tip-right",
                  at: [0, 6, 0],
                  shape: { kind: "sphere", size: [1.6, 1.6, 1.6] },
                  color: LANTERN,
                  surface: "flat",
                },
              ],
            }),
          ],
        },
      ],
    },
  ],
};

/** A part that swings around its joint. */
function swingAt(time: number) {
  return (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
}

function hover(input: FigureInput, time: number): Pose {
  const swing = swingAt(time);
  // It blinks each few seconds: the eyes get flat for a moment.
  const blink = time % 3.4 < 0.12 ? 0.15 : 1;
  return addPoses(
    {
      torso: { turn: [0, 0, wave(time, 0.7) * 0.07 - input.lean[0] * 0.22] },
      abdomen: { turn: [0, 0, wave(time, 0.9, 0.3) * 0.12] },
      head: { turn: [0, 0, wave(time, 0.5, 0.2) * 0.1] },
    },
    bothSides("antenna-right", swing(1.2, 0, 0.18), swing(1.2, 0.4, 0.18)),
    bothSides("eye-right", { grow: [1, blink, 1] }),
  );
}

/** What only the firefly has: its fast wings, their covers, its legs, its scarf, and the lantern with its light. */
function ownParts(light: number, time: number): Pose {
  const swing = swingAt(time);
  return {
    ...bothSides("wing-right", {
      turn: [0, wave(time, 21) * 0.9, wave(time, 21, 0.25) * 0.12],
    }),
    ...bothSides("leg-front-right", swing(1.1, 0, 0.14), swing(1.1, 0.5, 0.14)),
    ...bothSides("cover-right", swing(10, 0, 0.04), swing(10, 0.5, 0.04)),
    ...bothSides("leg-rear-right", swing(1.1, 0.5, 0.14), swing(1.1, 1, 0.14)),
    "scarf-end": { turn: [0, 0, wave(time, 2.3) * 0.3] },
    lantern: { grow: 0.9 + 0.16 * light },
    "lantern-lit": { grow: 0.35 + 0.75 * light },
  };
}

/** The parts that only one companion has, by its light from 0 (just after a shot) to 1 (full), and the time. */
type OwnParts = (light: number, time: number) => Pose;

/** The joy of a companion, at this time of the motion. */
type Joy = (t: number) => Pose;

/** The firefly leaps for joy: it turns around itself, and comes nearer. */
function leap(t: number): Pose {
  const near = keys(
    [
      [0, 1],
      [0.45, 1.35],
      [JOY_SECONDS, 1],
    ],
    t,
  );
  const part = Math.min(t / JOY_SECONDS, 1);
  return { torso: { turn: [0, 0, 2 * Math.PI * ease(part)], grow: near } };
}

/** What makes a companion move in its own way. */
type Character = {
  own: OwnParts;
  joy: Joy;
  /** How fast it sways and looks around: 1 is the firefly. */
  pace: number;
};

/** The motions of a companion. */
function pose(input: FigureInput, { own, joy, pace }: Character): FigurePose {
  const t = input.motionTime;
  const base = addPoses(hover(input, input.time * pace), own(input.light ?? 1, input.time));
  switch (input.motion) {
    case "shoot": {
      // The shot pushes the small body back, and squashes it.
      const kick = 1 - ease(t / 0.25);
      return {
        parts: addPoses(base, {
          torso: { move: [0, -4 * kick, 0], grow: [1 + 0.14 * kick, 1 - 0.14 * kick, 1] },
        }),
        flash: 0,
      };
    }
    case "joy":
      return { parts: addPoses(base, joy(t)), flash: 0 };
    default:
      return { parts: base, flash: 0 };
  }
}

/** A companion with this shape and character. All of them shoot in the same way. */
export function companionFigure({
  name,
  label,
  root: shape,
  own,
  joy = leap,
  pace = 1,
}: {
  name: string;
  label: string;
  root: Part;
  own: OwnParts;
  joy?: Joy;
  pace?: number;
}): Figure {
  return {
    name,
    label,
    spec: { root: shape },
    motions: [
      { name: "hover", label: "Schweben", seconds: null },
      { name: "shoot", label: "Schießen", seconds: 0.25 },
      { name: "joy", label: "Freude", seconds: JOY_SECONDS },
    ],
    pose: (input) => pose(input, { own, joy, pace }),
  };
}

export const companion = companionFigure({
  name: "companion",
  label: "Kleines Glühwürmchen",
  root,
  own: ownParts,
});
