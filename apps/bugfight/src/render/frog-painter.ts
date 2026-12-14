import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FULL } from "./paint-canvas.ts";
import { paintLilyPad, paintWaterLily, paintWaterPearl } from "./pond-plants.ts";

/**
 * The pictures of the level of the pond frog (`frog-view.ts`), painted one time: the large lily pad under a frog, the tip
 * of its tongue with what sticks to it, the mark at the goal of the tongue, its line, its gaze, and the stars around a
 * frog that bit into a water caltrop.
 */

type Context = CanvasRenderingContext2D;

const LINE = "#20111f";

/** The sizes of the pictures in field units. */
export const FROG_PICTURE = {
  pad: 560,
  tip: 130,
  midge: 44,
  nut: 110,
  mark: 200,
  lane: { width: 72, length: 256 },
  gaze: 256,
  star: 64,
};

function oval(context: Context, x: number, y: number, wide: number, high = wide, turn = 0): void {
  context.beginPath();
  context.ellipse(x, y, wide, high, turn, 0, FULL);
}

function inked(context: Context, color: string | CanvasGradient, width: number): void {
  context.fillStyle = color;
  context.fill();
  context.strokeStyle = LINE;
  context.lineWidth = width;
  context.stroke();
}

/** A lily pad as large as the frog, with its shade on the water, a small flower and some drops. `seed`: each one is another. */
export function paintFrogPad(seed: number): HTMLCanvasElement {
  return canvasOf(FROG_PICTURE.pad, FROG_PICTURE.pad, 1.2, (context) => {
    const random = cosmeticRandom(seed);
    const shade = context.createRadialGradient(20, 26, 150, 20, 26, 255);
    shade.addColorStop(0, "rgba(3,16,24,0.62)");
    shade.addColorStop(0.7, "rgba(3,16,24,0.4)");
    shade.addColorStop(1, "rgba(3,16,24,0)");
    context.fillStyle = shade;
    context.fillRect(-280, -280, 560, 560);
    paintLilyPad(context, random, 222, 1.9 + seed, {
      tone: { hue: 126, saturation: 38, lightness: 25 },
      rim: { hue: 350, saturation: 28, lightness: 27 },
      gloss: 0.7,
    });
    context.save();
    context.translate(-128, 112);
    context.scale(0.9, 0.9);
    paintWaterLily(context, random, 66, {
      outer: { hue: 330, saturation: 42, lightness: 74 },
      inner: { hue: 336, saturation: 48, lightness: 86 },
      heart: { hue: 46, saturation: 78, lightness: 58 },
    });
    context.restore();
    for (const [x, y, size] of [
      [120, -120, 13],
      [150, 60, 9],
      [-150, -70, 11],
    ] as const)
      paintWaterPearl(context, { x, y }, size, { hue: 150, saturation: 40, lightness: 46 });
  });
}

/** The dark shade of a frog that comes up under the water. */
export function paintFrogShade(): HTMLCanvasElement {
  return canvasOf(128, 128, 1, (context) => {
    const shade = context.createRadialGradient(0, 0, 8, 0, 0, 62);
    shade.addColorStop(0, "rgba(2,14,20,0.95)");
    shade.addColorStop(0.6, "rgba(2,14,20,0.7)");
    shade.addColorStop(1, "rgba(2,14,20,0)");
    context.fillStyle = shade;
    context.fillRect(-64, -64, 128, 128);
  });
}

