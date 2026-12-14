import { PUPA } from "../content/flylord.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { wave } from "./pose.ts";

// A pupa of the Lord of the Flies (`flylord.ts`): the old skin of a maggot, a hard red-brown barrel with rings. It lies
// across its way and rolls down the field, with cream on it. A pink rim shows that it hurts. Before it hatches, it
// shakes, its lid lifts, and red light shines through its cracks. See `PUPA`.

const SHELL = "#8a4423";
const SHELL_DARK = "#4f2413";
const SHELL_LIGHT = "#cf8350";
const CREAM = "#fdf1dc";
const RIM = "#ff2e88";
const INSIDE = "#ff5a4a";

/** The rings of the barrel, from its middle: the place along it and the radius there. */
const RINGS = [-27, -18, -9, 0, 9, 18, 27];

const radiusAt = (x: number): number => 23 * Math.sqrt(Math.max(1 - (x / 42) ** 2, 0));

const root: Part = {
  name: "body",
  parts: [
    {
      name: "rim",
      at: [0, 0, -26],
      shape: { kind: "sphere", size: [44, 28, 2] },
      color: RIM,
      surface: "flat",
      outline: false,
      flash: false,
    },
    {
      // It turns around its length: `rollX` in the input.
      name: "barrel",
      shape: { kind: "sphere", size: [39, 23, 23] },
      color: SHELL,
      surface: "soft",
      shine: 0.7,
      parts: [
        ...RINGS.map((x, index): Part => ({
          name: `ring-${String(index)}`,
          at: [x, 0, 0],
          turn: [0, Math.PI / 2, 0],
          shape: { kind: "torus", radius: radiusAt(x) - 0.2, tube: 1.5 },
          color: SHELL_DARK,
          outline: false,
        })),
        // The two dark buttons at its back end: a real pupa breathes through them.
        ...[-4, 4].map((y, index): Part => ({
          name: `button-${String(index)}`,
          at: [-37, y, 2],
          shape: { kind: "sphere", size: [3, 2.6, 2.6] },
          color: SHELL_DARK,
        })),
        // Cream that sticks to it: the player sees the barrel turn.
        ...[
          { x: 13, angle: 0.4, size: 6 },
          { x: -13, angle: 2.4, size: 7 },
          { x: 2, angle: 4.4, size: 5 },
        ].map(({ x, angle, size }, index): Part => ({
          name: `cream-${String(index)}`,
          at: [x, Math.sin(angle) * 21, Math.cos(angle) * 21],
          shape: { kind: "sphere", size: [size, size * 0.8, size * 0.8] },
          color: CREAM,
          shine: 0.7,
          outline: false,
        })),
      ],
    },
    // The gloss stays on top: the light does not turn with the barrel.
    {
      name: "gloss",
      at: [-4, 10, 21],
      turn: [0, 0, Math.PI / 2 + 0.06],
      shape: { kind: "capsule", radius: 1.8, length: 34 },
      color: SHELL_LIGHT,
      outline: false,
    },
    {
      name: "crack",
      at: [24, 0, 20],
      turn: [0, 0, 0.2],
      shape: { kind: "capsule", radius: 2.4, length: 26 },
      color: INSIDE,
      surface: "flat",
      outline: false,
    },
  ],
};

function animate(input: FigureInput): FigurePose {
  const { motion, motionTime } = input;
  const barrel = {
    turn: [-(input.rollX ?? motionTime * 4), 0, 0] satisfies [number, number, number],
  };
  if (motion === "ripen") {
    const part = Math.min(motionTime / PUPA.warnSeconds, 1);
    const shake = wave(motionTime, 14) * part;
    return {
      parts: {
        barrel,
        body: { move: [3 * shake, 0, 0], turn: [0, 0, 0.12 * shake], grow: 1 + 0.12 * part },
        crack: { grow: [0.5 + part, 1, 1] },
      },
      flash: wave(motionTime, 4) > 0.2 ? 0.3 : 0,
    };
  }
  if (motion === "death") {
    const part = Math.min(motionTime / 0.5, 1);
    return {
      parts: {
        barrel,
        body: { grow: [1 + 0.5 * part, Math.max(1 - 1.4 * part, 0), 1] },
        crack: { grow: 1 + part },
      },
      flash: 0.8 * (1 - part),
    };
  }
  return { parts: { barrel, crack: { grow: 0 } }, flash: 0 };
}

/** A pupa as a figure for the view, the viewer and the tests. */
export const pupa: Figure = {
  name: "pupa",
  label: "Fliegenpuppe",
  spec: { root, shine: 0.4 },
  motions: [
    { name: "roll", label: "Rollen", seconds: null },
    { name: "ripen", label: "Reifen", seconds: PUPA.warnSeconds },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose: animate,
};
