import { root, type Root } from "./antnest-shapes.ts";
import {
  createSheet,
  fill,
  FULL,
  soften,
  stroke,
  traceBlob,
  traceLeaf,
  traceLine,
  traceOval,
  WIDTH,
  type Sheet,
} from "./paint-canvas.ts";
import { away, between, blob, hsl, leaf, type Point } from "./paint-shapes.ts";

/**
 * The painter of the old tree over the arena of the big caterpillar (`tree-view.ts`), seen from above. The trunk stands
 * just behind the top edge of the field. Its parts:
 * - the roots: thick roots that come from the foot of the trunk over the top edge and run far into the lawn;
 * - the bough: a thick branch with leaves along the top edge, near to the camera, and a thicket of branches, twigs
 *   and leaves that runs down at the two sides to about the middle of the field. The twig of the caterpillar hangs
 *   from the bough;
 * - the light of a lightning under the crown: it falls only through the gaps of the crown. Thus a lightning shows the
 *   dappled shadow of the whole crown for a moment.
 * Each part is a canvas in field units: x from 0 (the left edge of the field) to `WIDTH`, y from 0 (the top of the
 * canvas) down. `PART_PLACES` gives the height of each canvas and the field height of its top. The light comes from
 * the top left, as for the figures.
 */

/** A painted part: its canvas, and its height in field units. */
export type TreePainting = { canvas: HTMLCanvasElement; height: number };

/** The height of each part in field units, and the field height of its top edge when the arena is still. */
export const PART_PLACES = {
  roots: { top: 560, height: 1100 },
  bough: { top: 640, height: 780 },
  shadow: { top: 620, height: 1150 },
};

/** The foot of the trunk, in the units of the canvas of the roots: behind the top edge of the field, left of middle. */
const TRUNK = { x: 620, y: -90 };
/** The roots start on a ring around the middle of the trunk. */
const TRUNK_RADIUS = 170;

/** The light from the top left, as a unit vector in the canvas (y goes down). */
export const LIGHT = { x: -Math.SQRT1_2, y: -Math.SQRT1_2 };

/** The point at `part` of the way between two points. */
export function mix(from: Point, to: Point, part: number): Point {
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
}

/** Strokes each piece of a root with its own width: thick at the trunk, thin at its tip. */
export function strokeRoot(
  context: CanvasRenderingContext2D,
  one: Root,
  color: string,
  widthOf: (width: number) => number,
  by: (width: number) => Point,
): void {
  one.points.slice(1).forEach((point, index) => {
    const from = one.points[index] ?? point;
    const width = one.widths[index] ?? 1;
    const move = by(width);
    stroke(context, color, Math.max(widthOf(width), 0.6), () => {
      context.moveTo(from.x + move.x, from.y + move.y);
      context.lineTo(point.x + move.x, point.y + move.y);
    });
  });
}

/** The point at the side of a piece of a root, `part` of its half width out (−1 to 1). */
export function besideRoot(one: Root, index: number, part: number): Point {
  const from = one.points[index] ?? { x: 0, y: 0 };
  const to = one.points[index + 1] ?? from;
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const middle = mix(from, to, 0.5);
  return away(middle, angle + Math.PI / 2, ((one.widths[index] ?? 1) / 2) * part);
}

/**
 * Paints the bark of a root: a dark body, a middle tone and a light ridge to the top left (round wood), long furrows,
 * cushions of moss on its lit side, and blades of the lawn over its edges (it lies half in the lawn).
 */
