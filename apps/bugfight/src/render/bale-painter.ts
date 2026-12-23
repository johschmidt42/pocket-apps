import { cosmeticRandom } from "./cosmetic-random.ts";
import { context2d, FULL } from "./paint-canvas.ts";

/**
 * The straw of a bale, unrolled as a carpet: across is the length of the bale, down is the way around it. It is painted one
 * time. The shader winds it around the bale (`bales-view.ts`), so the bottom edge continues at the top edge. The straw lies
 * the way around, as in a real round bale. Dark hollows, a few green stalks, poppies and daisies show how the bale turns.
 */
export const STRAW_SIZE = { wide: 256, high: 512 };

const STRAWS = ["#8a6d3a", "#a5864a", "#bb9a58", "#c9aa68", "#d6bb7c", "#7a5d30", "#94773f"];
const GREENS = ["#6f7a3c", "#828a48"];

export function paintStraw(seed: number): HTMLCanvasElement {
  const { wide, high } = STRAW_SIZE;
  const random = cosmeticRandom(seed);
  const canvas = document.createElement("canvas");
  canvas.width = wide;
  canvas.height = high;
  const context = context2d(canvas);
  context.fillStyle = "#8f7340";
  context.fillRect(0, 0, wide, high);
  context.lineCap = "round";
  /** Paints a thing also at the other edges, if it goes over them. */
  const around = (y: number, room: number, paint: (at: number) => void) => {
    paint(y);
    if (y < room) paint(y + high);
    if (y > high - room) paint(y - high);
  };
  const pick = (list: readonly string[]) => list[Math.floor(random() * list.length)] ?? "#a5864a";

  // Hollows and swellings: the straw is not equally thick.
  for (let index = 0; index < 34; index++) {
    const x = random() * wide;
    const reach = 26 + random() * 46;
    const dark = random() < 0.55;
    around(random() * high, reach, (y) => {
      const spot = context.createRadialGradient(x, y, 0, x, y, reach);
      spot.addColorStop(0, dark ? "rgb(66 46 20 / 0.55)" : "rgb(222 192 126 / 0.4)");
      spot.addColorStop(1, "rgb(0 0 0 / 0)");
      context.fillStyle = spot;
      context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    });
  }
  // The straws: long and thin, with the way around, and a few across.
  for (let index = 0; index < 2600; index++) {
    const x = random() * wide;
    const long = 14 + random() * 44;
    const lean = (random() - 0.5) * (random() < 0.12 ? 34 : 9);
    context.strokeStyle = random() < 0.03 ? pick(GREENS) : pick(STRAWS);
    context.globalAlpha = 0.35 + random() * 0.55;
    context.lineWidth = 0.8 + random() * 1.5;
    around(random() * high, long, (y) => {
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(x + lean * 0.8, y + long / 2, x + lean, y + long);
      context.stroke();
    });
  }
  context.globalAlpha = 1;
  // The twine: thin dark lines around the bale, a little uneven.
  for (const part of [0.14, 0.38, 0.62, 0.86]) {
    for (const [color, thick, shift] of [
      ["rgb(52 34 14 / 0.6)", 4.5, 1.6],
      ["#c98f3e", 2, 0],
    ] as const) {
      context.strokeStyle = color;
      context.lineWidth = thick;
      context.beginPath();
      for (let y = -8; y <= high + 8; y += 8) {
        const x = part * wide + shift + 2.4 * Math.sin((y / high) * FULL * 3 + part * 9);
        context.lineTo(x, y);
      }
      context.stroke();
    }
  }
  // Flowers of the field that came into the straw: they go round with it.
  const flowers = [
    ...[0.24, 0.71, 0.5].map((x) => ({
      x,
      petals: 5,
      petal: "#a8402c",
      heart: "#33201a",
      size: 12,
    })),
    ...[0.79, 0.3].map((x) => ({ x, petals: 9, petal: "#ded6c2", heart: "#c79a34", size: 9 })),
  ];
  flowers.forEach(({ x, petals, petal, heart, size }, index) => {
    around(((index * 0.618 + 0.1) % 1) * high, size * 2, (y) => {
      context.fillStyle = petal;
      for (let one = 0; one < petals; one++) {
        const angle = (one / petals) * FULL;
        context.beginPath();
        context.ellipse(
          x * wide + Math.cos(angle) * size * 0.6,
          y + Math.sin(angle) * size * 0.6,
          size * 0.6,
          size * (petals > 5 ? 0.24 : 0.46),
          angle,
          0,
          FULL,
        );
        context.fill();
      }
      context.fillStyle = heart;
      context.beginPath();
      context.arc(x * wide, y, size * 0.3, 0, FULL);
      context.fill();
    });
  });
  return canvas;
}
