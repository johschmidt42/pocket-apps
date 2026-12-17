import type { Talisman } from "../content/talismans.ts";
import type { Part } from "./model.ts";

// The talismans (`content/talismans.ts`) as things on the workbench: each hangs on a short loop of red thread, the mark of
// a talisman. The workshop and the gear show them (`workshop-items.ts`).

/** The loop of red thread at the top of a talisman, at this height. */
function loop(y: number): Part {
  return {
    name: "loop",
    at: [0, y + 3.2, 0],
    shape: { kind: "torus", radius: 3.4, tube: 0.8 },
    color: "#c8323a",
  };
}

/** The pollen pouch: a small bag of leaf with a drawn neck, full of golden pollen. */
const pouch: Part = {
  name: "body",
  parts: [
    loop(10),
    {
      name: "bag",
      at: [0, -3, 0],
      shape: { kind: "sphere", size: [10, 9.5, 8] },
      color: "#7d9a3c",
      shine: 0.2,
      parts: [
        {
          name: "neck",
          at: [0, 9, 0],
          shape: { kind: "cylinder", radius: 4, length: 5 },
          color: "#6b8632",
        },
        {
          name: "tie",
          at: [0, 8, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 4.4, tube: 1 },
          color: "#c8323a",
        },
        ...[
          [-3, 12, 1],
          [2.5, 12.5, 2],
          [0, 13.5, -1],
        ].map(([x = 0, y = 0, z = 0], index): Part => ({
          name: `grain-${String(index)}`,
          at: [x, y, z],
          shape: { kind: "sphere", size: [2.6, 2.6, 2.6] },
          color: "#ffd23a",
          outline: false,
        })),
      ],
    },
  ],
};

/** The rows of scales of the cap of an acorn, from its rim to its stem: the count, the radius and the height. */
const CAP_SCALES = [
  { count: 12, radius: 0.86, height: 0.42 },
  { count: 9, radius: 0.62, height: 0.74 },
  { count: 6, radius: 0.34, height: 0.94 },
];

/**
 * The cap of an acorn: a round brown bowl with rows of scales, a rolled rim and a crooked stem. Its top looks up (+z).
 * Seven wears it on his head (`seven.ts`), and it lies on the workbench. `height` is the height of the bowl, as a part of
 * the radius: from above a flat bowl is enough.
 */
export function acornCap(name: string, radius: number, height = 0.62): Part {
  return {
    name,
    // The round side of the half ball looks up: from the side, the bowl ends at its rim.
    shape: { kind: "half", size: [radius * height, radius, radius] },
    shapeTurn: [0, -Math.PI / 2, 0],
    color: "#9a6a35",
    shine: 0.15,
    parts: [
      {
        name: `${name}-rim`,
        shape: { kind: "torus", radius: radius * 0.96, tube: radius * 0.14 },
        color: "#7a4e22",
      },
      ...CAP_SCALES.flatMap((row, ring) =>
        Array.from({ length: row.count }, (_, index): Part => {
          const angle = ((index + (ring % 2) / 2) / row.count) * 2 * Math.PI;
          return {
            name: `${name}-scale-${String(ring)}-${String(index)}`,
            at: [
              Math.cos(angle) * radius * row.radius,
              Math.sin(angle) * radius * row.radius,
              radius * (height - 0.02) * row.height,
            ],
            turn: [0, 0, angle],
            shape: { kind: "sphere", size: [radius * 0.15, radius * 0.19, radius * 0.1] },
            color: ring % 2 === 0 ? "#c08a4a" : "#ad7839",
            outline: false,
          };
        }),
      ),
      {
        name: `${name}-stem`,
        at: [0, 0, radius * (height - 0.07)],
        turn: [-0.5, 0.35, 0],
        shape: { kind: "cylinder", radius: radius * 0.13, length: radius * 0.7 },
        color: "#5f3c18",
        shine: 0,
      },
    ],
  };
}

/** The acorn cap on the bench, from the side: the stem up and the rolled rim down. */
const acorn: Part = {
  name: "body",
  parts: [{ ...acornCap("cap", 12.5, 1), at: [0, -6, 0], turn: [-1.2, 0.18, 0] }],
};

