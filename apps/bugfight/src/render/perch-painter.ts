import { root } from "./antnest-shapes.ts";
import { PERCH } from "../models/bigcaterpillar.ts";
import { context2d, fill, FULL, stroke, traceLeaf, traceOval } from "./paint-canvas.ts";
import { away, between, hsl, leaf, type Point } from "./paint-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { pointBetween } from "../sim/curves.ts";
import { LIGHT, paintBoughLeaf, paintBranchBark, type LeafLook } from "./tree-painter.ts";

/**
 * The perch of the big caterpillar, painted as the tree over its arena (`tree-painter.ts`), so that it does not look
 * pasted in (the user's wish): a crooked twig of the same bark as the bough, with some small leaves, and the large
 * leaf on which the caterpillar sits. The leaf is a dull dark green, folded a little along its middle (its half to the
 * light is lighter), with a light middle vein, side veins, a soft darker edge and the bites of the caterpillar with
 * brown edges. The picture is in the units of the body of the figure (`PERCH` in `models/bigcaterpillar.ts`).
 */

/** The seed of the picture: it looks the same in each fight. */
const SEED = 53;

/** Pixels per unit of the body: the figure is 1.7 times its size in the field. */
const PIXELS = 1.8;

/** The twig is a little lighter than the bough: it is farther from the camera, in the light of the figures. */
const TWIG_LIGHTER = 9;

/** The small leaves on the twig. */
const TWIG_LEAF: LeafLook = { length: [40, 70], light: [12, 20] };

/** A point of the body as a point of the canvas: the canvas starts at the top left of the picture, y goes down. */
function toCanvas(x: number, y: number): Point {
  return { x: x - PERCH.left, y: PERCH.top - y };
}

/** The twig from over the top of the picture down to the stalk of the leaf: crooked, thick at the top. */
function paintTwig(context: CanvasRenderingContext2D, random: () => number, stalkTop: Point): void {
  const steps = 9;
  const start = { x: stalkTop.x + between(random, -40, 20), y: -30 };
  const wandering = root(random, start, Math.PI / 2, stalkTop.y - start.y, 34, steps);
  // Bend the twig so that it ends at the stalk: each point moves a part of the way that the end is off.
  const end = wandering.points.at(-1) ?? stalkTop;
  const off = { x: stalkTop.x - end.x, y: stalkTop.y - end.y };
  const twig = {
    points: wandering.points.map((point, index) => ({
      x: point.x + (off.x * index) / steps,
      y: point.y + (off.y * index) / steps,
    })),
    widths: wandering.points.map((_, index) => 34 - 14 * (index / steps)),
  };
  // A side shoot with small leaves, and a knot.
  const fork = twig.points[3] ?? start;
  const shoot = root(random, fork, Math.PI / 2 + between(random, 0.6, 0.9), 90, 8, 4);
  paintBranchBark(context, shoot, TWIG_LIGHTER);
  const tip = shoot.points.at(-1) ?? fork;
  for (let index = 0; index < 4; index++) {
    const angle = Math.PI / 2 + between(random, -1.4, 1.4);
    paintBoughLeaf(context, random, tip, angle, TWIG_LEAF);
  }
  paintBranchBark(context, twig, TWIG_LIGHTER);
  const knot = twig.points[6] ?? start;
  fill(context, hsl(24, 20, 8), () => {
    traceOval(context, { x: knot.x - 4, y: knot.y }, 9, 6, 0.3, 0);
  });
  fill(context, hsl(30, 14, 24, 0.7), () => {
    traceOval(context, { x: knot.x - 7, y: knot.y - 3 }, 4, 2.5, 0.3, 0);
  });
}

