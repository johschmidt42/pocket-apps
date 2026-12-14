import type { TrapKind } from "../content/mousetraps.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { paintLandingMark } from "./landing-mark.ts";
import { FULL } from "./paint-canvas.ts";

/**
 * The painted pictures of the mousetraps, from above, side by side on one sheet (`mousetraps-view.ts`). Each trap throws up
 * in its picture: its board has a point in each direction in which it throws, and the bait lies on the point. Open: the bar
 * is pulled back. Awake: it has angry eyes and teeth. Shut: the bar lies over the empty point.
 */

type Context = CanvasRenderingContext2D;

const LINE = "#2a1418";
const WOOD = { light: "#e9bb78", base: "#cf954f", dark: "#9a6230" };
const STEEL = { light: "#f1f5ff", base: "#aab4c8", dark: "#5b6478" };
const CHEESE = { light: "#ffe98a", base: "#ffcb38", dark: "#d98a1c" };
const NUT = { light: "#d99a5c", base: "#a8622e", dark: "#6b3a1c", cap: "#efd2a0" };

/** The pictures on the sheet. */
export const TRAP_FRAMES = {
  open: { single: 0, lid: 0, twin: 2, rat: 4, giant: 7 } satisfies Record<TrapKind, number>,
  awake: { single: 1, lid: 1, twin: 3, rat: 5, giant: 7 } satisfies Record<TrapKind, number>,
  shut: { single: 6, lid: 6, twin: 6, rat: 8, giant: 9 } satisfies Record<TrapKind, number>,
  cheese: 10,
  nut: 11,
  lid: 12,
  jar: 13,
  shadow: 14,
  ring: 15,
  /** Its bar is shut, with a cricket in it. */
  caught: 16,
};
export const TRAP_FRAME_COUNT = 17;
/** Half the side of a picture, in field units. */
export const TRAP_HALF = 80;
const SIDE = TRAP_HALF * 2;

type Corner = readonly [number, number];

