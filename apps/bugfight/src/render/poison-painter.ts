import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FULL } from "./paint-canvas.ts";

/**
 * The painted pictures of the poison of the gardener (`sim/poison.ts`), from above, on one sheet: the brass nozzle with its
 * lance and the gloved hand, the rail, three clouds of mist, the jet of a fresh spray, a drop of poison and a small
 * puff (also the dots of the way of a spray that comes). The look of the figures: soft volume with the light from the
 * top left and the shade at the bottom right, no outlines, dull colors. `poison-view.ts` draws them.
 */

type Context = CanvasRenderingContext2D;

export const POISON_FRAMES = {
  nozzle: 0,
  rail: 1,
  cloud: [2, 3, 4],
  jet: 5,
  drip: 6,
  puff: 7,
} as const;
export const POISON_FRAME_COUNT = 8;
/** Half the side of a picture on the sheet, in field units. */
export const POISON_HALF = 64;
const SIDE = POISON_HALF * 2;

/** The colors of the mist: dull yellow green, with a light and a dark tone. */
export const MIST = { light: "#d4d49a", body: "#a2a65e", dark: "#6b7440" };

function oval(context: Context, x: number, y: number, wide: number, high = wide, turn = 0): void {
  context.beginPath();
  context.ellipse(x, y, wide, high, turn, 0, FULL);
}

/** A soft shadow under a thing: dark, with no hard edge. */
function softShadow(context: Context, x: number, y: number, wide: number, high: number): void {
  context.save();
  context.translate(x, y);
  context.scale(1, high / wide);
  const shade = context.createRadialGradient(0, 0, wide * 0.2, 0, 0, wide);
  shade.addColorStop(0, "rgba(28,34,16,0.42)");
  shade.addColorStop(1, "rgba(28,34,16,0)");
  context.fillStyle = shade;
  oval(context, 0, 0, wide);
  context.fill();
  context.restore();
}

/** A round tube from `top` to `bottom` (canvas y), with its light at the left and its shade at the right. */
function tube(
  context: Context,
  top: number,
  bottom: number,
  half: number,
  colors: readonly [string, string, string],
): void {
  const metal = context.createLinearGradient(-half, 0, half, 0);
  metal.addColorStop(0, colors[1]);
  metal.addColorStop(0.3, colors[0]);
  metal.addColorStop(0.62, colors[1]);
  metal.addColorStop(1, colors[2]);
  context.fillStyle = metal;
  context.beginPath();
  context.roundRect(-half, top, half * 2, bottom - top, half);
  context.fill();
}

/**
 * The sprayer, pointing up: the brass nozzle with its dark mouth, its ring, the lance, and the green glove of the gardener
 * at the lower edge. The view turns it to its rail.
 */
function nozzle(context: Context): void {
  context.save();
  context.translate(9, 9);
  context.globalAlpha = 0.9;
  context.beginPath();
  context.moveTo(-6, -46);
  context.lineTo(6, -46);
  context.lineTo(13, -6);
  context.lineTo(6, 64);
  context.lineTo(-6, 64);
  context.lineTo(-13, -6);
  context.closePath();
  context.fillStyle = "rgba(28,34,16,0.28)";
  context.fill();
  context.restore();
  softShadow(context, 12, 54, 34, 20);
  // The lance: a thin tube of old steel.
  tube(context, -4, 64, 5, ["#e2e6e0", "#9aa39c", "#525a56"]);
  // The cone of the nozzle: brass.
  const brass = context.createLinearGradient(-14, -30, 14, -10);
  brass.addColorStop(0, "#fff0b0");
  brass.addColorStop(0.35, "#d8a948");
  brass.addColorStop(1, "#7a5522");
  context.fillStyle = brass;
  context.beginPath();
  context.moveTo(-5, -46);
  context.quadraticCurveTo(0, -49, 5, -46);
  context.lineTo(12, -8);
  context.quadraticCurveTo(0, -3, -12, -8);
  context.closePath();
  context.fill();
  // The ring with its grip.
  tube(context, -10, 2, 13, ["#f6e2a0", "#bf8d3a", "#6e4a1c"]);
  for (let groove = -10; groove <= 10; groove += 4) {
    context.fillStyle = "rgba(80,50,18,0.28)";
    context.fillRect(groove - 0.6, -9, 1.2, 10);
  }
  // The mouth.
  oval(context, 0, -46, 4.4, 2.4);
  context.fillStyle = "#2c2414";
  context.fill();
  oval(context, -5, -30, 1.6, 9, -0.08);
  context.fillStyle = "rgba(255,250,220,0.75)";
  context.fill();
  glove(context);
}

/** The glove of the gardener around the lance, seen from above: the back of the hand with four fingers and the thumb. */
function glove(context: Context): void {
  const cloth = context.createRadialGradient(-10, 34, 4, 2, 46, 34);
  cloth.addColorStop(0, "#9cba6e");
  cloth.addColorStop(0.55, "#6d8a46");
  cloth.addColorStop(1, "#3f5428");
  context.fillStyle = cloth;
  // The fingers wrap around the lance from the right.
  for (const [y, wide] of [
    [30, 10],
    [39, 10.5],
    [48, 10.5],
    [57, 10],
  ] as const) {
    oval(context, 10, y, wide + 5, 5.4, -0.08);
    context.fill();
  }
  // The back of the hand, and the thumb at the left.
  oval(context, 22, 48, 16, 22, 0.1);
  context.fill();
  oval(context, -9, 40, 6, 11, 0.35);
  context.fill();
  // The light on the knuckles.
  for (const y of [30, 39, 48, 57]) {
    oval(context, 7, y - 1.6, 6, 1.8, -0.08);
    context.fillStyle = "rgba(220,240,180,0.35)";
    context.fill();
  }
}

