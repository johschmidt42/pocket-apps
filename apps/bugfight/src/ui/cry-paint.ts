import type { BossCry } from "../sim/boss-bar.ts";
import { FIELD } from "../sim/field.ts";
import type { CryPicture, CryRing, CryShard } from "./cry-shapes.ts";

/** The warm pale light of the rings, and the nearly white light of their spikes. */
export const CRY_LIGHT = "#f4e6c6";
export const CRY_BRIGHT = "#fffaf0";

/**
 * The pixels of the soft light of a cry for each field unit. The canvas is small (640 x 360), and the browser makes it
 * as large as the field: that makes it soft too, and its blur costs little.
 */
export const CRY_SCALE = 0.4;

/** A layer of soft light: its shapes in one color, with a Gaussian blur of `blur` field units. */
type Layer = {
  color: string;
  blur: number;
  paint: (context: CanvasRenderingContext2D, ring: CryRing) => void;
};

/** The outline of a streak or a spike from its SVG points ("x,y x,y ..."). */
function shardPath(context: CanvasRenderingContext2D, shard: CryShard): void {
  shard.points.split(" ").forEach((pair, index) => {
    const [x = 0, y = 0] = pair.split(",").map(Number);
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.closePath();
}

function circle(
  context: CanvasRenderingContext2D,
  ring: CryRing,
  width: number,
  alpha: number,
): void {
  context.globalAlpha = ring.opacity * alpha;
  context.lineWidth = width;
  context.beginPath();
  context.arc(0, 0, ring.radius, 0, Math.PI * 2);
  context.stroke();
}

function shards(context: CanvasRenderingContext2D, ring: CryRing, list: CryShard[]): void {
  context.globalAlpha = ring.opacity;
  context.beginPath();
  for (const shard of list) shardPath(context, shard);
  context.fill();
}

/**
 * The layers of each ring, from the back to the front, as the SVG filters of the old picture had them: the wide soft
 * band, its bright core, the soft streaks, and the glow around the sharp spikes. The sharp spikes are in the SVG on top.
 */
const LAYERS: Layer[] = [
  {
    color: CRY_LIGHT,
    blur: 16,
    paint: (context, ring) => {
      circle(context, ring, ring.band * 1.6, 0.75);
    },
  },
  {
    color: CRY_BRIGHT,
    blur: 5,
    paint: (context, ring) => {
      circle(context, ring, ring.band * 0.45, 0.8);
    },
  },
  {
    color: CRY_LIGHT,
    blur: 5,
    paint: (context, ring) => {
      shards(context, ring, ring.streaks);
    },
  },
  {
    color: CRY_BRIGHT,
    blur: 2.5,
    paint: (context, ring) => {
      shards(context, ring, ring.spikes);
    },
  },
];

/** The size of the canvases of the soft light, in pixels. */
export const CRY_CANVAS = {
  width: Math.round(FIELD.width * CRY_SCALE),
  height: Math.round(FIELD.height * CRY_SCALE),
};

/**
 * Paints the soft light of a cry into `target`. Each layer first goes sharp into `scratch` (a canvas of the same size),
 * and then once into `target` as a blurred shadow in its color: one blur for each layer, not one for each shape. An SVG
 * filter for each shape made the iPad show one picture per second during a cry (2026-12-18).
 */
export function paintCry(
  target: CanvasRenderingContext2D,
  scratch: CanvasRenderingContext2D,
  cry: BossCry,
  picture: CryPicture,
): void {
  const { width, height } = CRY_CANVAS;
  target.setTransform(1, 0, 0, 1, 0, 0);
  target.clearRect(0, 0, width, height);
  if (picture.strength <= 0 || picture.rings.length === 0) return;
  for (const layer of LAYERS) {
    scratch.setTransform(1, 0, 0, 1, 0, 0);
    scratch.globalAlpha = 1;
    scratch.clearRect(0, 0, width, height);
    // Field units with y down, from the mouth of the boss (the field has y up).
    scratch.setTransform(
      CRY_SCALE,
      0,
      0,
      CRY_SCALE,
      width / 2 + cry.x * CRY_SCALE,
      height / 2 - cry.y * CRY_SCALE,
    );
    scratch.fillStyle = "#ffffff";
    scratch.strokeStyle = "#ffffff";
    for (const ring of picture.rings) layer.paint(scratch, ring);
    // Only the shadow lands in the canvas: the picture itself is one width to the left of it.
    target.globalAlpha = picture.strength;
    target.shadowColor = layer.color;
    target.shadowBlur = layer.blur * CRY_SCALE * 2;
    target.shadowOffsetX = width;
    target.drawImage(scratch.canvas, -width, 0);
  }
  target.shadowColor = "transparent";
  target.shadowBlur = 0;
  target.shadowOffsetX = 0;
  target.globalAlpha = 1;
}
