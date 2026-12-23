import { bossEye, face, FURIOUS, PROUD } from "./boss-face.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, wave, type Pose } from "./pose.ts";

// A small black bee of the gang of the Black Biker (`models/blackbiker.ts`), seen from above. Its front is at -y. It wears a
// dull red bandana, so that the player sees the small one before the dark ground of the field.

const BODY = "#1f1a29";
const LIT = "#4b4163";
const CLOTH = "#9c3a38";
const CLOTH_DARK = "#6f2426";
const DOT = "#e6d3c0";
const WING = "#8576ad";
const LEG = "#17131d";

const EYES = 0.42;

function wing(name: string, y: number, turn: number, length: number): Part {
  return {
    name: `${name}-right`,
    at: [6, y, 7],
    turn: [0, 0, turn],
    shape: { kind: "sphere", size: [length, 4.6, 0.6] },
    shapeAt: [length, 1.6, 0],
    color: WING,
    surface: "wing",
    outline: false,
  };
}

const root: Part = {
  name: "figure",
  parts: [
    ...[-0.6, 0.05, 0.7].flatMap((turn, index) =>
      pair({
        name: `leg-${String(index)}-right`,
        at: [7, -4 + index * 5, 0],
        turn: [0, 0, -Math.PI / 2 - turn],
        shape: { kind: "capsule", radius: 1.4, length: 9 },
        shapeAt: [0, 4, 0],
        color: LEG,
      }),
    ),
    {
      name: "abdomen",
      at: [0, 7, 2],
      shape: { kind: "sphere", size: [10.4, 13, 8] },
      shapeAt: [0, 8, 0],
      color: BODY,
      shine: 0,
      parts: [
        {
          // The lacquer of the biker, smaller.
          name: "tank",
          at: [0, 8, 8.2],
          shape: { kind: "picture", picture: "biker-tank", width: 22.6, height: 28.6 },
          outline: false,
        },
      ],
    },
    {
      name: "thorax",
      at: [0, 0, 4],
      shape: { kind: "sphere", size: [10.6, 10, 8] },
      color: BODY,
      shine: 0,
      parts: [
        {
          name: "thorax-lit",
          at: [-2.4, -1.6, 4.6],
          shape: { kind: "sphere", size: [5.6, 5, 3.4] },
          color: LIT,
          outline: false,
        },
        ...Array.from({ length: 14 }, (_, index): Part => {
          const angle = (2 * Math.PI * index) / 14;
          return {
            name: `tuft-${String(index)}`,
            at: [Math.cos(angle) * 10, Math.sin(angle) * 9.4, 0],
            turn: [0, 0, angle - Math.PI / 2],
            shape: { kind: "cone", radius: 1.4, length: 4 },
            color: BODY,
            outline: false,
          };
        }),
      ],
    },
    ...pair(wing("hindwing", 3, 0.75, 9)),
    ...pair(wing("forewing", -1, 0.4, 13)),
    {
      name: "head",
      at: [0, -12, 6],
      shape: { kind: "sphere", size: [8, 6.8, 6.4] },
      color: BODY,
      parts: [
        {
          // The bandana, with two ends that flap behind it.
          name: "cloth",
          at: [0, 1.9, 1.8],
          shape: { kind: "sphere", size: [8.3, 5, 5.8] },
          color: CLOTH,
          shine: 0.1,
          outline: false,
          parts: [
            ...[
              [-3.6, 0.4],
              [0, 1.8],
              [3.6, 0.4],
            ].map(([x = 0, y = 0], index): Part => ({
              name: `dot-${String(index)}`,
              at: [x, y, 5.1],
              shape: { kind: "sphere", size: [0.8, 0.7, 0.6] },
              color: DOT,
              outline: false,
            })),
            ...pair({
              name: "knot-right",
              at: [0.8, 4, 2],
              turn: [0, 0, -0.45],
              shape: { kind: "cone", radius: 1.7, length: 7 },
              shapeAt: [0, 2.6, 0],
              shapeTurn: [0, 0, Math.PI],
              color: CLOTH_DARK,
              outline: false,
            }),
          ],
        },
        ...pair(bossEye([3.7, -2.4, 4], BODY, EYES)),
        ...pair({
          name: "brow-right",
          at: [3.9, 0.8, 7.6],
          turn: [0, 0, -1.3],
          shape: { kind: "capsule", radius: 1, length: 4.4 },
          color: "#0c0a10",
          outline: false,
        }),
        ...pair({
          name: "jaw-right",
          at: [2.4, -6, 0.6],
          turn: [0, 0, 2.7],
          shape: { kind: "cone", radius: 1.4, length: 4 },
          shapeAt: [0, 1.4, 0],
          color: "#8a5a4a",
          outline: false,
        }),
      ],
    },
  ],
};

function buzz(time: number, sweep: number): Pose {
  const beat = wave(time, 18);
  return addPoses(
    bothSides("forewing-right", { turn: [0, -0.3 - 0.4 * beat, sweep] }),
    bothSides("hindwing-right", { turn: [0, -0.2 + 0.35 * beat, sweep * 0.6] }),
    bothSides(
      "knot-right",
      { turn: [0, 0, 0.3 * wave(time, 4)] },
      { turn: [0, 0, 0.3 * wave(time, 4, 0.4)] },
    ),
  );
}

function pose(input: FigureInput): FigurePose {
  const { time, motionTime: t } = input;
  switch (input.motion) {
    case "ride":
      return {
        parts: addPoses(face(input, PROUD, EYES), buzz(time, 0.45), {
          figure: { move: [0.6 * wave(time, 19), 0, 0], turn: [0, 0.1 * wave(time, 1.3), 0] },
        }),
        flash: 0,
      };
    case "aim": {
      // It pulls back and shakes before it darts.
      const back = ease(t / 0.3);
      return {
        parts: addPoses(face(input, FURIOUS, EYES), buzz(time, 0.7 * back), {
          figure: {
            move: [0.9 * back * wave(time, 21), 5 * back, 0],
            grow: [1 + 0.1 * back, 1 - 0.08 * back, 1],
          },
        }),
        flash: 0,
      };
    }
    case "dart":
      return {
        parts: addPoses(face(input, FURIOUS, EYES), buzz(time, 0.8), {
          figure: { grow: [0.88, 1.12, 1] },
        }),
        flash: 0,
      };
    case "hit":
      return {
        parts: addPoses(face(input, FURIOUS, EYES), buzz(time, 0.1), {
          figure: { grow: 1 + 0.14 * (1 - ease(t / 0.18)) },
        }),
        flash: 1 - ease(t / 0.18),
      };
    case "death": {
      const part = ease(t / 0.5);
      return {
        parts: addPoses(buzz(time, 0.2), {
          figure: { turn: [0, 0, 7 * t], grow: Math.max(1 + 0.2 * part - 1.2 * part * part, 0) },
        }),
        flash: Math.max(0.7 - 2 * t, 0),
      };
    }
    default:
      return {
        parts: addPoses(face(input, PROUD, EYES), buzz(time, 0.25), {
          figure: { turn: [0, -0.3, 0], move: [0.4 * wave(time, 17), 0, 0] },
        }),
        flash: 0,
      };
  }
}

export const bikerBee: Figure = {
  name: "bikerbee",
  label: "Brummer der Bande",
  spec: { root, shine: 0.1 },
  motions: [
    { name: "circle", label: "Kreisen", seconds: null },
    { name: "ride", label: "Im Keil", seconds: null },
    { name: "aim", label: "Zielen", seconds: null },
    { name: "dart", label: "Durchschießen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.18 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