/** The thick, sticky tip of the tongue: it points up. */
export function paintTongueTip(): HTMLCanvasElement {
  return canvasOf(FROG_PICTURE.tip, FROG_PICTURE.tip, 2, (context) => {
    context.beginPath();
    context.moveTo(-17, 52);
    context.bezierCurveTo(-22, 30, -50, 22, -48, -10);
    context.bezierCurveTo(-46, -40, -20, -50, 0, -42);
    context.bezierCurveTo(20, -50, 46, -40, 48, -10);
    context.bezierCurveTo(50, 22, 22, 30, 17, 52);
    const body = context.createRadialGradient(-8, -14, 6, 0, 0, 62);
    body.addColorStop(0, "#ff9cb8");
    body.addColorStop(0.5, "#f25c88");
    body.addColorStop(1, "#b62b5c");
    inked(context, body, 6);
    context.strokeStyle = "rgba(146,24,70,0.75)";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(0, -34);
    context.quadraticCurveTo(3, 4, 0, 40);
    context.stroke();
    // The wet shine, and some drops of its glue.
    context.fillStyle = "rgba(255,255,255,0.85)";
    oval(context, -24, -18, 10, 5, -0.7);
    context.fill();
    oval(context, -34, -2, 3.5, 5);
    context.fill();
    context.fillStyle = "rgba(255,226,236,0.8)";
    for (const [x, y, size] of [
      [26, -22, 4],
      [33, -4, 3],
      [15, 12, 3],
      [-14, 18, 3],
    ] as const) {
      oval(context, x, y, size);
      context.fill();
    }
  });
}

/** A midge that sticks to the tongue: it kicks its legs. */
export function paintStuckMidge(): HTMLCanvasElement {
  return canvasOf(FROG_PICTURE.midge, FROG_PICTURE.midge, 2.5, (context) => {
    context.strokeStyle = "#4d5430";
    context.lineWidth = 1.8;
    for (const side of [-1, 1]) {
      for (const [x, y] of [
        [13, -10],
        [16, 0],
        [12, 11],
      ] as const) {
        context.beginPath();
        context.moveTo(side * 3, 0);
        context.quadraticCurveTo(side * 9, y * 0.2 - 4, side * x, y);
        context.stroke();
      }
      context.fillStyle = "rgba(238,246,242,0.75)";
      oval(context, side * 8, 4, 9, 4, side * 0.6);
      context.fill();
      context.stroke();
    }
    oval(context, 0, 8, 3.4, 10);
    inked(context, "#9fbf52", 1.8);
    oval(context, 0, -3, 5.4, 6);
    inked(context, "#c8d46a", 1.8);
    oval(context, 0, -10, 4);
    inked(context, "#4a4f2c", 1.6);
    context.fillStyle = "#ffffff";
    oval(context, -2, -11, 1.5);
    context.fill();
    oval(context, 2, -11, 1.5);
    context.fill();
  });
}

/** A water caltrop on the tongue. */
export function paintStuckNut(): HTMLCanvasElement {
  return canvasOf(FROG_PICTURE.nut, FROG_PICTURE.nut, 2, (context) => {
    for (const side of [-1, 1]) {
      for (const [x, y, wide] of [
        [46, -22, 10],
        [34, 34, 7],
      ] as const) {
        context.beginPath();
        context.moveTo(side * 12, y * 0.1 - wide);
        context.quadraticCurveTo(side * x * 0.7, y * 0.1 - wide * 0.4, side * x, y);
        context.quadraticCurveTo(side * x * 0.55, y * 0.2 + wide, side * 10, y * 0.1 + wide);
        inked(context, "#5d4053", 4.5);
      }
    }
    oval(context, 0, 0, 26, 22);
    inked(context, "#4b3344", 5);
    context.strokeStyle = "#8a6379";
    context.lineWidth = 4;
    for (const x of [-10, 10]) {
      context.beginPath();
      context.moveTo(x, -13);
      context.quadraticCurveTo(x * 1.5, 0, x, 13);
      context.stroke();
    }
    context.fillStyle = "rgba(255,240,250,0.8)";
    oval(context, -11, -10, 6, 3, -0.5);
    context.fill();
  });
}

