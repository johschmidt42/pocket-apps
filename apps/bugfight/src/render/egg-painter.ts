import { cosmeticRandom } from "./cosmetic-random.ts";
import { context2d } from "./paint-canvas.ts";

/**
 * The pictures of the level of the egg thieves (`eggs-view.ts`), seen from above and painted one time on canvases: a
 * broad leaf that holds a clutch, a golden egg of a ladybug, and an egg that is open.
 */

function canvasOf(
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(context2d(canvas));
  return canvas;
}

/** The greens of the three leaves: in the light, in the middle, in the shade. */
const GREENS = [
  ["#9fd25c", "#5f9e36", "#2b5520"],
  ["#b4d85e", "#74a638", "#365a1e"],
  ["#8ccb66", "#4f9444", "#235027"],
] as const;

/** A broad leaf with a tip at the right, a stem at the left and a dark edge. `index`: each leaf looks different. */
export function paintClutchLeaf(index: number): HTMLCanvasElement {
  const [lit, middle, shade] = GREENS[index % GREENS.length] ?? GREENS[0];
  const random = cosmeticRandom(31 + index);
  return canvasOf(540, 300, (context) => {
    context.translate(270, 150);
    context.scale(index % 2 === 0 ? 1 : -1, 1);
    const outline = () => {
      context.beginPath();
      context.moveTo(-210, 6);
      context.bezierCurveTo(-170, -120, 40, -138, 236, -14);
      context.bezierCurveTo(90, 128, -140, 130, -210, 6);
      context.closePath();
    };
    // Its soft shade on the ground.
    context.save();
    context.translate(10, 14);
    context.filter = "blur(9px)";
    context.fillStyle = "rgba(0,0,0,0.5)";
    outline();
    context.fill();
    context.restore();
    // The stem.
    context.strokeStyle = shade;
    context.lineWidth = 13;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-206, 6);
    context.quadraticCurveTo(-240, 14, -256, 40);
    context.stroke();
    const light = context.createRadialGradient(-30, -60, 20, 20, 10, 270);
    light.addColorStop(0, lit);
    light.addColorStop(0.5, middle);
    light.addColorStop(1, shade);
    context.fillStyle = light;
    outline();
    context.fill();
    context.save();
    context.clip();
    // Between the veins, the leaf bulges: a light and a dark stroke beside each side vein.
    context.lineCap = "round";
    for (let step = 0; step < 8; step++) {
      const x = -170 + step * 48;
      for (const side of [-1, 1]) {
        const vein = (shift: number) => {
          context.beginPath();
          context.moveTo(x + shift, 4 - step * 2);
          context.quadraticCurveTo(x + 34 + shift, side * 46, x + 84 + shift, side * 112);
          context.stroke();
        };
        context.strokeStyle = "rgba(20,44,12,0.28)";
        context.lineWidth = 11;
        vein(7);
        context.strokeStyle = "rgba(232,250,190,0.55)";
        context.lineWidth = 3;
        vein(0);
      }
    }
    context.strokeStyle = "rgba(238,252,200,0.8)";
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(-214, 6);
    context.quadraticCurveTo(20, 0, 236, -14);
    context.stroke();
    // Small spots and drops of dew.
    for (let spot = 0; spot < 26; spot++) {
      context.fillStyle = spot % 3 === 0 ? "rgba(240,255,215,0.35)" : "rgba(24,50,14,0.22)";
      context.beginPath();
      context.arc(random() * 420 - 200, random() * 220 - 110, 2 + random() * 4, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
    context.strokeStyle = "rgba(16,32,10,0.9)";
    context.lineWidth = 5;
    outline();
    context.stroke();
  });
}

/** The outline of an egg that stands on its end, a little from the side: a long oval. */
function traceEgg(context: CanvasRenderingContext2D): void {
  context.beginPath();
  context.ellipse(0, 0, 37, 50, 0, 0, Math.PI * 2);
}

/** A golden egg with a shine at the top left and a dark edge. */
export function paintEgg(): HTMLCanvasElement {
  return canvasOf(102, 132, (context) => {
    context.translate(51, 66);
    const gold = context.createRadialGradient(-14, -20, 4, 2, 4, 56);
    gold.addColorStop(0, "#fff6b0");
    gold.addColorStop(0.35, "#ffd23a");
    gold.addColorStop(0.75, "#f0a01c");
    gold.addColorStop(1, "#b8640e");
    context.fillStyle = gold;
    traceEgg(context);
    context.fill();
    context.strokeStyle = "#4a2408";
    context.lineWidth = 6;
    context.stroke();
    context.fillStyle = "rgba(255,255,255,0.9)";
    context.beginPath();
    context.ellipse(-14, -22, 7, 12, 0.5, 0, Math.PI * 2);
    context.fill();
  });
}

/** An open egg: only the pale shell is left, with a torn edge and a dark inside. */
export function paintOpenEgg(): HTMLCanvasElement {
  return canvasOf(102, 132, (context) => {
    context.translate(51, 66);
    context.fillStyle = "#f3e2a8";
    traceEgg(context);
    context.fill();
    context.strokeStyle = "#4a2408";
    context.lineWidth = 6;
    context.stroke();
    context.fillStyle = "#6e4a1a";
    context.beginPath();
    for (let step = 0; step < 12; step++) {
      const angle = (step / 12) * Math.PI * 2;
      const reach = step % 2 === 0 ? 1 : 0.74;
      const x = Math.cos(angle) * 25 * reach;
      const y = -12 + Math.sin(angle) * 28 * reach;
      if (step === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.fill();
  });
}
