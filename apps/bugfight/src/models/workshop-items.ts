import type { WorkbenchItem } from "../content/workshop.ts";
import { BERRY_TWIG, SPECIAL_FIGURES } from "./specials.ts";
import { TALISMAN_PARTS } from "./talismans.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { wave } from "./pose.ts";

// The things on the workbench of the workshop (`render/workbench-view.ts`): each offer of the mechanic is a thing that
// the player buys. A glowing cherry stone for the strength, a drum full of stones for a larger magazine, and a pot of
// black paint with a brush for a spot of Seven. At a fork, its two ways: the piercing and the splitting
// stone, the double and the long barrel, or the refill and the finale drum. For the special weapons: a small keg of powder (a stronger burst), a belt with
// loops for one more charge, the special weapons themselves, and a double holster for a second one. The talismans are in
// `talismans.ts`.

/** A thing on the workbench floats a little: it calls the player. */
function float(input: FigureInput): FigurePose {
  return { parts: { body: { move: [0, wave(input.time, 0.6) * 1.2, 0] } }, flash: 0 };
}

/** The one motion of a thing. */
const MOTIONS = [{ name: "idle", label: "Ruhe", seconds: null }];

/** The strength: a cherry stone with a hot glowing heart. Its stones hit harder. */
const glowStone: Part = {
  name: "body",
  parts: [
    {
      name: "stone",
      shape: { kind: "sphere", size: [9, 11.5, 8.5] },
      color: "#e9b56c",
      shine: 0.7,
      parts: [
        {
          name: "seam",
          at: [0, 0, 8.2],
          shape: { kind: "capsule", radius: 0.7, length: 18 },
          color: "#a8742e",
          outline: false,
        },
        {
          name: "heart",
          at: [0, -1, 6.5],
          shape: { kind: "sphere", size: [4.5, 6, 2.5] },
          color: "#ff8a1c",
          surface: "flat",
          outline: false,
          parts: [
            {
              name: "heart-core",
              at: [0, 0, 1.5],
              shape: { kind: "sphere", size: [2.2, 3.2, 1.2] },
              color: "#fff1a8",
              surface: "flat",
              outline: false,
            },
          ],
        },
      ],
    },
  ],
};

/** A band of the drum. */
function band(name: string, y: number): Part {
  return {
    name,
    at: [0, y, 0],
    turn: [Math.PI / 2, 0, 0],
    shape: { kind: "torus", radius: 10.4, tube: 1.3 },
    color: "#5a3a14",
  };
}

/** The magazine: a drum of wood with dark bands, full of cherry stones that peek out of its top. */
const drum: Part = {
  name: "body",
  parts: [
    {
      name: "drum",
      turn: [0.5, 0, 0],
      shape: { kind: "cylinder", radius: 10, length: 16 },
      color: "#b8863b",
      shine: 0.4,
      parts: [
        band("band-top", 5.5),
        band("band-bottom", -5.5),
        ...[
          [-4, 3],
          [3.5, 4],
          [0, -1],
          [-3, -5],
          [4, -4],
        ].map(([x = 0, z = 0], index): Part => ({
          name: `stone-${String(index)}`,
          at: [x, 8.5, z],
          shape: { kind: "sphere", size: [3, 3.6, 3] },
          color: "#e9c48c",
        })),
      ],
    },
  ],
};

/** A spot of Seven: a small pot of clay with black paint, and a brush in it. */
const paintPot: Part = {
  name: "body",
  parts: [
    {
      name: "pot",
      turn: [0.6, 0, 0],
      shape: { kind: "cylinder", radius: 9, length: 12 },
      color: "#b0603a",
      shine: 0.3,
      parts: [
        {
          name: "rim",
          at: [0, 6, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 9, tube: 1.4 },
          color: "#8a4426",
        },
        {
          name: "paint",
          at: [0, 6.2, 0],
          shape: { kind: "cylinder", radius: 8.2, length: 0.8 },
          color: "#140608",
          shine: 0.9,
          outline: false,
        },
        {
          name: "brush",
          at: [3, 6, 0],
          turn: [0, 0, -0.5],
          shape: { kind: "capsule", radius: 1.1, length: 22 },
          shapeAt: [0, 10, 0],
          color: "#c8a26a",
          parts: [
            {
              name: "bristles",
              at: [0, 0, 0],
              shape: { kind: "sphere", size: [2, 3.5, 2] },
              color: "#140608",
              outline: false,
            },
          ],
        },
      ],
    },
  ],
};

