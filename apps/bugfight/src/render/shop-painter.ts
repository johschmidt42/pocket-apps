import { root, type Root } from "./antnest-shapes.ts";
import { context2d } from "./paint-canvas.ts";
import { between, hsl, type Point } from "./paint-shapes.ts";
import { paintBoughLeaf, paintBranchBark, thicker, type LeafLook } from "./tree-painter.ts";

/**
 * The pictures of the shop of the mechanic (`shop-view.ts`, the user's idea): a tree at the right edge of the field,
 * near to the camera, with a branch that goes up to the left. Where the branch leaves the trunk, the tree has a hollow:
 * the shop. The mechanic sits in it. The lower rim of the hollow is a picture of its own: it lies in front of her, so
 * that she sits in the hollow. A sign hangs on the trunk under it. The light comes from the top left.
 */

/** A painted picture: its canvas, and its size and its middle in field units (the middle when the tree stands still). */
export type ShopPicture = {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  middle: Point;
};

/** The area of the picture of the tree, in field units: from the left edge to the right edge, from the top down. */
const TREE = { left: 240, right: 880, top: 500, bottom: -500 };

/** The hollow: its rim (outer radii) and its hole (inner radii), in field units. */
export const HOLLOW = { rimX: 74, rimY: 94, holeX: 54, holeY: 74 };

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

/** The foot of the trunk on the lawn, in field units: the tree grows out of the ground there. */
export const TREE_FOOT = { x: 772, y: -330 };

/** The trunk: from its foot on the lawn up along the right edge, a little bent. It is wide at its foot. */
function trunkOf(): Root {
  const steps = 40;
  const height = TREE.top + 60 - TREE_FOOT.y;
  const points = Array.from({ length: steps + 1 }, (_, index) => {
    const part = index / steps;
    return onTree(
      TREE_FOOT.x - 25 * part + 12 * Math.sin(part * Math.PI * 1.5),
      TREE_FOOT.y + height * part,
    );
  });
  const widths = points.map((_, index) => {
    const part = index / steps;
    const flare = Math.max(1 - part / 0.18, 0) ** 2;
    return 220 - 24 * part + 110 * flare;
  });
  return { points, widths };
}

/**
 * Paints the foot of the tree: its soft shadow on the lawn, thick roots that run into the lawn, and blades of grass
 * over the edge of the foot and of the roots.
 */
function paintFoot(context: CanvasRenderingContext2D, random: () => number): void {
  const foot = onTree(TREE_FOOT.x, TREE_FOOT.y);
  const shade = context.createRadialGradient(
    foot.x - 40,
    foot.y + 10,
    20,
    foot.x - 40,
    foot.y + 10,
    240,
  );
  shade.addColorStop(0, hsl(150, 45, 4, 0.55));
  shade.addColorStop(1, hsl(150, 45, 4, 0));
  context.fillStyle = shade;
  context.beginPath();
  context.ellipse(foot.x - 40, foot.y + 10, 240, 70, 0, 0, 2 * Math.PI);
  context.fill();
  for (const angle of [2.75, 2.35, 1.95, 0.6]) {
    const start = { x: foot.x + Math.cos(angle) * 110, y: foot.y - 10 };
    paintBranchBark(
      context,
      thicker(root(random, start, angle, between(random, 150, 230), 56, 6)),
      2,
    );
  }
}

/** Paints blades of grass over the foot of the tree: it stands in the lawn. */
function paintGrass(context: CanvasRenderingContext2D, random: () => number): void {
  const foot = onTree(TREE_FOOT.x, TREE_FOOT.y);
  context.lineCap = "round";
  for (let blade = 0; blade < 70; blade++) {
    const base = { x: foot.x + between(random, -260, 120), y: foot.y + between(random, -6, 26) };
    const tip = {
      x: base.x + between(random, -14, 14),
      y: base.y - between(random, 18, 42),
    };
    context.strokeStyle = hsl(between(random, 95, 125), 38, between(random, 20, 32));
    context.lineWidth = between(random, 2, 3.5);
    context.beginPath();
    context.moveTo(base.x, base.y);
    context.quadraticCurveTo(base.x, (base.y + tip.y) / 2, tip.x, tip.y);
    context.stroke();
  }
}

/** The landing platform of Seven: a bracket fungus on the trunk under the hollow, from the hollow (field units). */
export const PLATFORM = { x: -22, y: -116, width: 136, height: 40 };

/**
 * Paints the landing platform: a bracket fungus that grows out of the trunk. Its top is light, with bands of color,
 * its rim pale, its underside dark, and it casts a soft shadow on the bark.
 */
function paintPlatform(context: CanvasRenderingContext2D, hollow: Point): void {
  const middle = onTree(hollow.x + PLATFORM.x, hollow.y + PLATFORM.y);
  const half = PLATFORM.width / 2;
  context.fillStyle = hsl(20, 30, 6, 0.45);
  context.beginPath();
  context.ellipse(middle.x + 8, middle.y + 18, half, PLATFORM.height / 2, 0, 0, 2 * Math.PI);
  context.fill();
  // The underside, then the top with its bands.
  context.fillStyle = hsl(28, 30, 24);
  context.beginPath();
  context.ellipse(middle.x, middle.y + 6, half, PLATFORM.height / 2, 0, 0, Math.PI);
  context.fill();
  const bands = [hsl(30, 42, 40), hsl(34, 44, 52), hsl(38, 46, 62), hsl(42, 48, 74)];
  bands.forEach((color, index) => {
    const shrink = 1 - index * 0.2;
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(
      middle.x + index * 6,
      middle.y - index * 2,
      half * shrink,
      (PLATFORM.height / 2) * shrink,
      0,
      0,
      2 * Math.PI,
    );
    context.fill();
  });
}

