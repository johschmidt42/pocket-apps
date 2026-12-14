import { PEARL } from "../content/pearl.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FULL } from "./paint-canvas.ts";

/**
 * The plants and the snail of the level of the water pearl (`pearl-view.ts`), seen from above and painted one time, with a
 * thick outline as all figures. The evening light comes from the top left. The flowers are white and pale blue: pink is
 * danger in this game, and gold is pollen.
 */

type Context = CanvasRenderingContext2D;

export const LINE = "#171a2c";

/** The sizes of the pictures in field units. */
export const PLANT_PICTURE = {
  duckweed: { width: 124, height: 96 },
  bud: 116,
  bloom: 190,
  jelly: { width: 108, height: 92 },
  snail: 150,
  petal: { width: 100, height: 124 },
  heart: 170,
  lily: 560,
  pad: { width: 204, height: 110 },
};

/** The picture of a plant has this many pixels for each field unit. */
const SHARP = 1.6;

export function oval(
  context: Context,
  x: number,
  y: number,
  wide: number,
  high = wide,
  turn = 0,
): void {
  context.beginPath();
  context.ellipse(x, y, Math.max(wide, 0), Math.max(high, 0), turn, 0, FULL);
}

export function inked(
  context: Context,
  color: string | CanvasGradient,
  width: number,
  line: string = LINE,
): void {
  context.strokeStyle = line;
  context.lineWidth = width * 2;
  context.stroke();
  context.fillStyle = color;
  context.fill();
}

function tint(context: Context, color: string | CanvasGradient): void {
  context.fillStyle = color;
  context.fill();
}

/** Light at the top left, shade at the bottom right. */
export function lit(context: Context, radius: number, ...colors: string[]): CanvasGradient {
  const light = context.createRadialGradient(
    -radius * 0.4,
    -radius * 0.45,
    radius * 0.05,
    0,
    0,
    radius * 1.1,
  );
  colors.forEach((color, index) => {
    light.addColorStop(index / Math.max(colors.length - 1, 1), color);
  });
  return light;
}

const GREENS = ["#8fd04e", "#74bb3f", "#a6dd62", "#62a838"];

/** A mat of duckweed: many small round leaves that lie close together. Each `form` has another edge. */
export function paintDuckweed(form: number): HTMLCanvasElement {
  const { width, height } = PLANT_PICTURE.duckweed;
  return canvasOf(width, height, SHARP, (context) => {
    const random = cosmeticRandom(31 + form * 7);
    const leaves = [
      { count: 11, wide: 37, high: 23, size: 10 },
      { count: 6, wide: 19, high: 11, size: 11.5 },
      { count: 1, wide: 0, high: 0, size: 12 },
    ].flatMap(({ count, wide, high, size }) => {
      const start = random() * FULL;
      return Array.from({ length: count }, (_, index) => {
        const angle = start + (index / count) * FULL + (random() - 0.5) * 0.24;
        return {
          x: Math.cos(angle) * wide * (0.94 + random() * 0.14),
          y: Math.sin(angle) * high * (0.94 + random() * 0.16),
          size: size * (0.85 + random() * 0.35),
          turn: random() * FULL,
          color: GREENS[Math.floor(random() * GREENS.length)] ?? "#74bb3f",
        };
      });
    });
    // One dark edge around the whole mat, and the dark water between the leaves.
    for (const { x, y, size, turn } of leaves) {
      oval(context, x, y, size * 1.12 + 5, size * 0.95 + 5, turn);
      tint(context, LINE);
    }
    for (const { x, y, size, turn } of leaves) {
      oval(context, x, y, size * 1.14, size * 0.95, turn);
      tint(context, "#2f5f33");
    }
    for (const { x, y, size, turn, color } of leaves) {
      oval(context, x - 0.6, y - 1, size, size * 0.82, turn);
      tint(context, color);
      oval(context, x - size * 0.28, y - size * 0.34, size * 0.4, size * 0.24, -0.6);
      tint(context, "rgba(244,255,214,0.75)");
    }
  });
}

