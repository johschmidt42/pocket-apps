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

// The earwig, the fourth enemy: a brown beetle-like insect with short, hard wing covers and pincers at the end
// of its back part. The player sees it from above, as the mosquito: +y is forward (its head), +z is up to the
// camera. The view turns the whole figure. Thus no pose moves the top part "body". The poses move "torso" and
// the parts under it.
// Under the short wing covers, the earwig folds its large wings many times, like a fan. It mostly crawls, as
// real earwigs do. Only for its attack it opens the wings: two big, bright fans. Then it curls its back part over
// its back, so that the pincers point forward, over its head. Real earwigs do this when they defend themselves.

const HEAD = "#3b1d12";
const BODY = "#5c2c18";
const COVER = "#9a5228";
const RING = "#43200f";
const PINCER = "#7c3b1d";
const LEG = "#c99a58";
const FAN = "#f2e7cf";
const EYE = "#fffdf2";
const PUPIL = "#14141a";

/** A short leg of two parts. The angles are for the right side: a negative angle points out to the right. */
function leg(name: string, at: Vec3, upper: number, lower: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius: 0.8, length: 7 },
    shapeAt: [0, 4, 0],
    color: LEG,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, 8, 0],
        turn: [0, 0, lower],
        shape: { kind: "capsule", radius: 0.65, length: 8 },
        shapeAt: [0, 4.5, 0],
        color: LEG,
      },
    ],
  };
}

/** A dark ring around the back part. `size` is a little larger than the back part at this place. */
function ring(number: number, y: number, width: number, height: number): Part {
  return {
    name: `ring-${String(number)}`,
    at: [0, y, 0],
    shape: { kind: "sphere", size: [width, 1.2, height] },
    color: RING,
    outline: false,
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(leg("front", [3.5, 7, -1.5], -0.6, 0.5)),
        ...pair(leg("mid", [4, 2.5, -1.5], -1.6, -0.4)),
        ...pair(leg("rear", [3.8, -1.5, -1.5], -2.4, -0.3)),
        ...pair({
          // The big wing, folded like a fan. It lies under the wing cover and opens to the side and back.
          name: "fan-right",
          at: [2.5, -1, 1.2],
          turn: [0, 0, 0.35],
          shape: { kind: "sphere", size: [15, 12, 0.4] },
          shapeAt: [8, -6, 0],
          color: FAN,
          surface: "wing",
        }),
        {
          // The back part with its rings. It turns at its front end: for an attack it curls over the back.
          name: "abdomen",
          at: [0, -5, 0.5],
          shape: { kind: "sphere", size: [5.6, 13, 4] },
          shapeAt: [0, -11, 0],
          color: BODY,
          parts: [
            ring(1, -6, 5.5, 3.9),
            ring(2, -11, 5.3, 3.8),
            ring(3, -16, 4.7, 3.4),
            ring(4, -20.5, 3.8, 2.8),
            {
              name: "tail",
              at: [0, -23, 0],
              parts: [
                ...pair({
                  // A pincer: it points back and curves in at its tip.
                  name: "pincer-right",
                  at: [1.5, 0, 0],
                  turn: [0, 0, 0.28],
                  shape: { kind: "capsule", radius: 1.2, length: 11 },
                  shapeAt: [0, -6, 0],
                  color: PINCER,
                  parts: [
                    {
                      name: "pincer-tip-right",
                      at: [0, -11.5, 0],
                      turn: [0, 0, -0.95],
                      shape: { kind: "cone", radius: 1.1, length: 6.5 },
                      shapeAt: [0, -3.2, 0],
                      color: PINCER,
                      outline: false,
                    },
                  ],
                }),
              ],
            },
          ],
        },
        ...pair({
          // The short, hard wing cover: the armor. Stones bounce off it while it is closed.
          name: "cover-right",
          at: [0.2, 3, 2.2],
          shape: { kind: "sphere", size: [3.4, 6.5, 2.4] },
          shapeAt: [2.8, -3.5, 0],
          color: COVER,
        }),
        {
          name: "neck-shield",
          at: [0, 7.5, 1],
          shape: { kind: "sphere", size: [5.4, 4, 3.2] },
          color: BODY,
        },
        {
          name: "head",
          at: [0, 12, 0.5],
          shape: { kind: "sphere", size: [5, 5.5, 4] },
          shapeAt: [0, 2, 0],
          color: HEAD,
          parts: [
            ...pair({
              name: "eye-right",
              at: [3.4, 3, 2],
              shape: { kind: "sphere", size: [2.4, 2.8, 2] },
              color: EYE,
              surface: "flat",
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.3, 0.9, 1.4],
                  shape: { kind: "sphere", size: [1.2, 1.4, 0.7] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
              ],
            }),
            ...pair({
              // An angry brow: low at the middle, high at the side.
              name: "brow-right",
              at: [2.8, 5.6, 3.6],
              turn: [0, 0, -1.15],
              shape: { kind: "capsule", radius: 0.75, length: 3.4 },
              color: PUPIL,
              outline: false,
            }),
            ...pair({
              // Short jaws at the front.
              name: "jaw-right",
              at: [1.4, 6.5, 0],
              turn: [0, 0, 0.5],
              shape: { kind: "capsule", radius: 0.6, length: 2.6 },
              shapeAt: [0, 1.4, 0],
              color: HEAD,
            }),
            ...pair({
              // A long antenna of beads, made simple: a thin capsule.
              name: "antenna-right",
              at: [2, 6, 1],
              turn: [0, 0, -0.4],
              shape: { kind: "capsule", radius: 0.45, length: 15 },
              shapeAt: [0, 8, 0],
              color: HEAD,
            }),
          ],
        },
      ],
    },
  ],
};

