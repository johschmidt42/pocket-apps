import type { SpecialWeapon } from "../content/weapons.ts";
import type { Figure, FigurePose, Part } from "./model.ts";
import type { Vec3 } from "./pose.ts";

// The special weapons of Seven: the chestnut rocket, the silk bomb and the snowberries. The game shows them in their flight, and the
// setup screen shows the chosen one on its stand. +z is up to the camera. The views turn them.

const SHELL = "#5d9a2c";
const SPINE = "#cfe27a";
const NUT = "#7a3a17";
const NUT_SHINE = "#b8642c";
const HILUM = "#e6cf9c";
const SILK = "#f7f4ec";
const THREAD = "#ffffff";
/** Teal is the color of the mechanic, who made the silk bomb. */
const TEAL = "#17a59c";

/** The radius of the shell and of the ball of silk. */
const RADIUS = 11;

/** The still pose: the views turn the figure. */
function still(): FigurePose {
  return { parts: {}, flash: 0 };
}

/**
 * `count` directions that spread evenly over a ball (a Fibonacci spiral). The directions near +z are left out: there,
 * the shell is open, and the nut shows.
 */
function spread(count: number): Vec3[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const directions: Vec3[] = [];
  for (let index = 0; index < count; index++) {
    const z = 1 - (2 * (index + 0.5)) / count;
    const ring = Math.sqrt(1 - z * z);
    const angle = golden * index;
    if (z > 0.72) continue;
    directions.push([Math.cos(angle) * ring, Math.sin(angle) * ring, z]);
  }
  return directions;
}

/** One spine of the shell: a cone that points out of the ball. */
function spine(direction: Vec3, index: number): Part {
  const [x, y, z] = direction;
  return {
    name: `spine-${String(index)}`,
    at: [x * RADIUS * 0.92, y * RADIUS * 0.92, z * RADIUS * 0.92],
    face: direction,
    // The cone points along +y. The turn makes it point along +z: out of the ball.
    shape: { kind: "cone", radius: 1.5, length: 7 },
    shapeAt: [0, 0, 3],
    shapeTurn: [Math.PI / 2, 0, 0],
    color: SPINE,
    outline: false,
  };
}

/**
 * The chestnut rocket: a spiky green shell. It is open at the top, and the glossy brown nut with its light eye
 * shows. A brass ring at the bottom holds the fuse.
 */
const rocket: Figure = {
  name: "special-rocket",
  label: "Kastanien-Rakete",
  spec: {
    root: {
      name: "body",
      shape: { kind: "sphere", size: [RADIUS, RADIUS, RADIUS * 0.92] },
      color: SHELL,
      parts: [
        {
          name: "nut",
          at: [0, 0, RADIUS * 0.45],
          shape: { kind: "sphere", size: [7.2, 7.2, 5.6] },
          color: NUT,
          parts: [
            {
              name: "nut-shine",
              at: [-2.4, 2.4, 4.4],
              shape: { kind: "sphere", size: [2.2, 1.4, 0.6] },
              color: NUT_SHINE,
              outline: false,
            },
            {
              name: "nut-eye",
              at: [1.6, -1.4, 5.1],
              shape: { kind: "sphere", size: [3, 2.4, 0.6] },
              color: HILUM,
              outline: false,
            },
          ],
        },
        ...spread(34).map(spine),
      ],
    },
  },
  motions: [{ name: "still", label: "Ruhe", seconds: null }],
  pose: still,
};

/** One thread of silk around the ball: a thin ring with a tilt. */
function thread(name: string, turn: Vec3, color = THREAD, tube = 0.55): Part {
  return {
    name,
    turn,
    shape: { kind: "torus", radius: RADIUS + 0.2, tube },
    color,
    outline: false,
  };
}

/**
 * The silk bomb: a white ball of silk, wound with threads in all directions. A teal band with a knot on top holds it
 * together: the mark of the mechanic.
 */
