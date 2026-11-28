import { FIELD } from "../sim/field.ts";
import {
  between,
  blade,
  blob,
  fan,
  flowAt,
  hsl,
  leaf,
  lightAt,
  pathCenter,
  tuft,
  wrapShifts,
  type Blade,
  type Leaf,
  type Point,
} from "./garden-shapes.ts";

/**
 * The painter of the garden. It paints each layer one time into a 2D canvas, with many soft brush shapes.
 * Each layer is as wide as the field and repeats in the direction of the flight after `tile` field units.
 * A layer that is far from the camera or very near to it is small and blurred: it is out of focus.
 */
export type Painting = { canvas: HTMLCanvasElement; tile: number };

const WIDTH = FIELD.width;
const FULL = 2 * Math.PI;
/** The color of all shade: a very dark blue green. */
const SHADE = hsl(160, 55, 5);

/** A canvas on which the painter draws in field units. */
type Sheet = { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D; tile: number };

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("The browser has no 2D canvas.");
  return context;
}

function createSheet(pixelsWide: number, pixelsHigh: number, tile: number): Sheet {
  const canvas = document.createElement("canvas");
  canvas.width = pixelsWide;
  canvas.height = pixelsHigh;
  const context = context2d(canvas);
  context.setTransform(pixelsWide / WIDTH, 0, 0, pixelsHigh / tile, 0, 0);
  return { canvas, context, tile };
}

/** Fills all that `trace` adds to the path with one color, or with colors that change from a center to the outside. */
function fill(
  context: CanvasRenderingContext2D,
  color: string | CanvasGradient,
  trace: () => void,
): void {
  context.fillStyle = color;
  context.beginPath();
  trace();
  context.fill();
}

/** Adds a spot with a soft outline through the middle of each two corners. `shift` moves it down. */
function traceBlob(context: CanvasRenderingContext2D, corners: Point[], shift: number): void {
  corners.forEach((corner, index) => {
    const next = corners[(index + 1) % corners.length] ?? corner;
    const middle = { x: (corner.x + next.x) / 2, y: (corner.y + next.y) / 2 + shift };
    if (index === 0) context.moveTo(middle.x, middle.y);
    else context.quadraticCurveTo(corner.x, corner.y + shift, middle.x, middle.y);
  });
  const first = corners[0];
  const second = corners[1];
  if (first === undefined || second === undefined) return;
  context.quadraticCurveTo(
    first.x,
    first.y + shift,
    (first.x + second.x) / 2,
    (first.y + second.y) / 2 + shift,
  );
  context.closePath();
}

function traceBlade(context: CanvasRenderingContext2D, shape: Blade, shift: number): void {
  context.moveTo(shape.left.x, shape.left.y + shift);
  context.quadraticCurveTo(shape.outer.x, shape.outer.y + shift, shape.tip.x, shape.tip.y + shift);
  context.quadraticCurveTo(
    shape.inner.x,
    shape.inner.y + shift,
    shape.right.x,
    shape.right.y + shift,
  );
  context.closePath();
}

function traceLeaf(context: CanvasRenderingContext2D, shape: Leaf, shift: number): void {
  context.moveTo(shape.base.x, shape.base.y + shift);
  context.bezierCurveTo(
    shape.outerNear.x,
    shape.outerNear.y + shift,
    shape.outerFar.x,
    shape.outerFar.y + shift,
    shape.tip.x,
    shape.tip.y + shift,
  );
  context.bezierCurveTo(
    shape.innerFar.x,
    shape.innerFar.y + shift,
    shape.innerNear.x,
    shape.innerNear.y + shift,
    shape.base.x,
    shape.base.y + shift,
  );
}

/** Adds an oval. The path starts new at its edge, so that no line joins it to the shape before. */
function traceOval(
  context: CanvasRenderingContext2D,
  center: Point,
  radiusX: number,
  radiusY: number,
  angle: number,
  shift: number,
): void {
  context.moveTo(
    center.x + Math.cos(angle) * radiusX,
    center.y + shift + Math.sin(angle) * radiusX,
  );
  context.ellipse(center.x, center.y + shift, radiusX, radiusY, angle, 0, FULL);
}

/** Moves each corner to the center by `scale` and then by `by`: for the shade and the light of a stone. */
function moved(corners: Point[], center: Point, scale: number, by: Point): Point[] {
  return corners.map((corner) => ({
    x: center.x + (corner.x - center.x) * scale + by.x,
    y: center.y + (corner.y - center.y) * scale + by.y,
  }));
}