/** Paints the rim and the dark hole of the hollow at `middle` (in the units of the canvas). */
function paintHollow(context: CanvasRenderingContext2D, middle: Point): void {
  const rim = context.createRadialGradient(
    middle.x - 30,
    middle.y - 36,
    10,
    middle.x,
    middle.y,
    HOLLOW.rimY,
  );
  rim.addColorStop(0, hsl(32, 18, 34));
  rim.addColorStop(1, hsl(24, 20, 14));
  context.fillStyle = rim;
  context.beginPath();
  context.ellipse(middle.x, middle.y, HOLLOW.rimX, HOLLOW.rimY, 0, 0, 2 * Math.PI);
  context.fill();
  // The inner wall: a little light at its top left, dark at its bottom right.
  context.fillStyle = hsl(26, 22, 17);
  context.beginPath();
  context.ellipse(middle.x, middle.y - 4, HOLLOW.holeX, HOLLOW.holeY, 0, 0, 2 * Math.PI);
  context.fill();
  const hole = context.createRadialGradient(
    middle.x + 6,
    middle.y + 4,
    4,
    middle.x + 6,
    middle.y + 4,
    HOLLOW.holeY,
  );
  hole.addColorStop(0, hsl(20, 35, 3));
  hole.addColorStop(1, hsl(22, 28, 8));
  context.fillStyle = hole;
  context.beginPath();
  context.ellipse(
    middle.x + 7,
    middle.y + 3,
    HOLLOW.holeX - 7,
    HOLLOW.holeY - 8,
    0,
    0,
    2 * Math.PI,
  );
  context.fill();
}

/** Paints the tree of the shop: the branch with its leaves, the trunk, and the hollow at the fork. */
export function paintShopTree(random: () => number, hollow: Point): ShopPicture {
  const width = TREE.right - TREE.left;
  const height = TREE.top - TREE.bottom;
  const { canvas, context } = fieldCanvas(width, height);
  // The branch goes up to the left, in a soft curve. It starts behind the trunk, over the hollow.
  const fork = onTree(hollow.x + 40, hollow.y + 70);
  const branch = curve(
    fork,
    onTree(hollow.x - 160, hollow.y + 150),
    onTree(TREE.left + 20, 440),
    120,
    48,
  );
  const twigs = [8, 14, 19].map((index) => {
    const from = branch.points[index] ?? fork;
    return thicker(
      root(random, from, -1.9 + between(random, -0.5, 0.4), between(random, 90, 150), 16, 4),
    );
  });
  for (const twig of twigs) paintBranchBark(context, twig, 2);
  paintLimb(context, branch);
  for (const twig of [...twigs, branch]) {
    const tip = twig.points.at(-1) ?? fork;
    const count = twig === branch ? 9 : 6;
    for (let index = 0; index < count; index++) {
      paintBoughLeaf(context, random, tip, between(random, -Math.PI, 0.4), BRANCH_LEAF);
    }
  }
  paintFoot(context, random);
  paintLimb(context, trunkOf());
  paintGrass(context, random);
  paintHollow(context, onTree(hollow.x, hollow.y));
  paintPlatform(context, hollow);
  // Some leaves grow out of the bark near the fork.
  for (let index = 0; index < 5; index++) {
    const at = { x: fork.x + between(random, -40, 60), y: fork.y + between(random, -60, 20) };
    paintBoughLeaf(context, random, at, between(random, -2.6, -0.6), BRANCH_LEAF);
  }
  return {
    canvas,
    width,
    height,
    middle: { x: (TREE.left + TREE.right) / 2, y: (TREE.top + TREE.bottom) / 2 },
  };
}

/**
 * Paints the lower rim of the hollow: the wood in front of the lower part of the hole, with a light edge. It lies in
 * front of the mechanic: she sits in the hollow, and only her upper body and her waving leg show.
 */
export function paintHollowLip(hollow: Point): ShopPicture {
  const width = HOLLOW.rimX * 2 + 8;
  const height = HOLLOW.rimY * 2 + 8;
  const { canvas, context } = fieldCanvas(width, height);
  const middle = { x: width / 2, y: height / 2 };
  const wood = context.createLinearGradient(0, middle.y, 0, height);
  wood.addColorStop(0, hsl(30, 18, 30));
  wood.addColorStop(1, hsl(24, 20, 15));
  context.fillStyle = wood;
  context.beginPath();
  context.ellipse(middle.x, middle.y, HOLLOW.rimX, HOLLOW.rimY, 0, 0, 2 * Math.PI);
  context.fill();
  // The hole above the lip, and all above the middle, are clear.
  const edge = { x: middle.x, y: middle.y - 30 };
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
  context.lineWidth = 4;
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