function paintRootBark(context: CanvasRenderingContext2D, random: () => number, one: Root): void {
  strokeRoot(
    context,
    one,
    hsl(26, 22, 12),
    (width) => width,
    () => ({ x: 0, y: 0 }),
  );
  strokeRoot(
    context,
    one,
    hsl(28, 18, 21),
    (width) => width * 0.74,
    (width) => ({ x: LIGHT.x * width * 0.09, y: LIGHT.y * width * 0.09 }),
  );
  strokeRoot(
    context,
    one,
    hsl(33, 17, 33, 0.75),
    (width) => width * 0.3,
    (width) => ({ x: LIGHT.x * width * 0.22, y: LIGHT.y * width * 0.22 }),
  );
  // Long furrows of the bark, in pieces.
  for (const across of [-0.55, -0.15, 0.25, 0.6]) {
    stroke(context, hsl(24, 25, 8, 0.45), 1.6, () => {
      one.points.slice(0, -1).forEach((_, index) => {
        if (random() < 0.3) return;
        const from = besideRoot(one, index, across);
        const to = besideRoot(one, index + 1, across + between(random, -0.08, 0.08));
        const end = mix(from, to, between(random, 0.6, 1));
        context.moveTo(from.x, from.y);
        context.lineTo(end.x, end.y);
      });
    });
  }
  // Moss on the lit side near the trunk.
  one.points.slice(1, 6).forEach((_, index) => {
    if (random() < 0.45) return;
    const at = besideRoot(one, index + 1, -0.25);
    const size = (one.widths[index + 1] ?? 10) * between(random, 0.25, 0.4);
    fill(context, hsl(between(random, 78, 96), 34, 24, 0.85), () => {
      traceBlob(context, blob(random, at, size, 0.3, 8, 0.7, random() * FULL), 0);
    });
    fill(context, hsl(80, 40, 38, 0.7), () => {
      for (let fleck = 0; fleck < 6; fleck++) {
        const spot = away(at, random() * FULL, size * between(random, 0, 0.6));
        traceOval(context, { x: spot.x - 1, y: spot.y - 1 }, 1.6, 1.2, 0, 0);
      }
    });
  });
  // Blades of the lawn grow over both edges of the root.
  one.points.slice(1).forEach((_, index) => {
    for (const side of [-1, 1]) {
      if (random() < 0.4) continue;
      const base = besideRoot(one, index, side * 1.15);
      for (let count = 0; count < 5; count++) {
        const angle = Math.atan2(-1, side * 0.4) + between(random, -0.9, 0.9);
        const tip = away(base, angle, between(random, 9, 20));
        stroke(context, hsl(between(random, 100, 125), 36, between(random, 22, 32)), 1.3, () => {
          context.moveTo(base.x + between(random, -4, 4), base.y);
          context.lineTo(tip.x, tip.y);
        });
      }
    }
  });
}

/**
 * A root of an old tree stays thick for a long way: from its thick end, it loses only 70 % of its width to its tip
 * (`root()` makes it thin fast, as the thin roots in the walls of the ant nest).
 */
export function thicker(one: Root): Root {
  const last = Math.max(one.widths.length - 1, 1);
  const thick = one.widths[0] ?? 1;
  return {
    points: one.points,
    widths: one.widths.map((_, index) => thick * (1 - 0.7 * (index / last))),
  };
}

/** The roots of the tree: the main roots from the trunk, each with one or two side roots. */
function treeRoots(random: () => number): Root[] {
  const angles = [0.08, 0.2, 0.33, 0.44, 0.56, 0.68, 0.8, 0.93].map(
    (part) => Math.PI * part + between(random, -0.06, 0.06),
  );
  return angles.flatMap((angle) => {
    const start = away(TRUNK, angle, TRUNK_RADIUS * between(random, 0.85, 1));
    const main = thicker(
      root(random, start, angle, between(random, 560, 950), between(random, 70, 100), 16),
    );
    const sides = [between(random, 3, 6), between(random, 7, 10)]
      .slice(0, random() < 0.5 ? 1 : 2)
      .map((step) => {
        const index = Math.floor(step);
        const from = main.points[index] ?? start;
        return root(
          random,
          from,
          angle + (random() < 0.5 ? -1 : 1) * between(random, 0.5, 0.9),
          between(random, 140, 280),
          (main.widths[index] ?? 20) * 0.5,
          8,
        );
      });
    // The side roots first: the main root lies over them.
    return [...sides, main];
  });
}

