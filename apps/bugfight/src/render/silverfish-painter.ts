import { SILVERFISH_COLORS } from "../models/silverfish.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { withLight } from "./with-light.ts";

/**
 * The painted pictures of the silverfish: the skin of its body (the silver one and the dull one side by side), and the small
 * things that glitter in the joints. `silverfish-view.ts` draws them.
 */

/** The skin is this wide and long, in field units. Its head is at the top. */
export const SKIN = { wide: 34, long: 66 };
/** The eyes on the skin, as parts of its width and length: in the dark, they keep their light. */
export const EYES = { x: 0.2, y: 0.135, radius: 0.1 };

export const GLINT_FRAMES = { star: 0, scale: 1, pinkScale: 2, light: 3 };
export const GLINT_FRAME_COUNT = 4;
const SIDE = 64;

const C = SILVERFISH_COLORS;

/** Half the width of the body at `part` of its length: a drop, broad behind the head and narrow at the tail. */
export function halfAt(part: number): number {
  const front = Math.sin(Math.min(part / 0.3, 1) * (Math.PI / 2)) ** 0.55;
  const back = part < 0.3 ? 1 : 1 - ((part - 0.3) / 0.7) ** 1.45 * 0.84;
  return 12.6 * front * back;
}

type Skin = { base: string; light: string; shade: string; deep: string; shine: boolean };
const SILVER: Skin = {
  base: C.silver,
  light: C.light,
  shade: C.shade,
  deep: C.deep,
  shine: true,
};
const DULL: Skin = {
  base: C.dull,
  light: withLight(C.dull, 1.16),
  shade: C.dullShade,
  deep: withLight(C.dullShade, 0.66),
  shine: false,
};

function paintSkin(context: CanvasRenderingContext2D, skin: Skin): void {
  const top = -SKIN.long / 2 + 3;
  const long = SKIN.long - 6;
  const outline = () => {
    context.beginPath();
    for (let index = 0; index <= 60; index++) {
      const part = index / 60;
      context.lineTo(halfAt(part), top + part * long);
    }
    for (let index = 60; index >= 0; index--) {
      const part = index / 60;
      context.lineTo(-halfAt(part), top + part * long);
    }
    context.closePath();
  };
  outline();
  context.strokeStyle = C.outline;
  context.lineWidth = 5;
  context.stroke();
  context.save();
  outline();
  context.clip();
  context.fillStyle = skin.base;
  context.fillRect(-20, -40, 40, 80);
  // The shade at the side away from the light.
  context.beginPath();
  context.moveTo(13, top);
  context.bezierCurveTo(5, top + 18, 6, top + 40, 0, top + long);
  context.lineTo(20, top + long);
  context.lineTo(20, top);
  context.closePath();
  context.fillStyle = skin.shade;
  context.fill();
  // The segments with their scales: rows of small shingles, each row over the next one.
  const rows = 9;
  for (let row = rows; row >= 1; row--) {
    const part = 0.2 + (row / rows) * 0.74;
    const y = top + part * long;
    const half = halfAt(part) + 1;
    const scales = 5;
    for (let index = 0; index < scales; index++) {
      const x = -half + ((index + 0.5) / scales) * half * 2;
      context.beginPath();
      context.ellipse(x, y - 3.4, half / scales + 0.5, 4.2, 0, 0, Math.PI);
      context.strokeStyle = skin.deep;
      context.lineWidth = 1.25;
      context.stroke();
      if ((index + row) % 3 === 0) {
        context.beginPath();
        context.ellipse(x - 0.4, y - 3.2, half / scales - 0.7, 2.2, 0, 0, Math.PI);
        context.fillStyle = skin.light;
        context.fill();
      }
    }
    context.beginPath();
    context.moveTo(-half, y - 5.4);
    context.quadraticCurveTo(0, y - 2.4, half, y - 5.4);
    context.strokeStyle = skin.deep;
    context.lineWidth = 1;
    context.stroke();
  }
  // The head: a smooth shield.
  context.beginPath();
  context.ellipse(0, top + 7, 12, 7.8, 0, 0, 2 * Math.PI);
  context.fillStyle = skin.base;
  context.fill();
  context.strokeStyle = skin.deep;
  context.lineWidth = 1.4;
  context.stroke();
  // The long glint of liquid silver on the side of the light.
  if (skin.shine) {
    context.beginPath();
    context.moveTo(-4, top + 9);
    context.bezierCurveTo(-9, top + 18, -7, top + 30, -3, top + 41);
    context.bezierCurveTo(-5, top + 30, -5.4, top + 18, -1.6, top + 10);
    context.closePath();
    context.fillStyle = "#ffffff";
    context.fill();
  }
  context.beginPath();
  context.ellipse(-3, top + 3.6, 3.6, 1.6, -0.3, 0, 2 * Math.PI);
  context.fillStyle = skin.light;
  context.fill();
  context.restore();
  for (const side of [-1, 1]) {
    const x = side * EYES.x * SKIN.wide;
    const y = -SKIN.long / 2 + EYES.y * SKIN.long;
    context.beginPath();
    context.ellipse(x, y, 3.1, 3.3, 0, 0, 2 * Math.PI);
    context.strokeStyle = C.outline;
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = C.eye;
    context.fill();
    context.beginPath();
    context.ellipse(x + side * 0.2, y - 0.9, 1.5, 1.8, 0, 0, 2 * Math.PI);
    context.fillStyle = C.pupil;
    context.fill();
  }
}

