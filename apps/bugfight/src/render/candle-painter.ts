import { CANDLES } from "../content/candles.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FULL } from "./paint-canvas.ts";

/**
 * The painted pictures of the candlelight, from above: the iron wheel, and on one sheet the candles, their flames, the
 * drops of water, the wind with its leaves, and the eyes and the jaws of the dark. `candles-view.ts` draws them.
 */

type Context = CanvasRenderingContext2D;

const LINE = "#150d1c";

export const CANDLE_FRAMES = {
  lit: 0,
  out: 1,
  /** Three flames in turn: it flickers. */
  flame: [2, 3, 4],
  smoke: 5,
  drop: 6,
  ring: 7,
  shadow: 8,
  wind: 9,
  leaf: [10, 11],
  eyes: 12,
  jaw: 13,
  twinkle: 14,
  crack: 15,
} as const;
export const CANDLE_FRAME_COUNT = 16;
/** Half the side of a picture on the sheet, in field units. */
export const CANDLE_HALF = 64;
const SIDE = CANDLE_HALF * 2;

/** The side of the picture of the wheel. */
export const WHEEL_PICTURE = CANDLES.wheel.radius * 2 + 130;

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

/** Old iron: its dark edge, the metal, the rust and the light at its upper side. */
const IRON: readonly (readonly [string, number, number])[] = [
  [LINE, 25, 0],
  ["#4a4358", 17, 0],
  ["#6d6480", 9, -2],
  ["#a79cb8", 2.6, -5],
];

/** The wheel: a thick ring, six spokes with a curl, and the hub with the last link of its chain. */
export function paintWheel(): HTMLCanvasElement {
  const { radius, count } = CANDLES.wheel;
  return canvasOf(WHEEL_PICTURE, WHEEL_PICTURE, 1.2, (context) => {
    const random = cosmeticRandom(19);
    for (const [color, width, up] of IRON) {
      context.save();
      context.translate(0, up);
      for (let spoke = 0; spoke < count; spoke++) {
        context.save();
        // The spokes go to the places of the candles.
        context.rotate((spoke / count) * FULL);
        context.beginPath();
        context.moveTo(0, -30);
        context.lineTo(0, -radius);
        stroke(context, color, width * 0.72);
        for (const side of [-1, 1]) {
          context.beginPath();
          context.moveTo(0, -radius * 0.86);
          context.bezierCurveTo(
            ...([side * 60, -radius * 0.8, side * 66, -radius * 0.5] as const),
            ...([side * 30, -radius * 0.52] as const),
          );
          context.bezierCurveTo(
            ...([side * 14, -radius * 0.54, side * 18, -radius * 0.66] as const),
            ...([side * 33, -radius * 0.64] as const),
          );
          stroke(context, color, width * 0.46);
        }
        context.restore();
      }
      oval(context, 0, 0, radius);
      stroke(context, color, width);
      oval(context, 0, 0, 62);
      stroke(context, color, width * 0.66);
      context.restore();
    }
    // Rivets and rust.
    for (let rivet = 0; rivet < 24; rivet++) {
      const turn = ((rivet + 0.5) / 24) * FULL;
      oval(context, Math.cos(turn) * radius, Math.sin(turn) * radius, 4.6);
      inked(context, rivet % 3 === 0 ? "#a5684a" : "#8d819e", 2.6);
    }
    for (let spot = 0; spot < 22; spot++) {
      const turn = random() * FULL;
      oval(context, Math.cos(turn) * radius, Math.sin(turn) * radius, 4 + random() * 7, 3, turn);
      context.fillStyle = "rgba(164,92,58,0.5)";
      context.fill();
    }
    oval(context, 0, 0, 34);
    inked(context, "#554c66", 7);
    oval(context, -3, -4, 23);
    inked(context, "#7a708d", 3);
    for (const [wide, color] of [
      [13, LINE],
      [6.5, "#a79cb8"],
    ] as const) {
      context.beginPath();
      context.ellipse(0, 0, 8, 15, 0.5, 0, FULL);
      stroke(context, color, wide);
    }
  });
}