/** A canvas for a part of the tree: as wide as the field, `height` field units high. */
function partSheet(pixelsPerUnit: number, height: number): Sheet {
  return createSheet(Math.round(WIDTH * pixelsPerUnit), Math.round(height * pixelsPerUnit), height);
}

/** Paints the roots on the lawn, with their soft contact shadow. */
export function paintRoots(random: () => number): TreePainting {
  const { height } = PART_PLACES.roots;
  const roots = treeRoots(random);
  const shade = partSheet(0.4, height);
  for (const one of roots) {
    strokeRoot(
      shade.context,
      one,
      hsl(150, 45, 4, 0.55),
      (width) => width + 12,
      () => ({ x: 7, y: 10 }),
    );
  }
  const sheet = partSheet(0.8, height);
  sheet.context.drawImage(soften(shade, 5), 0, 0, WIDTH, height);
  for (const one of roots) paintRootBark(sheet.context, random, one);
  return { canvas: soften(sheet, 0.8), height };
}

/** The middle line of the bough from the left to the right, in the units of its canvas, with its widths. */
function boughLine(random: () => number): Root {
  const steps = 16;
  const points: Point[] = [];
  const widths: number[] = [];
  for (let step = 0; step <= steps; step++) {
    const part = step / steps;
    const x = -140 + (WIDTH + 280) * part;
    // It sags a little in its middle and rises to the right, where it gets thin.
    const y = 150 + 32 * Math.sin(Math.PI * part) - 28 * part + between(random, -6, 6);
    points.push({ x, y });
    widths.push(150 - 70 * part + between(random, -6, 6));
  }
  return { points, widths };
}

/** The size of a leaf (its length from and to, in field units) and its lightness from and to (HSL). */
export type LeafLook = { length: [number, number]; light: [number, number] };

/** The leaves of the bough. */
const BOUGH_LEAF: LeafLook = { length: [58, 105], light: [11, 19] };

/** The leaves of the thicket at the sides: nearer to the camera, larger and darker. */
const THICKET_LEAF: LeafLook = { length: [70, 130], light: [7, 14] };

/** The leaves at the back of the thicket: darker still. */
const THICKET_BACK_LEAF: LeafLook = { length: [60, 110], light: [4, 9] };

/** One leaf of the bough: near to the camera, dark, folded along its middle, with a lighter half and a light vein. */
export function paintBoughLeaf(
  context: CanvasRenderingContext2D,
  random: () => number,
  base: Point,
  angle: number,
  look: LeafLook = BOUGH_LEAF,
): void {
  const length = between(random, look.length[0], look.length[1]);
  const width = length * between(random, 0.34, 0.44);
  const bend = between(random, -10, 10);
  const shape = leaf(base, angle, length, width, bend);
  const hue = between(random, 118, 148);
  const light = between(random, look.light[0], look.light[1]);
  fill(context, hsl(150, 40, 4, 0.4), () => {
    traceLeaf(context, leaf({ x: base.x + 6, y: base.y + 9 }, angle, length, width, bend), 0);
  });
  fill(context, hsl(hue, 34, light), () => {
    traceLeaf(context, shape, 0);
  });
  // The half to the light is lighter: the leaf is folded a little along its middle.
  const side = { x: -Math.sin(angle), y: Math.cos(angle) };
  const toLight = side.x * LIGHT.x + side.y * LIGHT.y > 0 ? 1 : -1;
  const half = leaf(base, angle, length, width * 0.5, bend + toLight * width * 0.32);
  context.save();
  context.beginPath();
  traceLeaf(context, shape, 0);
  context.clip();
  fill(context, hsl(hue - 8, 36, light + 7, 0.8), () => {
    traceLeaf(context, half, 0);
  });
  context.restore();
  stroke(context, hsl(hue - 20, 30, light + 16, 0.55), 1.5, () => {
    traceLine(context, [base, mix(base, shape.tip, 0.5), shape.tip], 0);
  });
}