/** The two skins side by side: the silver one at the left. */
export function paintSilverfishSkins() {
  return textureOf(
    canvasOf(SKIN.wide * 2, SKIN.long, 4, (context) => {
      [SILVER, DULL].forEach((skin, index) => {
        context.save();
        context.translate(SKIN.wide * (index - 0.5), 0);
        paintSkin(context, skin);
        context.restore();
      });
    }),
  );
}

/** A glint: a soft star with four tips. White: the batch gives it its color. */
function paintStar(context: CanvasRenderingContext2D): void {
  const core = context.createRadialGradient(0, 0, 0, 0, 0, 15);
  core.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  core.addColorStop(0.35, "rgba(228, 240, 255, 0.45)");
  core.addColorStop(1, "rgba(200, 224, 255, 0)");
  context.fillStyle = core;
  context.fillRect(-16, -16, 32, 32);
  context.beginPath();
  for (let index = 0; index < 4; index++) {
    const angle = (index * Math.PI) / 2;
    const far = index % 2 === 0 ? 30 : 21;
    const tip = [Math.cos(angle) * far, Math.sin(angle) * far] as const;
    const side = angle + Math.PI / 4;
    if (index === 0) context.moveTo(...tip);
    else context.lineTo(...tip);
    context.quadraticCurveTo(
      Math.cos(side) * 3,
      Math.sin(side) * 3,
      Math.cos(angle + Math.PI / 2) * (index % 2 === 0 ? 21 : 30),
      Math.sin(angle + Math.PI / 2) * (index % 2 === 0 ? 21 : 30),
    );
  }
  context.closePath();
  context.fillStyle = "#ffffff";
  context.fill();
}

/** One scale of its skin: a round shingle with a dark edge. */
function paintScale(context: CanvasRenderingContext2D, color: string, light: string): void {
  context.beginPath();
  context.moveTo(-18, -16);
  context.quadraticCurveTo(0, -25, 18, -16);
  context.bezierCurveTo(25, 8, 12, 24, 0, 25);
  context.bezierCurveTo(-12, 24, -25, 8, -18, -16);
  context.closePath();
  context.strokeStyle = C.outline;
  context.lineWidth = 8;
  context.stroke();
  context.fillStyle = color;
  context.fill();
  context.beginPath();
  context.moveTo(-10, -9);
  context.quadraticCurveTo(-13, 6, -4, 15);
  context.strokeStyle = light;
  context.lineWidth = 6;
  context.stroke();
}

function paintLight(context: CanvasRenderingContext2D): void {
  const shine = context.createRadialGradient(0, 0, 0, 0, 0, 31);
  shine.addColorStop(0, "rgba(255, 255, 255, 0.8)");
  shine.addColorStop(0.4, "rgba(220, 236, 255, 0.3)");
  shine.addColorStop(1, "rgba(200, 224, 255, 0)");
  context.fillStyle = shine;
  context.fillRect(-32, -32, 64, 64);
}

export function paintGlints() {
  const pictures = [
    paintStar,
    (context: CanvasRenderingContext2D) => {
      paintScale(context, C.silver, C.light);
    },
    (context: CanvasRenderingContext2D) => {
      paintScale(context, "#ffb3ca", "#ffffff");
    },
    paintLight,
  ];
  return textureOf(
    canvasOf(SIDE * GLINT_FRAME_COUNT, SIDE, 1.5, (context) => {
      pictures.forEach((paint, index) => {
        context.save();
        context.translate(SIDE * (index - (GLINT_FRAME_COUNT - 1) / 2), 0);
        paint(context);
        context.restore();
      });
    }),
  );
}