/** A place at a distance from a center, in the direction of an angle. */
function away(center: Point, angle: number, distance: number): Point {
  return { x: center.x + Math.cos(angle) * distance, y: center.y + Math.sin(angle) * distance };
}

/** A place near a center, in the tile. */
function near(random: () => number, center: Point, reach: number, tile: number): Point {
  return {
    x: center.x + between(random, -reach, reach),
    y: (center.y + between(random, -reach, reach) + tile) % tile,
  };
}

/** Colors that change from the center of a plant to its edge: a plant is dark at its heart and light at its tips. */
function glow(
  context: CanvasRenderingContext2D,
  center: Point,
  shift: number,
  radius: number,
  colors: string[],
): CanvasGradient {
  const gradient = context.createRadialGradient(
    center.x,
    center.y + shift,
    0,
    center.x,
    center.y + shift,
    radius,
  );
  colors.forEach((color, index) => {
    gradient.addColorStop(index / (colors.length - 1), color);
  });
  return gradient;
}

/**
 * Copies a sheet into a new canvas with a Gaussian blur. The blur goes around the seam:
 * the rows at the bottom edge are also drawn above the top edge, and the other way round.
 * The canvas adds these rows to the picture ("lighter"). Thus a row at the seam gets its full color:
 * one half from the picture and one half from the rows of the other edge.
 */
function soften(sheet: Sheet, blurPixels: number): HTMLCanvasElement {
  const { width, height } = sheet.canvas;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = context2d(canvas);
  const strip = Math.min(Math.ceil(blurPixels * 6), height);
  context.filter = `blur(${blurPixels.toFixed(1)}px)`;
  context.drawImage(sheet.canvas, 0, 0);
  context.globalCompositeOperation = "lighter";
  context.drawImage(sheet.canvas, 0, height - strip, width, strip, 0, -strip, width, strip);
  context.drawImage(sheet.canvas, 0, 0, width, strip, 0, height, width, strip);
  context.globalCompositeOperation = "source-over";
  context.filter = "none";
  return canvas;
}

/**
 * The shade that the shapes of a sheet cast: a small, soft, dark copy of the sheet.
 * `pixels` is the width of the copy. A smaller copy is faster to paint and softer.
 */
function shadeOf(sheet: Sheet, pixels: number, blurPixels: number): HTMLCanvasElement {
  const high = Math.round((pixels * sheet.canvas.height) / sheet.canvas.width);
  const small = createSheet(pixels, high, sheet.tile);
  small.context.drawImage(sheet.canvas, 0, 0, WIDTH, sheet.tile);
  small.context.globalCompositeOperation = "source-in";
  small.context.fillStyle = SHADE;
  small.context.fillRect(0, 0, WIDTH, sheet.tile);
  return soften(small, blurPixels);
}

/** Draws a picture of one tile on a sheet, moved by `by`. The part that leaves the tile at the bottom comes back at the top. */
function drawMoved(sheet: Sheet, picture: HTMLCanvasElement, by: Point, alpha: number): void {
  sheet.context.globalAlpha = alpha;
  sheet.context.drawImage(picture, by.x, by.y, WIDTH, sheet.tile);
  if (by.y > 0) sheet.context.drawImage(picture, by.x, by.y - sheet.tile, WIDTH, sheet.tile);
  sheet.context.globalAlpha = 1;
}

/**
 * The light of the sun through the leaves of a tree: large areas of shade, and round spots of sun.
 * It is a small picture with soft edges. The painter puts it on top of the ground and of the plants.
 */
