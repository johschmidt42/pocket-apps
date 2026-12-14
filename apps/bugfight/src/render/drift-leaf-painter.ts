import { DRIFT_LEAVES } from "../content/ambush.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  DRIFT_LEAF_SHAPES,
  leafOutline,
  leafRibs,
  onLeaf,
  STALK,
  type DriftLeafName,
  type DriftLeafShape,
} from "./drift-leaf-shapes.ts";
import { fill, stroke, traceLine, traceOval } from "./paint-canvas.ts";
import { between, FULL, pick } from "./paint-shapes.ts";

/**
 * Paints the dead leaves that drift on the pond with the water scorpions: alder, willow and oak, and two half rotten ones
 * with holes. They are dull brown, ochre and olive, with the same dark outline as the figures: thus the outline alone does
 * not show which of them is alive.
 */

/** The side of a picture in the units of a leaf, its pixels for one unit, and the size of a leaf in field units. */
export const LEAF_PICTURE = 124;
const SCALE = 3;
export const LEAF_SIZE = 1.2;

/** The outline of the figures (`outline.ts`). */
const OUTLINE = "#1a0d10";
const OUTLINE_WIDTH = 1.6;

/** The colors of a leaf, as `#rrggbb`. */
type Colors = { base: string; warm: string; cool: string; vein: string };

const COLORS: Record<DriftLeafName, Colors> = {
  alder: { base: "#6f6a37", warm: "#8c7a40", cool: "#4c4a2a", vein: "#a89c62" },
  willow: { base: "#94793f", warm: "#ad9254", cool: "#6a5530", vein: "#c4ad74" },
  oak: { base: "#805a35", warm: "#9c7446", cool: "#573a22", vein: "#b8935f" },
  "rotten-alder": { base: "#5d4a30", warm: "#7a6340", cool: "#3a2d20", vein: "#97815a" },
  "rotten-oak": { base: "#6b5136", warm: "#876a48", cool: "#44311f", vein: "#a38860" },
};

/** One picture for each name in `DRIFT_LEAVES`, in this order. The tip of a leaf is at the top. */
export function paintDriftLeaves(): HTMLCanvasElement[] {
  return DRIFT_LEAVES.map((name, index) =>
    canvasOf(LEAF_PICTURE, LEAF_PICTURE, SCALE, (context) => {
      paintLeaf(context, DRIFT_LEAF_SHAPES[name], COLORS[name], cosmeticRandom(61 + index * 7));
    }),
  );
}

function paintLeaf(
  context: CanvasRenderingContext2D,
  shape: DriftLeafShape,
  colors: Colors,
  random: () => number,
): void {
  const outline = leafOutline(shape);
  const foot = onLeaf(shape, 0, 0);
  const stalk = () => {
    context.moveTo(foot.x, foot.y - 3);
    context.quadraticCurveTo(foot.x, foot.y + STALK * 0.6, foot.x + shape.bend, foot.y + STALK);
  };
  stroke(context, OUTLINE, 3 + OUTLINE_WIDTH * 2, stalk);
  stroke(context, OUTLINE, OUTLINE_WIDTH * 2, () => {
    traceLine(context, outline, 0, true);
  });
  stroke(context, colors.cool, 3, stalk);
  fill(context, colors.base, () => {
    traceLine(context, outline, 0, true);
  });

  context.save();
  context.beginPath();
  traceLine(context, outline, 0, true);
  context.clip();
  // The light comes from the top left: the right half is in the shade of the middle rib.
  fill(context, withAlpha(colors.cool, 0.55), () => {
    const parts = Array.from({ length: 21 }, (_, step) => step / 20);
    traceLine(
      context,
      [
        ...parts.map((part) => onLeaf(shape, part, 0)),
        ...parts.toReversed().map((part) => onLeaf(shape, part, 1.3)),
      ],
      0,
      true,
    );
  });
  // Strokes of the brush between the veins, from the middle to the edge.
  for (let index = 0; index < 46; index++) {
    const part = between(random, 0.04, 0.95);
    const side = between(random, -0.95, 0.95);
    const at = onLeaf(shape, part, side);
    const color = side < 0.1 ? pick(random, [colors.warm, colors.base], colors.warm) : colors.cool;
    fill(context, withAlpha(color, 0.35), () => {
      const angle = Math.sign(side) * (shape.veinAngle - Math.PI / 2);
      traceOval(context, at, between(random, 4, 10), between(random, 1.2, 2.8), angle, 0);
    });
  }
  // A light edge on the side of the light, and spots of rot.
  stroke(context, withAlpha(colors.vein, 0.45), 2, () => {
    const parts = Array.from({ length: 33 }, (_, step) => step / 32);
    traceLine(
      context,
      parts.map((part) => onLeaf(shape, part, -0.93)),
      0,
    );
  });
  for (let index = 0; index < 7; index++) {
    const at = onLeaf(shape, between(random, 0.1, 0.9), between(random, -0.8, 0.8));
    fill(context, withAlpha("#2e2217", 0.5), () => {
      traceOval(context, at, between(random, 1, 3.2), between(random, 1, 2.4), random() * FULL, 0);
    });
  }
  // The veins: a dark line under each light one.
  const ribs = leafRibs(shape);
  const middle = Array.from({ length: 17 }, (_, step) => onLeaf(shape, (step / 16) * 0.97, 0));
  for (const [color, shift, wide] of [
    [withAlpha(colors.cool, 0.8), 1, 1.2],
    [colors.vein, 0, 1],
  ] as const) {
    stroke(context, color, 1.1 * wide, () => {
      for (const { from, to } of ribs) {
        context.moveTo(from.x + shift, from.y + shift);
        context.quadraticCurveTo(
          (from.x + to.x) / 2,
          from.y * 0.35 + to.y * 0.65 + shift,
          to.x + shift,
          to.y + shift,
        );
      }
    });
    stroke(context, color, 2.1 * wide, () => {
      traceLine(
        context,
        middle.map(({ x, y }) => ({ x: x + shift, y })),
        shift,
      );
    });
  }
  context.restore();
  for (const hole of shape.holes) {
    paintHole(context, onLeaf(shape, hole.part, hole.side), hole.radius, random);
  }
}

/** A hole of the rot: a dark rim, and the water shows through. */
function paintHole(
  context: CanvasRenderingContext2D,
  at: { x: number; y: number },
  radius: number,
  random: () => number,
): void {
  const turn = random() * FULL;
  const shape = (size: number) => () => {
    traceOval(context, at, size, size * 0.74, turn, 0);
  };
  context.globalCompositeOperation = "source-atop";
  fill(context, "#33251a", shape(radius + 1.6));
  context.globalCompositeOperation = "destination-out";
  fill(context, "#000000", shape(radius));
  context.globalCompositeOperation = "source-over";
}

/** A color of `#rrggbb` that covers only a part of what is under it. */
function withAlpha(color: string, alpha: number): string {
  const part = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0");
  return `${color}${part}`;
}
