import type { BottleThing } from "../content/bottles.ts";

// The shapes of the things in the bottle run (`bottles-view.ts`), as profiles that turn around their axis (as on the wheel
// of a potter), and the view of the camera on them.
//
// The camera looks straight down from `CAMERA` over the table. A thing of the height h looks CAMERA / (CAMERA - h) times as
// large as on the table, away from the middle of the picture. Seven flies at the height `FLIGHT`, and the sim knows only this
// height: the circle of a thing in the sim is its body at this height. Thus a tall bottle leans away from the middle of the
// picture over its circle, and its foot is nearer to the middle.

/** The height of the camera over the table, in field units: lower gives a stronger lean. */
export const CAMERA = 1500;
/** The height of the flight of Seven over the table. The shoulder of each bottle is there. */
export const FLIGHT = 150;

/** How large a thing at this height looks, in units of the flight of Seven. */
export function scaleAt(height: number): number {
  return (CAMERA - FLIGHT) / (CAMERA - height);
}

/** The scale of the table itself: the ground moves this part as fast as the things at the height of Seven. */
export const TABLE = scaleAt(0);

/** How a part of a thing shines: matte stuff, glass with a bright rim, the golden foil, or cloth with checks. */
export type Stuff = "matte" | "glass" | "foil" | "cloth" | "label";

/**
 * A part of a thing that turns around its axis: points [radius, height] from the bottom to the top. `flat`: hard edges
 * between its points. `frill`: the edge waves, as the cloth over a jar.
 */
export type TurnedPart = {
  points: [number, number][];
  color: string;
  stuff: Stuff;
  flat?: boolean;
  frill?: boolean;
  /** Only this part of the turn, as an angle to both sides: the label of a bottle. */
  angle?: number;
};

/** A thing: its solid parts and its clear parts (thin glass). */
export type BottleShape = { solid: TurnedPart[]; clear: TurnedPart[] };

/** The glass and what is in it get their color from each thing (`TINTS`). */
const TINTED = "#ffffff";

/** The colors of the bottles and the jars: one of them for each thing. */
export const TINTS: Record<BottleThing, readonly string[]> = {
  wine: ["#1f6238", "#6b3a14", "#1d5064"],
  rolling: ["#1f6238", "#6b3a14"],
  jar: ["#6a1f4e", "#8c2a1c", "#3c2570"],
  light: [TINTED],
  glass: [TINTED],
  sparkling: ["#2c5a30"],
};

/** The depth of a point of a thing in the picture: its foot is over the haze of the scene, its body is under the figures
 * (at 0), and what is higher than Seven flies is in front of him. */
export const DEPTH = { foot: -185, slope: 0.85, over: 205, overZ: 362, overSlope: 0.22 };

/** Where the camera sees a point over the table, and how large a thing looks there. */
export function seenAt(x: number, y: number, height: number) {
  const scale = scaleAt(height);
  const z =
    height > DEPTH.over
      ? DEPTH.overZ + (height - DEPTH.over) * DEPTH.overSlope
      : DEPTH.foot + height * DEPTH.slope;
  return { x: x * scale, y: y * scale, z, scale };
}

/** The body of a bottle from its foot to the top of its neck. */
const WINE_BODY: [number, number][] = [
  [0, 1],
  [52, 1],
  [56, 8],
  [56, 80],
  [56, 150],
  [54, 176],
  [47, 200],
  [34, 220],
  [23, 236],
  [19, 254],
  [18, 300],
  [18, 360],
];

const SPARKLING_BODY: [number, number][] = [
  [0, 1],
  [57, 1],
  [62, 9],
  [62, 70],
  [62, 145],
  [58, 172],
  [49, 198],
  [38, 222],
  [30, 246],
];

/** The cork of a bottle of sparkling wine: gone after it popped. */
export const CORK: TurnedPart[] = [
  {
    points: [
      [16, 356],
      [16, 366],
      [23, 372],
      [24, 384],
      [17, 394],
      [0, 397],
    ],
    color: "#c9a06a",
    stuff: "matte",
  },
  {
    points: [
      [12, 396],
      [12, 400],
      [0, 401],
    ],
    color: "#f1ead8",
    stuff: "matte",
    flat: true,
  },
];