/**
 * The piercing stone (a way of the fork of the stones): a long cherry stone in red-brown with a long, hard point, as the
 * piercing stones in flight. A light line runs along it to the point.
 */
const pierceStone: Part = {
  name: "body",
  parts: [
    {
      name: "stone",
      at: [0, -4, 0],
      shape: { kind: "sphere", size: [5.5, 11, 5.5] },
      color: "#a5482a",
      shine: 0.7,
      parts: [
        {
          name: "point",
          at: [0, 8, 0],
          shape: { kind: "cone", radius: 4.4, length: 14 },
          shapeAt: [0, 7, 0],
          color: "#d9774a",
          shine: 0.8,
          outline: false,
        },
      ],
    },
  ],
};

/** One half of the splitting stone: a half ball on the side of +x, or of -x with `side` -1. It leans out. */
function stoneHalf(name: string, side: 1 | -1): Part {
  return {
    name,
    at: [side * 3.6, -1, 0],
    turn: [0, 0, -side * 0.28],
    shape: { kind: "half", size: [7.5, 11.5, 8.5] },
    ...(side === 1 ? {} : { shapeTurn: [0, 0, Math.PI] }),
    color: "#e9b56c",
    shine: 0.6,
  };
}

/** A splinter that flies out of the gap of the splitting stone. */
function splinter(name: string, side: 1 | -1): Part {
  return {
    name,
    at: [side * 3.5, 13, 1],
    turn: [0, 0, -side * 0.6],
    shape: { kind: "capsule", radius: 1.3, length: 4 },
    color: "#f4cf8f",
  };
}

/**
 * The splitting stone (the other way of the fork of the stones): a cherry stone that opens in two halves, with a bright
 * glow in the gap and two small splinters that fly out of it. At its hit, it bursts into splinters.
 */
const splitStone: Part = {
  name: "body",
  parts: [
    stoneHalf("half-right", 1),
    stoneHalf("half-left", -1),
    {
      name: "gap",
      at: [0, 0, 0],
      shape: { kind: "sphere", size: [2.6, 11, 7.5] },
      color: "#fff1a8",
      surface: "flat",
      outline: false,
    },
    splinter("splinter-right", 1),
    splinter("splinter-left", -1),
  ],
};

/** A barrel of brass that stands on its breech: a tube with rings and a dark mouth at its top. */
function brassBarrel(name: string, x: number, length: number, radius: number): Part {
  const ring = (key: string, y: number): Part => ({
    name: `${name}-${key}`,
    at: [0, y, 0],
    turn: [Math.PI / 2, 0, 0],
    shape: { kind: "torus", radius: radius + 0.3, tube: 1 },
    color: "#8a5a1c",
    shine: 0.6,
  });
  return {
    name,
    at: [x, 0, 0],
    shape: { kind: "cylinder", radius, length },
    color: "#d9a441",
    shine: 0.9,
    parts: [
      ring("ring-top", length / 2 - 1),
      ring("ring-middle", length * 0.12),
      {
        name: `${name}-mouth`,
        at: [0, length / 2 + 0.2, 0],
        shape: { kind: "cylinder", radius: radius * 0.66, length: 0.6 },
        color: "#1c0f06",
        outline: false,
      },
    ],
  };
}

/** The breech under the barrels: a block of dark wood. */
function breech(width: number, y: number): Part {
  return {
    name: "breech",
    at: [0, y, 0],
    shape: { kind: "sphere", size: [width, 5, 5.5] },
    color: "#6b3f1a",
    shine: 0.4,
  };
}

