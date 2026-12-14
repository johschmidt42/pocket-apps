import { POPCORN } from "../content/popcorn.ts";
import type { Muffin } from "../sim/state.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FULL } from "./paint-canvas.ts";

/**
 * The pictures of the popcorn level (`popcorn-view.ts`), seen from above and painted one time: the grill with its glowing
 * coal, the pan, a muffin in each of its three states, the forms of a piece of popcorn, the burst of a kernel, and the
 * soft puff of the smoke.
 */

type Context = CanvasRenderingContext2D;

const LINE = "#2a1418";

/** The sizes of the pictures in field units. */
export const POPCORN_PICTURE = {
  grill: 560,
  pan: { width: 400, height: 400 },
  muffin: 180,
  piece: 100,
};

function oval(context: Context, x: number, y: number, wide: number, high = wide, turn = 0): void {
  context.beginPath();
  context.ellipse(x, y, wide, high, turn, 0, FULL);
}

function inked(
  context: Context,
  color: string | CanvasGradient,
  width: number,
  line: string = LINE,
): void {
  context.fillStyle = color;
  context.fill();
  context.strokeStyle = line;
  context.lineWidth = width;
  context.stroke();
}

/** The round grill: a black bowl with a light rim, glowing coal and the bars of its grate. */
export function paintGrill(): HTMLCanvasElement {
  return canvasOf(POPCORN_PICTURE.grill, POPCORN_PICTURE.grill, 1.2, (context) => {
    const random = cosmeticRandom(8);
    oval(context, 8, 12, 264);
    context.fillStyle = "rgba(8,8,26,0.4)";
    context.fill();
    oval(context, 0, 0, 258);
    inked(context, "#3c4254", 9);
    context.beginPath();
    context.arc(0, 0, 246, 0.55 * Math.PI, 0.95 * Math.PI);
    context.strokeStyle = "rgba(190,208,236,0.7)";
    context.lineWidth = 7;
    context.stroke();
    oval(context, 0, 0, 232);
    inked(context, "#1c1216", 6);
    context.save();
    oval(context, 0, 0, 229);
    context.clip();
    const heat = context.createRadialGradient(0, 0, 90, 0, 0, 232);
    heat.addColorStop(0, "#ff6a2a");
    heat.addColorStop(0.6, "#b32f16");
    heat.addColorStop(1, "#2c1014");
    context.fillStyle = heat;
    context.fillRect(-240, -240, 480, 480);
    for (let index = 0; index < 120; index++) {
      const turn = random() * FULL;
      const far = 120 + random() * 108;
      const size = 9 + random() * 10;
      oval(context, Math.cos(turn) * far, Math.sin(turn) * far, size, size * 0.8, turn);
      inked(context, random() < 0.45 ? "#e24a1c" : random() < 0.5 ? "#5a2320" : "#33191c", 3);
    }
    for (let x = -224; x <= 224; x += 28) {
      context.strokeStyle = LINE;
      context.lineWidth = 11;
      context.beginPath();
      context.moveTo(x, -240);
      context.lineTo(x, 240);
      context.stroke();
      context.strokeStyle = "#8f97a8";
      context.lineWidth = 5;
      context.stroke();
    }
    context.restore();
  });
}

/** The pan with hot oil and kernels. Its handle goes up to the right, out of the field. */
export function paintPan(): HTMLCanvasElement {
  const { radius, mouth } = POPCORN.pan;
  return canvasOf(POPCORN_PICTURE.pan.width, POPCORN_PICTURE.pan.height, 1.4, (context) => {
    context.save();
    context.rotate(-0.62);
    context.beginPath();
    context.roundRect(radius - 22, -19, 120, 38, 14);
    inked(context, "#6b3d26", 8);
    context.restore();
    oval(context, 0, 0, radius);
    const steel = context.createLinearGradient(-radius, -radius, radius, radius);
    steel.addColorStop(0, "#8d98b4");
    steel.addColorStop(0.5, "#4b5269");
    steel.addColorStop(1, "#2b2e40");
    inked(context, steel, 9);
    oval(context, 0, 0, radius - 26);
    const oil = context.createRadialGradient(0, 8, 10, 0, 0, radius - 26);
    oil.addColorStop(0, "#f08a3c");
    oil.addColorStop(0.65, "#a8401c");
    oil.addColorStop(1, "#4d1c16");
    inked(context, oil, 7);
    context.beginPath();
    context.arc(0, 0, radius - 12, 0.6 * Math.PI, 1.15 * Math.PI);
    context.strokeStyle = "rgba(230,240,255,0.75)";
    context.lineWidth = 6;
    context.stroke();
    const random = cosmeticRandom(41);
    for (let index = 0; index < 34; index++) {
      const turn = random() * FULL;
      const far = Math.sqrt(random()) * (mouth + 14);
      const x = Math.cos(turn) * far;
      const y = Math.sin(turn) * far;
      oval(context, x, y, 12, 9.5, random() * FULL);
      inked(context, random() < 0.5 ? "#c9421e" : "#a5301a", 4);
      oval(context, x - 3, y - 3, 3.4, 2.4);
      context.fillStyle = "#ffb27a";
      context.fill();
    }
  });
}