function paintLight(random: () => number, tile: number): HTMLCanvasElement {
  const shade = createSheet(512, 512, tile);
  // All areas of shade are one path. Thus two areas on top of each other are not darker than one.
  fill(shade.context, hsl(170, 60, 6, 0.5), () => {
    for (let index = 0; index < 11; index++) {
      const center = { x: between(random, -100, WIDTH + 100), y: random() * tile };
      const radius = between(random, 170, 330);
      const shape = blob(random, center, radius, 0.35, 8, between(random, 0.6, 1), random() * FULL);
      for (const shift of wrapShifts(center.y, radius * 1.4, tile)) {
        traceBlob(shade.context, shape, shift);
      }
    }
  });
  const sheet = createSheet(512, 512, tile);
  const { context } = sheet;
  context.drawImage(soften(shade, 10), 0, 0, WIDTH, tile);
  for (let cluster = 0; cluster < 26; cluster++) {
    const middle = { x: random() * WIDTH, y: random() * tile };
    const angle = random() * FULL;
    const count = Math.floor(between(random, 4, 11));
    for (let index = 0; index < count; index++) {
      const center = near(random, middle, 120, tile);
      const radius = between(random, 16, 42);
      const flat = between(random, 0.6, 0.95);
      // Each spot is its own path: where two spots meet, the light is stronger.
      fill(context, hsl(74, 75, 66, 0.2), () => {
        for (const shift of wrapShifts(center.y, radius, tile)) {
          traceOval(context, center, radius, radius * flat, angle, shift);
        }
      });
    }
  }
  return soften(sheet, 2.6);
}

/**
 * The far layer: the lawn as short strokes of a brush, a path of earth with flat stones,
 * small flowers far below, and the light of the sun. It is soft, because it is far from the camera.
 */
export function paintGround(random: () => number): Painting {
  const tile = 1600;

  // First the large areas of color, small and blurred: each part of the lawn gets its own green.
  const under = createSheet(256, 256, tile);
  const green = hsl(128, 36, 19);
  under.context.fillStyle = green;
  under.context.fillRect(0, 0, WIDTH, tile);
  for (let index = 0; index < 80; index++) {
    const center = { x: between(random, -100, WIDTH + 100), y: random() * tile };
    const radius = between(random, 90, 260);
    const lit = lightAt(center.x, center.y, tile);
    const shape = blob(random, center, radius, 0.3, 7, between(random, 0.6, 1), random() * FULL);
    const color = hsl(
      between(random, 95, 150),
      between(random, 28, 46),
      13 + 11 * lit + 6 * random(),
      0.5,
    );
    fill(under.context, color, () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, tile)) {
        traceBlob(under.context, shape, shift);
      }
    });
  }

  const sheet = createSheet(1024, 1024, tile);
  const { context } = sheet;
  context.drawImage(soften(under, 3), 0, 0, WIDTH, tile);

  // The strokes of the brush. Dark tones come first, light tones lie on top, as a painter works.
  const tones = 9;
  const strokes: { center: Point; length: number; width: number; angle: number }[][] = Array.from(
    { length: tones },
    () => [],
  );
  for (let index = 0; index < 4200; index++) {
    const center = { x: random() * WIDTH, y: random() * tile };
    const onPath = Math.abs(center.x - pathCenter(center.y, tile)) < between(random, 55, 95);
    const lit = lightAt(center.x, center.y, tile);
    const tone = Math.min(Math.floor((0.55 * random() + 0.45 * lit) * tones), tones - 1);
    const stroke = {
      center,
      length: between(random, 18, 42),
      width: between(random, 4.5, 7.5),
      angle: flowAt(center.x, center.y, tile) + between(random, -0.5, 0.5),
    };
    if (!onPath) strokes[tone]?.push(stroke);
  }
  strokes.forEach((list, tone) => {
    const light = tone / (tones - 1);
    fill(context, hsl(142 - 54 * light, 34 + 14 * light, 13 + 23 * light, 0.6), () => {
      for (const stroke of list) {
        for (const shift of wrapShifts(stroke.center.y, stroke.length, tile)) {
          traceOval(
            context,
            stroke.center,
            stroke.length / 2,
            stroke.width / 2,
            stroke.angle,
            shift,
          );
        }
      }
    });
  });

  // The path: spots of earth along its middle, then small stones.
  for (let y = 0; y < tile; y += 32) {
    const center = { x: pathCenter(y, tile) + between(random, -14, 14), y };
    const radius = between(random, 60, 90);
    const shape = blob(random, center, radius, 0.22, 7);
    fill(context, hsl(between(random, 58, 80), 13, between(random, 18, 23), 0.6), () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, tile)) {
        traceBlob(context, shape, shift);
      }
    });
  }
  for (let tone = 0; tone < 4; tone++) {
    fill(context, hsl(60 + 10 * tone, 10, 21 + 5 * tone, 0.7), () => {
      for (let index = 0; index < 110; index++) {
        const y = random() * tile;
        const center = { x: pathCenter(y, tile) + between(random, -78, 78), y };
        const radius = between(random, 3, 8);
        const flat = between(random, 0.6, 1);
        const angle = random() * 3;
        for (const shift of wrapShifts(y, radius, tile)) {
          traceOval(context, center, radius, radius * flat, angle, shift);
        }
      }
    });
  }

  // Flat stones to step on. The sun is at the top left: each stone has a light side and casts a shade.
  const stones = 8;
  for (let index = 0; index < stones; index++) {
    const y = ((index + 0.5 + between(random, -0.2, 0.2)) * tile) / stones;
    const center = { x: pathCenter(y, tile) + between(random, -24, 24), y };
    const radius = between(random, 46, 62);
    const shape = blob(random, center, radius, 0.14, 8, between(random, 0.78, 0.95), random() * 3);
    const shifts = wrapShifts(y, radius * 1.4, tile);
    const layers: [Point[], string][] = [
      [moved(shape, center, 1, { x: 8, y: 10 }), hsl(150, 40, 7, 0.55)],
      [shape, hsl(between(random, 85, 115), 7, between(random, 31, 36))],
      [moved(shape, center, 0.74, { x: -5, y: -6 }), hsl(80, 9, 42, 0.7)],
    ];
    for (const [corners, color] of layers) {
      fill(context, color, () => {
        for (const shift of shifts) traceBlob(context, corners, shift);
      });
    }
  }

  // Groups of small flowers far below: five pale petals and a dull center.
  for (let group = 0; group < 7; group++) {
    const middle = { x: random() * WIDTH, y: random() * tile };
    const count = Math.floor(between(random, 4, 9));
    for (let index = 0; index < count; index++) {
      const center = near(random, middle, 110, tile);
      const radius = between(random, 8, 11);
      const shifts = wrapShifts(center.y, radius * 2, tile);
      const petals = fan(random, 5, 0.2);
      fill(context, hsl(75, 16, 56, 0.8), () => {
        for (const angle of petals) {
          for (const shift of shifts) {
            traceOval(
              context,
              away(center, angle, radius * 0.62),
              radius * 0.5,
              radius * 0.36,
              angle,
              shift,
            );
          }
        }
      });
      fill(context, hsl(46, 40, 40), () => {
        for (const shift of shifts) traceOval(context, center, radius / 4, radius / 4, 0, shift);
      });
    }
  }

  context.drawImage(paintLight(random, tile), 0, 0, WIDTH, tile);
  const canvas = soften(sheet, 0.8);
  // The blur makes the left and the right edge a little transparent. The ground must hide all behind it.
  const soft = context2d(canvas);
  soft.globalCompositeOperation = "destination-over";
  soft.fillStyle = green;
  soft.fillRect(0, 0, canvas.width, canvas.height);
  soft.globalCompositeOperation = "source-over";
  return { canvas, tile };
}