/**
 * Paints the bark of a branch: a dark body, a middle tone and a light ridge to the top left. `lighter` adds to the
 * lightness of each tone (HSL).
 */
export function paintBranchBark(
  context: CanvasRenderingContext2D,
  branch: Root,
  lighter = 0,
): void {
  strokeRoot(
    context,
    branch,
    hsl(150, 40, 3, 0.35),
    (width) => width + 10,
    () => ({ x: 6, y: 12 }),
  );
  strokeRoot(
    context,
    branch,
    hsl(24, 18, 9 + lighter),
    (width) => width,
    () => ({ x: 0, y: 0 }),
  );
  strokeRoot(
    context,
    branch,
    hsl(26, 15, 15 + lighter),
    (width) => width * 0.68,
    (width) => ({ x: LIGHT.x * width * 0.1, y: LIGHT.y * width * 0.1 }),
  );
  strokeRoot(
    context,
    branch,
    hsl(32, 13, 25 + lighter, 0.6),
    (width) => width * 0.22,
    (width) => ({ x: LIGHT.x * width * 0.28, y: LIGHT.y * width * 0.28 }),
  );
}

/** The field height of the middle of the field, in the units of the canvas of the bough: the thicket ends there. */
const THICKET_END = PART_PLACES.bough.top;
/** The top edge of the field, in the units of the canvas of the bough. */
const FIELD_TOP = PART_PLACES.bough.top - 450;

/**
 * Paints the thicket at one side, near to the camera: a branch that comes from the top corner and runs down along the
 * edge to about the middle of the field, thin twigs that reach into the picture, and many leaves. The thicket is
 * dense at the top and thin at its lower end. It reaches at most about 150 field units into the field.
 */
function paintThicket(
  context: CanvasRenderingContext2D,
  random: () => number,
  right: boolean,
): void {
  const edge = right ? WIDTH : 0;
  /** A point `inside` field units from the edge into the picture. */
  const inward = (inside: number, y: number): Point => ({
    x: right ? edge - inside : edge + inside,
    y,
  });
  const into = right ? Math.PI : 0;
  /** The part of the way from the top edge of the field to the end of the thicket, from 0 to 1. */
  const downOf = (y: number) =>
    Math.min(Math.max((y - FIELD_TOP) / (THICKET_END - FIELD_TOP), 0), 1);
  // The leaves at the back first: a dark, dense band along the edge.
  for (let index = 0; index < 70; index++) {
    const y = FIELD_TOP - 120 + (THICKET_END - FIELD_TOP + 140) * random() ** 1.5;
    const reach = 130 * (1 - 0.65 * downOf(y)) * random();
    const angle = into + (Math.PI / 2) * 0.6 * between(random, -1, 1) + 0.4;
    paintBoughLeaf(context, random, inward(reach - 30, y), angle, THICKET_BACK_LEAF);
  }
  // The branch along the edge.
  const branch = thicker(
    root(
      random,
      inward(-70, FIELD_TOP - 160),
      Math.PI / 2 + (right ? 0.18 : -0.18),
      between(random, 560, 640),
      between(random, 70, 90),
      12,
    ),
  );
  paintBranchBark(context, branch);
  // Thin twigs that reach into the picture, each with leaves along it and at its tip.
  branch.points.slice(2, -1).forEach((from, index) => {
    if (random() < 0.25) return;
    const down = downOf(from.y);
    const angle = into + (right ? -1 : 1) * between(random, 0.15, 0.9);
    const twig = root(
      random,
      from,
      angle,
      between(random, 90, 200) * (1 - 0.5 * down),
      9 - index * 0.4,
      5,
    );
    strokeRoot(
      context,
      twig,
      hsl(26, 20, 9),
      (width) => Math.max(width, 2),
      () => ({ x: 0, y: 0 }),
    );
    twig.points.slice(2).forEach((point, step) => {
      const count = step === twig.points.length - 3 ? 5 : 2;
      for (let leafIndex = 0; leafIndex < count; leafIndex++) {
        const turn = Math.PI / 2 + between(random, -1.6, 1.6);
        paintBoughLeaf(context, random, point, angle + turn - Math.PI / 2, THICKET_LEAF);
      }
    });
  });
  // The leaves at the front, most of them near the top corner.
  for (let index = 0; index < 45; index++) {
    const y = FIELD_TOP - 100 + (THICKET_END - FIELD_TOP) * random() ** 2;
    const reach = 110 * (1 - 0.6 * downOf(y)) * random();
    const angle = into + between(random, -1.3, 1.3) + 0.3;
    paintBoughLeaf(context, random, inward(reach - 20, y), angle, THICKET_LEAF);
  }
}