/** A thick candle in its iron cup, with runs of wax. */
function candle(context: Context, lit: boolean): void {
  oval(context, 2, 4, 43);
  inked(context, "#332b42", 5);
  oval(context, 0, 0, 42);
  const cup = context.createLinearGradient(-30, -34, 30, 34);
  cup.addColorStop(0, "#9a8fae");
  cup.addColorStop(0.5, "#655b79");
  cup.addColorStop(1, "#3c344d");
  inked(context, cup, 6);
  oval(context, 0, 0, 33);
  stroke(context, LINE, 4);
  context.beginPath();
  const wax = cosmeticRandom(lit ? 4 : 9);
  for (let step = 0; step <= 14; step++) {
    const turn = (step / 14) * FULL;
    const far = 25 + (step % 3 === 0 && step !== 14 ? 7 + wax() * 4 : 0);
    const at = [Math.cos(turn) * far, Math.sin(turn) * far] as const;
    if (step === 0) context.moveTo(...at);
    else {
      const half = turn - FULL / 28;
      context.quadraticCurveTo(Math.cos(half) * 27, Math.sin(half) * 27, ...at);
    }
  }
  context.closePath();
  const body = context.createRadialGradient(-4, -5, 3, 0, 0, 32);
  body.addColorStop(0, lit ? "#fff4c8" : "#d9d2dc");
  body.addColorStop(0.55, lit ? "#ffdf95" : "#aaa2b8");
  body.addColorStop(1, lit ? "#e8a951" : "#7d7590");
  inked(context, body, 5);
  oval(context, 0, 0, 14);
  context.fillStyle = lit ? "#fff0b5" : "#8a829c";
  context.fill();
  context.strokeStyle = lit ? "rgba(200,120,40,0.6)" : "rgba(60,50,80,0.7)";
  context.lineWidth = 2.6;
  context.stroke();
  context.beginPath();
  context.moveTo(0, 5);
  context.quadraticCurveTo(3, 0, 1, -8);
  stroke(context, LINE, 5.4);
  if (lit) return;
  oval(context, 1, -8, 3.4);
  context.fillStyle = "#6a5a6e";
  context.fill();
}

/** A flame that points up. Three forms: `bend` moves its tip. */
function flame(context: Context, bend: number): void {
  const form = (size: number, lower: number) => {
    context.beginPath();
    context.moveTo(bend * size, -52 * size + lower);
    context.bezierCurveTo(
      ...([8 * size + bend * 0.4, -28 * size + lower, 26 * size, -12 * size + lower] as const),
      ...([23 * size, 8 * size + lower] as const),
    );
    context.bezierCurveTo(
      ...([21 * size, 24 * size + lower, -21 * size, 24 * size + lower] as const),
      ...([-23 * size, 8 * size + lower] as const),
    );
    context.bezierCurveTo(
      ...([-26 * size, -10 * size + lower, -7 * size + bend * 0.4, -22 * size + lower] as const),
      ...([bend * size, -52 * size + lower] as const),
    );
  };
  form(1, 0);
  context.fillStyle = "#f08a1d";
  context.fill();
  stroke(context, "#8a3d0e", 4.4);
  form(0.78, 4);
  context.fillStyle = "#ffb92e";
  context.fill();
  form(0.54, 8);
  context.fillStyle = "#ffe678";
  context.fill();
  form(0.3, 12);
  context.fillStyle = "#fffbe2";
  context.fill();
}

function smoke(context: Context): void {
  for (const [color, width] of [
    ["rgba(30,22,50,0.5)", 15],
    ["rgba(196,190,220,0.85)", 8],
  ] as const) {
    context.beginPath();
    context.moveTo(0, 46);
    context.bezierCurveTo(-26, 22, 26, 4, 0, -16);
    context.bezierCurveTo(-18, -30, 2, -46, 14, -40);
    stroke(context, color, width);
  }
}

/** A large drop of water, as it falls to the floor: round, with a light edge and two glints. */
function drop(context: Context): void {
  context.beginPath();
  context.moveTo(0, -54);
  context.bezierCurveTo(14, -30, 40, -12, 40, 14);
  context.bezierCurveTo(40, 38, 22, 50, 0, 50);
  context.bezierCurveTo(-22, 50, -40, 38, -40, 14);
  context.bezierCurveTo(-40, -12, -14, -30, 0, -54);
  const water = context.createRadialGradient(-12, -2, 4, 0, 12, 46);
  water.addColorStop(0, "#d9f4ff");
  water.addColorStop(0.45, "#7cc4ee");
  water.addColorStop(1, "#2e6fae");
  inked(context, water, 7);
  context.beginPath();
  context.arc(0, 12, 29, 0.35, 1.5);
  stroke(context, "rgba(220,246,255,0.8)", 5);
  oval(context, -15, 0, 8, 13, 0.4);
  context.fillStyle = "#ffffff";
  context.fill();
}

/** The ring of the place where a drop lands: painted strokes with round ends. */
function ring(context: Context): void {
  for (let part = 0; part < 6; part++) {
    const from = (part / 6) * FULL;
    context.beginPath();
    context.arc(0, 0, 50 + (part % 2) * 2, from, from + 0.72);
    stroke(context, "rgba(30,8,26,0.8)", 13);
    stroke(context, "#ffffff", 7.5);
  }
}

function shadow(context: Context): void {
  const soft = context.createRadialGradient(0, 0, 10, 0, 0, 60);
  soft.addColorStop(0, "rgba(6,4,18,0.7)");
  soft.addColorStop(0.55, "rgba(6,4,18,0.42)");
  soft.addColorStop(1, "rgba(6,4,18,0)");
  context.fillStyle = soft;
  context.fillRect(-CANDLE_HALF, -CANDLE_HALF, SIDE, SIDE);
}