/** The double barrel (a way of the fork of the barrel): two short barrels side by side on one breech. */
const doubleBarrel: Part = {
  name: "body",
  turn: [0.35, 0, 0.25],
  parts: [
    brassBarrel("barrel-left", -5.2, 18, 3.7),
    brassBarrel("barrel-right", 5.2, 18, 3.7),
    breech(10.5, -10),
  ],
};

/** The long barrel (the other way of the fork of the barrel): one long, thick barrel. */
const longBarrel: Part = {
  name: "body",
  turn: [0.35, 0, 0.45],
  parts: [brassBarrel("barrel", 0, 29, 4), breech(7, -15)],
};

/** The drum of a way: from the front, with a brass rim and six chambers. `chamber` fills each one. */
function revolverDrum(color: string, chamber: (index: number) => Part): Part {
  return {
    name: "drum",
    at: [0, -1, 0],
    turn: [Math.PI / 2 - 0.3, 0, 0],
    shape: { kind: "cylinder", radius: 12, length: 8 },
    color,
    shine: 0.6,
    parts: [
      {
        name: "rim",
        at: [0, 4, 0],
        turn: [Math.PI / 2, 0, 0],
        shape: { kind: "torus", radius: 11.6, tube: 1.2 },
        color: "#d9a441",
        shine: 0.9,
      },
      {
        name: "pin",
        at: [0, 4.4, 0],
        shape: { kind: "cylinder", radius: 2.2, length: 1.4 },
        color: "#d9a441",
        outline: false,
      },
      ...Array.from({ length: 6 }, (_, index) => chamber(index)),
    ],
  };
}

/** The place of a chamber on the front of the drum. The first one is at the top. */
function chamberAt(index: number): [number, number, number] {
  const angle = (index / 6) * 2 * Math.PI;
  return [Math.sin(angle) * 7.3, 4.4, -Math.cos(angle) * 7.3];
}

/** A glowing thing with no shade, as the heart of the strength. */
function glowing(name: string, at: [number, number, number], size: number, color: string): Part {
  return {
    name,
    at,
    shape: { kind: "sphere", size: [size, size, size] },
    color,
    surface: "flat",
    outline: false,
  };
}

/**
 * The refill drum (a way of the fork of the drum): pale stones in its chambers, and two stones that fly back to it in a
 * light blue bow.
 */
const refillDrum: Part = {
  name: "body",
  parts: [
    revolverDrum("#41566b", (index) => ({
      name: `stone-${String(index)}`,
      at: chamberAt(index),
      shape: { kind: "sphere", size: [2.6, 2, 2.6] },
      color: "#f3d39a",
      outline: false,
    })),
    ...[0, 1, 2, 3, 4, 5].map((index) => {
      const angle = 2.5 - index * 0.36;
      return glowing(
        `bow-${String(index)}`,
        [Math.cos(angle) * 15, 2 + Math.sin(angle) * 13, 3],
        0.9 + index * 0.16,
        "#8fdcff",
      );
    }),
    {
      name: "flying-stone",
      at: [13, 10, 4],
      turn: [0, 0, 0.6],
      shape: { kind: "sphere", size: [2.8, 3.8, 2.8] },
      color: "#f3d39a",
    },
  ],
};

/** The finale drum (the other way): dark iron, dull stones, and one blast stone at the top that glows and sparks. */
const finaleDrum: Part = {
  name: "body",
  parts: [
    revolverDrum("#4a2a2a", (index) =>
      index === 0
        ? glowing("blast-stone", chamberAt(0), 4, "#ff8a1c")
        : {
            name: `stone-${String(index)}`,
            at: chamberAt(index),
            shape: { kind: "sphere", size: [2.4, 1.8, 2.4] },
            color: "#8a5a3a",
            outline: false,
          },
    ),
    glowing("blast-core", [0, 7.2, 8.6], 2.1, "#fff1a8"),
    ...[-0.9, -0.3, 0.3, 0.9].map((lean, index): Part => ({
      name: `spark-${String(index)}`,
      at: [Math.sin(lean) * 8, 8 + Math.cos(lean) * 7.5, 6],
      turn: [0, 0, -lean],
      shape: { kind: "capsule", radius: 0.9, length: 4 },
      color: "#ffd25a",
      surface: "flat",
      outline: false,
    })),
  ],
};

