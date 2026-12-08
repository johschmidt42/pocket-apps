import { cosmeticRandom } from "./cosmetic-random.ts";
import { context2d } from "./paint-canvas.ts";

/**
 * The painted clods of earth of the cave-in (`sim/cavein.ts`), seen from above: an irregular chunk of packed loam with
 * flat faces that break off at edges, light at its top left (the light of the scene) and dark at its bottom right,
 * cracks with a light rim, pebbles, fibres of roots, grains, and loose crumbs at its edge. The crumbs that fall use
 * small ones (`paintClodCanvas` with several seeds), the big clod a bigger one (`render/pictures.ts`). (The first clods
 * were smooth round balls with dots: the user found them not good.)
 */

type Point = { x: number; y: number };

/** The colors of the loam, from the lit face to the face in shade. */
const LIT = "#b08a62";
const MIDDLE = "#7a583c";
const SHADE = "#3e2a1a";
const CRACK = "#22150c";
const PEBBLE = "#8f897e";

/** The outline of the chunk: `corners` points around the middle, each at its own distance, a little rounded. */
function outline(random: () => number, middle: number, radius: number, corners: number): Point[] {
  return Array.from({ length: corners }, (_, index) => {
    const angle = (index / corners) * Math.PI * 2 + (random() - 0.5) * 0.35;
    const reach = radius * (0.72 + random() * 0.28);
    return { x: middle + Math.cos(angle) * reach, y: middle + Math.sin(angle) * reach };
  });
}

/** A path along the outline: straight faces with slightly rounded corners, as a broken clod. */
function trace(context: CanvasRenderingContext2D, points: Point[]): void {
  context.beginPath();
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length] ?? point;
    const middle = { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 };
    if (index === 0) context.moveTo(middle.x, middle.y);
    else context.quadraticCurveTo(point.x, point.y, middle.x, middle.y);
  });
  const first = points[0];
  const second = points[1];
  if (first !== undefined && second !== undefined) {
    context.quadraticCurveTo(first.x, first.y, (first.x + second.x) / 2, (first.y + second.y) / 2);
  }
  context.closePath();
}

/**
 * Paints a clod on a square canvas of `size` pixels. `seed` gives each clod its own shape. The clod fills most of the
 * canvas; the loose crumbs lie in the rest.
 */