/** The earwig sits on its stem. Its wings are folded under the covers. It feels with its antennae. */
function cling(input: FigureInput): Pose {
  const { time } = input;
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  // The earwig closes its eyes for a moment, about each 3.6 seconds.
  const blink = (time + 1.1) % 3.6 < 0.11 ? 0.15 : 1;
  return addPoses(
    {
      torso: { move: [0, wave(time, 0.8) * 0.8, 0] },
      abdomen: { turn: [0, 0, wave(time, 0.5) * 0.08] },
      head: { turn: [0, 0, wave(time, 0.4) * 0.08] },
    },
    // The folded fans are nearly gone under the covers.
    bothSides("fan-right", { grow: [0.12, 0.2, 1] }),
    bothSides("eye-right", { grow: [1, blink, 1] }),
    bothSides("antenna-right", swing(0.9, 0, 0.2), swing(0.9, 0.45, 0.2)),
    bothSides("pincer-right", swing(0.6, 0, 0.06), swing(0.6, 0.5, 0.06)),
    // It grips the stem: the legs reach far out.
    bothSides("leg-front-right", { turn: [0, 0, -0.25] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.2] }),
  );
}

/** The earwig runs along its stem: the legs step fast, in two groups of three, and the body wriggles. */
function crawl(input: FigureInput): Pose {
  const { time } = input;
  const step = (phase: number): PartPose => ({ turn: [0, 0, wave(time, 7, phase) * 0.35] });
  return addPoses(
    cling(input),
    {
      torso: { turn: [0, 0, wave(time, 7) * 0.04] },
      abdomen: { turn: [0, 0, wave(time, 7, 0.5) * 0.1] },
    },
    // The front and the rear leg of one side step with the middle leg of the other side.
    bothSides("leg-front-right", step(0), step(0.5)),
    bothSides("leg-mid-right", step(0.5), step(0)),
    bothSides("leg-rear-right", step(0), step(0.5)),
  );
}

/** The earwig flies: the covers stand out, the two fans are open and flicker. */
function fly(input: FigureInput): Pose {
  const { time } = input;
  return addPoses(
    {
      torso: { move: [0, wave(time, 1.4) * 1.2, 0] },
      abdomen: { turn: [wave(time, 1.4, 0.3) * 0.08, 0, wave(time, 0.9) * 0.06] },
    },
    bothSides("cover-right", { turn: [0, -0.35, 0.55] }),
    bothSides("fan-right", {
      turn: [0, wave(time, 26) * 0.35, wave(time, 26, 0.25) * 0.1],
    }),
    bothSides("antenna-right", { turn: [0, 0, 0.25 + wave(time, 1.6) * 0.1] }),
    // The legs hang back in the air.
    bothSides("leg-front-right", { turn: [0, 0, -0.5] }),
    bothSides("leg-mid-right", { turn: [0, 0, -0.3] }),
    bothSides("leg-rear-right", { turn: [0, 0, 0.3] }),
  );
}

/**
 * The attack: the back part curls up and over the back, so that the pincers point forward, over the head.
 * `amount` goes from 0 (at rest) to 1 (curled). `snap` opens and closes the pincers, from -1 to 1.
 */
function curl(amount: number, snap: number): Pose {
  return addPoses(
    { abdomen: { turn: [-2.55 * amount, 0, 0] }, head: { turn: [-0.15 * amount, 0, 0] } },
    bothSides("pincer-right", { turn: [0, 0, (0.15 + 0.3 * snap) * amount] }),
    bothSides("eye-right", { grow: [1, 1 - 0.3 * amount, 1] }),
    bothSides("antenna-right", { turn: [0, 0, 0.35 * amount] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "crawl":
      return { parts: crawl(input), flash: 0 };
    case "fly":
      return { parts: fly(input), flash: 0 };
    case "snap": {
      // It blinks eight times per second, and the pincers snap with each flash.
      const on = wave(t, 8, 0.25) > 0 ? 1 : 0;
      return {
        parts: addPoses(fly(input), curl(ease(t / 0.25), on * 2 - 1)),
        flash: 0.85 * on,
      };
    }
    case "sweep":
      // Pincers first: they stand wide open. The fans sweep back.
      return {
        parts: addPoses(
          fly(input),
          curl(1, 1),
          { torso: { grow: [0.92, 1.12, 1] } },
          bothSides("fan-right", { turn: [0, 0, -0.35] }),
        ),
        flash: 0,
      };
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(cling(input), {
          torso: { grow: [1 + 0.2 * squash, 1 - 0.15 * squash, 1] },
        }),
        flash: squash,
      };
    }
    case "death": {
      // The earwig spins, gets big for a moment and is gone. Its pincers fly apart.
      const size = keys(
        [
          [0, 1],
          [0.12, 1.35],
          [0.5, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          fly(input),
          { torso: { turn: [0, 0, t * 15], grow: size } },
          bothSides("pincer-right", { turn: [0, 0, 0.8 * ease(t / 0.2)] }),
        ),
        flash: 1 - ease(t / 0.2),
      };
    }
    default:
      return { parts: cling(input), flash: 0 };
  }
}

export const earwig: Figure = {
  name: "earwig",
  label: "Ohrwurm",
  spec: { root },
  motions: [
    { name: "cling", label: "Am Halm", seconds: null },
    { name: "crawl", label: "Krabbeln", seconds: null },
    { name: "fly", label: "Fliegen", seconds: null },
    { name: "snap", label: "Zwicken", seconds: null },
    { name: "sweep", label: "Angriff", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
