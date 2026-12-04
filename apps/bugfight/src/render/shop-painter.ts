import type { Root } from "./antnest-shapes.ts";
import { context2d } from "./paint-canvas.ts";
import { away, between, hsl, type Point } from "./paint-shapes.ts";
import { paintBoughLeaf, type LeafLook } from "./tree-painter.ts";

/**
 * The pictures of the shop of the mechanic (`shop-view.ts`, the user's idea), seen from above, as the whole garden: a
 * thick limb of a tree comes in from the right edge (its trunk is out of the field) and forks into two branches with
 * leaves. At the fork, the limb has a knothole: the shop. The mechanic looks out of it. The limb casts a soft shadow on
 * the lawn under it: it is high over the ground. The lower rim of the knothole is a picture of its own: it lies in
 * front of the mechanic, so that she stands in the hole. The light comes from the top left.
 * (A first version showed a standing trunk from the side: wrong, the camera looks down on the garden.)
 */

/** A painted picture: its canvas, and its size and its middle in field units (the middle when the tree stands still). */
export type ShopPicture = {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  middle: Point;
};

/** The area of the picture of the tree, in field units: from the left edge to the right edge, from the top down. */
const TREE = { left: -440, right: 880, top: 500, bottom: -500 };

/** The knothole, seen from above: its rim (outer radii) and its hole (inner radii), in field units. */
export const HOLLOW = { rimX: 66, rimY: 56, holeX: 46, holeY: 38 };

/** Pixels per field unit. */
const PIXELS = 0.9;

/** The leaves of the branch: near to the camera, large. */
const BRANCH_LEAF: LeafLook = { length: [70, 120], light: [9, 17] };

/** A canvas in field units: `width` x `height`, y goes down. */
function fieldCanvas(
  width: number,
  height: number,
): {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
} {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * PIXELS);
  canvas.height = Math.round(height * PIXELS);
  const context = context2d(canvas);
  context.setTransform(PIXELS, 0, 0, PIXELS, 0, 0);
  return { canvas, context };
}

/** A point of the field as a point of the canvas of the tree. */
function onTree(x: number, y: number): Point {
  return { x: x - TREE.left, y: TREE.top - y };
}

/**
 * Paints a limb of the tree along its points: a dark body, a middle tone and a light ridge to the top left, each in one
 * line with round joins. The colors are opaque: overlapping pieces of a half clear color would show as beads.
 */
function paintLimb(context: CanvasRenderingContext2D, limb: Root): void {
  const width = (index: number) => limb.widths[index] ?? 1;
  const layers: [string, (index: number) => number, Point][] = [
    [hsl(24, 18, 13), width, { x: 0, y: 0 }],
    [hsl(26, 15, 20), (index) => width(index) * 0.66, { x: -0.07, y: -0.07 }],
    [hsl(30, 13, 27), (index) => width(index) * 0.2, { x: -0.24, y: -0.24 }],
  ];
  context.lineCap = "round";
  context.lineJoin = "round";
  for (const [color, widthOf, shift] of layers) {
    context.strokeStyle = color;
    limb.points.slice(1).forEach((point, index) => {
      const from = limb.points[index] ?? point;
      const across = width(index);
      context.lineWidth = widthOf(index);
      context.beginPath();
      context.moveTo(from.x + shift.x * across, from.y + shift.y * across);
      context.lineTo(point.x + shift.x * across, point.y + shift.y * across);
      context.stroke();
    });
  }
  // Long furrows in the bark.
  context.strokeStyle = hsl(22, 20, 9);
  context.lineWidth = 2;
  for (const across of [-0.34, -0.1, 0.16, 0.38]) {
    context.beginPath();
    limb.points.forEach((point, index) => {
      const next = limb.points[index + 1] ?? point;
      const before = limb.points[index - 1] ?? point;
      const angle = Math.atan2(next.y - before.y, next.x - before.x) + Math.PI / 2;
      const x = point.x + Math.cos(angle) * width(index) * across;
      const y = point.y + Math.sin(angle) * width(index) * across;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.stroke();
  }
}

/** Points on a curve from `from` over `bend` to `to`, with widths from `thick` to `thin`. */
function curve(from: Point, bend: Point, to: Point, thick: number, thin: number): Root {
  const steps = 24;
  const points = Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    return {
      x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * bend.x + t ** 2 * to.x,
      y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * bend.y + t ** 2 * to.y,
    };
  });
  const widths = points.map((_, index) => thick + (thin - thick) * (index / steps));
  return { points, widths };
}

