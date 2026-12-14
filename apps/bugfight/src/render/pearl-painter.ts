import type { PearlGiftName } from "../content/pearl.ts";
import { PEARL } from "../content/pearl.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FULL } from "./paint-canvas.ts";
import { inked, LINE, lit, oval } from "./pearl-plant-painter.ts";

/**
 * The pearl and its helpers in the level of the water pearl (`pearl-view.ts`), painted one time: the drop of water, the
 * heavy ball, the lotus leaf that brings a new pearl, the leaf that Seven carries, the net of spider silk, the things in
 * the bubbles, and the shade on the water.
 */

type Context = CanvasRenderingContext2D;

/** The sizes of the pictures in field units. */
export const PEARL_PICTURE = {
  pearl: 72,
  leaf: 260,
  fish: { width: 300, height: 120 },
  tray: { width: 290, height: 110 },
  net: { width: 1640, height: 92 },
  gift: 64,
  shade: 120,
  arc: { width: 190, height: 70 },
};

const SHARP = 2;

/** The drop of water: clear, with the light that it collects at its lower side, as a lens, and the sky at its top left. */
export function paintPearl(steel: boolean): HTMLCanvasElement {
  return canvasOf(PEARL_PICTURE.pearl, PEARL_PICTURE.pearl, SHARP * 1.5, (context) => {
    const { radius } = PEARL.ball;
    oval(context, 0, 0, radius);
    if (steel) inked(context, lit(context, radius, "#ffffff", "#aeb9cc", "#4d566e", "#262b3e"), 4);
    else inked(context, "#2f6fb0", 4);
    context.save();
    oval(context, 0, 0, radius);
    context.clip();
    if (steel) {
      context.beginPath();
      context.moveTo(-radius, 9);
      context.quadraticCurveTo(0, 17, radius, 5);
      context.strokeStyle = "rgba(236,244,255,0.75)";
      context.lineWidth = 5;
      context.stroke();
    } else {
      // Dark at the side of the light, bright where the light comes together.
      const water = context.createRadialGradient(9, 11, 2, 3, 4, radius * 1.15);
      water.addColorStop(0, "#f6ffff");
      water.addColorStop(0.28, "#a9ecff");
      water.addColorStop(0.62, "#4aa5e0");
      water.addColorStop(1, "#1d4f96");
      context.fillStyle = water;
      context.fillRect(-radius, -radius, radius * 2, radius * 2);
      context.beginPath();
      context.arc(0, 0, radius - 4, 0.02 * Math.PI, 0.62 * Math.PI);
      context.strokeStyle = "rgba(255,255,255,0.75)";
      context.lineWidth = 3.4;
      context.stroke();
    }
    context.restore();
    oval(context, -9, -11, 8, 5.2, -0.7);
    context.fillStyle = "#ffffff";
    context.fill();
    oval(context, -15, -1, 2.4, 3.4, 0.2);
    context.fill();
  });
}

/** A round lotus leaf with a wavy edge, veins and some tiny pearls. It brings a new pearl. */
export function paintLeaf(): HTMLCanvasElement {
  return canvasOf(PEARL_PICTURE.leaf, PEARL_PICTURE.leaf, 1.4, (context) => {
    const points = Array.from({ length: 80 }, (_, corner) => {
      const angle = (corner / 80) * FULL;
      const far = 112 * (1 + 0.04 * Math.sin(angle * 5 + 1) + 0.02 * Math.sin(angle * 9));
      return { x: Math.cos(angle) * far, y: Math.sin(angle) * far };
    });
    context.beginPath();
    for (const { x, y } of points) context.lineTo(x, y);
    context.closePath();
    inked(context, lit(context, 112, "#8fd6a4", "#4d9f80", "#27636a"), 5);
    context.save();
    context.clip();
    for (let vein = 0; vein < 17; vein++) {
      const angle = (vein / 17) * FULL;
      context.beginPath();
      context.moveTo(Math.cos(angle) * 9, Math.sin(angle) * 9);
      context.lineTo(Math.cos(angle) * 72, Math.sin(angle) * 72);
      for (const side of [-0.1, 0.1]) {
        context.moveTo(Math.cos(angle) * 72, Math.sin(angle) * 72);
        context.lineTo(Math.cos(angle + side) * 112, Math.sin(angle + side) * 112);
      }
      context.strokeStyle = "rgba(206,250,206,0.5)";
      context.lineWidth = 2.6;
      context.stroke();
    }
    // The leaf is a shallow bowl: its wall at the light is in shade.
    const bowl = context.createRadialGradient(14, 16, 30, 0, 0, 118);
    bowl.addColorStop(0, "rgba(12,40,56,0)");
    bowl.addColorStop(1, "rgba(12,40,56,0.42)");
    context.fillStyle = bowl;
    context.fillRect(-130, -130, 260, 260);
    context.restore();
    const random = cosmeticRandom(5);
    for (let drop = 0; drop < 7; drop++) {
      const angle = random() * FULL;
      const far = 50 + random() * 46;
      const size = 3 + random() * 4;
      const x = Math.cos(angle) * far;
      const y = Math.sin(angle) * far;
      oval(context, x, y, size);
      inked(context, "#a9e4ff", 1.6);
      oval(context, x - size * 0.3, y - size * 0.35, size * 0.35);
      context.fillStyle = "#ffffff";
      context.fill();
    }
    context.beginPath();
    context.arc(0, 0, 103, 1.08 * Math.PI, 1.5 * Math.PI);
    context.strokeStyle = "rgba(226,255,224,0.8)";
    context.lineWidth = 5;
    context.stroke();
  });
}