/** Two waves of air that go to the right, thin at their end, with a curl at the front. */
function wind(context: Context): void {
  for (const [y, from, curl] of [
    [-10, -56, 1],
    [14, -38, -1],
  ] as const) {
    const path = () => {
      context.beginPath();
      context.moveTo(from, y);
      context.bezierCurveTo(from + 30, y - 9, 8, y + 9, 34, y - 2);
      context.bezierCurveTo(52, y - 8 * curl, 50, y - 22 * curl, 36, y - 18 * curl);
    };
    path();
    stroke(context, "rgba(36,30,66,0.35)", 8);
    path();
    stroke(context, "rgba(232,238,255,0.95)", 4);
  }
}

/** A dead leaf that the air carries. */
function leaf(context: Context, color: string, light: string): void {
  context.beginPath();
  context.moveTo(0, -44);
  context.bezierCurveTo(32, -26, 30, 18, 4, 38);
  context.bezierCurveTo(-28, 22, -34, -22, 0, -44);
  inked(context, color, 6);
  context.beginPath();
  context.moveTo(0, -36);
  context.quadraticCurveTo(-5, 0, 4, 54);
  stroke(context, LINE, 6);
  stroke(context, light, 2.6);
  for (const [y, side] of [
    [-16, 1],
    [-4, -1],
    [10, 1],
  ] as const) {
    context.beginPath();
    context.moveTo(-1, y + 8);
    context.lineTo(side * 18, y - 5);
    stroke(context, light, 2.6);
  }
}

/** Two eyes that look out of the dark. */
function eyes(context: Context): void {
  for (const side of [-1, 1]) {
    context.save();
    context.translate(side * 25, 0);
    context.rotate(side * 0.28);
    oval(context, 0, 0, 20, 14);
    inked(context, "#ffe15c", 5);
    oval(context, 0, 1, 5, 12);
    context.fillStyle = LINE;
    context.fill();
    oval(context, -5, -5, 3.4, 2.6);
    context.fillStyle = "#fffce6";
    context.fill();
    context.restore();
  }
}

/** The upper jaw of the dark: a dark gum with crooked teeth that point down. */
function jaw(context: Context): void {
  context.beginPath();
  context.moveTo(-60, 0);
  context.bezierCurveTo(-50, -44, 50, -44, 60, 0);
  context.bezierCurveTo(34, -16, -34, -16, -60, 0);
  inked(context, "#3a2060", 6);
  const random = cosmeticRandom(3);
  for (let tooth = 0; tooth < 7; tooth++) {
    const x = -46 + tooth * 15.4;
    const y = -12 + Math.abs(tooth - 3) * 3;
    context.beginPath();
    context.moveTo(x - 8, y - 2);
    context.quadraticCurveTo(x - 4, y + 10, x + (random() - 0.5) * 6, y + 25 + random() * 9);
    context.quadraticCurveTo(x + 5, y + 10, x + 8, y - 2);
    context.closePath();
    inked(context, "#fff6e8", 4.4);
  }
}

function twinkle(context: Context): void {
  context.beginPath();
  for (let point = 0; point < 8; point++) {
    const turn = (point / 8) * FULL - Math.PI / 2;
    const far = point % 2 === 0 ? 52 : 12;
    context.lineTo(Math.cos(turn) * far, Math.sin(turn) * far);
  }
  context.closePath();
  context.fillStyle = "#cfefff";
  context.fill();
  stroke(context, "rgba(80,140,190,0.6)", 3);
}

/** The crack in the wall: it opens to the right. */
function crack(context: Context): void {
  context.beginPath();
  context.moveTo(-64, -50);
  context.lineTo(-30, -30);
  context.lineTo(-38, -14);
  context.lineTo(12, -4);
  context.lineTo(-20, 8);
  context.lineTo(-8, 22);
  context.lineTo(-44, 24);
  context.lineTo(-64, 52);
  context.closePath();
  inked(context, "#0c0716", 7);
  context.beginPath();
  context.moveTo(-60, -44);
  context.lineTo(-33, -28);
  context.moveTo(-30, -12);
  context.lineTo(4, -5);
  stroke(context, "rgba(190,190,235,0.75)", 3);
}

/** All pictures side by side. */
export function paintCandles(): HTMLCanvasElement {
  const paints: ((context: Context) => void)[] = [
    (context) => {
      candle(context, true);
    },
    (context) => {
      candle(context, false);
    },
    ...[3, -8, 11].map((bend) => (context: Context) => {
      flame(context, bend);
    }),
    smoke,
    drop,
    ring,
    shadow,
    wind,
    (context) => {
      leaf(context, "#a5622f", "#e0a860");
    },
    (context) => {
      leaf(context, "#7a5a34", "#c8a86a");
    },
    eyes,
    jaw,
    twinkle,
    crack,
  ];
  return canvasOf(SIDE * CANDLE_FRAME_COUNT, SIDE, 2, (context) => {
    paints.forEach((paint, index) => {
      context.save();
      context.translate((index - (CANDLE_FRAME_COUNT - 1) / 2) * SIDE, 0);
      paint(context);
      context.restore();
    });
  });
}