/** The amber: a drop of clear golden resin with a tiny mosquito in it. */
const amber: Part = {
  name: "body",
  parts: [
    loop(10),
    {
      name: "drop",
      at: [0, -2, 0],
      shape: { kind: "sphere", size: [9, 11.5, 7] },
      color: "#f0951a",
      shine: 1,
      parts: [
        {
          name: "light",
          at: [-2.5, 4, 5.4],
          shape: { kind: "sphere", size: [3, 4.2, 1] },
          color: "#ffd27a",
          outline: false,
        },
        {
          name: "gnat",
          at: [1.8, -2.4, 6.4],
          turn: [0, 0, 0.5],
          shape: { kind: "sphere", size: [1, 3.2, 0.7] },
          color: "#3a1c08",
          outline: false,
          parts: [
            {
              name: "gnat-wings",
              at: [0, 0.6, 0.2],
              turn: [0, 0, Math.PI / 2],
              shape: { kind: "sphere", size: [0.8, 3.4, 0.4] },
              color: "#7a4a18",
              outline: false,
            },
          ],
        },
      ],
    },
  ],
};

/** One wing of a dragonfly: long, clear and blue, with a dark mark near its tip. */
function dragonflyWing(name: string, lean: number): Part {
  return {
    name,
    at: [0, -9, 0],
    turn: [0, 0, lean],
    shape: { kind: "sphere", size: [4.2, 12, 0.7] },
    shapeAt: [0, 11, 0],
    color: "#8fe0f5",
    shine: 0.9,
    parts: [
      {
        name: `${name}-vein`,
        at: [0, 10, 0.8],
        shape: { kind: "capsule", radius: 0.4, length: 18 },
        color: "#2b6d8c",
        outline: false,
      },
      {
        name: `${name}-mark`,
        at: [1.6, 19, 0.8],
        shape: { kind: "sphere", size: [1.1, 2.2, 0.4] },
        color: "#173c50",
        outline: false,
      },
    ],
  };
}

/** The wing of a dragonfly: two wings as a fan, tied with red thread. */
const wing: Part = {
  name: "body",
  parts: [
    dragonflyWing("wing-right", -0.42),
    dragonflyWing("wing-left", 0.42),
    {
      name: "knot",
      at: [0, -9, 1],
      shape: { kind: "sphere", size: [3, 2.4, 2.4] },
      color: "#c8323a",
    },
  ],
};

/** The clover: four leaves in the shape of hearts on a stalk. */
const clover: Part = {
  name: "body",
  parts: [
    {
      name: "stalk",
      at: [0, -2, -1],
      turn: [0, 0, 0.25],
      shape: { kind: "capsule", radius: 1, length: 14 },
      shapeAt: [0, -8, 0],
      color: "#4c8a2a",
    },
    ...[0, 1, 2, 3].map((index): Part => ({
      name: `leaf-${String(index)}`,
      turn: [0, 0, Math.PI / 4 + (index * Math.PI) / 2],
      at: [0, 1, 0],
      parts: ([1, -1] as const).map((side) => ({
        name: `leaf-${String(index)}-${side > 0 ? "right" : "left"}`,
        at: [side * 2.6, 7.4, 0],
        turn: [0, 0, side * 0.35],
        shape: { kind: "sphere", size: [3.8, 5.6, 1.4] },
        color: "#5fb135",
        shine: 0.4,
        parts: [
          {
            name: `leaf-${String(index)}-${side > 0 ? "right" : "left"}-light`,
            at: [0, 0.6, 1.2],
            shape: { kind: "sphere", size: [1.4, 3, 0.5] },
            color: "#b9e67c",
            outline: false,
          },
        ],
      })),
    })),
  ],
};