/** The fish that tips the leaf: only its dark shape under the water. It swims to the right. */
export function paintFish(): HTMLCanvasElement {
  const { width, height } = PEARL_PICTURE.fish;
  return canvasOf(width, height, 0.6, (context) => {
    context.fillStyle = "rgba(6,9,26,0.62)";
    context.beginPath();
    context.moveTo(138, 0);
    context.bezierCurveTo(96, -46, 10, -42, -78, -8);
    context.bezierCurveTo(-100, -22, -124, -44, -142, -46);
    context.bezierCurveTo(-128, -18, -128, 18, -142, 46);
    context.bezierCurveTo(-124, 44, -100, 22, -78, 8);
    context.bezierCurveTo(10, 42, 96, 46, 138, 0);
    context.fill();
    for (const side of [-1, 1]) {
      context.beginPath();
      context.moveTo(58, side * 28);
      context.quadraticCurveTo(34, side * 62, 8, side * 56);
      context.quadraticCurveTo(20, side * 40, 28, side * 28);
      context.fill();
    }
  });
}

/** The wide leaf that Seven carries: a shallow boat with an edge that shines. The pearl lands on its top edge. */
export function paintTray(): HTMLCanvasElement {
  const { width, height } = PEARL_PICTURE.tray;
  return canvasOf(width, height, SHARP, (context) => {
    context.beginPath();
    context.moveTo(-126, -22);
    context.bezierCurveTo(-60, -34, 60, -34, 126, -22);
    context.bezierCurveTo(118, 12, 62, 34, 0, 34);
    context.bezierCurveTo(-62, 34, -118, 12, -126, -22);
    context.closePath();
    const green = context.createLinearGradient(0, -30, 0, 36);
    green.addColorStop(0, "#a8e6a2");
    green.addColorStop(0.5, "#56a97a");
    green.addColorStop(1, "#2a6a68");
    inked(context, green, 4.6);
    context.save();
    context.clip();
    for (let vein = -5; vein <= 5; vein++) {
      context.beginPath();
      context.moveTo(vein * 5, 40);
      context.quadraticCurveTo(vein * 15, 10, vein * 25, -32);
      context.strokeStyle = "rgba(220,255,214,0.45)";
      context.lineWidth = 3;
      context.stroke();
    }
    context.restore();
    context.beginPath();
    context.moveTo(-116, -21);
    context.bezierCurveTo(-56, -30, 56, -30, 116, -21);
    context.strokeStyle = "#e9ffe0";
    context.lineWidth = 5;
    context.stroke();
  });
}

/** A net of spider silk: two strong threads that sag, and a web of thin ones between them, with drops of dew. */
export function paintNet(): HTMLCanvasElement {
  const { width, height } = PEARL_PICTURE.net;
  return canvasOf(width, height, 1, (context) => {
    const part = 102;
    const top = (x: number) => -26 + 9 * Math.sin((x / part) * Math.PI) ** 2;
    const low = (x: number) => 22 + 12 * Math.sin((x / part) * Math.PI) ** 2;
    const thread = (place: (x: number) => number, color: string, thick: number) => {
      context.beginPath();
      for (let x = -width / 2; x <= width / 2; x += 6) context.lineTo(x, place(x));
      context.strokeStyle = color;
      context.lineWidth = thick;
      context.stroke();
    };
    const middle = (x: number) => (top(x) + low(x)) / 2 + 5 * Math.sin((x / part) * FULL);
    const posts = Array.from({ length: 33 }, (_, index) => (index - 16) * (part / 2));
    for (const [color, more] of [
      ["rgba(20,24,52,0.65)", 4],
      ["#eaf6ff", 0],
    ] as const) {
      for (const x of posts) {
        context.beginPath();
        context.moveTo(x, top(x));
        context.lineTo(x + 12, middle(x + 12));
        context.lineTo(x - 4, low(x - 4));
        context.strokeStyle = color;
        context.lineWidth = 2 + more;
        context.stroke();
      }
      thread(middle, color, 2 + more);
      thread(top, color, 4.4 + more);
      thread(low, color, 3 + more);
    }
    for (const x of posts) {
      oval(context, x, top(x), 5.5);
      inked(context, "#bfeaff", 2);
    }
  });
}

