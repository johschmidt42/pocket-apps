import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, clamp, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// A hot kernel of corn out of the pan: the form of a drop with a flat tip, dark red as an ember, with cracks that glow. It
// turns as it flies. It is not yellow: golden things are pollen in this game. The kernel that splits has three lobes with
// glowing seams between them (input `earth` 1); a big one has a thick black crust (2); the giant one is a hot lump with an
// angry face (3). The steam in it swells it before it splits (input `ripe`), and a hurt one cracks open (input `wear`).

const SHELL = "#b5351b";
const SHELL_LIGHT = "#e8622a";
const CRUST = "#4a1a12";
const HOT = "#ffa347";
const WHITE_HOT = "#fff0c4";
const TIP = "#f2d6ae";
const EYE = "#fff4d8";
const PUPIL = "#2a0d08";

/** The kinds of kernels, by the input `earth`. Only the parts of the own kind show. */
const KINDS = ["small", "split", "big", "giant"] as const;

/** A glowing crack on the shell: a thin, bright line that stands a little out of it. */
function crack(name: string, at: Vec3, turn: number, length: number): Part {
  return {
    name,
    at,
    turn: [0, 0, turn],
    shape: { kind: "sphere", size: [1.5, length, 1.2] },
    color: HOT,
    surface: "flat",
    outline: false,
  };
}

/** The drop: round at the bottom, with a pale flat tip at the top. */
function drop(prefix: string, radius: number, color: string): Part[] {
  return [
    {
      name: `${prefix}-shell`,
      shape: { kind: "sphere", size: [radius, radius * 1.05, radius * 0.8] },
      color,
      shine: 0.7,
      parts: [
        {
          name: `${prefix}-neck`,
          at: [0, radius * 0.62, 0],
          shape: { kind: "sphere", size: [radius * 0.66, radius * 0.72, radius * 0.6] },
          color,
          shine: 0.7,
        },
        {
          name: `${prefix}-tip`,
          at: [0, radius * 1.22, 0],
          shape: { kind: "sphere", size: [radius * 0.36, radius * 0.26, radius * 0.34] },
          color: TIP,
        },
        {
          name: `${prefix}-light`,
          at: [-radius * 0.36, -radius * 0.1, radius * 0.62],
          turn: [0, 0, 0.35],
          shape: { kind: "sphere", size: [radius * 0.28, radius * 0.5, radius * 0.16] },
          color: SHELL_LIGHT,
          outline: false,
        },
      ],
    },
  ];
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "turning",
      parts: [
        {
          name: "kind-small",
          parts: [
            ...drop("small", 19, SHELL),
            crack("small-crack-1", [5, -3, 15], 0.5, 8),
            crack("small-crack-2", [8, 4, 13], -0.5, 5),
          ],
        },
        {
          name: "kind-split",
          parts: [
            ...[0, 1, 2].map((index): Part => {
              const turn = (index / 3) * 2 * Math.PI;
              return {
                name: `lobe-${String(index + 1)}`,
                turn: [0, 0, turn],
                parts: [
                  {
                    name: `lobe-ball-${String(index + 1)}`,
                    at: [0, 12, 0],
                    shape: { kind: "sphere", size: [13.5, 16, 13] },
                    color: SHELL,
                    shine: 0.7,
                  },
                ],
              };
            }),
            ...[0, 1, 2].map((index): Part => {
              const turn = ((index + 0.5) / 3) * 2 * Math.PI;
              return {
                name: `seam-${String(index + 1)}`,
                turn: [0, 0, turn],
                parts: [crack(`seam-line-${String(index + 1)}`, [0, 10, 12], 0, 11)],
              };
            }),
            {
              name: "split-heart",
              at: [0, 0, 13],
              shape: { kind: "sphere", size: [5, 5, 2] },
              color: WHITE_HOT,
              surface: "flat",
              outline: false,
            },
          ],
        },
        {
          name: "kind-big",
          parts: [
            ...drop("big", 19, SHELL),
            ...[0.3, 1.5, 2.8, 4, 5.2].map((turn, index): Part => ({
              name: `crust-${String(index + 1)}`,
              at: [Math.cos(turn) * 11, Math.sin(turn) * 11 - 1, 11],
              turn: [0, 0, turn],
              shape: { kind: "sphere", size: [5.4, 7.2, 3.4] },
              color: CRUST,
              shine: 0.3,
            })),
            crack("big-crack-1", [0, 0, 15.4], 0.4, 6),
            crack("big-crack-2", [1, -1, 15.4], -1, 6),
          ],
        },
        {
          name: "kind-giant",
          parts: [
            ...drop("giant", 19, SHELL),
            ...[0.15, 1.2, 1.95, 3, 3.9, 5.5].map((turn, index): Part => ({
              name: `plate-${String(index + 1)}`,
              at: [Math.cos(turn) * 14.6, Math.sin(turn) * 14.8, 7],
              turn: [0, 0, turn],
              shape: { kind: "sphere", size: [3.6, 5.6, 3.4] },
              color: CRUST,
              shine: 0.3,
            })),
          ],
        },
      ],
    },
    {
      // The face of the giant one does not turn with it.
      name: "face",
      at: [0, -1, 15],
      parts: [
        ...[-1, 1].map((side): Part => {
          const name = side === 1 ? "right" : "left";
          return {
            name: `eye-${name}`,
            at: [side * 5, 1.4, 0.6],
            shape: { kind: "sphere", size: [3.3, 3.5, 1.6] },
            color: EYE,
            parts: [
              {
                name: `pupil-${name}`,
                at: [-side * 0.6, -1, 1.4],
                shape: { kind: "sphere", size: [1.25, 1.5, 0.6] },
                color: PUPIL,
                surface: "flat",
                outline: false,
              },
              {
                name: `brow-${name}`,
                at: [-side * 0.3, 3, 1.5],
                turn: [0, 0, side * 1.95],
                shape: { kind: "capsule", radius: 0.95, length: 5.4 },
                color: CRUST,
              },
            ],
          };
        }),
        {
          name: "mouth",
          at: [0, -6, 0.2],
          shape: { kind: "sphere", size: [5, 2.1, 1.2] },
          color: PUPIL,
          outline: false,
          parts: [
            {
              name: "mouth-glow",
              at: [0, -0.5, 0.8],
              shape: { kind: "sphere", size: [3.6, 1.1, 0.6] },
              color: HOT,
              surface: "flat",
              outline: false,
            },
          ],
        },
      ],
    },
  ],
};