/** A petal from (0, 0) up to its tip, `long` and half as wide as `wide`. The caller turns the canvas. */
function petalShape(context: Context, long: number, wide: number, start = 0): void {
  context.beginPath();
  context.moveTo(0, start);
  context.bezierCurveTo(-wide * 1.15, -long * 0.28, -wide * 0.95, -long * 0.78, 0, -long);
  context.bezierCurveTo(wide * 0.95, -long * 0.78, wide * 1.15, -long * 0.28, 0, start);
  context.closePath();
}

type Petals = { count: number; long: number; wide: number; from: string; to: string; turn: number };

/** Rings of petals, from the outer ones to the inner ones. */
function paintPetals(context: Context, rings: Petals[], line: number): void {
  for (const { count, long, wide, from, to, turn } of rings) {
    const color = context.createLinearGradient(0, 0, 0, -long);
    color.addColorStop(0, from);
    color.addColorStop(1, to);
    for (let index = 0; index < count; index++) {
      context.save();
      context.rotate(turn + (index / count) * FULL);
      petalShape(context, long, wide);
      inked(context, color, line);
      context.beginPath();
      context.moveTo(0, -long * 0.4);
      context.lineTo(0, -long * 0.8);
      context.strokeStyle = "rgba(120,140,200,0.45)";
      context.lineWidth = 2;
      context.stroke();
      context.restore();
    }
  }
}

/** A lotus bud from above. `open` 0: the green leaves hold it closed. 1: the first hit opened it halfway. */
export function paintBud(open: 0 | 1): HTMLCanvasElement {
  return canvasOf(PLANT_PICTURE.bud, PLANT_PICTURE.bud, SHARP, (context) => {
    if (open === 1) {
      paintPetals(
        context,
        [
          { count: 7, long: 45, wide: 15, from: "#9fb4ea", to: "#f4f7ff", turn: 0.2 },
          { count: 5, long: 31, wide: 13, from: "#b9c8f4", to: "#ffffff", turn: 0.6 },
        ],
        3,
      );
      oval(context, 0, 0, 8);
      inked(context, "#cfe88a", 2.5);
      return;
    }
    oval(context, 0, 0, 37);
    inked(context, lit(context, 37, "#ffffff", "#dfe6ff", "#93a5dc"), 4);
    // The white petals lie over each other and twist to the tip in the middle.
    for (let index = 0; index < 5; index++) {
      context.save();
      context.rotate((index / 5) * FULL);
      context.beginPath();
      context.moveTo(0, -3);
      context.bezierCurveTo(10, -14, 12, -28, 2, -36);
      context.strokeStyle = "#5c6da8";
      context.lineWidth = 3;
      context.stroke();
      context.restore();
    }
    for (let index = 0; index < 4; index++) {
      context.save();
      context.rotate(0.4 + (index / 4) * FULL);
      context.beginPath();
      context.moveTo(-17, -36);
      context.quadraticCurveTo(0, -46, 17, -36);
      context.quadraticCurveTo(11, -21, 0, -15);
      context.quadraticCurveTo(-11, -21, -17, -36);
      context.closePath();
      inked(context, "#5fa34a", 2.6);
      context.beginPath();
      context.moveTo(-8, -36);
      context.quadraticCurveTo(-6, -27, -1, -21);
      context.strokeStyle = "#a5da74";
      context.lineWidth = 3;
      context.stroke();
      context.restore();
    }
    oval(context, -2, -2, 5);
    tint(context, "#ffffff");
  });
}

/** The open lotus: a broken bud blooms for a moment. */
export function paintBloom(): HTMLCanvasElement {
  return canvasOf(PLANT_PICTURE.bloom, PLANT_PICTURE.bloom, SHARP, (context) => {
    paintPetals(
      context,
      [
        { count: 9, long: 86, wide: 22, from: "#8fa6e6", to: "#eef3ff", turn: 0 },
        { count: 8, long: 66, wide: 19, from: "#a9bcf2", to: "#ffffff", turn: 0.3 },
        { count: 6, long: 45, wide: 16, from: "#c6d4fb", to: "#ffffff", turn: 0.1 },
      ],
      3,
    );
    oval(context, 0, 0, 17);
    inked(context, "#cfe88a", 3);
    for (let seed = 0; seed < 7; seed++) {
      const angle = (seed / 6) * FULL;
      const far = seed === 6 ? 0 : 10;
      oval(context, Math.cos(angle) * far, Math.sin(angle) * far, 2.6);
      tint(context, "#6f9a3e");
    }
  });
}