/** The royal jelly: a small cup of honey wax, full of pearly jelly that runs over its rim. */
const jelly: Part = {
  name: "body",
  parts: [
    loop(11),
    {
      name: "cup",
      at: [0, -4, 0],
      shape: { kind: "cylinder", radius: 8.6, length: 13 },
      color: "#d98a1e",
      shine: 0.5,
      parts: [
        {
          name: "foot",
          at: [0, -6.4, 0],
          shape: { kind: "sphere", size: [8.6, 4, 8.6] },
          color: "#c2761a",
        },
        {
          name: "rim",
          at: [0, 6.5, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 8.4, tube: 1.5 },
          color: "#f0ab3c",
        },
        {
          name: "jelly",
          at: [0, 7, 0],
          shape: { kind: "sphere", size: [7.6, 5.4, 7.6] },
          color: "#fff2c4",
          shine: 1,
        },
        ...[
          [-4, 2.4, 7.4, 5],
          [1.5, 3.6, 8.4, 3.2],
          [5.4, 2.6, 6.4, 4.4],
        ].map(([x = 0, y = 0, z = 0, long = 0], index): Part => ({
          name: `run-${String(index)}`,
          at: [x, y, z],
          shape: { kind: "capsule", radius: 1.5, length: long },
          color: "#fff2c4",
          shine: 0.8,
          outline: false,
        })),
      ],
    },
  ],
};

/**
 * The twin cherries: two shiny red cherries on one forked stalk, with a leaf at the fork. Two of one thing: a charge or a
 * spot can count twice.
 */
const cherries: Part = {
  name: "body",
  parts: [
    loop(11),
    ...(
      [
        [-5, -5.6, 0.6, -0.46],
        [5.2, -4.4, -0.6, 0.5],
      ] as const
    ).flatMap(([x, y, z, lean], index): Part[] => [
      {
        name: `cherry-${String(index)}`,
        at: [x, y, z],
        shape: { kind: "sphere", size: [5.6, 5.2, 5.4] },
        color: "#c4182c",
        shine: 0.9,
        parts: [
          {
            name: `cherry-light-${String(index)}`,
            at: [-1.8, 1.8, 4.2],
            shape: { kind: "sphere", size: [1.4, 1.1, 0.8] },
            color: "#ff9a9a",
            surface: "flat",
            outline: false,
          },
        ],
      },
      {
        name: `stalk-${String(index)}`,
        at: [x / 2, (y + 5 + 9) / 2, z / 2],
        turn: [0, 0, lean],
        shape: { kind: "capsule", radius: 0.75, length: 10.5 },
        color: "#6b8a2a",
      },
    ]),
    {
      name: "leaf",
      at: [3.6, 9.4, 0],
      turn: [0, 0.3, -0.5],
      shape: { kind: "sphere", size: [4.4, 1.2, 2.4] },
      color: "#5f9a34",
      shine: 0.3,
    },
  ],
};

/** The horn of a rhino beetle: a black, glossy, bent horn with a fork at its tip, on a brass cap. */
const horn: Part = {
  name: "body",
  turn: [0, 0, -0.35],
  parts: [
    {
      name: "cap",
      at: [0, -9, 0],
      shape: { kind: "cylinder", radius: 6, length: 5 },
      color: "#d39a2f",
      shine: 0.9,
    },
    {
      name: "horn-low",
      at: [0, -7, 0],
      shape: { kind: "cone", radius: 5.4, length: 18 },
      shapeAt: [0, 8, 0],
      color: "#2a1a22",
      shine: 1,
      outline: false,
      parts: [
        {
          name: "horn-high",
          at: [0, 13, 0],
          turn: [0, 0, 0.5],
          shape: { kind: "capsule", radius: 2, length: 8 },
          shapeAt: [0, 4, 0],
          color: "#2a1a22",
          shine: 1,
          parts: ([1, -1] as const).map((side) => ({
            name: `tip-${side > 0 ? "right" : "left"}`,
            at: [0, 8.5, 0],
            turn: [0, 0, side * 0.7],
            shape: { kind: "cone", radius: 1.8, length: 6 },
            shapeAt: [0, 2.4, 0],
            color: "#2a1a22",
            shine: 1,
            outline: false,
          })),
        },
      ],
    },
  ],
};