/** The eyes and the mouth of a muffin: glad, burnt, or proud. */
function paintFace(context: Context, muffin: Muffin): void {
  context.strokeStyle = muffin === "burnt" ? "#ff9a5c" : LINE;
  context.lineWidth = 5.5;
  for (const side of [-1, 1]) {
    if (muffin === "burnt") {
      context.beginPath();
      context.moveTo(side * 18 - 7, -7);
      context.lineTo(side * 18 + 7, 7);
      context.moveTo(side * 18 + 7, -7);
      context.lineTo(side * 18 - 7, 7);
      context.stroke();
    } else if (muffin === "saved") {
      context.beginPath();
      context.arc(side * 18, 4, 8, 1.1 * Math.PI, 1.9 * Math.PI);
      context.stroke();
    } else {
      oval(context, side * 18, 0, 7.5, 9.5);
      context.fillStyle = LINE;
      context.fill();
      oval(context, side * 18 - 2.4, -3.5, 2.8, 3.2);
      context.fillStyle = "#ffffff";
      context.fill();
    }
  }
  context.beginPath();
  if (muffin === "burnt") {
    context.moveTo(-9, 24);
    context.quadraticCurveTo(0, 15, 9, 24);
    context.stroke();
  } else {
    context.arc(0, 13, muffin === "saved" ? 13 : 8, 0.1 * Math.PI, 0.9 * Math.PI);
    context.closePath();
    inked(context, "#7c2c26", 5);
  }
}

/** A muffin in its paper cup, from above, with a face. A burnt one is black with glowing cracks. */
export function paintMuffin(muffin: Muffin): HTMLCanvasElement {
  const burnt = muffin === "burnt";
  return canvasOf(POPCORN_PICTURE.muffin, POPCORN_PICTURE.muffin, 1.6, (context) => {
    oval(context, 7, 10, 74);
    context.fillStyle = "rgba(8,8,26,0.4)";
    context.fill();
    // The folded paper cup.
    context.beginPath();
    for (let index = 0; index <= 72; index++) {
      const turn = (index / 72) * FULL;
      const far = index % 2 === 0 ? 75 : 67;
      context.lineTo(Math.cos(turn) * far, Math.sin(turn) * far);
    }
    context.closePath();
    inked(context, burnt ? "#5b5560" : "#f4f7fb", 7);
    context.strokeStyle = burnt ? "#38323c" : "#58b368";
    context.lineWidth = 4;
    for (let index = 0; index < 36; index++) {
      const turn = ((index + 0.5) / 36) * FULL;
      context.beginPath();
      context.moveTo(Math.cos(turn) * 58, Math.sin(turn) * 58);
      context.lineTo(Math.cos(turn) * 68, Math.sin(turn) * 68);
      context.stroke();
    }
    // The top: round, with soft bumps.
    const dome = () => {
      context.beginPath();
      for (let index = 0; index <= 48; index++) {
        const turn = (index / 48) * FULL;
        const far = 59 + Math.sin(turn * 5 + 0.6) * 2.6 + Math.sin(turn * 3) * 2;
        context.lineTo(Math.cos(turn) * far, Math.sin(turn) * far);
      }
      context.closePath();
    };
    dome();
    const color = context.createRadialGradient(-20, -24, 6, 0, 0, 66);
    const [lit, middle, shade] = burnt
      ? ["#5d5058", "#352a31", "#1c1419"]
      : ["#e9a468", "#bd7140", "#85452a"];
    color.addColorStop(0, lit);
    color.addColorStop(0.65, middle);
    color.addColorStop(1, shade);
    inked(context, color, 7);
    const berries: [number, number][] = [
      [-30, -34],
      [4, -44],
      [36, -27],
      [47, 10],
      [-47, 6],
      [-34, 36],
      [30, 38],
      [0, 47],
    ];
    if (burnt) {
      context.strokeStyle = "#ff6a2a";
      context.lineWidth = 4;
      for (const [x, y] of berries) {
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x * 0.72 + 6, y * 0.72 - 5);
        context.lineTo(x * 0.55 - 4, y * 0.55);
        context.stroke();
      }
    } else {
      for (const [x, y] of berries) {
        oval(context, x, y, 8.5, 7.5);
        inked(context, "#4558a8", 4, "#1f2450");
        oval(context, x - 2.5, y - 3, 2.4, 1.8);
        context.fillStyle = "#cdd8ff";
        context.fill();
      }
    }
    paintFace(context, muffin);
    if (muffin === "saved") {
      // A piece of popcorn is its crown.
      context.save();
      context.translate(0, -50);
      context.scale(0.72, 0.72);
      paintPopcorn(context, 1);
      context.restore();
    }
  });
}