/** The eggs of a snail in their clear jelly. `hit`: the jelly has a hole, and some eggs are out. */
export function paintJelly(hit: boolean): HTMLCanvasElement {
  const { width, height } = PLANT_PICTURE.jelly;
  return canvasOf(width, height, SHARP, (context) => {
    const points = Array.from({ length: 28 }, (_, index) => {
      const angle = (index / 28) * FULL;
      const bite = hit && angle > 5.1 && angle < 6.1 ? 0.66 : 1;
      const far = (1 + 0.05 * Math.sin(angle * 5 + 1)) * bite;
      return { x: Math.cos(angle) * 43 * far, y: Math.sin(angle) * 33 * far };
    });
    context.beginPath();
    for (const { x, y } of points) context.lineTo(x, y);
    context.closePath();
    context.strokeStyle = LINE;
    context.lineWidth = 9;
    context.stroke();
    tint(context, lit(context, 44, "#d9fbf2", "#8fd8d0", "#4b9ca4"));
    const eggs = [
      [-22, 3],
      [-9, -13],
      [8, -15],
      [-4, 5],
      [-17, 18],
      [4, 19],
      [14, 4],
      [24, 14],
      [25, -9],
    ] as const;
    eggs.forEach(([x, y], index) => {
      if (hit && index >= 7) return;
      oval(context, x, y, 8.5, 7.5, index);
      inked(context, "#f2fffa", 1.6, "#2f7480");
      oval(context, x + 1.5, y + 1, 3.4, 2.8, index);
      tint(context, "#4a3a34");
    });
    context.beginPath();
    context.arc(0, 4, 36, 1.12 * Math.PI, 1.42 * Math.PI);
    context.strokeStyle = "rgba(255,255,255,0.9)";
    context.lineWidth = 6;
    context.stroke();
  });
}

/** The soft body of the water snail: it looks to the right. Its two feelers are flat triangles, as on the real one. */
export function paintSnailBody(): HTMLCanvasElement {
  return canvasOf(PLANT_PICTURE.snail, PLANT_PICTURE.snail, SHARP, (context) => {
    const skin = "#8f9a78";
    for (const side of [-1, 1]) {
      context.beginPath();
      context.moveTo(46, side * 9);
      context.quadraticCurveTo(54, side * 24, 68, side * 27);
      context.quadraticCurveTo(66, side * 14, 59, side * 4);
      context.closePath();
      inked(context, skin, 3.4);
    }
    // The foot looks out behind the shell.
    context.beginPath();
    context.moveTo(-66, 0);
    context.quadraticCurveTo(-30, -26, 20, -23);
    context.quadraticCurveTo(62, -20, 64, 0);
    context.quadraticCurveTo(62, 20, 20, 23);
    context.quadraticCurveTo(-30, 26, -66, 0);
    context.closePath();
    inked(context, lit(context, 60, "#c9d2a6", skin, "#5f6a52"), 4);
    for (const side of [-1, 1]) {
      oval(context, 52, side * 10, 7.5, 7);
      inked(context, "#fffdf2", 2.2);
      oval(context, 54.5, side * 10, 3.6, 4);
      tint(context, LINE);
    }
  });
}