/** A part of the rail: a round tube that lies across the picture. The view stretches it along the edge. */
function rail(context: Context): void {
  context.save();
  context.rotate(Math.PI / 2);
  tube(context, -64, 64, 8, ["#c3cbbf", "#7f8a7d", "#3c443d"]);
  context.restore();
}

/** A cloud of mist: soft round bumps, lighter at the top left and darker at the bottom right. */
function cloud(context: Context, seed: number): void {
  const random = cosmeticRandom(seed);
  const bumps = Array.from({ length: 9 }, (_, index) => {
    const turn = (index / 9) * FULL + random() * 0.6;
    const far = index === 0 ? 0 : 10 + random() * 12;
    return { x: Math.cos(turn) * far, y: Math.sin(turn) * far, size: 20 + random() * 10 };
  });
  const paint = (dx: number, dy: number, color: (alpha: number) => string, part: number) => {
    for (const { x, y, size } of bumps) {
      const puff = context.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, size * part);
      puff.addColorStop(0, color(0.55));
      puff.addColorStop(0.6, color(0.3));
      puff.addColorStop(1, color(0));
      context.fillStyle = puff;
      oval(context, x + dx, y + dy, size * part);
      context.fill();
    }
  };
  paint(6, 6, (alpha) => `rgba(84,94,48,${String(alpha)})`, 1.05);
  paint(0, 0, (alpha) => `rgba(162,166,94,${String(alpha)})`, 1);
  paint(-7, -8, (alpha) => `rgba(214,214,156,${String(alpha * 0.75)})`, 0.62);
}

/** The jet of a fresh spray, pointing up: thick and fast at its front, thin and faint at its back. */
function jet(context: Context): void {
  for (const [half, color] of [
    [22, "rgba(110,122,64,0.3)"],
    [15, "rgba(170,174,104,0.55)"],
    [8, "rgba(222,222,170,0.6)"],
  ] as const) {
    const fade = context.createLinearGradient(0, -56, 0, 60);
    fade.addColorStop(0, color);
    fade.addColorStop(1, "rgba(170,174,104,0)");
    context.fillStyle = fade;
    context.beginPath();
    context.moveTo(0, 62);
    context.quadraticCurveTo(half, 10, half * 0.9, -36);
    context.quadraticCurveTo(0, -62, -half * 0.9, -36);
    context.quadraticCurveTo(-half, 10, 0, 62);
    context.fill();
  }
}

/** A drop of poison: glossy and dull green. */
function drip(context: Context): void {
  const drop = context.createRadialGradient(-8, -10, 2, 0, 0, 30);
  drop.addColorStop(0, "#e6e8b0");
  drop.addColorStop(0.4, "#9ea85a");
  drop.addColorStop(1, "#4f5a2c");
  context.fillStyle = drop;
  context.beginPath();
  context.moveTo(0, -34);
  context.bezierCurveTo(12, -18, 26, -2, 26, 12);
  context.bezierCurveTo(26, 28, 14, 34, 0, 34);
  context.bezierCurveTo(-14, 34, -26, 28, -26, 12);
  context.bezierCurveTo(-26, -2, -12, -18, 0, -34);
  context.fill();
  oval(context, -9, 2, 4, 8, 0.4);
  context.fillStyle = "rgba(255,255,235,0.85)";
  context.fill();
}

/** A small gray-green puff: a pest coughs and falls. */
function puff(context: Context): void {
  for (const [x, y, size, color] of [
    [8, 6, 30, "rgba(70,78,52,0.35)"],
    [0, 0, 28, "rgba(150,154,120,0.7)"],
    [-14, -8, 16, "rgba(210,210,180,0.6)"],
    [16, -12, 14, "rgba(176,178,140,0.55)"],
  ] as const) {
    const soft = context.createRadialGradient(x, y, 0, x, y, size);
    soft.addColorStop(0, color);
    soft.addColorStop(1, "rgba(150,154,120,0)");
    context.fillStyle = soft;
    oval(context, x, y, size);
    context.fill();
  }
}

/** All pictures side by side. */
export function paintPoison(): HTMLCanvasElement {
  const paints: ((context: Context) => void)[] = [
    nozzle,
    rail,
    ...[3, 8, 13].map((seed) => (context: Context) => {
      cloud(context, seed);
    }),
    jet,
    drip,
    puff,
  ];
  return canvasOf(SIDE * POISON_FRAME_COUNT, SIDE, 2, (context) => {
    paints.forEach((paint, index) => {
      context.save();
      context.translate((index - (POISON_FRAME_COUNT - 1) / 2) * SIDE, 0);
      context.beginPath();
      context.rect(-POISON_HALF, -POISON_HALF, SIDE, SIDE);
      context.clip();
      paint(context);
      context.restore();
    });
  });
}