/** The maple seed: a green nut with one long golden wing with veins. */
const maple: Part = {
  name: "body",
  parts: [
    loop(11),
    {
      name: "nut",
      at: [-6, -7, 1],
      shape: { kind: "sphere", size: [6, 5.2, 4.6] },
      color: "#8fb23c",
      shine: 0.6,
      parts: [
        {
          name: "nut-light",
          at: [-1.6, 1.8, 4],
          shape: { kind: "sphere", size: [1.8, 1.2, 0.6] },
          color: "#dcf09a",
          outline: false,
        },
      ],
    },
    {
      name: "wing",
      at: [-4, -5, 0],
      turn: [0, 0, -0.75],
      shape: { kind: "sphere", size: [5.6, 13, 0.9] },
      shapeAt: [0, 12, 0],
      color: "#ffcf70",
      shine: 0.5,
      parts: [
        {
          name: "wing-edge",
          at: [-4, 11, 0.6],
          turn: [0, 0, 0.12],
          shape: { kind: "capsule", radius: 0.9, length: 18 },
          color: "#c07a28",
          outline: false,
        },
        ...[6, 11, 16].map((y): Part => ({
          name: `vein-${String(y)}`,
          at: [0.6, y, 1],
          turn: [0, 0, -0.9],
          shape: { kind: "capsule", radius: 0.35, length: 6.5 },
          color: "#a86420",
          outline: false,
        })),
      ],
    },
  ],
};

/** The places of the teeth along one side of the leaf of the nettle: the height and the distance from the middle. */
const TEETH = [
  [5, 5.2],
  [0.5, 7.6],
  [-4, 8],
  [-8.5, 6],
] as const;

/** The leaf of a stinging nettle: a green heart with teeth, light veins and fine stinging hairs. */
const nettle: Part = {
  name: "body",
  parts: [
    loop(11),
    {
      name: "leaf",
      at: [0, -3, 0],
      shape: { kind: "sphere", size: [8.4, 12.5, 1.8] },
      color: "#4f9a34",
      shine: 0.35,
      parts: [
        {
          name: "rib",
          at: [0, 0, 1.8],
          shape: { kind: "capsule", radius: 0.6, length: 20 },
          color: "#c2ea7a",
          outline: false,
        },
        ...([1, -1] as const).flatMap((side) => {
          const name = side > 0 ? "right" : "left";
          return TEETH.flatMap(([y, x], index): Part[] => [
            {
              name: `tooth-${name}-${String(index)}`,
              at: [side * x, y, 0],
              turn: [0, 0, side * -0.95],
              shape: { kind: "cone", radius: 2.3, length: 5.4 },
              color: "#458a2c",
            },
            {
              name: `vein-${name}-${String(index)}`,
              at: [side * x * 0.45, y - 1, 1.7],
              turn: [0, 0, side * -0.95],
              shape: { kind: "capsule", radius: 0.4, length: x * 0.8 },
              color: "#a5d65c",
              outline: false,
            },
          ]);
        }),
      ],
    },
  ],
};

/** A pearl of water or of a mussel: a shining ball with a bright spot. */
function shiningBall(
  name: string,
  at: [number, number, number],
  radius: number,
  color: string,
): Part {
  return {
    name,
    at,
    shape: { kind: "sphere", size: [radius, radius, radius] },
    color,
    shine: 1,
    parts: [
      {
        name: `${name}-light`,
        at: [-radius * 0.36, radius * 0.4, radius * 0.8],
        shape: { kind: "sphere", size: [radius * 0.3, radius * 0.24, radius * 0.14] },
        color: "#ffffff",
        surface: "flat",
        outline: false,
      },
    ],
  };
}

/** The river pearl: an open river mussel, dark outside and shining inside, with a big white pearl in it. */
const pearl: Part = {
  name: "body",
  parts: [
    loop(11.5),
    {
      name: "upper-shell",
      at: [0, 3, -2.4],
      turn: [-0.5, 0, 0],
      shape: { kind: "sphere", size: [13, 8.6, 2.6] },
      color: "#4a4a34",
      shine: 0.5,
      parts: [
        {
          name: "upper-inside",
          at: [0, -0.4, 1.5],
          shape: { kind: "sphere", size: [11.2, 7, 1.8] },
          color: "#d5dcf0",
          shine: 0.9,
          outline: false,
        },
      ],
    },
    {
      name: "lower-shell",
      at: [0, -7, 1.2],
      turn: [0.75, 0, 0],
      shape: { kind: "sphere", size: [13, 8, 2.8] },
      color: "#5b593c",
      shine: 0.5,
      parts: [
        {
          name: "lower-inside",
          at: [0, 0.5, 1.6],
          shape: { kind: "sphere", size: [11.2, 6.6, 1.8] },
          color: "#eef1fb",
          shine: 0.9,
          outline: false,
        },
      ],
    },
    shiningBall("pearl", [0, -4, 6.6], 5.6, "#f6f3ff"),
  ],
};