/** Paints one tuft of grass: a dark heart, the blades from dark to light, and a light side on the front blades. */
function paintTuft(
  sheet: Sheet,
  random: () => number,
  center: Point,
  size: number,
  tall: boolean,
): void {
  const { context, tile } = sheet;
  const lit = lightAt(center.x, center.y, tile);
  const lean = flowAt(center.x, center.y, tile) + between(random, -0.7, 0.7);
  const hue = between(random, 86, 126);
  const light = (tall ? 20 : 15) + 8 * lit + 3 * random();
  const count = Math.floor(tall ? between(random, 11, 18) : between(random, 5, 9));
  const width = tall ? between(random, 8, 11) : between(random, 6, 8);
  const stalks = tuft(random, center, lean, 1.25, count, size, width);
  const outlines = stalks.map((one) =>
    blade(one.base, one.angle, one.length, one.width, one.width * 0.7, one.bend),
  );
  const lights = stalks.map((one) =>
    blade(
      one.base,
      one.angle,
      one.length * 0.94,
      one.width * 0.4,
      one.width * 0.34,
      one.bend + one.width * 0.1,
    ),
  );
  const heart = blob(random, center, width * 1.6, 0.3, 6);
  const back = [hsl(hue + 16, 36, light - 9), hsl(hue + 8, 37, light - 3), hsl(hue, 38, light + 2)];
  const front = [
    hsl(hue + 12, 37, light - 6),
    hsl(hue, 39, light + 2),
    hsl(hue - 6, 41, light + 6),
  ];
  const shine = [
    hsl(hue, 38, light, 0.8),
    hsl(hue - 8, 42, light + 7, 0.8),
    hsl(hue - 14, 46, light + 12, 0.8),
  ];
  for (const shift of wrapShifts(center.y, size * 1.2, tile)) {
    if (tall) {
      fill(context, hsl(150, 40, 7, 0.6), () => {
        traceBlob(context, heart, shift);
      });
    }
    // Each second blade is in the back and darker. The others lie on top.
    [back, front].forEach((colors, part) => {
      fill(context, glow(context, center, shift, size, colors), () => {
        outlines.forEach((outline, index) => {
          if (index % 2 === part) traceBlade(context, outline, shift);
        });
      });
    });
    fill(context, glow(context, center, shift, size, shine), () => {
      lights.forEach((outline, index) => {
        if (index % 2 === 1) traceBlade(context, outline, shift);
      });
    });
  }
}

