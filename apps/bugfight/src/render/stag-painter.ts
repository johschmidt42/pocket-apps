import { cosmeticRandom } from "./cosmetic-random.ts";

/**
 * The painted pictures of the fight with the stag beetle (`stag-marks-view.ts`): one antler of the mark of his snap, the
 * arrow of a lane of his flight (a small pair of antlers), the crack in the wood where his antlers stick, and the flow
 * of sap at which he stands in his entrance. All are seen from above.
 */

type Context = CanvasRenderingContext2D;
type Place = { x: number; y: number };

/** The hot pink of all enemy danger (see `drops-view.ts`), and the dark wine red inside of the marks. */
const HOT_PINK = "#ff2e88";
const WINE = "#4a0a1c";

/**
 * The size of the picture of one antler in pixels. `unit` pixels are the radius of the reach. The middle of the reach is
 * at `middleX`, `middleY`; the joint of the antler is straight over it.
 */
export const JAW_PICTURE = { width: 384, height: 640, unit: 220, middleX: 60, middleY: 290 };

/** The outline of the right antler around the middle of the reach: from its joint at the top, along its outer edge. */
function jawOutline(context: Context, unit: number): void {
  const along = (angle: number, reach: number): Place => ({
    x: Math.cos(angle) * reach * unit,
    y: -Math.sin(angle) * reach * unit,
  });
  const from = Math.PI * 0.47;
  const to = -Math.PI * 0.4;
  const steps = 22;
  const places: Place[] = [];
  for (let index = 0; index <= steps; index++) {
    places.push(along(from + ((to - from) * index) / steps, 1));
  }
  // The fork at the tip: the outer prong goes on, the inner one turns to the middle.
  places.push(along(to - 0.34, 1.04), along(to - 0.16, 0.9), along(to - 0.3, 0.7));
  // Back along the inner edge, with the big tooth and two small ones.
  const teeth: Record<number, number> = { 4: 0.62, 9: 0.5, 15: 0.66 };
  for (let index = steps - 1; index >= 0; index--) {
    const angle = from + ((to - from) * index) / steps;
    const thick = 0.12 + 0.1 * (1 - index / steps);
    places.push(along(angle, teeth[index] ?? 1 - thick));
  }
  context.beginPath();
  places.forEach(({ x, y }, index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.closePath();
}

/** Fills and strokes the path as a mark on the floor: dark inside, with a glowing pink rim. */
function paintMark(context: Context, line: number): void {
  context.lineJoin = "round";
  context.fillStyle = WINE;
  context.globalAlpha = 0.72;
  context.fill();
  context.globalAlpha = 1;
  context.shadowColor = HOT_PINK;
  context.shadowBlur = line * 4;
  context.strokeStyle = HOT_PINK;
  context.lineWidth = line;
  context.stroke();
  context.shadowBlur = 0;
  context.strokeStyle = "#ffb3d2";
  context.lineWidth = line * 0.3;
  context.stroke();
}

/** Paints the right antler of the mark of his snap. */
export function paintJaw(context: Context): void {
  const { unit, middleX, middleY } = JAW_PICTURE;
  context.translate(middleX, middleY);
  jawOutline(context, unit);
  paintMark(context, 9);
}

/** The size of the picture of the disc of the reach in pixels. */
export const DISC_PICTURE = { width: 256, height: 256 };

/** Paints the disc of the reach of his snap: clear in the middle, darker to its edge, with a thin broken pink line. */
export function paintDisc(context: Context): void {
  const middle = DISC_PICTURE.width / 2;
  const radius = middle - 4;
  const shade = context.createRadialGradient(middle, middle, radius * 0.2, middle, middle, radius);
  shade.addColorStop(0, "rgba(74, 10, 28, 0.25)");
  shade.addColorStop(0.8, "rgba(90, 10, 34, 0.5)");
  shade.addColorStop(1, "rgba(160, 20, 70, 0.65)");
  context.fillStyle = shade;
  context.beginPath();
  context.arc(middle, middle, radius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = HOT_PINK;
  context.lineWidth = 4;
  context.setLineDash([22, 12]);
  context.stroke();
}

/** The size of the picture of an arrow of a lane in pixels. */
export const ARROW_PICTURE = { width: 256, height: 256 };

/** Paints an arrow of a lane: a small pair of open antlers that points to the right. */
export function paintArrow(context: Context): void {
  const { width, height } = ARROW_PICTURE;
  context.translate(width * 0.5, height / 2);
  // The antlers of the mark point down: here they point to the right.
  context.rotate(-Math.PI / 2);
  for (const side of [1, -1]) {
    context.save();
    context.scale(side, 1);
    // Each antler turns around its joint: the pair is wide open.
    context.translate(0, -74);
    context.rotate(-0.28);
    context.translate(0, 74);
    jawOutline(context, 74);
    paintMark(context, 7);
    context.restore();
  }
}

/** The size of the picture of the crack in pixels. */
export const CRACK_PICTURE = { width: 420, height: 420 };

/** Paints the crack in the wood where his antlers stick: dark splits along the grain, and light raw splinters. */
export function paintWoodCrack(context: Context): void {
  const { width, height } = CRACK_PICTURE;
  const random = cosmeticRandom(71);
  context.translate(width / 2, height / 2);
  const deep = context.createRadialGradient(0, 0, 10, 0, 0, width * 0.34);
  deep.addColorStop(0, "rgba(16, 8, 4, 0.85)");
  deep.addColorStop(0.5, "rgba(30, 16, 8, 0.5)");
  deep.addColorStop(1, "rgba(30, 16, 8, 0)");
  context.fillStyle = deep;
  context.beginPath();
  context.arc(0, 0, width * 0.34, 0, Math.PI * 2);
  context.fill();
  context.lineJoin = "round";
  for (let index = 0; index < 13; index++) {
    const angle = (index / 13) * Math.PI * 2 + random() * 0.3;
    const long = width * (0.26 + random() * 0.2);
    context.save();
    context.rotate(angle);
    // A split: thick at the middle, it bends two times and ends in a point.
    const bend = (random() - 0.5) * 34;
    context.fillStyle = "#140a05";
    context.beginPath();
    context.moveTo(18, -8);
    context.lineTo(long * 0.5, bend - 4);
    context.lineTo(long, bend * 0.4);
    context.lineTo(long * 0.5, bend + 5);
    context.lineTo(18, 8);
    context.closePath();
    context.fill();
    // A splinter of raw wood stands up beside it, with its light edge.
    const at = 34 + random() * 50;
    const splinter = 24 + random() * 30;
    context.fillStyle = index % 2 === 0 ? "#d9a66a" : "#b98048";
    context.strokeStyle = "#3a2010";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(at, 9);
    context.lineTo(at + splinter, 15 + random() * 10);
    context.lineTo(at + 8, 20);
    context.closePath();
    context.fill();
    context.stroke();
    context.restore();
  }
}

/** The size of the picture of the flow of sap in pixels. */
export const SAP_PICTURE = { width: 900, height: 520 };

/** A blob of the edge of the pool: its place and its radius as parts of the size of the picture. */
const POOL: readonly { x: number; y: number; radius: number }[] = [
  { x: 0.5, y: 0.18, radius: 0.17 },
  { x: 0.46, y: 0.4, radius: 0.16 },
  { x: 0.36, y: 0.5, radius: 0.11 },
  { x: 0.6, y: 0.44, radius: 0.14 },
  { x: 0.7, y: 0.56, radius: 0.08 },
  { x: 0.5, y: 0.62, radius: 0.12 },
  { x: 0.27, y: 0.6, radius: 0.055 },
  { x: 0.55, y: 0.8, radius: 0.05 },
  { x: 0.43, y: 0.76, radius: 0.04 },
  { x: 0.78, y: 0.66, radius: 0.035 },
];

/** Fills all blobs of the pool, `more` pixels larger than they are. */
function fillPool(context: Context, more: number, fill: string | CanvasGradient): void {
  const { width, height } = SAP_PICTURE;
  context.fillStyle = fill;
  for (const { x, y, radius } of POOL) {
    context.beginPath();
    context.ellipse(
      x * width,
      y * height,
      radius * width + more,
      radius * width * 0.82 + more,
      0,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
}

/**
 * Paints the flow of sap: it comes out of a split in the wood at the top and lies in a thick, dark amber pool. It is no
 * danger: it has no pink rim.
 */
export function paintSapFlow(context: Context): void {
  const { width, height } = SAP_PICTURE;
  const random = cosmeticRandom(29);
  // The wet wood around it.
  context.filter = "blur(16px)";
  fillPool(context, 26, "rgba(24, 12, 5, 0.6)");
  context.filter = "none";
  fillPool(context, 5, "#2a1206");
  const deep = context.createLinearGradient(0, 0, width * 0.3, height);
  deep.addColorStop(0, "#2c1305");
  deep.addColorStop(0.55, "#52270a");
  deep.addColorStop(1, "#683810");
  fillPool(context, 0, deep);
  // The light goes into the sap: its lower rim glows softly.
  context.filter = "blur(12px)";
  context.globalCompositeOperation = "source-atop";
  context.fillStyle = "rgba(176, 92, 26, 0.5)";
  for (const { x, y, radius } of POOL) {
    context.beginPath();
    context.ellipse(
      x * width + 10,
      (y + radius * 0.75) * height,
      radius * width * 0.62,
      radius * width * 0.26,
      0,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  context.filter = "none";
  // The split in the wood at the top, out of which the sap comes.
  context.globalCompositeOperation = "source-over";
  context.fillStyle = "#1a0a04";
  context.beginPath();
  context.moveTo(width * 0.4, height * 0.06);
  context.quadraticCurveTo(width * 0.5, height * 0.13, width * 0.61, height * 0.05);
  context.quadraticCurveTo(width * 0.5, height * 0.27, width * 0.4, height * 0.06);
  context.fill();
  // Hard glints at the top left of the large blobs, and small bubbles.
  context.fillStyle = "rgba(255, 220, 176, 0.7)";
  for (const { x, y, radius } of POOL) {
    context.beginPath();
    context.ellipse(
      (x - radius * 0.42) * width,
      y * height - radius * width * 0.4,
      radius * width * 0.2,
      radius * width * 0.07,
      -0.6,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  context.strokeStyle = "rgba(255, 208, 140, 0.5)";
  context.lineWidth = 2;
  for (let index = 0; index < 16; index++) {
    const blob = POOL[Math.floor(random() * 6)] ?? { x: 0.5, y: 0.4, radius: 0.1 };
    const angle = random() * Math.PI * 2;
    const reach = random() * blob.radius * 0.6 * width;
    context.beginPath();
    context.arc(
      blob.x * width + Math.cos(angle) * reach,
      blob.y * height + Math.sin(angle) * reach * 0.8,
      3 + random() * 5,
      0,
      Math.PI * 2,
    );
    context.stroke();
  }
}