/** The diving bell of the water spider: a silver bubble of air in a net of silk, between two stems of waterweed. */
const airbell: Part = {
  name: "body",
  parts: [
    loop(11),
    ...([1, -1] as const).flatMap((side): Part[] => {
      const name = side > 0 ? "right" : "left";
      return [
        {
          name: `weed-${name}`,
          at: [side * 11, -3.5, -2],
          turn: [0, 0, side * -0.12],
          shape: { kind: "capsule", radius: 1.2, length: 20 },
          color: "#3f8a4c",
        },
        ...[6, 0, -6].map((y): Part => ({
          name: `weed-${name}-leaf-${String(y)}`,
          at: [side * 13, y - 3, -1],
          turn: [0, 0, side * (-0.9 - y * 0.03)],
          shape: { kind: "sphere", size: [1.3, 4.4, 0.8] },
          color: "#62b35e",
          outline: false,
        })),
      ];
    }),
    {
      name: "bubble",
      at: [0, -3.4, 0],
      shape: { kind: "sphere", size: [9.6, 10.4, 8.6] },
      color: "#8fd6f2",
      shine: 1,
      parts: [
        {
          name: "bubble-light",
          at: [-3.8, 4.4, 6.8],
          turn: [0, 0, 0.7],
          shape: { kind: "sphere", size: [1.7, 3.1, 0.6] },
          color: "#ffffff",
          surface: "flat",
          outline: false,
        },
        {
          name: "bubble-glow",
          at: [3, -4.4, 6.6],
          turn: [0, 0, 0.7],
          shape: { kind: "sphere", size: [1.2, 2.6, 0.6] },
          color: "#d8f6ff",
          surface: "flat",
          outline: false,
        },
        // The threads of silk that hold the bubble.
        ...([-0.75, 0, 0.75] as const).map((lean, index): Part => ({
          name: `silk-${String(index)}`,
          turn: [1.35, lean, 0],
          shape: { kind: "torus", radius: 9.8, tube: 0.5 },
          color: "#ffffff",
          outline: false,
        })),
      ],
    },
  ],
};

/** The old key of the cellar: dark brass with a round bow, two rings on its shaft, and a bit with teeth. */
const key: Part = {
  name: "body",
  parts: [
    loop(13),
    {
      name: "key",
      at: [0, 2, 0],
      turn: [0, 0, -0.42],
      parts: [
        ...(
          [
            [-4.3, 5.6],
            [4.3, 5.6],
            [0, 10.4],
          ] as const
        ).map(([x, y], index): Part => ({
          name: `bow-${String(index)}`,
          at: [x, y - 2, 0],
          shape: { kind: "torus", radius: 3.7, tube: 1.5 },
          color: "#c8913a",
          shine: 0.8,
        })),
        {
          name: "shaft",
          at: [0, -7, 0],
          shape: { kind: "cylinder", radius: 1.9, length: 19 },
          color: "#b57f2e",
          shine: 0.8,
        },
        ...[0.6, -3.4].map((y, index): Part => ({
          name: `shaft-ring-${String(index)}`,
          at: [0, y, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 2.2, tube: 1 },
          color: "#e9bb62",
          shine: 0.9,
        })),
        ...(
          [
            [-9.4, 7.2],
            [-13, 5.2],
            [-16, 7.6],
          ] as const
        ).map(([y, length], index): Part => ({
          name: `tooth-${String(index)}`,
          at: [length / 2 + 0.6, y, 0],
          turn: [0, 0, Math.PI / 2],
          shape: { kind: "cylinder", radius: 1.35, length },
          color: "#b57f2e",
          shine: 0.6,
        })),
        {
          name: "shaft-end",
          at: [0, -16.8, 0],
          shape: { kind: "sphere", size: [2.3, 1.8, 2.3] },
          color: "#e9bb62",
          shine: 0.9,
        },
      ],
    },
  ],
};