/** How a flower looks: petals around a center. */
type FlowerLook = {
  petals: number;
  /** The width of a petal, as a part of the radius of the flower. */
  wide: number;
  /** The colors of the petals from the center to the tips. */
  colors: string[];
  /** The color of each second petal: it lies on top and is lighter. */
  light: string;
  /** The colors of the center: its shade on the petals, the center, and a light spot. */
  heart: [string, string, string];
};

const DAISY: FlowerLook = {
  petals: 13,
  wide: 0.3,
  colors: [hsl(85, 18, 52), hsl(72, 14, 68), hsl(60, 14, 76)],
  light: hsl(58, 18, 82, 0.6),
  // The center is small and dull: it must not look like the golden pollen that Seven collects.
  heart: [hsl(95, 25, 40, 0.5), hsl(44, 50, 42), hsl(48, 55, 53)],
};

/** A small flower with five round petals, as a wild strawberry has. Its center is green, not yellow. */
const BLOSSOM: FlowerLook = {
  petals: 5,
  wide: 0.62,
  colors: [hsl(90, 16, 50), hsl(80, 12, 66), hsl(70, 12, 74)],
  light: hsl(60, 16, 79, 0.5),
  heart: [hsl(100, 25, 36, 0.5), hsl(75, 35, 44), hsl(70, 40, 54)],
};

function paintFlower(
  sheet: Sheet,
  random: () => number,
  center: Point,
  radius: number,
  look: FlowerLook,
): void {
  const { context, tile } = sheet;
  const petals = fan(random, look.petals, 0.35).map((angle) =>
    blade(
      away(center, angle, radius * 0.2),
      angle,
      radius * between(random, 0.7, 0.84),
      radius * 0.1,
      radius * look.wide,
      0,
    ),
  );
  const parts = [0.36, 0.25, 0.12];
  for (const shift of wrapShifts(center.y, radius * 1.2, tile)) {
    fill(context, glow(context, center, shift, radius, look.colors), () => {
      for (const petal of petals) traceBlade(context, petal, shift);
    });
    fill(context, look.light, () => {
      petals.forEach((petal, index) => {
        if (index % 2 === 0) traceBlade(context, petal, shift);
      });
    });
    look.heart.forEach((color, index) => {
      const part = radius * (parts[index] ?? 0.1);
      // The light spot is at the top left, where the sun is.
      const far = index === 2 ? radius * 0.06 : 0;
      fill(context, color, () => {
        traceOval(context, { x: center.x - far, y: center.y - far }, part, part, 0, shift);
      });
    });
  }
}

/** Paints a flat star of broad leaves, as a dandelion has. */
function paintStar(sheet: Sheet, random: () => number, center: Point, size: number): void {
  const { context, tile } = sheet;
  const lit = lightAt(center.x, center.y, tile);
  const hue = between(random, 104, 128);
  const light = 19 + 8 * lit;
  const leaves = fan(random, Math.floor(between(random, 7, 11)), 0.6).map((angle) => {
    const length = size * between(random, 0.75, 1.1);
    const bend = between(random, -7, 7);
    return {
      outline: leaf(center, angle, length, length * 0.44, bend),
      rib: blade(center, angle, length * 0.86, 2.5, 3.2, bend * 0.4),
    };
  });
  for (const shift of wrapShifts(center.y, size * 1.2, tile)) {
    for (const part of [0, 1]) {
      const colors = [
        hsl(hue + 10, 36, light - 8 + 3 * part),
        hsl(hue, 38, light + 4 * part),
        hsl(hue - 6, 40, light + 5 + 4 * part),
      ];
      fill(context, glow(context, center, shift, size, colors), () => {
        leaves.forEach((one, index) => {
          if (index % 2 === part) traceLeaf(context, one.outline, shift);
        });
      });
    }
    fill(context, hsl(hue - 12, 34, light + 16, 0.7), () => {
      for (const one of leaves) traceBlade(context, one.rib, shift);
    });
  }
}