const silk: Figure = {
  name: "special-silk",
  label: "Seidenbombe",
  spec: {
    root: {
      name: "body",
      shape: { kind: "sphere", size: [RADIUS, RADIUS, RADIUS] },
      color: SILK,
      parts: [
        thread("thread-1", [0.5, 0, 0]),
        thread("thread-2", [-0.7, 0.9, 0]),
        thread("thread-3", [1.2, 0.3, 0.8]),
        thread("thread-4", [0.2, -1.1, 0.4]),
        thread("thread-5", [1.5, 0, 1.6]),
        thread("band", [Math.PI / 2, 0.35, 0], TEAL, 1.3),
        {
          name: "knot",
          at: [0, 0, RADIUS + 0.4],
          shape: { kind: "sphere", size: [2.4, 2.4, 1.6] },
          color: TEAL,
          parts: [
            {
              name: "loop-right",
              at: [2.6, 0.6, 0.4],
              turn: [0, 0, -0.4],
              shape: { kind: "torus", radius: 2.2, tube: 0.75 },
              color: TEAL,
              outline: false,
            },
            {
              name: "loop-left",
              at: [-2.6, 0.6, 0.4],
              turn: [0, 0, 0.4],
              shape: { kind: "torus", radius: 2.2, tube: 0.75 },
              color: TEAL,
              outline: false,
            },
          ],
        },
      ],
    },
  },
  motions: [{ name: "still", label: "Ruhe", seconds: null }],
  pose: still,
};

/** A snowberry: a white, soft berry with a dark tip, the rest of its flower. */
function snowberry(name: string, at: Vec3, radius: number): Part {
  return {
    name,
    at,
    shape: { kind: "sphere", size: [radius, radius, radius] },
    color: "#fbfdf8",
    shine: 0.5,
    parts: [
      {
        name: `${name}-tip`,
        at: [radius * 0.25, -radius * 0.45, radius * 0.86],
        shape: { kind: "sphere", size: [radius * 0.2, radius * 0.2, radius * 0.14] },
        color: "#5a4632",
        outline: false,
      },
    ],
  };
}

/** One berry of a handful: the shot in its flight. The setup screen and the workbench show a twig (`BERRY_TWIG`). */
const berries: Figure = {
  name: "special-berries",
  label: "Knallerbse",
  spec: { root: snowberry("body", [0, 0, 0], 8.5) },
  motions: [{ name: "still", label: "Ruhe", seconds: null }],
  pose: still,
};

/** A leaf of the twig of the snowberry bush. */
function twigLeaf(name: string, at: Vec3, lean: number): Part {
  return {
    name,
    at,
    turn: [0, 0, lean],
    shape: { kind: "sphere", size: [3.6, 6.4, 1.1] },
    shapeAt: [0, 6, 0],
    color: "#7fb045",
    shine: 0.3,
  };
}

/** A twig of the snowberry bush with a thick bunch of white berries and two leaves. */
export const BERRY_TWIG: Part = {
  name: "body",
  parts: [
    {
      name: "twig",
      at: [2, 8, -2],
      turn: [0, 0, -0.45],
      shape: { kind: "capsule", radius: 1.1, length: 16 },
      color: "#8a6a3a",
    },
    twigLeaf("leaf-right", [4, 10, -2], -1.25),
    twigLeaf("leaf-left", [1, 9, -2], 1.1),
    snowberry("berry-1", [-7.5, 2, 0], 5.8),
    snowberry("berry-2", [7, 1, 0], 6),
    snowberry("berry-3", [0, 4.5, 2], 5.4),
    snowberry("berry-4", [-4.2, -6.5, 3], 6.2),
    snowberry("berry-5", [5, -8, 2], 5.6),
  ],
};

/** The same twig on the stand of the setup screen. */
export const BERRY_TWIG_FIGURE: Figure = {
  name: "special-berries-twig",
  label: "Knallerbsen",
  spec: { root: BERRY_TWIG },
  motions: [{ name: "still", label: "Ruhe", seconds: null }],
  pose: still,
};

/** The figure of each special weapon. */
export const SPECIAL_FIGURES: Record<SpecialWeapon, Figure> = { rocket, silk, berries };