/** The rubber ring of a preserving jar: a thick orange-red ring with its tongue, and a cherry stone that bounces off it. */
const rubber: Part = {
  name: "body",
  parts: [
    loop(12),
    {
      name: "ring",
      at: [-1.5, -3, 0],
      turn: [0.28, 0.16, 0],
      shape: { kind: "torus", radius: 9.2, tube: 2.6 },
      color: "#e2542c",
      shine: 0.35,
      parts: [
        {
          name: "ring-light",
          at: [0, 0, 1.6],
          shape: { kind: "torus", radius: 9.2, tube: 1.2 },
          color: "#ff8a5c",
          outline: false,
        },
        {
          name: "tongue",
          at: [-9.8, -9, 0],
          turn: [0, 0, -0.8],
          shape: { kind: "sphere", size: [3, 5, 1.6] },
          color: "#e2542c",
          shine: 0.35,
        },
      ],
    },
    {
      name: "stone",
      at: [12.4, 8.4, 4],
      turn: [0, 0, -0.8],
      shape: { kind: "sphere", size: [3, 3.9, 3] },
      color: "#f3d39a",
      shine: 0.7,
    },
    ...[0.55, 0.05].map((lean, index): Part => ({
      name: `bounce-${String(index)}`,
      at: [12.8 - index * 1.2, 0.6 - index * 3.6, 4],
      turn: [0, 0, lean - 0.5],
      shape: { kind: "capsule", radius: 0.8, length: 2.6 - index * 0.8 },
      color: "#ffe9a8",
      surface: "flat",
      outline: false,
    })),
  ],
};

/** The honeycomb: seven cells of golden wax in a hexagon, with a drop of honey that runs down. */
const honeycomb: Part = {
  name: "body",
  parts: [
    loop(9),
    ...(
      [
        [0, 0],
        [-4.2, 2.4],
        [4.2, 2.4],
        [-4.2, -2.4],
        [4.2, -2.4],
        [0, 4.8],
        [0, -4.8],
      ] as const
    ).map(([x, y], index): Part => ({
      name: `cell-${String(index)}`,
      at: [x, y, 0],
      turn: [Math.PI / 2, 0, 0],
      shape: { kind: "cylinder", radius: 2.6, length: 3.4 },
      color: index === 0 ? "#ffc94a" : "#e9a52e",
      shine: 0.6,
    })),
    {
      name: "drop",
      at: [3.4, -8, 1.2],
      shape: { kind: "sphere", size: [1.6, 2.4, 1.6] },
      color: "#f0a020",
      shine: 0.95,
    },
  ],
};

/** The sting of a bee: the striped tip of its body, and a long dark barb under it. */
const sting: Part = {
  name: "body",
  parts: [
    loop(9),
    {
      name: "tip",
      at: [0, 4, 0],
      shape: { kind: "sphere", size: [5.4, 4.6, 5] },
      color: "#f2c230",
      shine: 0.5,
      parts: [
        {
          name: "stripe",
          at: [0, 0, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 4.9, tube: 1 },
          color: "#2a1a10",
        },
      ],
    },
    {
      name: "barb",
      at: [0, -5.5, 0],
      turn: [Math.PI, 0, 0],
      shape: { kind: "cone", radius: 1.8, length: 12 },
      color: "#3a2a1a",
      shine: 0.7,
    },
  ],
};

/** The silk cocoon: a long white egg of silk, with threads around it. */
const cocoon: Part = {
  name: "body",
  parts: [
    loop(11),
    {
      name: "silk",
      at: [0, -1, 0],
      shape: { kind: "sphere", size: [6.4, 10.5, 6.4] },
      color: "#f1ede0",
      shine: 0.25,
      parts: [-4, 0, 4].map((y, index): Part => ({
        name: `thread-${String(index)}`,
        at: [0, y, 0],
        turn: [Math.PI / 2, 0, 0.25],
        shape: { kind: "torus", radius: y === 0 ? 6.3 : 5.2, tube: 0.35 },
        color: "#c9bfa4",
      })),
    },
  ],
};

/** The top part of the figure of each talisman. */
export const TALISMAN_PARTS: Record<Talisman, Part> = {
  pouch,
  acorn,
  amber,
  wing,
  clover,
  jelly,
  horn,
  maple,
  nettle,
  pearl,
  airbell,
  key,
  rubber,
  cherries,
  honeycomb,
  sting,
  cocoon,
};