/** Paints one leaf of clover: three round parts with a pale mark on each. */
function paintClover(
  sheet: Sheet,
  random: () => number,
  center: Point,
  size: number,
  hue: number,
): void {
  const { context, tile } = sheet;
  const lit = lightAt(center.x, center.y, tile);
  const turn = random() * FULL;
  const shifts = wrapShifts(center.y, size * 2, tile);
  const parts = [0, 1, 2].map((part) => turn + (part * FULL) / 3);
  fill(context, hsl(hue, between(random, 34, 42), 21 + 9 * lit + 4 * random()), () => {
    for (const angle of parts) {
      for (const shift of shifts) {
        traceOval(context, away(center, angle, size * 0.95), size, size * 0.85, angle, shift);
      }
    }
  });
  fill(context, hsl(112, 30, 44, 0.5), () => {
    for (const angle of parts) {
      for (const shift of shifts) {
        traceOval(
          context,
          away(center, angle, size * 0.85),
          size * 0.22,
          size * 0.52,
          angle,
          shift,
        );
      }
    }
  });
}

/**
 * The middle layer: plants that stand over the lawn. Low plants (short grass, clover, flat stars of leaves)
 * and, on top of them, high plants (tufts of long grass, flowers). It is the sharp layer.
 * The ground shows between the plants. Each plant casts a soft shade to the bottom right.
 */
export function paintPlants(random: () => number): Painting {
  const tile = 1600;
  const low = createSheet(2048, 2048, tile);
  const high = createSheet(2048, 2048, tile);
  const anywhere = (): Point => ({ x: random() * WIDTH, y: random() * tile });

  // Short grass in loose groups.
  for (let group = 0; group < 34; group++) {
    const middle = anywhere();
    const count = Math.floor(between(random, 3, 8));
    for (let index = 0; index < count; index++) {
      paintTuft(low, random, near(random, middle, 110, tile), between(random, 30, 52), false);
    }
  }
  for (let index = 0; index < 9; index++) {
    paintStar(low, random, anywhere(), between(random, 52, 84));
  }
  for (let patch = 0; patch < 11; patch++) {
    const middle = anywhere();
    const count = Math.floor(between(random, 6, 12));
    const hue = between(random, 126, 142);
    for (let index = 0; index < count; index++) {
      const place = away(middle, random() * FULL, between(random, 0, 100));
      const center = { x: place.x, y: (place.y + tile) % tile };
      paintClover(low, random, center, between(random, 12, 17), hue);
    }
  }

  // Tufts of long grass in groups.
  for (let group = 0; group < 20; group++) {
    const middle = anywhere();
    const count = Math.floor(between(random, 2, 6));
    for (let index = 0; index < count; index++) {
      paintTuft(high, random, near(random, middle, 130, tile), between(random, 70, 120), true);
    }
  }
  // Flowers in small groups, most of them at the sides of the field: the middle stays calm for the fight.
  for (let group = 0; group < 12; group++) {
    const side = random() < 0.5 ? between(random, 40, 420) : between(random, 1180, 1560);
    const middle = { x: random() < 0.75 ? side : random() * WIDTH, y: random() * tile };
    const look = group % 4 === 3 ? BLOSSOM : DAISY;
    const count = Math.floor(between(random, 2, 5));
    for (let index = 0; index < count; index++) {
      const radius = look === DAISY ? between(random, 17, 26) : between(random, 13, 18);
      paintFlower(high, random, near(random, middle, 80, tile), radius, look);
    }
  }

  // The shade of the low plants goes under them. The shade of the high plants also falls on the low plants.
  low.context.globalCompositeOperation = "destination-over";
  drawMoved(low, shadeOf(low, 512, 1.5), { x: 5, y: 7 }, 0.5);
  low.context.globalCompositeOperation = "source-over";
  drawMoved(low, shadeOf(high, 512, 2.5), { x: 11, y: 15 }, 0.5);
  drawMoved(low, high.canvas, { x: 0, y: 0 }, 1);

  // The light of the sun goes only on what is painted. It is moved, so that it does not fit the ground.
  low.context.globalCompositeOperation = "source-atop";
  drawMoved(low, paintLight(random, tile), { x: 0, y: 900 }, 1);
  low.context.globalCompositeOperation = "source-over";
  return { canvas: low.canvas, tile };
}

