import { FULL } from "./paint-canvas.ts";

// The small painted pictures of the bottle run (`bottles-view.ts`): the shade of a thing, the light of a candle, its flame,
// the lane of a wasp and the mark at the edge where a wasp comes.

/** Fills an ellipse with a soft spot of a color: strong in its middle, nothing at its edge. */
function soft(
  context: CanvasRenderingContext2D,
  at: { x: number; y: number; wide: number; high: number },
  rgb: string,
  stops: readonly [number, number][],
): void {
  context.save();
  context.translate(at.x, at.y);
  context.scale(at.wide, at.high);
  const spot = context.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [where, strong] of stops) spot.addColorStop(where, `rgb(${rgb} / ${String(strong)})`);
  context.fillStyle = spot;
  context.beginPath();
  context.arc(0, 0, 1, 0, FULL);
  context.fill();
  context.restore();
}

const DARK = "10 8 26";

/** The long shade of a thing (256 x 128): dark at its foot (at the left), softer and thinner to its neck. */
export function paintShade(context: CanvasRenderingContext2D): void {
  soft(context, { x: 130, y: 64, wide: 126, high: 34 }, DARK, [
    [0, 0.42],
    [0.6, 0.26],
    [1, 0],
  ]);
  soft(context, { x: 62, y: 64, wide: 62, high: 60 }, DARK, [
    [0, 0.75],
    [0.7, 0.5],
    [1, 0],
  ]);
}

/** A soft round light (128 x 128). */
export function paintGlow(context: CanvasRenderingContext2D): void {
  soft(context, { x: 64, y: 64, wide: 64, high: 64 }, "255 255 255", [
    [0, 0.5],
    [0.25, 0.28],
    [0.6, 0.08],
    [1, 0],
  ]);
}

/** The flame of a candle (64 x 96): a drop with a white heart. */
export function paintFlame(context: CanvasRenderingContext2D): void {
  const drop = (color: string, size: number) => {
    context.save();
    context.translate(32, 92);
    context.scale(size, size);
    context.beginPath();
    context.moveTo(0, -84);
    context.bezierCurveTo(10, -58, 25, -44, 24, -24);
    context.bezierCurveTo(23, -8, 12, 0, 0, 0);
    context.bezierCurveTo(-12, 0, -23, -8, -24, -24);
    context.bezierCurveTo(-25, -44, -10, -58, 0, -84);
    context.fillStyle = color;
    context.fill();
    context.restore();
  };
  drop("#ff8a1e", 1);
  drop("#ffc04a", 0.76);
  drop("#fff3c8", 0.46);
}

/** The lane of a wasp that will shoot up (64 x 256): pink, strong at its edges and near the wasp (at the bottom). */
export function paintLane(context: CanvasRenderingContext2D): void {
  const fade = context.createLinearGradient(0, 256, 0, 0);
  fade.addColorStop(0, "rgb(255 90 140 / 0.42)");
  fade.addColorStop(1, "rgb(255 90 140 / 0.06)");
  context.fillStyle = fade;
  context.fillRect(6, 0, 52, 256);
  const line = context.createLinearGradient(0, 256, 0, 0);
  line.addColorStop(0, "rgb(255 150 180 / 0.9)");
  line.addColorStop(1, "rgb(255 150 180 / 0.1)");
  context.fillStyle = line;
  context.fillRect(6, 0, 4, 256);
  context.fillRect(54, 0, 4, 256);
}

/** The mark at the bottom edge (96 x 96): a pink arrow up with a dark outline. A wasp comes here. */
export function paintMark(context: CanvasRenderingContext2D): void {
  context.lineJoin = "round";
  for (const y of [8, 40]) {
    context.beginPath();
    context.moveTo(48, y);
    context.lineTo(84, y + 32);
    context.lineTo(70, y + 44);
    context.lineTo(48, y + 24);
    context.lineTo(26, y + 44);
    context.lineTo(12, y + 32);
    context.closePath();
    context.lineWidth = 7;
    context.strokeStyle = "#2a0d18";
    context.stroke();
    context.fillStyle = y === 8 ? "#ff6f9c" : "#d9486f";
    context.fill();
  }
}
