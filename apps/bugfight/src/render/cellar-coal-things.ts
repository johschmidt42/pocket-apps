import {
  fillEach,
  hewnBox,
  ORIGIN,
  ovalOutline,
  paintBar,
  paintRivets,
  paintShade,
  shade,
  type Context,
  type Random,
} from "./cellar-form-kit.ts";
import { coalPiece } from "./cellar-shapes.ts";
import { fill, FULL, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { within } from "./picnic-form-kit.ts";

/**
 * The things of the coal cellar (`cellar-coal-painter.ts`), seen from above: coal with its sharp faces, the shovel, the
 * wheelbarrow, the sieve and the planks on the path. Coal is a black blue, and the edges to the light are cold.
 */

const STEEL: Tone = { hue: 214, saturation: 10, lightness: 40 };
const WOOD: Tone = { hue: 28, saturation: 16, lightness: 31 };
const RUST: Tone = { hue: 17, saturation: 34, lightness: 25 };

/** One piece of coal: its corners, and the point where its faces meet. */
export type Coal = { corners: Point[]; top: Point };

export function coalAt(random: Random, center: Point, size: number): Coal {
  const top = {
    x: center.x + size * between(random, -0.3, 0.05),
    y: center.y + size * between(random, -0.3, 0.05),
  };
  return { corners: coalPiece(random, center, size), top };
}

/** The colors of the faces of a piece: from the dark side to the side that looks to the light. */
const FACES = [
  hsl(226, 24, 6),
  hsl(224, 20, 10),
  hsl(220, 17, 16),
  hsl(216, 17, 25),
  hsl(210, 20, 37),
];

/**
 * Paints many pieces of coal that lie next to each other: the shade of all, then their faces, then the sharp bright edges.
 * A face that looks to the top left is light, the others are dark.
 */
export function paintCoal(context: Context, pieces: Coal[], shift: number): void {
  fillEach(context, shade(0.6), pieces, ({ corners }) => {
    traceLine(
      context,
      corners.map(({ x, y }) => ({ x: x + 5, y: y + 8 })),
      shift,
      true,
    );
  });
  const faces: Point[][][] = FACES.map(() => []);
  const edges: [Point, Point][] = [];
  for (const { corners, top } of pieces) {
    corners.forEach((corner, index) => {
      const next = corners[(index + 1) % corners.length] ?? corner;
      const middle = { x: (corner.x + next.x) / 2 - top.x, y: (corner.y + next.y) / 2 - top.y };
      const far = Math.hypot(middle.x, middle.y) + 0.001;
      const light = (-middle.x * 0.62 - middle.y * 0.78) / far;
      const face = Math.min(Math.floor(((light + 1) / 2) * 4.2 + ((index * 7) % 3) * 0.3), 4);
      faces[face]?.push([corner, next, top]);
      if (light > 0.55) edges.push([corner, next]);
    });
  }
  faces.forEach((list, index) => {
    fillEach(context, FACES[index] ?? FACES[0] ?? "", list, (points) => {
      traceLine(context, points, shift, true);
    });
  });
  for (let from = 0; from < edges.length; from += 40) {
    stroke(context, hsl(206, 34, 66, 0.75), 1.5, () => {
      for (const edge of edges.slice(from, from + 40)) traceLine(context, edge, shift);
    });
  }
}

/** A large shovel along x: its blade of worn steel at the left, the shaft, and the handle at the right. */
export function paintShovel(context: Context, random: Random): void {
  const blade: Point[] = [
    { x: -250, y: -52 },
    { x: -238, y: -66 },
    { x: -120, y: -64 },
    { x: -100, y: -44 },
    { x: -84, y: -14 },
    { x: -84, y: 14 },
    { x: -100, y: 44 },
    { x: -120, y: 64 },
    { x: -238, y: 66 },
    { x: -250, y: 52 },
  ];
  const trace =
    (by: number, part = 1) =>
    () => {
      traceLine(
        context,
        blade.map(({ x, y }) => ({ x: (x + 165) * part - 165 + by * 0.7, y: y * part + by })),
        0,
        true,
      );
    };
  fill(context, shade(0.28), trace(17, 1.04));
  fill(context, shade(0.4), trace(10));
  paintBar(
    context,
    [
      { x: -100, y: 0 },
      { x: 210, y: 0 },
    ],
    19,
    WOOD,
    13,
  );
  paintBar(
    context,
    [
      { x: 214, y: -34 },
      { x: 214, y: 34 },
    ],
    19,
    WOOD,
    13,
  );
  fill(context, toneColor(STEEL, -8), trace(0));
  within(context, trace(0), () => {
    const light = context.createLinearGradient(-230, -70, -150, 70);
    light.addColorStop(0, toneColor(STEEL, 14));
    light.addColorStop(0.45, toneColor(STEEL, 0));
    light.addColorStop(0.75, toneColor(STEEL, -14));
    light.addColorStop(1, toneColor(STEEL, -4));
    context.fillStyle = light;
    context.fillRect(-260, -70, 190, 140);
    for (let spot = 0; spot < 16; spot++) {
      const place = { x: between(random, -240, -95), y: between(random, -60, 60) };
      fill(context, toneColor(RUST, between(random, -6, 4), 0.35), () => {
        traceBlob(context, blob(random, place, between(random, 5, 20), 0.4, 8), 0);
      });
    }
    stroke(context, toneColor(STEEL, 30, 0.7), 4, () => {
      context.moveTo(-247, -58);
      context.lineTo(-247, 58);
    });
    stroke(context, toneColor(STEEL, 16, 0.6), 3, () => {
      context.moveTo(-236, -62);
      context.lineTo(-124, -60);
    });
  });
  // The socket that holds the shaft.
  paintBar(
    context,
    [
      { x: -150, y: 0 },
      { x: -70, y: 0 },
    ],
    25,
    STEEL,
    3,
  );
}

/** A wooden wheelbarrow along x, its wheel at the left, full of coal. */
export function paintWheelbarrow(context: Context, random: Random): void {
  for (const side of [-1, 1]) {
    paintBar(
      context,
      [
        { x: -190, y: side * 22 },
        { x: -60, y: side * 66 },
        { x: 250, y: side * 92 },
      ],
      21,
      WOOD,
      24,
    );
  }
  // The wheel stands upright: from above it is a thick line with its iron tire.
  paintBar(
    context,
    [
      { x: -262, y: 0 },
      { x: -132, y: 0 },
    ],
    24,
    { hue: 214, saturation: 8, lightness: 26 },
    20,
  );
  paintBar(
    context,
    [
      { x: -196, y: -32 },
      { x: -196, y: 32 },
    ],
    11,
    STEEL,
    6,
  );
  const tray: Point[] = [
    { x: -128, y: -66 },
    { x: 130, y: -116 },
    { x: 140, y: 116 },
    { x: -128, y: 66 },
  ];
  const trace = (part: number) => () => {
    traceLine(
      context,
      tray.map(({ x, y }) => ({ x: x * part, y: y * part })),
      0,
      true,
    );
  };
  paintShade(
    context,
    hewnBox(random, { left: -126, top: -92, right: 136, bottom: 92 }, 1, 90),
    34,
    0.9,
  );
  fill(context, toneColor(WOOD, -10), trace(1));
  stroke(context, toneColor(WOOD, 4), 11, trace(0.97));
  stroke(context, toneColor(WOOD, 17, 0.8), 3.5, trace(0.985));
  fill(context, hsl(226, 30, 4), trace(0.89));
  within(context, trace(0.91), () => {
    for (const [count, size] of [
      [46, 34],
      [26, 40],
    ] as const) {
      const pieces = Array.from({ length: count }, () => {
        const x = between(random, -118, 130);
        const wide = 62 + ((x + 128) / 260) * 48;
        return coalAt(random, { x, y: between(random, -wide, wide) }, between(random, 18, size));
      });
      paintCoal(context, pieces, 0);
    }
  });
  paintRivets(
    context,
    tray.map(({ x, y }) => ({ x: x * 0.95, y: y * 0.95 })),
    5,
    STEEL,
  );
}

/** A round sieve with a frame of bent wood and a net of wire, some coal in it. */
export function paintSieve(context: Context, random: Random, radius: number): void {
  const disc = (part: number) => () => {
    traceOval(context, ORIGIN, radius * part, radius * part, 0, 0);
  };
  paintShade(context, ovalOutline(radius), radius * 0.2, 0.8);
  fill(context, hsl(220, 18, 12), disc(0.97));
  within(context, disc(0.93), () => {
    for (const [color, by] of [
      [shade(0.6), 3],
      [hsl(214, 10, 44, 0.85), 0],
    ] as const) {
      stroke(context, color, 2.2, () => {
        for (let line = -radius; line < radius; line += 13) {
          context.moveTo(line + by, -radius);
          context.lineTo(line + by, radius);
          context.moveTo(-radius, line + by);
          context.lineTo(radius, line + by);
        }
      });
    }
    const pieces = Array.from({ length: 24 }, () => {
      const angle = random() * FULL;
      const far = radius * 0.62 * Math.sqrt(random());
      const center = { x: Math.cos(angle) * far + 12, y: Math.sin(angle) * far + 16 };
      return coalAt(random, center, between(random, 10, 22));
    });
    paintCoal(context, pieces, 0);
    stroke(context, shade(0.5), radius * 0.16, () => {
      context.arc(radius * 0.05, radius * 0.08, radius * 0.98, 2.4, 5.5);
    });
  });
  for (const [color, width, part] of [
    [toneColor(WOOD, -13), 18, 0.99],
    [toneColor(WOOD, 2), 13, 0.995],
    [toneColor(WOOD, 15, 0.8), 3.5, 1.02],
  ] as const) {
    stroke(context, color, width, disc(part));
  }
  for (const angle of [0.4, 0.7, 3.6]) {
    paintRivets(
      context,
      [{ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius }],
      3.6,
      STEEL,
    );
  }
}

/** An old plank along x on the path, gray and black from coal, with nails and split ends. */
export function paintPlank(context: Context, random: Random, long: number, wide: number): void {
  const box = { left: -long / 2, top: -wide / 2, right: long / 2, bottom: wide / 2 };
  const outline = hewnBox(random, box, 2.4, 60);
  const tone: Tone = { ...WOOD, lightness: WOOD.lightness + between(random, -5, 5) };
  const trace = (by: number) => () => {
    traceLine(
      context,
      outline.map(({ x, y }) => ({ x: x + by * 0.7, y: y + by })),
      0,
      true,
    );
  };
  fill(context, shade(0.3), trace(13));
  fill(context, shade(0.5), trace(7));
  fill(context, toneColor(tone, 0), trace(0));
  within(context, trace(0), () => {
    for (let line = 0; line < 9; line++) {
      const y = box.top + ((line + random()) * wide) / 9;
      stroke(context, toneColor(tone, line % 2 === 0 ? -13 : 9, 0.5), between(random, 1, 3), () => {
        context.moveTo(box.left, y);
        context.bezierCurveTo(-long * 0.2, y + 7, long * 0.2, y - 7, box.right, y + 2);
      });
    }
    // The dust of the coal on its middle, where the feet go.
    for (let spot = 0; spot < 7; spot++) {
      const place = {
        x: between(random, -0.45, 0.45) * long,
        y: between(random, -0.4, 0.4) * wide,
      };
      fill(context, shade(0.16), () => {
        traceBlob(context, blob(random, place, between(random, 14, 44), 0.35, 9, 0.6), 0);
      });
    }
    stroke(context, toneColor(tone, 15, 0.7), 3, () => {
      context.moveTo(box.left, box.top + 2);
      context.lineTo(box.right, box.top + 2);
    });
  });
  const nails = [-1, 1].flatMap((x) =>
    [-0.28, 0.28].map((y) => ({ x: x * (long / 2 - 20), y: y * wide })),
  );
  paintRivets(context, nails, 4, RUST);
}
