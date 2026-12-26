import { oval } from "./pen.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FULL } from "./paint-canvas.ts";

/**
 * The painted pictures of the pest control (`sim/poison.ts`), from above, on one sheet: three clouds of gas, a bubble that
 * rises out of a sick pest, a small puff, the can of gas, and the digits of the chain. The look of the figures: soft volume with
 * the light from the top left and the shade at the bottom right. `poison-view.ts` draws them.
 */

type Context = CanvasRenderingContext2D;

export const POISON_FRAMES = {
  cloud: [0, 1, 2],
  bubble: 3,
  puff: 4,
  can: 5,
  /** The sign "×" of the chain. The digits 0 to 9 come after it. */
  times: 6,
  digits: 7,
} as const;
export const POISON_FRAME_COUNT = 17;
/** Half the side of a picture on the sheet, in field units. */
export const POISON_HALF = 64;
const SIDE = POISON_HALF * 2;

/** A cloud of gas: soft round bumps, lighter at the top left and darker at the bottom right. */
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
  paint(6, 6, (alpha) => `rgba(74,102,38,${String(alpha)})`, 1.05);
  paint(0, 0, (alpha) => `rgba(154,184,72,${String(alpha)})`, 1);
  paint(-7, -8, (alpha) => `rgba(222,236,150,${String(alpha * 0.75)})`, 0.62);
}

/** A bubble of gas: thin and clear, with its glint at the top left. */
function bubble(context: Context): void {
  const skin = context.createRadialGradient(-6, -8, 6, 0, 0, 38);
  skin.addColorStop(0, "rgba(226,240,150,0.25)");
  skin.addColorStop(0.7, "rgba(168,200,76,0.55)");
  skin.addColorStop(1, "rgba(92,126,40,0.95)");
  context.fillStyle = skin;
  oval(context, 0, 0, 38);
  context.fill();
  oval(context, -14, -15, 9, 5, -0.7);
  context.fillStyle = "rgba(255,255,235,0.9)";
  context.fill();
}

/** A small gray-green puff: the last cough of a pest. */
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

/**
 * The can of gas, from above, on its side: green tin with cream bands, a label with a crossed bug, and a brass valve at its
 * top.
 */
function can(context: Context): void {
  const shade = context.createRadialGradient(9, 10, 8, 9, 10, 56);
  shade.addColorStop(0, "rgba(20,26,12,0.5)");
  shade.addColorStop(1, "rgba(20,26,12,0)");
  context.fillStyle = shade;
  oval(context, 9, 10, 40, 56);
  context.fill();
  const tin = (light: string, body: string, dark: string) => {
    const metal = context.createLinearGradient(-28, 0, 28, 0);
    metal.addColorStop(0, body);
    metal.addColorStop(0.28, light);
    metal.addColorStop(0.55, body);
    metal.addColorStop(1, dark);
    return metal;
  };
  // The valve: a brass pipe with its button.
  context.fillStyle = tin("#fff0b0", "#cf9c3f", "#6e4a1c");
  context.beginPath();
  context.roundRect(-8, -56, 16, 18, 4);
  context.fill();
  context.fillStyle = tin("#f2795c", "#c4392f", "#74190f");
  context.beginPath();
  context.roundRect(-11, -61, 22, 9, 4);
  context.fill();
  // The body with round shoulders.
  context.fillStyle = tin("#a9cf6a", "#5f8f35", "#2f4d1b");
  context.beginPath();
  context.roundRect(-28, -42, 56, 96, 16);
  context.fill();
  context.fillStyle = tin("#fff8e0", "#e2d6b0", "#9a8a62");
  context.fillRect(-28, -27, 56, 6);
  context.fillRect(-28, 36, 56, 6);
  // The label: a bug in a crossed ring.
  oval(context, 0, 7, 20);
  context.fillStyle = "#f3ead0";
  context.fill();
  context.fillStyle = "#33271f";
  oval(context, 0, 10, 6.5, 9);
  context.fill();
  oval(context, 0, -2, 4.6, 4);
  context.fill();
  context.strokeStyle = "#33271f";
  context.lineWidth = 2;
  context.lineCap = "round";
  for (const side of [-1, 1])
    for (const y of [4, 10, 16]) {
      context.beginPath();
      context.moveTo(side * 5, y);
      context.lineTo(side * 12, y + (y - 10) * 0.5);
      context.stroke();
    }
  context.strokeStyle = "#c4392f";
  context.lineWidth = 4.5;
  oval(context, 0, 7, 18);
  context.stroke();
  context.beginPath();
  context.moveTo(-12.5, -5.5);
  context.lineTo(12.5, 19.5);
  context.stroke();
  // The long glint on the tin.
  context.fillStyle = "rgba(255,255,240,0.55)";
  context.beginPath();
  context.roundRect(-20, -34, 5, 78, 2.5);
  context.fill();
}

/** A sign of the counter of the chain: fat and round, cream on dark green. */
function sign(context: Context, text: string): void {
  context.font = "900 104px 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineJoin = "round";
  context.strokeStyle = "#26380f";
  context.lineWidth = 18;
  context.strokeText(text, 0, 6);
  const fill = context.createLinearGradient(0, -40, 0, 44);
  fill.addColorStop(0, "#fbffd8");
  fill.addColorStop(1, "#b8dc58");
  context.fillStyle = fill;
  context.fillText(text, 0, 6);
}

/** All pictures side by side. */
export function paintPoison(): HTMLCanvasElement {
  const paints: ((context: Context) => void)[] = [
    ...[3, 8, 13].map((seed) => (context: Context) => {
      cloud(context, seed);
    }),
    bubble,
    puff,
    can,
    ...["×", 0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((text) => (context: Context) => {
      sign(context, String(text));
    }),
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
