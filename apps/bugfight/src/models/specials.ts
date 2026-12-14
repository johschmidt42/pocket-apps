import type { SpecialWeapon } from "../content/weapons.ts";
import type { Figure, FigurePose, Part } from "./model.ts";
import type { Vec3 } from "./pose.ts";

// The special weapons of Seven: the chestnut rocket, the silk bomb, the snowberries and the touch-me-not. The game shows them in their flight, and the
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

/** A ripe pod of the touch-me-not: a fat green spindle with light ribs and a small tip. It is under great tension. */
function ripePod(name: string, at: Vec3, turn: Vec3, size: number): Part {
  return {
    name,
    at,
    turn,
    shape: { kind: "sphere", size: [size * 0.44, size, size * 0.44] },
    color: "#9ccb3a",
    shine: 0.7,
    parts: [
      ...[-0.62, 0, 0.62].map((lean, index): Part => ({
        name: `${name}-rib-${String(index)}`,
        at: [Math.sin(lean) * size * 0.4, 0, Math.cos(lean) * size * 0.4],
        turn: [0, 0, -lean * 0.12],
        shape: {
          kind: "capsule",
          radius: size * 0.05,
          length: size * (1.25 - Math.abs(lean) * 0.5),
        },
        color: "#e3f29a",
        outline: false,
      })),
      {
        name: `${name}-tip`,
        at: [0, -size * 0.98, 0],
        turn: [0, 0, Math.PI],
        shape: { kind: "cone", radius: size * 0.14, length: size * 0.4 },
        color: "#5f8f2a",
        outline: false,
      },
      {
        name: `${name}-cap`,
        at: [0, size * 0.95, 0],
        shape: { kind: "sphere", size: [size * 0.2, size * 0.16, size * 0.2] },
        color: "#5f8f2a",
        outline: false,
      },
    ],
  };
}

/** The big pod of the touch-me-not in its flight. */
const balsam: Figure = {
  name: "special-balsam",
  label: "Springkraut-Schote",
  spec: { root: ripePod("body", [0, 0, 0], [0, 0, 0], 15) },
  motions: [{ name: "still", label: "Ruhe", seconds: null }],
  pose: still,
};

/**
 * A twig of the touch-me-not: a yellow flower with its hanging lip and its curled spur, red dots in its throat, and two
 * ripe pods on thin stalks.
 */
export const BALSAM_TWIG: Part = {
  name: "body",
  parts: [
    {
      name: "stalk",
      at: [0, 12, -3],
      turn: [0, 0, 1.35],
      shape: { kind: "capsule", radius: 1.1, length: 22 },
      color: "#7fa63c",
    },
    ...[
      { name: "thread-left", at: [-8, 9, -2] satisfies Vec3, lean: -0.15 },
      { name: "thread-right", at: [9.5, 8, -2] satisfies Vec3, lean: 0.2 },
    ].map(({ name, at, lean }): Part => ({
      name,
      at,
      turn: [0, 0, lean],
      shape: { kind: "capsule", radius: 0.6, length: 8 },
      color: "#7fa63c",
      outline: false,
    })),
    ripePod("pod-left", [-9, -4, 1], [0, 0, 0.14], 10.5),
    ripePod("pod-right", [11, -2, 0], [0, 0, -0.2], 8.5),
    {
      name: "flower",
      at: [1, 0, 5],
      shape: { kind: "sphere", size: [4.6, 5, 4] },
      color: "#ffd52e",
      shine: 0.3,
      parts: [
        ...([1, -1] as const).map((side): Part => ({
          name: `lip-${side > 0 ? "right" : "left"}`,
          at: [side * 3.4, -5, 1],
          turn: [0, 0, side * 0.5],
          shape: { kind: "sphere", size: [3.9, 4.8, 1.4] },
          color: "#ffe25a",
          shine: 0.2,
        })),
        {
          name: "hood",
          at: [0, 5, 0.6],
          shape: { kind: "sphere", size: [4.2, 2.8, 2] },
          color: "#ffcb1a",
        },
        {
          name: "throat",
          at: [0, -0.4, 3.4],
          shape: { kind: "sphere", size: [2, 2.4, 0.9] },
          color: "#7a3a08",
          outline: false,
        },
        ...[
          [-1.9, -3.4],
          [1.8, -3.6],
          [0, -4.6],
        ].map(([x = 0, y = 0], index): Part => ({
          name: `dot-${String(index)}`,
          at: [x, y, 3.2],
          shape: { kind: "sphere", size: [0.7, 0.7, 0.4] },
          color: "#d8431f",
          outline: false,
        })),
      ],
    },
  ],
};

/** The same twig on the stand of the setup screen. */
export const BALSAM_TWIG_FIGURE: Figure = {
  name: "special-balsam-twig",
  label: "Springkraut",
  spec: { root: BALSAM_TWIG },
  motions: [{ name: "still", label: "Ruhe", seconds: null }],
  pose: still,
};

/** The figure of each special weapon. */
export const SPECIAL_FIGURES: Record<SpecialWeapon, Figure> = { rocket, silk, berries, balsam };