/** The shell of the snail: a wide whorl that gets narrow to its tip. `cracks` 0 to 2: the pearl hit it so many times. */
export function paintSnailShell(cracks: number): HTMLCanvasElement {
  return canvasOf(PLANT_PICTURE.snail, PLANT_PICTURE.snail, SHARP, (context) => {
    context.beginPath();
    context.moveTo(30, 0);
    context.bezierCurveTo(32, -34, 2, -46, -20, -34);
    context.bezierCurveTo(-40, -26, -52, -14, -62, 2);
    context.bezierCurveTo(-48, 20, -36, 34, -12, 39);
    context.bezierCurveTo(16, 42, 30, 26, 30, 0);
    context.closePath();
    inked(context, lit(context, 48, "#f0c596", "#b56f42", "#693a2c"), 4.4);
    context.save();
    context.clip();
    for (const [x, bend, width] of [
      [-6, 14, 5],
      [-28, 11, 4],
      [-45, 7, 3.4],
    ] as const) {
      context.beginPath();
      context.moveTo(x - 8, -46);
      context.quadraticCurveTo(x + bend, 0, x - 4, 46);
      context.strokeStyle = "#5b2f26";
      context.lineWidth = width;
      context.stroke();
    }
    for (let stripe = 0; stripe < 4; stripe++) {
      context.beginPath();
      context.arc(-4, 0, 27 + stripe * 2, -0.9 + stripe * 0.46, -0.66 + stripe * 0.46);
      context.strokeStyle = "rgba(255,232,190,0.4)";
      context.lineWidth = 8;
      context.stroke();
    }
    context.restore();
    context.beginPath();
    context.arc(-2, 2, 31, 1.12 * Math.PI, 1.46 * Math.PI);
    context.strokeStyle = "rgba(255,246,224,0.9)";
    context.lineWidth = 5.5;
    context.stroke();
    const lines = [
      [
        [26, -14],
        [10, -8],
        [14, 4],
        [-4, 10],
        [-2, 24],
      ],
      [
        [-14, -36],
        [-18, -18],
        [-32, -10],
        [-26, 6],
        [-44, 12],
      ],
    ];
    for (const crack of lines.slice(0, cracks)) {
      context.beginPath();
      for (const [x = 0, y = 0] of crack) context.lineTo(x, y);
      context.strokeStyle = LINE;
      context.lineWidth = 6;
      context.stroke();
      context.strokeStyle = "#ffe9c4";
      context.lineWidth = 1.6;
      context.stroke();
    }
  });
}

/** A petal of the great water lily: its tip is up. `cover`: a green leaf of the bud still lies on it (two hits). */
export function paintPetal(cover: boolean): HTMLCanvasElement {
  const { width, height } = PLANT_PICTURE.petal;
  return canvasOf(width, height, SHARP, (context) => {
    context.translate(0, height / 2 - 8);
    const long = height - 16;
    petalShape(context, long, 38);
    const color = context.createLinearGradient(-30, 0, 24, -long);
    if (cover) {
      color.addColorStop(0, "#4d7f45");
      color.addColorStop(0.6, "#7fb85a");
      color.addColorStop(1, "#b7dd86");
    } else {
      color.addColorStop(0, "#8c9fe0");
      color.addColorStop(0.55, "#dbe4ff");
      color.addColorStop(1, "#ffffff");
    }
    inked(context, color, 4.4);
    context.save();
    context.clip();
    for (const bend of [-22, -11, 0, 11, 22]) {
      context.beginPath();
      context.moveTo(bend * 0.3, -10);
      context.quadraticCurveTo(bend * 1.5, -long * 0.5, bend * 0.5, -long * 0.86);
      context.strokeStyle = cover ? "rgba(36,74,40,0.55)" : "rgba(104,124,196,0.42)";
      context.lineWidth = 2.6;
      context.stroke();
    }
    context.beginPath();
    context.moveTo(-25, -long * 0.34);
    context.quadraticCurveTo(-27, -long * 0.62, -10, -long * 0.84);
    context.strokeStyle = "rgba(255,255,255,0.85)";
    context.lineWidth = 6;
    context.stroke();
    context.restore();
  });
}