/** The mark at the goal of the tongue: a wobbly ring with four short strokes to its middle. White: the view colors it. */
export function paintTongueMark(): HTMLCanvasElement {
  return canvasOf(FROG_PICTURE.mark, FROG_PICTURE.mark, 1.5, (context) => {
    const soft = context.createRadialGradient(0, 0, 10, 0, 0, 92);
    soft.addColorStop(0, "rgba(255,255,255,0.34)");
    soft.addColorStop(0.75, "rgba(255,255,255,0.2)");
    soft.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = soft;
    context.fillRect(-100, -100, 200, 200);
    context.strokeStyle = "#ffffff";
    context.lineWidth = 8;
    context.beginPath();
    for (let step = 0; step <= 90; step++) {
      const angle = (step / 90) * FULL;
      const radius = 66 + 2.6 * Math.sin(angle * 5 + 1) + 1.8 * Math.sin(angle * 3);
      context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    context.closePath();
    context.stroke();
    context.lineWidth = 10;
    for (let index = 0; index < 4; index++) {
      const angle = (index / 4) * FULL + Math.PI / 4;
      context.beginPath();
      context.moveTo(Math.cos(angle) * 84, Math.sin(angle) * 84);
      context.lineTo(Math.cos(angle) * 48, Math.sin(angle) * 48);
      context.stroke();
    }
  });
}

/** The line of the tongue on the water: soft edges and arrows along it. It repeats along its length. */
export function paintTongueLane(): HTMLCanvasElement {
  const { width, length } = FROG_PICTURE.lane;
  return canvasOf(width, length, 1, (context) => {
    const band = context.createLinearGradient(-width / 2, 0, width / 2, 0);
    band.addColorStop(0, "rgba(255,255,255,0)");
    band.addColorStop(0.14, "rgba(255,255,255,0.85)");
    band.addColorStop(0.24, "rgba(255,255,255,0.2)");
    band.addColorStop(0.76, "rgba(255,255,255,0.2)");
    band.addColorStop(0.86, "rgba(255,255,255,0.85)");
    band.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = band;
    context.fillRect(-width / 2, -length / 2, width, length);
    context.strokeStyle = "rgba(255,255,255,0.9)";
    context.lineWidth = 9;
    for (const y of [-64, 64]) {
      context.beginPath();
      context.moveTo(-15, y + 12);
      context.lineTo(0, y - 8);
      context.lineTo(15, y + 12);
      context.stroke();
    }
  });
}

/** The gaze of the frog: a cone of light that gets wide and fades. It points up, from the middle of its lower edge. */
export function paintGaze(): HTMLCanvasElement {
  const size = FROG_PICTURE.gaze;
  return canvasOf(size, size, 1, (context) => {
    const rows = 128;
    for (let row = 0; row < rows; row++) {
      // From the eyes at the lower edge (0) to the far end (1).
      const along = 1 - (row + 0.5) / rows;
      const half = (0.12 + 0.36 * along) * size;
      const light = (1 - along) ** 0.8 * Math.min(along * 8, 1);
      const band = context.createLinearGradient(-half, 0, half, 0);
      for (let stop = 0; stop <= 8; stop++) {
        const across = 1 - Math.abs(stop / 4 - 1);
        band.addColorStop(stop / 8, `rgba(255,255,255,${(light * across ** 0.8).toFixed(3)})`);
      }
      context.fillStyle = band;
      context.fillRect(-size / 2, (row / rows - 0.5) * size, size, size / rows);
    }
  });
}

/** A star for the frog that sees stars. */
export function paintDazeStar(): HTMLCanvasElement {
  return canvasOf(FROG_PICTURE.star, FROG_PICTURE.star, 2, (context) => {
    context.beginPath();
    for (let corner = 0; corner < 10; corner++) {
      const radius = corner % 2 === 0 ? 27 : 12;
      const angle = (corner / 10) * FULL - Math.PI / 2;
      context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    context.closePath();
    inked(context, "#ffd83a", 5);
    context.fillStyle = "rgba(255,255,255,0.85)";
    oval(context, -6, -8, 5, 3, -0.6);
    context.fill();
  });
}