function shape(context: Context, corners: readonly Corner[]): void {
  context.beginPath();
  corners.forEach(([x, y], index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.closePath();
}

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

function stroke(context: Context, color: string, width: number): void {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
}

/** The wooden board: thick at its lower edge, with grain, worn spots and a light edge. */
function board(context: Context, corners: readonly Corner[], seed: number): void {
  context.save();
  context.translate(2.5, 5);
  shape(context, corners);
  inked(context, WOOD.dark, 7);
  context.restore();
  shape(context, corners);
  const light = context.createLinearGradient(-50, -60, 50, 60);
  light.addColorStop(0, WOOD.light);
  light.addColorStop(0.55, WOOD.base);
  light.addColorStop(1, "#b97c3e");
  inked(context, light, 6);
  context.save();
  shape(context, corners);
  context.clip();
  const random = cosmeticRandom(seed);
  for (let line = 0; line < 13; line++) {
    const x = -62 + line * 10 + random() * 5;
    const bow = (random() - 0.5) * 9;
    context.beginPath();
    context.moveTo(x, -66);
    context.bezierCurveTo(x + bow, -24, x - bow, 20, x + bow * 0.4, 66);
    stroke(context, random() < 0.5 ? "rgba(122,70,32,0.5)" : "rgba(255,226,170,0.45)", 1.8);
  }
  for (let knot = 0; knot < 2; knot++) {
    oval(context, (random() - 0.5) * 54, 20 + random() * 24, 4.6, 6.6);
    context.fillStyle = "rgba(110,60,28,0.45)";
    context.fill();
  }
  context.restore();
}

/** A line of steel wire with its dark edge and its glint. */
function wire(context: Context, path: () => void, width: number): void {
  context.beginPath();
  path();
  stroke(context, LINE, width + 5);
  context.beginPath();
  path();
  stroke(context, STEEL.base, width);
  context.save();
  context.translate(-width * 0.18, -width * 0.2);
  context.beginPath();
  path();
  stroke(context, STEEL.light, width * 0.36);
  context.restore();
}

/** The spring around the axis of the bar. */
function spring(context: Context, half: number, y: number, size: number): void {
  context.beginPath();
  context.moveTo(-half - 7, y);
  context.lineTo(half + 7, y);
  stroke(context, LINE, 9);
  stroke(context, STEEL.dark, 4);
  for (const side of [-1, 1]) {
    for (let coil = 0; coil < 4; coil++) {
      const x = side * (half - 2 - coil * 5.4);
      oval(context, x, y, 3.4, size, 0.16);
      inked(context, coil % 2 === 0 ? STEEL.light : STEEL.base, 2.6);
    }
  }
}

/** The bar of the trap: `to` is the height of its far side. Back (+) it is open, in front (-) it is shut. */
function bar(context: Context, half: number, y: number, to: number, width: number): void {
  wire(
    context,
    () => {
      const round = Math.sign(to - y) * 9;
      context.moveTo(-half, y);
      context.lineTo(-half, to - round);
      context.quadraticCurveTo(-half, to, -half + 9, to);
      context.lineTo(half - 9, to);
      context.quadraticCurveTo(half, to, half, to - round);
      context.lineTo(half, y);
    },
    width,
  );
}

/** A wedge of cheese with its tip at the top. */
function cheese(context: Context, x: number, y: number, size: number, turn = 0): void {
  context.save();
  context.translate(x, y);
  context.rotate(turn);
  context.scale(size, size);
  shape(context, [
    [0, -25],
    [18, 12],
    [0, 19],
    [-18, 12],
  ]);
  inked(context, CHEESE.dark, 6 / size);
  shape(context, [
    [0, -25],
    [18, 9],
    [0, 14],
    [-18, 9],
  ]);
  const light = context.createLinearGradient(-12, -20, 12, 14);
  light.addColorStop(0, CHEESE.light);
  light.addColorStop(0.6, CHEESE.base);
  inked(context, light, 3 / size);
  for (const [hx, hy, hole] of [
    [-5, 4, 3.6],
    [6, 2, 2.6],
    [0.5, -8, 2.4],
  ] as const) {
    oval(context, hx, hy, hole, hole * 0.85);
    context.fillStyle = CHEESE.dark;
    context.fill();
    oval(context, hx + 0.7, hy + 0.8, hole * 0.66, hole * 0.55);
    context.fillStyle = "#f0aa28";
    context.fill();
  }
  context.beginPath();
  context.moveTo(-3, -15);
  context.lineTo(-12, 4);
  stroke(context, "rgba(255,255,235,0.9)", 2.4);
  context.restore();
}

/** A hazelnut with its light cap at the back: its tip shows the way. */
function nut(context: Context, x: number, y: number, size: number, turn: number): void {
  context.save();
  context.translate(x, y);
  context.rotate(turn);
  context.scale(size, size);
  context.beginPath();
  context.moveTo(0, -21);
  context.bezierCurveTo(8, -15, 16, -6, 15, 4);
  context.bezierCurveTo(14, 15, 7, 18, 0, 18);
  context.bezierCurveTo(-7, 18, -14, 15, -15, 4);
  context.bezierCurveTo(-16, -6, -8, -15, 0, -21);
  const light = context.createLinearGradient(-12, -14, 13, 14);
  light.addColorStop(0, NUT.light);
  light.addColorStop(0.6, NUT.base);
  light.addColorStop(1, NUT.dark);
  inked(context, light, 5.4 / size);
  context.beginPath();
  context.moveTo(-13.4, 8);
  context.quadraticCurveTo(0, 2, 13.4, 8);
  context.quadraticCurveTo(10, 18, 0, 18);
  context.quadraticCurveTo(-10, 18, -13.4, 8);
  inked(context, NUT.cap, 2.4 / size);
  context.beginPath();
  context.moveTo(-5, -11);
  context.quadraticCurveTo(-10, -5, -9.5, 2);
  stroke(context, "rgba(255,240,214,0.9)", 3);
  context.restore();
}

/** The angry eyes of a trap that woke up. */
function eyes(context: Context, y: number, apart: number, size: number): void {
  for (const side of [-1, 1]) {
    oval(context, side * apart, y, 8 * size, 7.4 * size);
    inked(context, "#fff6d8", 3);
    oval(context, side * (apart - 1.8 * size), y - 2 * size, 3.4 * size, 4 * size);
    context.fillStyle = "#c3173f";
    context.fill();
    context.beginPath();
    context.moveTo(side * (apart + 10 * size), y - 2.4 * size);
    context.lineTo(side * (apart - 9 * size), y - 9 * size);
    stroke(context, LINE, 5 * size);
  }
}

/** The teeth on the bar of a trap that woke up: they point to the bait. */
function teeth(context: Context, half: number, y: number, count: number): void {
  const step = (2 * half) / count;
  for (let tooth = 0; tooth < count; tooth++) {
    const x = -half + step * (tooth + 0.5);
    shape(context, [
      [x - step * 0.42, y],
      [x, y - 12],
      [x + step * 0.42, y],
    ]);
    inked(context, "#ffe3ea", 2.6);
  }
}

const SINGLE: readonly Corner[] = [
  [-31, 44],
  [-31, -27],
  [0, -58],
  [31, -27],
  [31, 44],
];
const TWIN: readonly Corner[] = [
  [-27, 45],
  [-32, -2],
  [-52, -46],
  [-10, -32],
  [0, -20],
  [10, -32],
  [52, -46],
  [32, -2],
  [27, 45],
];
const RAT: readonly Corner[] = [
  [-34, 54],
  [-36, 22],
  [-66, 0],
  [-36, -22],
  [-27, -35],
  [0, -66],
  [27, -35],
  [36, -22],
  [66, 0],
  [36, 22],
  [34, 54],
];
/** A star with eight points. */
const GIANT: readonly Corner[] = Array.from({ length: 16 }, (_, index) => {
  const turn = (index / 16) * FULL - Math.PI / 2;
  const far = index % 2 === 0 ? 76 : 55;
  return [Math.cos(turn) * far, Math.sin(turn) * far] as const;
});

/** The brass plate under a bait, with its thin catch to the bar. */
function plate(context: Context, x: number, y: number, to: number): void {
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(x * 0.2, to);
  stroke(context, LINE, 5.4);
  stroke(context, "#e0b04a", 2.4);
  oval(context, x, y + 3, 14, 11);
  inked(context, "#c98f2c", 3.4);
}

function paintSingle(context: Context, mood: "open" | "awake" | "shut" | "caught"): void {
  board(context, SINGLE, 5);
  if (mood === "shut" || mood === "caught") {
    if (mood === "caught") thief(context);
    else crumbs(context, 0, -24);
    spring(context, 22, 8, 7);
    bar(context, 22, 8, -34, 6);
    return;
  }
  plate(context, 0, -14, 38);
  spring(context, 22, 8, 7);
  if (mood === "awake") teeth(context, 19, 36, 4);
  bar(context, 22, 8, 37, 6);
  if (mood === "awake") eyes(context, 20, 10, 0.95);
  cheese(context, 0, -22, 1.12);
}

function paintTwin(context: Context, mood: "open" | "awake"): void {
  board(context, TWIN, 11);
  plate(context, -27, -22, 34);
  plate(context, 27, -22, 34);
  spring(context, 20, 8, 7);
  if (mood === "awake") teeth(context, 17, 36, 4);
  bar(context, 20, 8, 37, 6);
  if (mood === "awake") eyes(context, 20, 10, 0.95);
  nut(context, -31, -27, 0.94, -0.86);
  nut(context, 31, -27, 0.94, 0.86);
}

function paintRat(context: Context, mood: "open" | "awake" | "shut"): void {
  board(context, RAT, 23);
  if (mood === "shut") {
    crumbs(context, 0, -28);
    crumbs(context, -36, 0);
    crumbs(context, 36, 0);
    spring(context, 25, 12, 8);
    bar(context, 25, 12, -42, 8);
    return;
  }
  plate(context, 0, -24, 40);
  spring(context, 25, 18, 8);
  if (mood === "awake") teeth(context, 21, 45, 5);
  bar(context, 25, 18, 47, 8);
  if (mood === "awake") eyes(context, 30, 12, 1);
  nut(context, -42, 0, 0.98, -Math.PI / 2);
  nut(context, 42, 0, 0.98, Math.PI / 2);
  nut(context, 0, -38, 0.98, 0);
}

function paintGiant(context: Context, shut: boolean): void {
  board(context, GIANT, 31);
  if (shut) {
    for (let index = 0; index < 8; index++) {
      const turn = (index / 8) * FULL;
      crumbs(context, Math.cos(turn) * 34, Math.sin(turn) * 34);
    }
    spring(context, 34, 10, 10);
    bar(context, 34, 10, -44, 9);
    return;
  }
  // A whole cheese in eight slices: each tip lies on a point of the star.
  for (let index = 0; index < 8; index++) {
    const turn = (index / 8) * FULL;
    cheese(context, Math.sin(turn) * 42, -Math.cos(turn) * 42, 0.98, turn);
  }
  oval(context, 0, 0, 24);
  inked(context, CHEESE.base, 5);
  eyes(context, 0, 11, 1.05);
  bar(context, 48, 14, 52, 8);
}

/** A cricket in the bar of a trap: it lies on its back, its legs stand out to the sides, and stars turn in its eyes. */
function thief(context: Context): void {
  for (const side of [-1, 1]) {
    for (const [fromY, kneeX, kneeY, footX, footY] of [
      [-28, 27, -44, 36, -30],
      [-16, 31, -18, 42, -6],
      [0, 36, -14, 47, 24],
    ] as const) {
      context.beginPath();
      context.moveTo(side * 8, fromY);
      context.lineTo(side * kneeX, kneeY);
      context.lineTo(side * footX, footY);
      stroke(context, LINE, 8);
      stroke(context, "#d9a45a", 4);
    }
    context.beginPath();
    context.moveTo(side * 5, -46);
    context.quadraticCurveTo(side * 20, -66, side * 36, -58);
    stroke(context, LINE, 4);
  }
  oval(context, 0, -8, 15, 30);
  inked(context, "#c98f45", 4.4);
  for (const y of [-16, -4, 8]) {
    context.beginPath();
    context.moveTo(-12, y);
    context.quadraticCurveTo(0, y + 5, 12, y);
    stroke(context, "rgba(90,48,20,0.8)", 2.6);
  }
  oval(context, 0, -42, 13, 11);
  inked(context, "#dba65c", 4.4);
  for (const side of [-1, 1]) {
    context.beginPath();
    context.moveTo(side * 6 - 4, -47);
    context.lineTo(side * 6 + 4, -39);
    context.moveTo(side * 6 + 4, -47);
    context.lineTo(side * 6 - 4, -39);
    stroke(context, LINE, 2.8);
  }
}

/** The shut giant trap alone: it hangs on the paw of the mouse (`mouse-paw-view.ts`). */
export function paintShutGiant(): HTMLCanvasElement {
  return canvasOf(SIDE, SIDE, 2.5, (context) => {
    paintGiant(context, true);
  });
}

/** The crumbs where the bait lay. */
function crumbs(context: Context, x: number, y: number): void {
  const random = cosmeticRandom(Math.round(x * 3 + y + 90));
  for (let index = 0; index < 4; index++) {
    oval(context, x + (random() - 0.5) * 22, y + (random() - 0.5) * 18, 2.4 + random() * 1.6);
    inked(context, CHEESE.base, 1.8);
  }
}

/** The lid of a jam jar, of golden tin. Two arrows on its edge show that it turns. */
function paintLid(context: Context): void {
  oval(context, 3, 6, 60);
  inked(context, "#7a4b16", 6);
  oval(context, 0, 0, 60);
  const tin = context.createLinearGradient(-45, -45, 45, 45);
  tin.addColorStop(0, "#fff0b2");
  tin.addColorStop(0.45, "#e5b144");
  tin.addColorStop(1, "#a8701f");
  inked(context, tin, 6);
  for (let notch = 0; notch < 28; notch++) {
    const turn = (notch / 28) * FULL;
    context.beginPath();
    context.moveTo(Math.cos(turn) * 54, Math.sin(turn) * 54);
    context.lineTo(Math.cos(turn) * 59, Math.sin(turn) * 59);
    stroke(context, "rgba(80,44,10,0.7)", 2.6);
  }
  oval(context, 0, 0, 49);
  stroke(context, "rgba(80,44,10,0.65)", 3);
  for (const turn of [0, Math.PI]) {
    context.save();
    context.rotate(turn);
    context.beginPath();
    context.arc(0, 0, 42, -0.62, 0.32);
    stroke(context, "#b3263a", 7);
    shape(context, [
      [Math.cos(0.62) * 42, Math.sin(0.62) * 42],
      [Math.cos(0.3) * 31, Math.sin(0.3) * 31],
      [Math.cos(0.3) * 53, Math.sin(0.3) * 53],
    ]);
    context.fillStyle = "#b3263a";
    context.fill();
    context.restore();
  }
}

/** A jam jar from above: a checked cloth over its lid, with a string around it. */
function paintJar(context: Context): void {
  const random = cosmeticRandom(77);
  const cloth = (far: number) => {
    context.beginPath();
    for (let step = 0; step <= 40; step++) {
      const turn = (step / 40) * FULL;
      const wave = far + Math.sin(turn * 11) * 3.6 + (step === 40 ? 0 : random() * 1.2);
      context.lineTo(Math.cos(turn) * wave, Math.sin(turn) * wave);
    }
    context.closePath();
  };
  context.save();
  context.translate(3, 7);
  cloth(51);
  inked(context, "#6d1424", 6);
  context.restore();
  cloth(51);
  inked(context, "#fff3e2", 6);
  context.save();
  cloth(49);
  context.clip();
  context.rotate(0.3);
  context.fillStyle = "rgba(214,40,66,0.62)";
  for (let stripe = -4; stripe <= 4; stripe++) {
    context.fillRect(stripe * 17 - 4.5, -70, 9, 140);
    context.fillRect(-70, stripe * 17 - 4.5, 140, 9);
  }
  context.restore();
  oval(context, 0, 0, 37);
  stroke(context, LINE, 7);
  stroke(context, "#e8c98e", 3.4);
  oval(context, 0, 0, 33);
  const light = context.createRadialGradient(-12, -14, 4, 0, 0, 36);
  light.addColorStop(0, "rgba(255,255,255,0.55)");
  light.addColorStop(0.6, "rgba(255,255,255,0)");
  light.addColorStop(1, "rgba(60,8,24,0.3)");
  context.fillStyle = light;
  context.fill();
  // The bow of the string.
  for (const side of [-1, 1]) {
    oval(context, side * 11, 37, 9, 5.4, side * 0.5);
    stroke(context, LINE, 6);
    stroke(context, "#e8c98e", 3);
  }
}

function paintShadow(context: Context): void {
  const soft = context.createRadialGradient(0, 0, 18, 0, 0, 74);
  soft.addColorStop(0, "rgba(8,6,20,0.62)");
  soft.addColorStop(0.6, "rgba(8,6,20,0.4)");
  soft.addColorStop(1, "rgba(8,6,20,0)");
  context.fillStyle = soft;
  context.fillRect(-TRAP_HALF, -TRAP_HALF, SIDE, SIDE);
}

/** All pictures side by side. */
export function paintTraps(): HTMLCanvasElement {
  const paints: ((context: Context) => void)[] = [
    (context) => {
      paintSingle(context, "open");
    },
    (context) => {
      paintSingle(context, "awake");
    },
    (context) => {
      paintTwin(context, "open");
    },
    (context) => {
      paintTwin(context, "awake");
    },
    (context) => {
      paintRat(context, "open");
    },
    (context) => {
      paintRat(context, "awake");
    },
    (context) => {
      paintSingle(context, "shut");
    },
    (context) => {
      paintGiant(context, false);
    },
    (context) => {
      paintRat(context, "shut");
    },
    (context) => {
      paintGiant(context, true);
    },
    (context) => {
      cheese(context, 0, 6, 2.5);
    },
    (context) => {
      nut(context, 0, 2, 2.9, 0);
    },
    paintLid,
    paintJar,
    paintShadow,
    (context) => {
      paintLandingMark(context, 62, "rgba(42,20,24,0.75)");
    },
    (context) => {
      paintSingle(context, "caught");
    },
  ];
  return canvasOf(SIDE * TRAP_FRAME_COUNT, SIDE, 1.5, (context) => {
    paints.forEach((paint, index) => {
      context.save();
      context.translate((index - (TRAP_FRAME_COUNT - 1) / 2) * SIDE, 0);
      paint(context);
      context.restore();
    });
  });
}