/** The closed heart of the great water lily: cream petals that hold fast, with golden light in the gaps between them. */
export function paintHeart(): HTMLCanvasElement {
  return canvasOf(PLANT_PICTURE.heart, PLANT_PICTURE.heart, SHARP, (context) => {
    oval(context, 0, 0, 58);
    inked(context, "#ffd45c", 5);
    for (const [count, far, long, wide, turn] of [
      [8, 58, 52, 19, 0],
      [5, 34, 34, 15, 0.5],
    ] as const) {
      for (let index = 0; index < count; index++) {
        context.save();
        context.rotate(turn + (index / count) * FULL);
        context.translate(0, -far);
        // The petals bend in: their tips are in the middle.
        context.rotate(Math.PI);
        petalShape(context, long, wide, 0);
        const color = context.createLinearGradient(0, 0, 0, -long);
        color.addColorStop(0, "#a8b6e6");
        color.addColorStop(1, "#fbfaff");
        inked(context, color, 2.8);
        context.restore();
      }
    }
    oval(context, 0, 0, 7);
    inked(context, "#fff3b8", 2.6);
  });
}

/** The great water lily, wide open: white petals, and a heart full of golden pollen. */
export function paintGreatLily(): HTMLCanvasElement {
  return canvasOf(PLANT_PICTURE.lily, PLANT_PICTURE.lily, 1.2, (context) => {
    paintPetals(
      context,
      [
        { count: 12, long: 270, wide: 52, from: "#6f86d6", to: "#e6edff", turn: 0 },
        { count: 11, long: 220, wide: 48, from: "#8da3ea", to: "#ffffff", turn: 0.26 },
        { count: 9, long: 164, wide: 42, from: "#b1c3f8", to: "#ffffff", turn: 0.1 },
        { count: 7, long: 108, wide: 34, from: "#d5e0ff", to: "#ffffff", turn: 0.4 },
      ],
      4.5,
    );
    const heart = context.createRadialGradient(0, 0, 4, 0, 0, 60);
    heart.addColorStop(0, "#fff6c4");
    heart.addColorStop(0.6, "#ffd23a");
    heart.addColorStop(1, "#f0a21c");
    oval(context, 0, 0, 50);
    inked(context, heart, 4);
    const random = cosmeticRandom(12);
    for (let grain = 0; grain < 46; grain++) {
      const angle = random() * FULL;
      const far = Math.sqrt(random()) * 56;
      oval(context, Math.cos(angle) * far, Math.sin(angle) * far, 6);
      inked(context, random() < 0.5 ? "#ffe27a" : "#fff2b0", 1.6, "#c9801a");
    }
  });
}

/**
 * A pad of the giant water lily: its rim stands up like the wall of a pan. Thus the pearl bounces off it. The real rim is
 * up to 15 cm high.
 */
export function paintPad(): HTMLCanvasElement {
  const { width, height } = PLANT_PICTURE.pad;
  const { halfX, round } = PEARL.shapes.pad;
  return canvasOf(width, height, SHARP, (context) => {
    const shape = (less: number) => {
      context.beginPath();
      context.roundRect(
        -halfX - round + less,
        -round + less,
        2 * (halfX + round - less),
        2 * (round - less),
        round - less,
      );
    };
    shape(0);
    inked(context, "#d9f0c2", 4.6);
    shape(5);
    tint(context, "#7fae7a");
    shape(10);
    inked(context, "#2f7a6a", 1.6, "#16343a");
    context.save();
    shape(11);
    context.clip();
    const light = context.createLinearGradient(-60, -30, 60, 34);
    light.addColorStop(0, "#58b295");
    light.addColorStop(0.55, "#2f7f70");
    light.addColorStop(1, "#1f5560");
    context.fillStyle = light;
    context.fillRect(-120, -60, 240, 120);
    for (let vein = 0; vein < 14; vein++) {
      const angle = (vein / 14) * FULL + 0.2;
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(Math.cos(angle) * 110, Math.sin(angle) * 46);
      context.strokeStyle = "rgba(170,232,190,0.55)";
      context.lineWidth = 3;
      context.stroke();
    }
    context.restore();
    // The edge of the rim shines.
    context.beginPath();
    context.moveTo(-halfX + 4, -round + 3.4);
    context.lineTo(halfX - 10, -round + 3.4);
    context.strokeStyle = "rgba(255,255,255,0.9)";
    context.lineWidth = 3.4;
    context.stroke();
  });
}
