import { WEAVER_COCOON, WEAVER_NET } from "../content/greatweaver.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, ease, wave, type Pose } from "./pose.ts";

// What the Great Weaver throws, and her young, seen from above. Each one is made of few painted pictures: there can be many of
// them at a time.

/** A part that is only a picture. */
const picture = (
  name: string,
  shape: Extract<NonNullable<Part["shape"]>, { kind: "picture" }>["picture"],
  size: [number, number],
  z = 0,
): Part => ({
  name,
  at: [0, 0, z],
  shape: { kind: "picture", picture: shape, width: size[0], height: size[1] },
});

/** It bursts: it gets larger, and it is gone. */
function burst(input: FigureInput, seconds: number): FigurePose {
  const out = ease(input.motionTime / seconds);
  return {
    parts: { figure: { grow: (1 + 0.5 * out) * (1 - out), turn: [0, 0, 0.5 * out] } },
    flash: 1 - out,
  };
}

/** A hit pushes it together for a moment. */
function shaken(input: FigureInput, pose: Pose): FigurePose {
  if (input.motion !== "hit") return { parts: pose, flash: 0 };
  const back = 1 - ease(input.motionTime / 0.22);
  return {
    parts: addPoses(pose, {
      figure: {
        grow: [1 + 0.07 * back, 1 - 0.09 * back, 1],
        turn: [0, 0, 0.05 * back * wave(input.motionTime, 14)],
      },
    }),
    flash: 0.6 * back,
  };
}

const NET_SIZE = 2 * WEAVER_NET.radius + 34;

export const weaverNet: Figure = {
  name: "weavernet",
  label: "Fangnetz der Weberin",
  spec: { root: { name: "figure", parts: [picture("net", "weaver-net", [NET_SIZE, NET_SIZE])] } },
  motions: [
    { name: "lie", label: "Liegen", seconds: null },
    { name: "fly", label: "Flug", seconds: null },
    { name: "fade", label: "Vergehen", seconds: WEAVER_NET.fadeSeconds },
    { name: "hit", label: "Treffer", seconds: 0.22 },
    { name: "death", label: "Zerreißen", seconds: 0.5 },
  ],
  pose: (input) => {
    const { motion, motionTime, time } = input;
    if (motion === "death") return burst(input, 0.35);
    // In the air it is a turning ball. On the web it opens with a snap.
    if (motion === "fly")
      return { parts: { figure: { grow: 0.42, turn: [0, 0, 9 * time] } }, flash: 0 };
    if (motion === "fade")
      return { parts: { figure: { grow: 1 - 0.3 * ease(motionTime / 0.5) } }, flash: 0 };
    const open = motion === "lie" ? Math.min(motionTime / 0.22, 1) : 1;
    const snap = 0.42 + 0.58 * ease(open) + 0.12 * Math.sin(Math.PI * open);
    return shaken(input, {
      figure: {
        grow: [snap * (1 + 0.012 * wave(time, 0.8)), snap * (1 + 0.012 * wave(time, 0.7, 0.4)), 1],
      },
    });
  },
};

export const weaverCocoon: Figure = {
  name: "weavercocoon",
  label: "Kokon der Weberin",
  spec: { root: { name: "figure", parts: [picture("cocoon", "weaver-cocoon", [74, 100])] } },
  motions: [
    { name: "ripen", label: "Reifen", seconds: null },
    { name: "fly", label: "Flug", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.22 },
    { name: "death", label: "Platzen", seconds: 0.5 },
  ],
  pose: (input) => {
    const { motion, motionTime, time } = input;
    if (motion === "death") return burst(input, 0.35);
    if (motion === "fly")
      return { parts: { figure: { grow: 0.55, turn: [0, 0, 7 * time] } }, flash: 0 };
    const ripe = input.ripe ?? (motionTime / WEAVER_COCOON.ripeSeconds) % 1;
    // It kicks in jerks, more and more. At the end it swells.
    const jerk = Math.max(wave(time, 1.1 + 1.6 * ripe), 0) ** 3 * (0.3 + 0.9 * ripe);
    const swell = 0.1 * ease((ripe - 0.7) / 0.3);
    return shaken(input, {
      figure: {
        turn: [0, 0, 0.09 * jerk * wave(time, 13)],
        grow: [1 + swell + 0.06 * jerk * wave(time, 9), 1 + swell - 0.05 * jerk, 1],
      },
    });
  },
};

export const weaverling: Figure = {
  name: "weaverling",
  label: "Junges der Weberin",
  spec: {
    root: {
      name: "figure",
      parts: [
        picture("legs-0", "weaverling-legs-0", [60, 52]),
        picture("legs-1", "weaverling-legs-1", [60, 52], 0.4),
        picture("young", "weaverling", [30, 40], 1.4),
      ],
    },
  },
  motions: [
    { name: "run", label: "Laufen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose: (input) => {
    if (input.motion === "death") return burst(input, 0.3);
    // Its two sets of legs swing against each other.
    const step = wave(input.time, 6.5);
    return shaken(input, {
      "legs-0": { turn: [0, 0, 0.2 * step], move: [0, 1.4 * step, 0] },
      "legs-1": { turn: [0, 0, -0.2 * step], move: [0, -1.4 * step, 0] },
      young: { turn: [0, 0, 0.06 * step] },
    });
  },
};