/** The third place for a talisman: three loops of red thread on a belt. The third one shines. */
const thirdLoop: Part = {
  name: "body",
  parts: [
    {
      name: "belt",
      at: [0, 6, 0],
      shape: { kind: "sphere", size: [17, 3.4, 2.2] },
      color: "#8a5430",
      shine: 0.3,
    },
    ...[-10, 0, 10].map((x): Part => ({
      name: `loop-${String(x)}`,
      at: [x, -2, 2],
      shape: { kind: "torus", radius: 4.4, tube: 1.4 },
      color: x === 10 ? "#ffd83a" : "#c8323a",
      shine: 0.6,
    })),
    ...[0, Math.PI / 2].map((lean): Part => ({
      name: `plus-${lean === 0 ? "up" : "across"}`,
      at: [11, 15, 4],
      turn: [0, 0, lean],
      shape: { kind: "capsule", radius: 1.2, length: 6 },
      color: "#ffd83a",
      surface: "flat",
      outline: false,
    })),
  ],
};

/** The upgrade "blast": a small keg of powder with brass hoops and a burning fuse. */
const powderKeg: Part = {
  name: "body",
  parts: [
    {
      name: "keg",
      turn: [0.45, 0, 0.12],
      shape: { kind: "cylinder", radius: 8.5, length: 17 },
      color: "#7a2f1c",
      shine: 0.4,
      parts: [
        ...[6, -6].map((y): Part => ({
          name: `hoop-${y > 0 ? "top" : "bottom"}`,
          at: [0, y, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 8.8, tube: 1.2 },
          color: "#d9a441",
          shine: 0.8,
        })),
        {
          name: "lid",
          at: [0, 8.7, 0],
          shape: { kind: "cylinder", radius: 7, length: 0.8 },
          color: "#a5482a",
          outline: false,
        },
        {
          name: "fuse",
          at: [0, 9, 0],
          turn: [0, 0, -0.5],
          shape: { kind: "capsule", radius: 0.9, length: 7 },
          shapeAt: [0, 3.5, 0],
          color: "#e8dcc0",
          parts: [
            {
              name: "spark",
              at: [0, 8.5, 0],
              shape: { kind: "sphere", size: [2.6, 2.6, 2.6] },
              color: "#ffb02e",
              surface: "flat",
              outline: false,
              parts: [
                {
                  name: "spark-core",
                  at: [0, 0, 1.6],
                  shape: { kind: "sphere", size: [1.3, 1.3, 1.3] },
                  color: "#fff6c8",
                  surface: "flat",
                  outline: false,
                },
              ],
            },
          ],
        },
        // The mark on its belly: a star of a burst.
        {
          name: "mark",
          at: [0, 0, 8.4],
          shape: { kind: "sphere", size: [3.4, 3.4, 0.8] },
          color: "#ffd27a",
          surface: "flat",
          outline: false,
        },
      ],
    },
  ],
};

/** A small chestnut in a loop of a belt. */
function loopedNut(name: string, x: number): Part {
  return {
    name,
    at: [x, 0, 3],
    shape: { kind: "sphere", size: [3.8, 5, 3.8] },
    color: "#7a3a17",
    shine: 0.8,
    parts: [
      {
        name: `${name}-loop`,
        at: [0, -1, 0],
        turn: [Math.PI / 2, 0, 0],
        shape: { kind: "torus", radius: 4, tube: 1 },
        color: "#c8a26a",
      },
    ],
  };
}

/** The upgrade "charges": a belt of leather with loops. The last loop holds one more nut, which shines. */
const chargeBelt: Part = {
  name: "body",
  turn: [0.1, 0, 0.18],
  parts: [
    {
      name: "belt",
      shape: { kind: "sphere", size: [17, 4.6, 2.2] },
      color: "#8a5430",
      shine: 0.3,
    },
    loopedNut("nut-1", -10),
    loopedNut("nut-2", 0),
    loopedNut("nut-3", 10),
    {
      name: "plus",
      at: [10, 10, 4],
      shape: { kind: "capsule", radius: 1.2, length: 6 },
      color: "#ffd83a",
      surface: "flat",
      outline: false,
      parts: [
        {
          name: "plus-bar",
          turn: [0, 0, Math.PI / 2],
          shape: { kind: "capsule", radius: 1.2, length: 6 },
          color: "#ffd83a",
          surface: "flat",
          outline: false,
        },
      ],
    },
  ],
};