/**
 * The near layer: long blades and broad leaves that reach into the picture from the left and the right edge.
 * They are dark and a little out of focus, because they are nearer to the camera than the plants.
 */
export function paintNear(random: () => number): Painting {
  const tile = 3200;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  const groups = 8;
  for (let group = 0; group < groups; group++) {
    const right = group % 2 === 1;
    const base = {
      x: right ? WIDTH + between(random, 20, 90) : -between(random, 20, 90),
      y: ((group + between(random, 0.2, 0.8)) * tile) / groups,
    };
    const broad = random() < 0.35;
    const count = Math.floor(broad ? between(random, 3, 5) : between(random, 4, 8));
    const toward = right ? Math.PI : 0;
    const blades: Blade[] = [];
    const leaves: Leaf[] = [];
    const ribs: Blade[] = [];
    for (let index = 0; index < count; index++) {
      const angle = toward + between(random, -1.1, 1.1);
      const length = broad ? between(random, 230, 350) : between(random, 280, 520);
      const bend = between(random, -0.12, 0.12) * length;
      if (broad) {
        leaves.push(leaf(base, angle, length, length * between(random, 0.36, 0.46), bend));
        ribs.push(blade(base, angle, length * 0.9, 8, 9, bend * 0.4));
      } else {
        const baseWidth = between(random, 36, 54);
        const width = between(random, 22, 34);
        blades.push(blade(base, angle, length, baseWidth, width, bend));
        ribs.push(
          blade(base, angle, length * 0.95, baseWidth * 0.3, width * 0.28, bend + width * 0.12),
        );
      }
    }
    const hue = between(random, 132, 150);
    const light = between(random, 11, 16);
    const colors = [hsl(hue + 8, 40, light - 5), hsl(hue, 38, light), hsl(hue - 8, 36, light + 5)];
    for (const shift of wrapShifts(base.y, 560, tile)) {
      fill(context, glow(context, base, shift, 480, colors), () => {
        for (const one of blades) traceBlade(context, one, shift);
      });
      fill(context, glow(context, base, shift, 480, colors), () => {
        for (const one of leaves) traceLeaf(context, one, shift);
      });
      fill(context, hsl(118, 34, 24, 0.55), () => {
        for (const one of ribs) traceBlade(context, one, shift);
      });
    }
  }
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, 256, 3), { x: 30, y: 42 }, 0.45);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.4), tile };
}

/**
 * Leaves very near to the camera, far out of focus: large dark shapes at the left and the right edge.
 * They pass fast, which gives the picture depth.
 */
export function paintBlur(random: () => number): Painting {
  const tile = 4000;
  const sheet = createSheet(256, 512, tile);
  const { context } = sheet;
  const leaves = 5;
  for (let index = 0; index < leaves; index++) {
    const right = index % 2 === 1;
    const base = {
      x: right ? WIDTH + 260 : -260,
      y: ((index + between(random, 0.25, 0.75)) * tile) / leaves,
    };
    const length = between(random, 520, 760);
    const shape = leaf(
      base,
      (right ? Math.PI : 0) + between(random, -0.5, 0.5),
      length,
      between(random, 300, 420),
      between(random, -60, 60),
    );
    fill(context, hsl(150, 45, 5, 0.62), () => {
      for (const shift of wrapShifts(base.y, length, tile)) traceLeaf(context, shape, shift);
    });
  }
  return { canvas: soften(sheet, 4), tile };
}

/** A soft white dot for the dust. */
export function paintDot(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = context2d(canvas);
  const glowing = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  glowing.addColorStop(0, "rgba(255, 255, 240, 1)");
  glowing.addColorStop(0.4, "rgba(255, 255, 240, 0.5)");
  glowing.addColorStop(1, "rgba(255, 255, 240, 0)");
  context.fillStyle = glowing;
  context.fillRect(0, 0, 64, 64);
  return canvas;
}
