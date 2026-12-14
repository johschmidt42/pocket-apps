import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FULL } from "./paint-canvas.ts";

/**
 * The pictures of the thunderstorm (`storm-view.ts`) on one sheet, painted one time. Each one has the same square tile:
 * two tufts of fluff, a seed with its hairs, a streak of rain, a cleg in the light of a lightning (dark, with its bones),
 * the star of the lightning on the head of a cattail, and a soft light.
 */

type Context = CanvasRenderingContext2D;

const TILE = 128;
export const STORM_FRAMES = {
  tufts: [0, 1],
  seed: 2,
  streak: 3,
  zapped: 4,
  star: 5,
  light: 6,
  count: 7,
};

function oval(context: Context, x: number, y: number, wide: number, high = wide, turn = 0): void {
  context.beginPath();
  context.ellipse(x, y, wide, high, turn, 0, FULL);
}

/** A soft tuft of the fluff of a cattail: many fine hairs around a pale heart. */
function tuft(context: Context, seed: number): void {
  const random = cosmeticRandom(seed);
  const soft = context.createRadialGradient(0, 0, 4, 0, 0, 50);
  soft.addColorStop(0, "rgba(255,246,224,0.95)");
  soft.addColorStop(0.55, "rgba(247,232,200,0.6)");
  soft.addColorStop(1, "rgba(247,232,200,0)");
  context.fillStyle = soft;
  context.fillRect(-60, -60, 120, 120);
  context.lineWidth = 1.6;
  for (let hair = 0; hair < 34; hair++) {
    const angle = random() * FULL;
    const long = 26 + random() * 30;
    context.strokeStyle = hair % 3 === 0 ? "rgba(176,126,78,0.7)" : "rgba(255,250,236,0.85)";
    context.beginPath();
    context.moveTo(Math.cos(angle) * 8, Math.sin(angle) * 8);
    context.quadraticCurveTo(
      Math.cos(angle + 0.3) * long * 0.6,
      Math.sin(angle + 0.3) * long * 0.6,
      Math.cos(angle) * long,
      Math.sin(angle) * long,
    );
    context.stroke();
  }
}

/** A cleg that the lightning takes: its dark shape and its pale "bones", as in an old cartoon. */
function zapped(context: Context): void {
  context.save();
  context.strokeStyle = "#f4f0ff";
  context.fillStyle = "#1b1330";
  context.lineWidth = 5;
  const shapes: [number, number, number, number, number][] = [
    [-30, 4, 13, 30, 1.05],
    [30, 4, 13, 30, -1.05],
    [0, 18, 13, 26, 0],
    [0, -10, 15, 15, 0],
    [0, -31, 17, 11, 0],
  ];
  for (const shape of shapes) {
    oval(context, ...shape);
    context.stroke();
  }
  for (const shape of shapes) {
    oval(context, ...shape);
    context.fill();
  }
  context.strokeStyle = "#d9f4ff";
  context.lineWidth = 3.4;
  const bones: [number, number][][] = [
    [
      [0, -22],
      [0, 38],
    ],
    ...[-12, -3, 8, 18, 28].map((y): [number, number][] => [
      [-8 + Math.abs(y) * 0.06, y + 2],
      [0, y - 2],
      [8 - Math.abs(y) * 0.06, y + 2],
    ]),
    [
      [-12, -6],
      [-30, 2],
      [-50, 12],
    ],
    [
      [12, -6],
      [30, 2],
      [50, 12],
    ],
  ];
  for (const bone of bones) {
    context.beginPath();
    for (const [x, y] of bone) context.lineTo(x, y);
    context.stroke();
  }
  // The skull has two large round eyes.
  context.fillStyle = "#d9f4ff";
  oval(context, 0, -31, 13, 8.5);
  context.fill();
  context.fillStyle = "#1b1330";
  for (const side of [-1, 1]) {
    oval(context, side * 6, -32, 4, 4.6);
    context.fill();
  }
  context.restore();
}

/** The light on the head of a cattail: short zigzags around it. White: the view gives its color. */
function star(context: Context): void {
  const random = cosmeticRandom(9);
  context.strokeStyle = "#ffffff";
  context.lineCap = "round";
  for (let ray = 0; ray < 9; ray++) {
    const angle = (ray / 9) * FULL + random() * 0.3;
    const long = 34 + random() * 24;
    context.lineWidth = 4.5;
    context.beginPath();
    for (let step = 0; step <= 4; step++) {
      const part = 16 + ((long - 16) * step) / 4;
      const bend = angle + (step % 2 === 0 ? -0.14 : 0.14);
      context.lineTo(Math.cos(bend) * part, Math.sin(bend) * part);
    }
    context.stroke();
  }
}

/** All pictures side by side. */
export function paintStormSheet(): HTMLCanvasElement {
  return canvasOf(TILE * STORM_FRAMES.count, TILE, 1, (context) => {
    const at = (frame: number, paint: () => void) => {
      context.save();
      context.translate((frame - (STORM_FRAMES.count - 1) / 2) * TILE, 0);
      paint();
      context.restore();
    };
    STORM_FRAMES.tufts.forEach((frame, index) => {
      at(frame, () => {
        tuft(context, 20 + index);
      });
    });
    at(STORM_FRAMES.seed, () => {
      context.strokeStyle = "rgba(255,250,236,0.9)";
      context.lineWidth = 3;
      for (let hair = -4; hair <= 4; hair++) {
        context.beginPath();
        context.moveTo(0, 12);
        context.quadraticCurveTo(hair * 5, -8, hair * 11, -34 + Math.abs(hair) * 4);
        context.stroke();
      }
      oval(context, 0, 24, 5, 15);
      context.fillStyle = "#8a5a34";
      context.fill();
    });
    at(STORM_FRAMES.streak, () => {
      const line = context.createLinearGradient(0, -62, 0, 62);
      line.addColorStop(0, "rgba(206,226,246,0)");
      line.addColorStop(0.75, "rgba(206,226,246,0.9)");
      line.addColorStop(1, "rgba(240,250,255,1)");
      context.fillStyle = line;
      context.beginPath();
      context.moveTo(0, -62);
      context.quadraticCurveTo(26, 34, 0, 62);
      context.quadraticCurveTo(-26, 34, 0, -62);
      context.fill();
    });
    at(STORM_FRAMES.zapped, () => {
      zapped(context);
    });
    at(STORM_FRAMES.star, () => {
      star(context);
    });
    at(STORM_FRAMES.light, () => {
      const light = context.createRadialGradient(0, 0, 0, 0, 0, 62);
      for (let stop = 0; stop <= 10; stop++)
        light.addColorStop(
          stop / 10,
          `rgba(255,255,255,${(0.9 * (1 - stop / 10) ** 3).toFixed(3)})`,
        );
      context.fillStyle = light;
      context.fillRect(-64, -64, 128, 128);
    });
  });
}