/**
 * Paints the bough over the top edge (the bark with its light top and furrows, twigs and clusters of leaves) and the
 * thicket that runs down at the two sides to about the middle of the field.
 */
export function paintBough(random: () => number): TreePainting {
  const { height } = PART_PLACES.bough;
  const sheet = partSheet(0.8, height);
  const { context } = sheet;
  const bough = boughLine(random);
  // The twigs with leaves hang down from the bough. They are under it.
  const twigs = [90, 330, 520, 1080, 1290, 1500].map((x) => {
    const index = Math.round(((x + 140) / (WIDTH + 280)) * 16);
    const from = bough.points[index] ?? { x, y: 150 };
    const angle = Math.PI / 2 + between(random, -0.7, 0.7);
    return root(random, { x: from.x, y: from.y + 20 }, angle, between(random, 70, 130), 12, 5);
  });
  for (const twig of twigs) {
    strokeRoot(
      context,
      twig,
      hsl(26, 20, 10),
      (width) => width,
      () => ({ x: 0, y: 0 }),
    );
  }
  for (const twig of twigs) {
    const end = twig.points.at(-1) ?? { x: 0, y: 0 };
    const leaves = 6 + Math.floor(random() * 4);
    for (let index = 0; index < leaves; index++) {
      const angle = Math.PI / 2 + between(random, -1.5, 1.5);
      paintBoughLeaf(context, random, away(end, angle, between(random, 0, 18)), angle);
    }
  }
  // The thicket at the two sides, under the bough.
  paintThicket(context, random, false);
  paintThicket(context, random, true);
  // A shadow under the bough, then its bark.
  strokeRoot(
    context,
    bough,
    hsl(150, 40, 3, 0.35),
    (width) => width + 10,
    () => ({ x: 6, y: 12 }),
  );
  strokeRoot(
    context,
    bough,
    hsl(24, 18, 10),
    (width) => width,
    () => ({ x: 0, y: 0 }),
  );
  strokeRoot(
    context,
    bough,
    hsl(26, 15, 17),
    (width) => width * 0.7,
    (width) => ({ x: 0, y: -width * 0.1 }),
  );
  strokeRoot(
    context,
    bough,
    hsl(32, 13, 28, 0.7),
    (width) => width * 0.24,
    (width) => ({ x: 0, y: -width * 0.28 }),
  );
  for (let furrow = 0; furrow < 14; furrow++) {
    const across = between(random, -0.8, 0.8);
    const start = Math.floor(random() * 14);
    stroke(context, hsl(22, 22, 6, 0.5), between(random, 1.4, 2.6), () => {
      const points = [0, 1, 2].map((step) => besideRoot(bough, start + step, across));
      traceLine(context, points, 0);
    });
  }
  // Gray green lichen on the bark.
  for (let spot = 0; spot < 26; spot++) {
    const index = Math.floor(random() * 16);
    const at = besideRoot(bough, index, between(random, -0.7, 0.3));
    fill(context, hsl(between(random, 70, 95), 16, between(random, 34, 44), 0.55), () => {
      traceBlob(context, blob(random, at, between(random, 5, 12), 0.35, 7, 0.7), 0);
    });
  }
  // Some leaves grow over the bough too.
  for (let index = 0; index < 14; index++) {
    const at = bough.points[Math.floor(random() * 17)] ?? { x: 0, y: 150 };
    const angle = -Math.PI / 2 + between(random, -1.3, 1.3);
    paintBoughLeaf(context, random, { x: at.x + between(random, -40, 40), y: at.y - 30 }, angle);
  }
  return { canvas: soften(sheet, 1.2), height };
}