/** The second place for a special weapon: a double holster of leather with a nut and a ball of silk in it. */
const doubleHolster: Part = {
  name: "body",
  turn: [0.15, 0, 0],
  parts: [
    ...[-7.5, 7.5].map((x): Part => ({
      name: `holster-${x < 0 ? "left" : "right"}`,
      at: [x, -2, 0],
      shape: { kind: "cylinder", radius: 6.4, length: 13 },
      color: "#8a5430",
      shine: 0.3,
      parts: [
        {
          name: `holster-${x < 0 ? "left" : "right"}-rim`,
          at: [0, 6.5, 0],
          turn: [Math.PI / 2, 0, 0],
          shape: { kind: "torus", radius: 6.4, tube: 1.1 },
          color: "#5a3418",
        },
        {
          name: `holster-${x < 0 ? "left" : "right"}-ball`,
          at: [0, 9, 0],
          shape: { kind: "sphere", size: [5.6, 5.6, 5.6] },
          color: x < 0 ? "#5d9a2c" : "#f7f4ec",
          shine: x < 0 ? 0.3 : 0,
        },
      ],
    })),
    {
      name: "strap",
      at: [0, 1, 4],
      turn: [0, 0, Math.PI / 2],
      shape: { kind: "capsule", radius: 1.8, length: 26 },
      color: "#c8a26a",
    },
  ],
};

/** A thing on the workbench: its figure. */
function item(name: string, label: string, root: Part): Figure {
  return { name, label, spec: { root }, motions: MOTIONS, pose: float };
}

export const WORKSHOP_ITEMS = {
  strength: item("item-strength", "Glutkern", glowStone),
  magazine: item("item-magazine", "Trommel", drum),
  spot: item("item-spot", "Farbtopf", paintPot),
  pierce: item("item-pierce", "Durchschlagkern", pierceStone),
  split: item("item-split", "Splitterkern", splitStone),
  double: item("item-double", "Doppellauf", doubleBarrel),
  long: item("item-long", "Langer Lauf", longBarrel),
  refill: item("item-refill", "Nachfüll-Trommel", refillDrum),
  finale: item("item-finale", "Finale-Trommel", finaleDrum),
  blast: item("item-blast", "Pulverfass", powderKeg),
  charges: item("item-charges", "Patronengurt", chargeBelt),
  rocket: item("item-rocket", "Kastanien-Rakete", SPECIAL_FIGURES.rocket.spec.root),
  silk: item("item-silk", "Seidenbombe", SPECIAL_FIGURES.silk.spec.root),
  berries: item("item-berries", "Knallerbsen", BERRY_TWIG),
  "special-place": item("item-special-place", "Doppelholster", doubleHolster),
  pouch: item("item-pouch", "Pollenbeutel", TALISMAN_PARTS.pouch),
  acorn: item("item-acorn", "Eichelhut", TALISMAN_PARTS.acorn),
  amber: item("item-amber", "Bernstein", TALISMAN_PARTS.amber),
  wing: item("item-wing", "Libellenflügel", TALISMAN_PARTS.wing),
  clover: item("item-clover", "Kleeblatt", TALISMAN_PARTS.clover),
  jelly: item("item-jelly", "Gelée royale", TALISMAN_PARTS.jelly),
  horn: item("item-horn", "Käferhorn", TALISMAN_PARTS.horn),
  maple: item("item-maple", "Ahornsamen", TALISMAN_PARTS.maple),
  nettle: item("item-nettle", "Brennnessel", TALISMAN_PARTS.nettle),
  "talisman-place": item("item-talisman-place", "Dritte Schlaufe", thirdLoop),
} satisfies Record<WorkbenchItem, Figure>;