/** Paints the large leaf: its body, its lighter half, its veins, its soft edge and its bites. */
function paintLeaf(
  context: CanvasRenderingContext2D,
  random: () => number,
  base: Point,
  tip: Point,
): void {
  const angle = Math.atan2(tip.y - base.y, tip.x - base.x);
  const length = Math.hypot(tip.x - base.x, tip.y - base.y);
  const shape = leaf(base, angle, length, PERCH.leafWidth / 0.7, -6);
  const along = { x: Math.cos(angle), y: Math.sin(angle) };
  const side = { x: -along.y, y: along.x };
  // The side to the light is the upper side of the leaf.
  const toLight = side.x * LIGHT.x + side.y * LIGHT.y > 0 ? 1 : -1;
  const traceShape = () => {
    traceLeaf(context, shape, 0);
  };
  fill(context, hsl(130, 34, 20), traceShape);
  context.save();
  context.beginPath();
  traceShape();
  context.clip();
  // The lighter half, and a soft light in the middle of it.
  fill(context, hsl(122, 36, 27, 0.9), () => {
    traceLeaf(
      context,
      leaf(base, angle, length, PERCH.leafWidth * 0.75, toLight * PERCH.leafWidth * 0.6),
      0,
    );
  });
  // Side veins: from the middle vein to the edge, bent to the tip.
  for (let index = 1; index <= 8; index++) {
    const part = index / 9.5;
    const from = pointBetween(base, tip, part);
    for (const way of [1, -1]) {
      const reach = PERCH.leafWidth * 1.1 * Math.sin(Math.PI * Math.min(part + 0.1, 1));
      const to = {
        x: from.x + along.x * reach * 0.7 + side.x * way * reach,
        y: from.y + along.y * reach * 0.7 + side.y * way * reach,
      };
      const bend = pointBetween(from, to, 0.5);
      stroke(context, hsl(105, 28, way === toLight ? 38 : 31, 0.5), 2.2, () => {
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(bend.x - along.x * 6, bend.y - along.y * 6, to.x, to.y);
      });
    }
  }
  // A soft darker edge: no hard outline.
  stroke(context, hsl(140, 40, 10, 0.35), 10, traceShape);
  // Some drops of rain on the leaf.
  for (let drop = 0; drop < 7; drop++) {
    const at = away(
      pointBetween(base, tip, between(random, 0.15, 0.85)),
      random() * FULL,
      between(random, 6, 34),
    );
    fill(context, hsl(150, 30, 10, 0.35), () => {
      traceOval(context, { x: at.x + 1.5, y: at.y + 2 }, 4, 3.2, 0, 0);
    });
    fill(context, hsl(170, 30, 72, 0.5), () => {
      traceOval(context, { x: at.x - 1, y: at.y - 1 }, 1.6, 1.2, 0, 0);
    });
  }
  context.restore();
  // The middle vein over all, light and thin to the tip.
  stroke(context, hsl(95, 30, 42, 0.85), 5, () => {
    context.moveTo(base.x, base.y);
    context.lineTo(pointBetween(base, tip, 0.5).x, pointBetween(base, tip, 0.5).y);
  });
  stroke(context, hsl(95, 30, 42, 0.7), 2.5, () => {
    const middle = pointBetween(base, tip, 0.5);
    context.moveTo(middle.x, middle.y);
    context.lineTo(pointBetween(base, tip, 0.95).x, pointBetween(base, tip, 0.95).y);
  });
  // The bites of the caterpillar: cut out, with a thin brown edge.
  for (const bite of PERCH.bites) {
    const on = pointBetween(base, tip, bite.at);
    const out = toLight * bite.side;
    const edge = away(on, Math.atan2(side.y * out, side.x * out), PERCH.leafWidth * 0.9);
    context.save();
    context.beginPath();
    traceShape();
    context.clip();
    stroke(context, hsl(34, 38, 26, 0.9), 5, () => {
      traceOval(context, edge, bite.radius + 2, bite.radius + 2, 0, 0);
    });
    context.restore();
    context.globalCompositeOperation = "destination-out";
    fill(context, "#000000", () => {
      traceOval(context, edge, bite.radius, bite.radius, 0, 0);
    });
    context.globalCompositeOperation = "source-over";
  }
}

/** Paints the twig and the leaf of the big caterpillar. */
export function paintPerch(): HTMLCanvasElement {
  const random = cosmeticRandom(SEED);
  const width = PERCH.right - PERCH.left;
  const height = PERCH.top - PERCH.bottom;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * PIXELS);
  canvas.height = Math.round(height * PIXELS);
  const context = context2d(canvas);
  context.setTransform(PIXELS, 0, 0, PIXELS, 0, 0);
  const base = toCanvas(...PERCH.leafBase);
  const tip = toCanvas(...PERCH.leafTip);
  // The stalk of the leaf goes up from its base to the twig.
  const stalkTop = { x: base.x - 16, y: base.y - 52 };
  paintTwig(context, random, stalkTop);
  stroke(context, hsl(80, 26, 28), 12, () => {
    context.moveTo(stalkTop.x, stalkTop.y);
    context.quadraticCurveTo(base.x - 12, base.y - 16, base.x + 6, base.y + 2);
  });
  paintLeaf(context, random, base, tip);
  // A soft blur, as on the painted scenes. The picture does not repeat: it needs no blur around a seam.
  const soft = document.createElement("canvas");
  soft.width = canvas.width;
  soft.height = canvas.height;
  const softContext = context2d(soft);
  softContext.filter = "blur(1px)";
  softContext.drawImage(canvas, 0, 0);
  return soft;
}