/**
 * Paints the shadow of the crown: clumps of leaves and the shadows of the limbs, with many small gaps of light. It
 * covers the upper part of the field. Its lower edge is open.
 */
function paintCrownShadow(random: () => number): Sheet {
  const { height } = PART_PLACES.shadow;
  const sheet = partSheet(0.6, height);
  const { context } = sheet;
  const middle = { x: TRUNK.x, y: TRUNK.y - (PART_PLACES.roots.top - PART_PLACES.shadow.top) };
  const reach = { x: 1050, y: 860 };
  const dark = hsl(220, 40, 3);
  /** A place in the crown: most places are near its middle, fewer at its edge. */
  const inCrown = (spread: number): Point => {
    const around = random() * FULL;
    const far = random() ** spread;
    return {
      x: middle.x + Math.cos(around) * reach.x * far,
      y: middle.y + Math.sin(around) * reach.y * far,
    };
  };
  // Clumps of leaves: each one is many single leaves around a middle. Thus its edge is a fringe of leaf tips.
  fill(context, dark, () => {
    for (let clump = 0; clump < 120; clump++) {
      const center = inCrown(0.6);
      const radius = between(random, 45, 105);
      for (let count = 0; count < 44; count++) {
        const at = away(center, random() * FULL, radius * Math.sqrt(random()));
        const length = between(random, 20, 40);
        traceLeaf(
          context,
          leaf(at, random() * FULL, length, length * 0.42, between(random, -4, 4)),
          0,
        );
      }
    }
  });
  // The limbs from the trunk to the edge of the crown, and the twigs on them.
  for (let limb = 0; limb < 6; limb++) {
    const one = root(random, middle, between(random, 0.1, 0.9) * Math.PI, 900, 40, 8);
    strokeRoot(
      context,
      one,
      dark,
      (width) => width,
      () => ({ x: 0, y: 0 }),
    );
    for (const from of one.points.slice(2)) {
      const twig = root(random, from, random() * FULL, between(random, 60, 140), 8, 3);
      strokeRoot(
        context,
        twig,
        dark,
        (width) => width,
        () => ({ x: 0, y: 0 }),
      );
    }
  }
  // Small gaps of light between the leaves: more of them near the edge of the crown.
  context.globalCompositeOperation = "destination-out";
  fill(context, "rgba(0, 0, 0, 1)", () => {
    for (let gap = 0; gap < 700; gap++) {
      const at = inCrown(0.45);
      const length = between(random, 8, 18);
      traceLeaf(context, leaf(at, random() * FULL, length, length * 0.5, 0), 0);
    }
  });
  context.globalCompositeOperation = "source-over";
  return sheet;
}

/**
 * Paints the light of a lightning under the tree: white where the light falls (through the gaps of the crown and
 * outside of it), clear where the crown casts its shadow.
 */
export function paintCrownLight(random: () => number): TreePainting {
  const { height } = PART_PLACES.shadow;
  const shadow = paintCrownShadow(random);
  const light = partSheet(0.6, height);
  light.context.fillStyle = "#ffffff";
  light.context.fillRect(0, 0, WIDTH, height);
  light.context.globalCompositeOperation = "destination-out";
  light.context.drawImage(shadow.canvas, 0, 0, WIDTH, height);
  light.context.globalCompositeOperation = "source-over";
  return { canvas: soften(light, 0.8), height };
}