/** Three small pearls, the heavy ball, a leaf, or a piece of net: what a bubble holds. */
export function paintGift(gift: PearlGiftName): HTMLCanvasElement {
  return canvasOf(PEARL_PICTURE.gift, PEARL_PICTURE.gift, SHARP * 1.5, (context) => {
    const ball = (x: number, y: number, size: number, ...colors: string[]) => {
      context.save();
      context.translate(x, y);
      oval(context, 0, 0, size);
      inked(context, lit(context, size, ...colors), 3);
      oval(context, -size * 0.35, -size * 0.4, size * 0.3, size * 0.2, -0.7);
      context.fillStyle = "#ffffff";
      context.fill();
      context.restore();
    };
    switch (gift) {
      case "split":
        ball(0, -11, 10.5, "#f0ffff", "#6fc3f0", "#2458a0");
        ball(-12, 9, 10.5, "#f0ffff", "#6fc3f0", "#2458a0");
        ball(12, 9, 10.5, "#f0ffff", "#6fc3f0", "#2458a0");
        return;
      case "steel":
        ball(0, 0, 19, "#ffffff", "#a8b2c6", "#3a4158");
        return;
      case "tray":
        paintSmallTray(context);
        return;
      case "net":
        paintSmallNet(context);
    }
  });
}

function paintSmallTray(context: Context): void {
  context.beginPath();
  context.moveTo(-24, -5);
  context.quadraticCurveTo(0, -12, 24, -5);
  context.quadraticCurveTo(20, 13, 0, 14);
  context.quadraticCurveTo(-20, 13, -24, -5);
  context.closePath();
  inked(context, "#6cc38a", 3);
  context.beginPath();
  context.moveTo(-20, -4.5);
  context.quadraticCurveTo(0, -10, 20, -4.5);
  context.strokeStyle = "#eaffe4";
  context.lineWidth = 3;
  context.stroke();
  context.beginPath();
  context.moveTo(-24, -20);
  context.lineTo(-30, -20);
  context.moveTo(24, -20);
  context.lineTo(30, -20);
  context.stroke();
}

function paintSmallNet(context: Context): void {
  for (const [color, width] of [
    [LINE, 6.5],
    ["#f2faff", 2.6],
  ] as const) {
    context.beginPath();
    for (let ray = 0; ray < 6; ray++) {
      const angle = (ray / 6) * FULL + 0.26;
      context.moveTo(0, 0);
      context.lineTo(Math.cos(angle) * 23, Math.sin(angle) * 23);
    }
    for (const far of [10, 19]) {
      for (let ray = 0; ray <= 6; ray++) {
        const angle = (ray / 6) * FULL + 0.26;
        const x = Math.cos(angle) * far;
        const y = Math.sin(angle) * far;
        if (ray === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
    }
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke();
  }
}

/** The soft dark shade of the pearl on the water, at the place where it lands. */
export function paintShade(): HTMLCanvasElement {
  const size = PEARL_PICTURE.shade;
  return canvasOf(size, size, 0.6, (context) => {
    const dark = context.createRadialGradient(0, 0, size * 0.08, 0, 0, size * 0.5);
    dark.addColorStop(0, "rgba(4,8,30,0.85)");
    dark.addColorStop(0.5, "rgba(4,8,30,0.6)");
    dark.addColorStop(1, "rgba(4,8,30,0)");
    context.fillStyle = dark;
    context.fillRect(-size / 2, -size / 2, size, size);
  });
}

/** The arc of light over Seven where his back throws the pearl: thick in its middle, thin at its ends. */
export function paintArc(): HTMLCanvasElement {
  const { width, height } = PEARL_PICTURE.arc;
  return canvasOf(width, height, SHARP, (context) => {
    context.beginPath();
    context.moveTo(-78, 24);
    context.bezierCurveTo(-52, -32, 52, -32, 78, 24);
    context.bezierCurveTo(48, -16, -48, -16, -78, 24);
    context.closePath();
    context.fillStyle = "#e6fbff";
    context.fill();
  });
}

/** A soft stroke of light on the water: the current. Its ends are thin. */
export function paintStreak(): HTMLCanvasElement {
  return canvasOf(200, 16, 1, (context) => {
    const soft = context.createLinearGradient(-100, 0, 100, 0);
    soft.addColorStop(0, "rgba(214,238,255,0)");
    soft.addColorStop(0.6, "rgba(214,238,255,0.9)");
    soft.addColorStop(1, "rgba(214,238,255,0)");
    context.fillStyle = soft;
    oval(context, 0, 0, 100, 5);
    context.fill();
  });
}