export function paintClodCanvas(seed: number, size: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = context2d(canvas);
  const random = cosmeticRandom(seed);
  const middle = size / 2;
  const radius = size * 0.4;
  const points = outline(random, middle, radius, 9 + Math.floor(random() * 4));

  // Loose crumbs around the clod, with their own small shades.
  for (let index = 0; index < 14; index++) {
    const angle = random() * Math.PI * 2;
    const reach = radius * (1.02 + random() * 0.18);
    const x = middle + Math.cos(angle) * reach;
    const y = middle + Math.sin(angle) * reach;
    const bit = size * (0.012 + random() * 0.018);
    context.fillStyle = "rgba(20, 12, 6, 0.5)";
    context.beginPath();
    context.arc(x + bit * 0.4, y + bit * 0.5, bit, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = random() < 0.5 ? MIDDLE : LIT;
    context.beginPath();
    context.arc(x, y, bit, 0, Math.PI * 2);
    context.fill();
  }

  // The body: lit at the top left, in shade at the bottom right.
  const body = context.createLinearGradient(
    middle - radius,
    middle - radius,
    middle + radius,
    middle + radius,
  );
  body.addColorStop(0, LIT);
  body.addColorStop(0.45, MIDDLE);
  body.addColorStop(1, SHADE);
  context.fillStyle = body;
  trace(context, points);
  context.fill();

  context.save();
  trace(context, points);
  context.clip();
  // Flat faces: some wedges from a point near the middle to two corners, each a little lighter or darker.
  const hub = {
    x: middle - radius * 0.15 + random() * radius * 0.3,
    y: middle - radius * 0.15 + random() * radius * 0.3,
  };
  points.forEach((point, index) => {
    if (random() < 0.45) return;
    const next = points[(index + 1) % points.length] ?? point;
    const facing = (point.x + next.x) / 2 - middle + ((point.y + next.y) / 2 - middle);
    // A face that looks to the top left is lit, one that looks to the bottom right is in shade.
    context.fillStyle = facing < 0 ? "rgba(255, 230, 190, 0.12)" : "rgba(20, 10, 4, 0.22)";
    context.beginPath();
    context.moveTo(hub.x, hub.y);
    context.lineTo(point.x, point.y);
    context.lineTo(next.x, next.y);
    context.closePath();
    context.fill();
  });
  // Grains of the loam: light and dark specks.
  for (let index = 0; index < size * 1.6; index++) {
    const x = middle + (random() * 2 - 1) * radius;
    const y = middle + (random() * 2 - 1) * radius;
    context.fillStyle = random() < 0.5 ? "rgba(230, 205, 170, 0.35)" : "rgba(20, 12, 6, 0.35)";
    context.fillRect(x, y, size * 0.008, size * 0.008);
  }
  // Cracks: dark lines that branch, each with a light rim on its lit side.
  for (let crack = 0; crack < 2 + Math.floor(random() * 2); crack++) {
    const start = points[Math.floor(random() * points.length)] ?? { x: middle, y: middle };
    let at = { x: start.x, y: start.y };
    const toward = Math.atan2(middle - start.y, middle - start.x);
    const line: Point[] = [at];
    for (let step = 0; step < 4; step++) {
      const angle = toward + (random() - 0.5) * 1.2;
      at = { x: at.x + Math.cos(angle) * radius * 0.22, y: at.y + Math.sin(angle) * radius * 0.22 };
      line.push(at);
    }
    for (const [color, width, shift] of [
      ["rgba(240, 215, 175, 0.45)", size * 0.012, size * 0.008],
      [CRACK, size * 0.016, 0],
    ] as const) {
      context.strokeStyle = color;
      context.lineWidth = width;
      context.lineJoin = "round";
      context.beginPath();
      line.forEach((point, index) => {
        if (index === 0) context.moveTo(point.x + shift, point.y + shift);
        else context.lineTo(point.x + shift, point.y + shift);
      });
      context.stroke();
    }
  }
  // Pebbles in the loam: gray, light at their top left, with a dark edge at their bottom right.
  for (let pebble = 0; pebble < 2 + Math.floor(random() * 3); pebble++) {
    const x = middle + (random() * 2 - 1) * radius * 0.6;
    const y = middle + (random() * 2 - 1) * radius * 0.6;
    const r = size * (0.025 + random() * 0.03);
    context.fillStyle = "rgba(20, 12, 6, 0.6)";
    context.beginPath();
    context.ellipse(x + r * 0.25, y + r * 0.3, r, r * 0.8, random(), 0, Math.PI * 2);
    context.fill();
    const stone = context.createRadialGradient(x - r * 0.4, y - r * 0.4, 0, x, y, r);
    stone.addColorStop(0, "#d6d0c4");
    stone.addColorStop(1, PEBBLE);
    context.fillStyle = stone;
    context.beginPath();
    context.ellipse(x, y, r, r * 0.8, random(), 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  // Fibres of roots that stick out of the clod.
  context.strokeStyle = "#2e1c10";
  context.lineCap = "round";
  for (let fibre = 0; fibre < 2; fibre++) {
    const from = points[Math.floor(random() * points.length)] ?? { x: middle, y: middle };
    const angle = Math.atan2(from.y - middle, from.x - middle) + (random() - 0.5) * 0.8;
    context.lineWidth = size * 0.012;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.quadraticCurveTo(
      from.x + Math.cos(angle + 0.5) * radius * 0.15,
      from.y + Math.sin(angle + 0.5) * radius * 0.15,
      from.x + Math.cos(angle) * radius * 0.28,
      from.y + Math.sin(angle) * radius * 0.28,
    );
    context.stroke();
  }
  // A light rim along the faces at the top left, and a dark one at the bottom right: the clod has volume.
  context.lineWidth = size * 0.02;
  context.strokeStyle = "rgba(255, 235, 200, 0.35)";
  context.save();
  context.beginPath();
  context.rect(0, 0, middle, middle);
  context.clip();
  trace(context, points);
  context.stroke();
  context.restore();
  context.strokeStyle = "rgba(15, 8, 3, 0.55)";
  context.save();
  context.beginPath();
  context.rect(middle, middle, middle, middle);
  context.clip();
  trace(context, points);
  context.stroke();
  context.restore();
  return canvas;
}