/** The limbs of the tree, in the units of the canvas: the thick limb from the right edge, and its two branches. */
function limbsOf(hollow: Point): Root[] {
  // The fork is left of the knothole: the limb under the knothole and left of it is the place where Seven lands.
  const fork = onTree(hollow.x - 160, hollow.y + 10);
  const main = curve(
    onTree(TREE.right + 40, hollow.y - 40),
    onTree(hollow.x + 140, hollow.y - 10),
    fork,
    190,
    160,
  );
  const upper = curve(
    fork,
    onTree(hollow.x - 300, hollow.y + 120),
    onTree(hollow.x - 450, hollow.y + 330),
    120,
    46,
  );
  const lower = curve(
    onTree(hollow.x - 130, hollow.y - 20),
    onTree(hollow.x - 280, hollow.y - 150),
    onTree(hollow.x - 420, hollow.y - 300),
    104,
    42,
  );
  return [upper, lower, main];
}

/**
 * Paints the soft shadow of the limbs on the lawn: the limbs are high over the ground. The shadow lies to the bottom
 * right, away from the light.
 */
function paintShadow(
  context: CanvasRenderingContext2D,
  limbs: Root[],
  width: number,
  height: number,
): void {
  const { canvas: shade, context: shadeContext } = fieldCanvas(width, height);
  shadeContext.strokeStyle = hsl(150, 45, 4);
  shadeContext.lineCap = "round";
  shadeContext.lineJoin = "round";
  for (const limb of limbs) {
    limb.points.slice(1).forEach((point, index) => {
      const from = limb.points[index] ?? point;
      shadeContext.lineWidth = (limb.widths[index] ?? 1) * 0.9;
      shadeContext.beginPath();
      shadeContext.moveTo(from.x + 40, from.y + 55);
      shadeContext.lineTo(point.x + 40, point.y + 55);
      shadeContext.stroke();
    });
  }
  context.save();
  context.globalAlpha = 0.42;
  context.filter = "blur(14px)";
  context.drawImage(shade, 0, 0, width, height);
  context.restore();
}

/** Paints the knothole at `middle`, seen from above: a round rim of bark, and the dark hole in the limb. */
function paintKnothole(context: CanvasRenderingContext2D, middle: Point): void {
  const rim = context.createRadialGradient(
    middle.x - 22,
    middle.y - 20,
    8,
    middle.x,
    middle.y,
    HOLLOW.rimX,
  );
  rim.addColorStop(0, hsl(32, 18, 36));
  rim.addColorStop(1, hsl(24, 20, 15));
  context.fillStyle = rim;
  context.beginPath();
  context.ellipse(middle.x, middle.y, HOLLOW.rimX, HOLLOW.rimY, 0, 0, 2 * Math.PI);
  context.fill();
  // The inner wall: a little light at its bottom right (the light comes from the top left), dark deep down.
  context.fillStyle = hsl(26, 22, 18);
  context.beginPath();
  context.ellipse(middle.x, middle.y, HOLLOW.holeX, HOLLOW.holeY, 0, 0, 2 * Math.PI);
  context.fill();
  const hole = context.createRadialGradient(
    middle.x - 5,
    middle.y - 5,
    3,
    middle.x - 5,
    middle.y - 5,
    40,
  );
  hole.addColorStop(0, hsl(20, 35, 3));
  hole.addColorStop(1, hsl(22, 28, 8));
  context.fillStyle = hole;
  context.beginPath();
  context.ellipse(
    middle.x - 5,
    middle.y - 4,
    HOLLOW.holeX - 6,
    HOLLOW.holeY - 6,
    0,
    0,
    2 * Math.PI,
  );
  context.fill();
}