const WINE: BottleShape = {
  solid: [
    { points: WINE_BODY, color: TINTED, stuff: "glass" },
    {
      points: [
        [56.8, 42],
        [56.8, 124],
      ],
      color: "#efe6cf",
      stuff: "label",
      angle: 1.15,
    },
    // The capsule over the cork.
    {
      points: [
        [20.5, 292],
        [20.5, 348],
        [23, 350],
        [23, 362],
        [20.5, 364],
        [20, 373],
        [0, 375],
      ],
      color: "#4f5d8f",
      stuff: "matte",
    },
  ],
  clear: [],
};

export const BOTTLE_SHAPES: Record<BottleThing, BottleShape> = {
  wine: WINE,
  // The same bottle on its side.
  rolling: WINE,
  jar: {
    solid: [
      {
        points: [
          [0, 1],
          [68, 1],
          [74, 10],
          [75, 120],
          [72, 138],
        ],
        color: TINTED,
        stuff: "glass",
      },
      // The cloth over the lid, with a frill under its string.
      {
        points: [
          [85, 128],
          [83, 139],
          [73, 148],
        ],
        color: "#e9efe9",
        stuff: "cloth",
        frill: true,
      },
      {
        points: [
          [73, 146],
          [76, 150],
          [73, 154],
        ],
        color: "#7a5a3a",
        stuff: "matte",
      },
      {
        points: [
          [73, 152],
          [74, 164],
          [66, 173],
          [40, 178],
          [0, 180],
        ],
        color: "#e9efe9",
        stuff: "cloth",
      },
    ],
    clear: [],
  },
  light: {
    solid: [
      // The iron foot.
      {
        points: [
          [0, 0],
          [55, 0],
          [55, 12],
          [47, 16],
          [0, 17],
        ],
        color: "#3b3f52",
        stuff: "matte",
        flat: true,
      },
      // The candle.
      {
        points: [
          [21, 16],
          [21, 88],
          [17, 92],
          [0, 88],
        ],
        color: "#f4e7c8",
        stuff: "matte",
      },
      // The iron ring at the top.
      {
        points: [
          [47, 160],
          [52, 157],
          [55, 162],
          [52, 168],
          [47, 165],
          [47, 160],
        ],
        color: "#4a4f66",
        stuff: "matte",
      },
    ],
    clear: [
      {
        points: [
          [49, 14],
          [51, 60],
          [51, 120],
          [50, 160],
        ],
        color: "#cfe6f2",
        stuff: "glass",
      },
    ],
  },
  glass: {
    solid: [
      // The wine in it.
      {
        points: [
          [8, 92],
          [30, 102],
          [40, 122],
          [43, 141],
          [0, 142],
        ],
        color: "#6d1a35",
        stuff: "glass",
      },
      {
        points: [
          [37, 204],
          [39.5, 203],
          [40.5, 206],
          [39, 209],
          [37, 207],
        ],
        color: "#e8f6ff",
        stuff: "matte",
      },
    ],
    clear: [
      {
        points: [
          [40, 0],
          [39, 4],
          [12, 8],
          [5, 14],
          [4, 60],
          [6, 84],
          [26, 94],
          [41, 118],
          [46, 146],
          [45, 172],
          [39, 206],
        ],
        color: "#d8eef8",
        stuff: "glass",
      },
    ],
  },
  sparkling: {
    solid: [
      { points: SPARKLING_BODY, color: TINTED, stuff: "glass" },
      {
        points: [
          [62.8, 36],
          [62.8, 112],
        ],
        color: "#f4efdc",
        stuff: "label",
        angle: 1.1,
      },
      // The golden foil around the neck: shoot it.
      {
        points: [
          [44, 206],
          [39, 224],
          [31, 246],
          [26, 268],
          [24, 330],
          [26, 338],
          [26, 350],
          [23, 356],
          [0, 357],
        ],
        color: "#f0b93a",
        stuff: "foil",
      },
    ],
    clear: [],
  },
};

/** The top of each thing: the flame of a light burns there, the foam of a bottle comes out there. */
export const TOP_OF: Record<BottleThing, number> = {
  wine: 375,
  rolling: 375,
  jar: 180,
  light: 168,
  glass: 209,
  sparkling: 357,
};
/** The flame of a wind light burns at this height. */
export const FLAME = 112;

/** A rolling bottle is this part of a standing one, and its foot is this far behind its middle. */
export const LYING = { size: 52 / 56, foot: 141 };
