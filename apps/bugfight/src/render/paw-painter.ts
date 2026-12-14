import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FULL } from "./paint-canvas.ts";

/**
 * The paw of the mouse from above, with its arm (`mouse-paw-view.ts`): four long pink toes with claws, the back of the paw
 * with soft fur, and a long arm that comes from out of the field. The arm is at the bottom of the picture. A real mouse
 * has four toes at its front paw too, and only a stump for a thumb.
 */

type Context = CanvasRenderingContext2D;

const LINE = "#2a1418";
const FUR = { light: "#c9b6a6", base: "#a08c82", dark: "#6d5b5c", glint: "rgba(255,240,222,0.75)" };
const SKIN = { light: "#ffd2cf", base: "#f29a9f", dark: "#c2606f" };
const CLAW = "#fff2dc";

/** The size of the picture in field units, and the middle of the paw from the middle of the picture (y up). */
export const PAW_PICTURE = { width: 400, height: 1500, middle: 570 };

/** A line of tufts of fur along a curve: `at` gives a place and the direction out of the fur for each part from 0 to 1. */
function tufts(
  context: Context,
  count: number,
  long: number,
  at: (part: number) => { x: number; y: number; out: number },
  random: () => number,
): void {
  for (let index = 0; index < count; index++) {
    const from = at(index / count);
    const to = at((index + 1) / count);
    const middle = at((index + 0.62) / count);
    const reach = long * (0.7 + random() * 0.6);
    if (index === 0) context.lineTo(from.x, from.y);
    context.quadraticCurveTo(
      (from.x + middle.x) / 2 + Math.cos(middle.out) * reach * 0.8,
      (from.y + middle.y) / 2 + Math.sin(middle.out) * reach * 0.8,
      middle.x + Math.cos(middle.out) * reach,
      middle.y + Math.sin(middle.out) * reach,
    );
    context.quadraticCurveTo(middle.x, middle.y, to.x, to.y);
  }
}

function inked(context: Context, color: string | CanvasGradient, width: number): void {
  context.fillStyle = color;
  context.fill();
  context.strokeStyle = LINE;
  context.lineWidth = width;
  context.stroke();
}

/** One toe: it starts at the paw and points up. Three folds, a light side, and a claw. */
function toe(context: Context, x: number, y: number, turn: number, long: number): void {
  context.save();
  context.translate(x, y);
  context.rotate(turn);
  // The claw.
  context.beginPath();
  context.moveTo(-9, -long + 6);
  context.quadraticCurveTo(-7, -long - 22, 3, -long - 31);
  context.quadraticCurveTo(9, -long - 14, 9, -long + 6);
  context.closePath();
  inked(context, CLAW, 6);
  const skin = context.createLinearGradient(-20, 0, 22, 0);
  skin.addColorStop(0, SKIN.light);
  skin.addColorStop(0.5, SKIN.base);
  skin.addColorStop(1, SKIN.dark);
  context.beginPath();
  context.moveTo(-19, 22);
  context.bezierCurveTo(-17, -long * 0.3, -24, -long * 0.7, -19, -long + 8);
  context.bezierCurveTo(-15, -long - 11, 15, -long - 11, 19, -long + 8);
  context.bezierCurveTo(24, -long * 0.7, 17, -long * 0.3, 19, 22);
  context.closePath();
  inked(context, skin, 7);
  for (const part of [0.34, 0.5, 0.66]) {
    context.beginPath();
    context.moveTo(-11, -long * part);
    context.quadraticCurveTo(0, -long * part - 5, 11, -long * part);
    context.strokeStyle = "rgba(150,56,76,0.7)";
    context.lineWidth = 3.4;
    context.stroke();
  }
  context.beginPath();
  context.ellipse(-8, -long + 12, 4.5, 8, 0.2, 0, FULL);
  context.fillStyle = "rgba(255,255,255,0.8)";
  context.fill();
  context.restore();
}

/** The arm and the back of the paw as one shape of fur. */
function fur(context: Context, bottom: number, random: () => number): void {
  const half = (y: number) => {
    // The wrist is thin, and the arm gets wide.
    const part = Math.min(Math.max((y - 110) / 700, 0), 1);
    return 52 + 42 * part * part * (3 - 2 * part);
  };
  context.beginPath();
  context.moveTo(-half(bottom), bottom);
  tufts(
    context,
    22,
    15,
    (part) => {
      const y = bottom - part * (bottom - 92);
      return { x: -half(y), y, out: Math.PI * 0.8 };
    },
    random,
  );
  // Around the back of the paw, from the left to the right.
  tufts(
    context,
    15,
    12,
    (part) => {
      const turn = Math.PI * (0.78 + part * 1.44);
      return { x: Math.cos(turn) * 88, y: 12 + Math.sin(turn) * 78, out: turn + 0.5 };
    },
    random,
  );
  tufts(
    context,
    22,
    15,
    (part) => {
      const y = 92 + part * (bottom - 92);
      return { x: half(y), y, out: Math.PI * 0.2 };
    },
    random,
  );
  context.closePath();
}

/** The whole paw with its arm. */
export function paintPaw(): HTMLCanvasElement {
  const { width, height, middle } = PAW_PICTURE;
  return canvasOf(width, height, 1.25, (context) => {
    context.translate(0, -middle);
    const bottom = height / 2 + middle + 20;
    const places = [
      [-58, -32, -0.52, 74],
      [-22, -54, -0.17, 92],
      [22, -54, 0.17, 92],
      [58, -32, 0.52, 74],
    ] as const;
    // The stump of the thumb.
    toe(context, -74, 22, -1.15, 26);
    for (const [x, y, turn, long] of places) toe(context, x, y, turn, long);
    const random = cosmeticRandom(41);
    fur(context, bottom, random);
    const light = context.createLinearGradient(-95, -80, 95, 60);
    light.addColorStop(0, FUR.light);
    light.addColorStop(0.5, FUR.base);
    light.addColorStop(1, FUR.dark);
    inked(context, light, 9);
    context.save();
    fur(context, bottom, cosmeticRandom(41));
    context.clip();
    // Short strokes of fur: they all go from the arm to the toes.
    for (let hair = 0; hair < 190; hair++) {
      const y = -50 + random() * (bottom + 40);
      const x = (random() - 0.5) * 180;
      const long = 14 + random() * 20;
      context.beginPath();
      context.moveTo(x, y + long);
      context.quadraticCurveTo(x + 5, y + long * 0.4, x + (random() - 0.5) * 9, y);
      context.strokeStyle =
        x + random() * 60 < 10 ? "rgba(255,238,220,0.5)" : "rgba(72,52,58,0.45)";
      context.lineWidth = 3.2;
      context.stroke();
    }
    // The dark side of the arm, and the glint on the knuckles.
    const side = context.createLinearGradient(20, 0, 100, 0);
    side.addColorStop(0, "rgba(44,26,44,0)");
    side.addColorStop(1, "rgba(44,26,44,0.5)");
    context.fillStyle = side;
    context.fillRect(20, -100, 100, bottom + 120);
    context.restore();
    for (const [x, y] of [
      [-50, -22],
      [-19, -38],
      [19, -38],
      [49, -22],
    ] as const) {
      context.beginPath();
      context.ellipse(x, y, 13, 8, x * 0.01, 0, FULL);
      context.fillStyle = FUR.glint;
      context.fill();
    }
  });
}