/** Paints clusters of leaves, seen from above, at the ends of the branches and along them. */
function paintLeaves(context: CanvasRenderingContext2D, random: () => number, limbs: Root[]): void {
  for (const limb of limbs.slice(0, 2)) {
    const tip = limb.points.at(-1) ?? { x: 0, y: 0 };
    for (let index = 0; index < 11; index++) {
      const angle = random() * 2 * Math.PI;
      paintBoughLeaf(context, random, away(tip, angle, between(random, 0, 30)), angle, BRANCH_LEAF);
    }
    for (const step of [8, 13, 18]) {
      const at = limb.points[step] ?? tip;
      for (let index = 0; index < 4; index++) {
        const angle = random() * 2 * Math.PI;
        paintBoughLeaf(
          context,
          random,
          away(at, angle, between(random, 30, 60)),
          angle,
          BRANCH_LEAF,
        );
      }
    }
  }
}

/** Paints the limbs of the shop, their shadow on the lawn, their leaves, and the knothole at the fork. */
export function paintShopTree(random: () => number, hollow: Point): ShopPicture {
  const width = TREE.right - TREE.left;
  const height = TREE.top - TREE.bottom;
  const { canvas, context } = fieldCanvas(width, height);
  const limbs = limbsOf(hollow);
  paintShadow(context, limbs, width, height);
  for (const limb of limbs) paintLimb(context, limb);
  paintLeaves(context, random, limbs);
  paintKnothole(context, onTree(hollow.x, hollow.y));
  return {
    canvas,
    width,
    height,
    middle: { x: (TREE.left + TREE.right) / 2, y: (TREE.top + TREE.bottom) / 2 },
  };
}

/**
 * Paints the lower rim of the knothole: the bark in front of the lower part of the hole, with a light edge. It lies in
 * front of the mechanic: she stands in the hole, and only her upper body and her waving leg show.
 */
export function paintHollowLip(hollow: Point): ShopPicture {
  const width = HOLLOW.rimX * 2 + 8;
  const height = HOLLOW.rimY * 2 + 8;
  const { canvas, context } = fieldCanvas(width, height);
  const middle = { x: width / 2, y: height / 2 };
  const wood = context.createLinearGradient(0, middle.y, 0, height);
  wood.addColorStop(0, hsl(30, 18, 30));
  wood.addColorStop(1, hsl(24, 20, 16));
  context.fillStyle = wood;
  context.beginPath();
  context.ellipse(middle.x, middle.y, HOLLOW.rimX, HOLLOW.rimY, 0, 0, 2 * Math.PI);
  context.fill();
  // The hole above the lip, and all above the middle, are clear.
  const edge = { x: middle.x, y: middle.y - 14 };
  context.globalCompositeOperation = "destination-out";
  context.beginPath();
  context.ellipse(edge.x, edge.y, HOLLOW.holeX, HOLLOW.holeY, 0, 0, 2 * Math.PI);
  context.fill();
  context.fillRect(0, 0, width, middle.y);
  context.globalCompositeOperation = "source-over";
  // The lit edge of the lip.
  context.save();
  context.beginPath();
  context.ellipse(middle.x, middle.y, HOLLOW.rimX, HOLLOW.rimY, 0, 0, 2 * Math.PI);
  context.clip();
  context.strokeStyle = hsl(36, 20, 44, 0.8);
  context.lineWidth = 3;
  context.beginPath();
  context.ellipse(
    edge.x,
    edge.y,
    HOLLOW.holeX + 2,
    HOLLOW.holeY + 2,
    0,
    0.15 * Math.PI,
    0.85 * Math.PI,
  );
  context.stroke();
  context.restore();
  return { canvas, width, height, middle: { x: hollow.x, y: hollow.y } };
}