/** Only the parts of the kind of the kernel show. */
function kindPose(earth: number): Pose {
  const parts: Pose = { face: { grow: earth === 3 ? 1 : 0 } };
  KINDS.forEach((kind, index) => {
    parts[`kind-${kind}`] = { grow: index === earth ? 1 : 0 };
  });
  return parts;
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  const earth = input.earth ?? 0;
  const ripe = input.ripe ?? 0;
  const wear = input.wear ?? 0;
  const giant = earth === 3;
  // It turns as it flies. The giant one only rocks: the player sees its face.
  const turn = giant ? wave(input.time, 0.35) * 0.1 : input.time * (earth === 2 ? 1.3 : 3.1);
  const beat = wave(input.time, 3 + 6 * ripe + 3 * wear) * (0.035 + 0.1 * ripe + 0.05 * wear);
  const swell = 1 + 0.22 * ripe + 0.12 * wear;
  const flying = addPoses(kindPose(earth), {
    turning: { turn: [0, 0, turn] },
    body: { grow: [swell + beat, swell - beat, 1] },
    "split-heart": { grow: 1 + 1.4 * ripe },
    mouth: { grow: [1, 1 + 0.35 * wave(input.time, 1.7) + 0.6 * wear, 1] },
  });
  const blink = ripe > 0 && wave(input.time, 9) > 0 ? 0.55 * ripe : 0;
  switch (input.motion) {
    case "hit": {
      const dent = 1 - ease(t / 0.18);
      return {
        parts: addPoses(flying, { body: { grow: [1 + 0.12 * dent, 1 - 0.12 * dent, 1] } }),
        flash: clamp(dent * 0.75 + blink, 0, 1),
      };
    }
    case "death": {
      // The shell breaks: the popcorn takes its place (`popcorn-view.ts`).
      const grow = keys(
        [
          [0, 1],
          [0.05, 1.35],
          [0.1, 0],
        ],
        t,
      );
      return { parts: addPoses(flying, { body: { grow } }), flash: 1 - ease(t / 0.1) };
    }
    default:
      return { parts: flying, flash: blink };
  }
}

export const kernel: Figure = {
  name: "kernel",
  label: "Heißes Maiskorn",
  spec: { root },
  motions: [
    { name: "fly", label: "Fliegen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.18 },
    { name: "death", label: "Platzen", seconds: 0.5 },
  ],
  pose,
};
