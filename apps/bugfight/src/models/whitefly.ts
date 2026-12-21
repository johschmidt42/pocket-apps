import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose } from "./pose.ts";

// The whitefly ("Weiße Fliege", Trialeurodes vaporariorum) from above: +y is its head. It is tiny and looks like a small moth:
// four wide wings, dusted with white wax, lie flat over its pale yellow body as a roof. It has red eyes and short antennae.
// The white is a soft gray white, not the bright white of the pollen: the wax is matte, and its edges are a little gray.

export const WHITEFLY_COLORS = {
  wax: "#cbc7bc",
  waxShade: "#9c988e",
  edge: "#aca79c",
  body: "#e9d77a",
  eye: "#a8322a",
  leg: "#d8cfa8",
};
const C = WHITEFLY_COLORS;

/** A wing dusted with wax: a wide oval that lies flat, with a gray edge at its back. */
function wing(
  name: string,
  at: [number, number, number],
  turn: number,
  size: [number, number],
): Part {
  const [width, length] = size;
  return {
    name: `wing-${name}-right`,
    at,
    turn: [0.05, 0, turn],
    shape: { kind: "sphere", size: [width, length, 0.9] },
    shapeAt: [width * 0.15, -length * 0.85, 0],
    color: C.wax,
    shine: 0,
    parts: [
      {
        name: `edge-${name}-right`,
        at: [width * 0.3, -length * 1.55, -0.2],
        shape: { kind: "sphere", size: [width * 0.7, length * 0.22, 0.6] },
        color: C.edge,
        outline: false,
      },
    ],
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair({
          name: "leg-front-right",
          at: [2, 2.5, -1.5],
          turn: [0, 0, -0.6],
          shape: { kind: "capsule", radius: 0.45, length: 5 },
          shapeAt: [0, 2.5, 0],
          color: C.leg,
          outline: false,
        }),
        {
          name: "belly",
          at: [0, -2, -0.5],
          shape: { kind: "sphere", size: [2.6, 5.5, 2.2] },
          color: C.body,
        },
        // The hind wings lie under the front wings and stand out a little at the sides.
        ...pair(wing("hind", [1.4, 0.5, 1.6], 0.42, [4.3, 6.2])),
        ...pair(wing("fore", [1, 2, 2.4], 0.12, [4.6, 7.4])),
        {
          name: "head",
          at: [0, 4.6, 1],
          shape: { kind: "sphere", size: [2.5, 1.9, 1.9] },
          color: C.wax,
          parts: [
            ...pair({
              name: "eye-right",
              at: [1.8, 0.2, 0.4],
              shape: { kind: "sphere", size: [1.1, 1.3, 1.1] },
              color: C.eye,
              shine: 0.7,
              outline: false,
            }),
            ...pair({
              name: "antenna-right",
              at: [0.9, 1.4, 0.5],
              turn: [0, 0, -0.5],
              shape: { kind: "capsule", radius: 0.35, length: 4 },
              shapeAt: [0, 2, 0],
              color: C.leg,
              outline: false,
            }),
          ],
        },
      ],
    },
  ],
};

/** The flight: the four wings beat fast and a little out of step, the tiny body bobs. */
function flight(time: number, beat = 1): Pose {
  return addPoses(
    { torso: { move: [0, wave(time, 2.4) * 0.6, 0], turn: [0, 0, wave(time, 1.6) * 0.12] } },
    bothSides("wing-fore-right", {
      turn: [0, wave(time, 24 * beat) * 0.6, 0.35 + wave(time, 24 * beat, 0.25) * 0.22],
    }),
    bothSides("wing-hind-right", {
      turn: [0, wave(time, 24 * beat, 0.15) * 0.55, 0.45 + wave(time, 24 * beat, 0.4) * 0.2],
    }),
    bothSides("antenna-right", { turn: [0, 0, wave(time, 3.3) * 0.18] }),
  );
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "sink":
      // The cloud is tight: the wings beat harder, the body leans down.
      return {
        parts: addPoses(flight(time, 1.4), { torso: { grow: [1.05, 1.05, 1] } }),
        flash: 0,
      };
    case "hit": {
      const dent = 1 - ease(t / 0.15);
      return {
        parts: addPoses(flight(time), { torso: { grow: [1 + 0.25 * dent, 1 - 0.18 * dent, 1] } }),
        flash: dent * 0.6,
      };
    }
    case "death": {
      // Its wings fold up, a puff of wax, and it tumbles away.
      const fold = ease(t / 0.15);
      const small = keys(
        [
          [0, 1.25],
          [0.4, 0],
        ],
        t,
      );
      return {
        parts: addPoses(
          flight(time, 0.5),
          { torso: { turn: [0, 0, t * 16], grow: clamp(small, 0.001, 2) } },
          bothSides("wing-fore-right", { turn: [0, 0, -0.6 * fold] }),
          bothSides("wing-hind-right", { turn: [0, 0, -0.6 * fold] }),
        ),
        flash: 1 - ease(t / 0.1),
      };
    }
    default:
      return { parts: flight(time), flash: 0 };
  }
}

export const whitefly: Figure = {
  name: "whitefly",
  label: "Weiße Fliege",
  spec: { root, shine: 0.1 },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "sink", label: "Sinken", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.15 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