/** A piece of popcorn: cream white clouds of starch with a soft shade, and a rest of the brown shell in the middle. */
function paintPopcorn(context: Context, form: number): void {
  const random = cosmeticRandom(60 + form);
  const count = 5 + form;
  const puffs = Array.from({ length: count }, (_, index) => {
    const turn = (index / count) * FULL + random() * 0.5;
    const far = 18 + random() * 6;
    return { x: Math.cos(turn) * far, y: Math.sin(turn) * far, size: 14 + random() * 6 };
  });
  puffs.push({ x: 0, y: -2, size: 17 });
  context.strokeStyle = LINE;
  context.lineWidth = 11;
  for (const { x, y, size } of puffs) {
    oval(context, x, y, size);
    context.stroke();
  }
  for (const { x, y, size } of puffs) {
    oval(context, x, y, size);
    const color = context.createRadialGradient(
      x - size * 0.35,
      y - size * 0.4,
      1,
      x,
      y,
      size * 1.15,
    );
    color.addColorStop(0, "#ffffff");
    color.addColorStop(0.6, "#fff6e2");
    color.addColorStop(1, "#dcc7a6");
    context.fillStyle = color;
    context.fill();
  }
  context.strokeStyle = "rgba(150,118,84,0.55)";
  context.lineWidth = 2.5;
  for (const { x, y, size } of puffs) {
    context.beginPath();
    context.arc(x, y, size * 0.82, 0.1 * Math.PI, 0.6 * Math.PI);
    context.stroke();
  }
  oval(context, 3, 4, 5, 3.4, 0.6);
  context.fillStyle = "#b5652f";
  context.fill();
}

/** The forms of the pieces. */
export const PIECE_FORMS = 3;

export function paintPiece(form: number): HTMLCanvasElement {
  return canvasOf(POPCORN_PICTURE.piece, POPCORN_PICTURE.piece, 1.3, (context) => {
    paintPopcorn(context, form);
  });
}

/** The burst of a kernel: a hot disc with a clear orange rim. The rim is the reach of the burst. */
export function paintBurst(): HTMLCanvasElement {
  return canvasOf(256, 256, 1, (context) => {
    const disc = context.createRadialGradient(0, 0, 0, 0, 0, 127);
    disc.addColorStop(0, "rgba(255,255,255,0.95)");
    disc.addColorStop(0.45, "rgba(255,236,214,0.6)");
    disc.addColorStop(0.8, "rgba(255,150,80,0.35)");
    disc.addColorStop(0.9, "rgba(255,112,40,0.95)");
    disc.addColorStop(0.97, "rgba(255,112,40,0.95)");
    disc.addColorStop(1, "rgba(255,112,40,0)");
    oval(context, 0, 0, 127);
    context.fillStyle = disc;
    context.fill();
  });
}

/** A ring that closes around a muffin while a kernel falls to it. White, the view gives it the pink of danger. */
export function paintTargetRing(): HTMLCanvasElement {
  return canvasOf(256, 256, 1, (context) => {
    context.strokeStyle = "#ffffff";
    context.lineWidth = 12;
    context.lineCap = "butt";
    context.setLineDash([44, 27]);
    oval(context, 0, 0, 113);
    context.stroke();
  });
}

/** A round cartoon puff of smoke. */
export function paintPuff(): HTMLCanvasElement {
  return canvasOf(64, 64, 1, (context) => {
    const puff = context.createRadialGradient(-6, -8, 2, 0, 0, 31);
    puff.addColorStop(0, "rgba(255,255,255,0.95)");
    puff.addColorStop(0.65, "rgba(255,255,255,0.7)");
    puff.addColorStop(1, "rgba(255,255,255,0)");
    oval(context, 0, 0, 31);
    context.fillStyle = puff;
    context.fill();
  });
}
