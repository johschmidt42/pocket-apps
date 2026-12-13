import { cosmeticRandom } from "./cosmetic-random.ts";

/**
 * The painted pile of cut leaves of the giant leafcutter (`leaf-pile-view.ts`), seen from above: one picture, in the
 * style of the pile of grains of the seed cracker (`seed-pile-painter.ts`). A soft shade on the floor, a dark mound
 * under the leaves, many pieces of leaves over it with the light from the top left (the high pieces at its middle are
 * larger and lighter, the pieces at its foot smaller and darker), and some pieces that fell off. The pieces are the half
 * moons that leafcutter ants cut out of leaves: fresh green, yellow green, some old and brown, and a few red ones.
 */

/** The size of the picture in pixels, and the half axes of the foot of the pile in it. */
export const LEAF_PILE_PICTURE = { width: 1024, height: 640, footX: 440, footY: 230 };

/** A kind of leaf: its color in the light, in the middle and in the shade, and the color of its veins. */
type LeafKind = { lit: string; middle: string; shade: string; vein: string; share: number };

const KINDS: LeafKind[] = [
  { lit: "#a8de6a", middle: "#6aa83d", shade: "#2c4a1c", vein: "#d8f2b0", share: 0.5 },
  { lit: "#d6e36a", middle: "#9fb43a", shade: "#4a5418", vein: "#f0f5c0", share: 0.22 },
  { lit: "#7fc27a", middle: "#3f7f44", shade: "#173a1e", vein: "#b8e0b0", share: 0.16 },
  { lit: "#d9a25a", middle: "#9a6a2e", shade: "#4a2e12", vein: "#f2d6a8", share: 0.08 },
  { lit: "#e27a5a", middle: "#a8402a", shade: "#4e1a10", vein: "#f6c0a8", share: 0.04 },
];

/** The direction of the light: from the top left (in the picture, y goes down). */
const LIGHT = { x: -0.62, y: -0.78 };

/** A kind of leaf by a random number from 0 to 1, by the shares. */
function kindOf(roll: number): LeafKind {
  let sum = 0;
  for (const kind of KINDS) {
    sum += kind.share;
    if (roll < sum) return kind;
  }
  return KINDS[0] ?? { lit: "#fff", middle: "#ccc", shade: "#333", vein: "#eee", share: 1 };
}

/**
 * A color of `#rrggbb` with `light` times its brightness. No `context.filter`: the browser makes a layer of the whole
 * canvas for each piece then, and the game stood still for 1.8 seconds at the start of the fight (2026-12-13).
 */
export function withLight(color: string, light: number): string {
  const channel = (from: number) =>
    String(Math.min(Math.round(parseInt(color.slice(from, from + 2), 16) * light), 255));
  return `rgb(${channel(1)}, ${channel(3)}, ${channel(5)})`;
}

/**
 * Paints one cut piece of a leaf at (x, y), turned by `angle`, `size` times its size, `light` times its brightness: a
 * half moon (the round edge is the edge of the leaf, the straight edge is the cut of the jaws), with a midrib and side
 * veins.
 */
function paintPiece(
  context: CanvasRenderingContext2D,
  kind: LeafKind,
  x: number,
  y: number,
  angle: number,
  size: number,
  light: number,
): void {
  const radius = 44 * size;
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  // Its own small shade on the pieces under it, toward the bottom right.
  context.fillStyle = "rgba(6, 14, 4, 0.35)";
  context.beginPath();
  context.ellipse(4 * size, 5 * size, radius, radius * 0.85, 0, Math.PI, Math.PI * 2);
  context.fill();
  // The half moon: a round edge with small teeth, and a cut edge that bends in a little.
  const gradient = context.createLinearGradient(-radius, -radius, radius, radius * 0.3);
  gradient.addColorStop(0, withLight(kind.lit, light));
  gradient.addColorStop(0.55, withLight(kind.middle, light));
  gradient.addColorStop(1, withLight(kind.shade, light));
  context.fillStyle = gradient;
  context.strokeStyle = "rgba(12, 24, 8, 0.85)";
  context.lineWidth = 1.5;
  context.beginPath();
  const teeth = 14;
  for (let step = 0; step <= teeth; step++) {
    const turn = Math.PI + (step / teeth) * Math.PI;
    const edge = radius * (step % 2 === 0 ? 1 : 0.94);
    const pointX = Math.cos(turn) * edge;
    const pointY = Math.sin(turn) * edge * 0.85;
    if (step === 0) context.moveTo(pointX, pointY);
    else context.lineTo(pointX, pointY);
  }
  context.quadraticCurveTo(0, -radius * 0.18, -radius, 0);
  context.fill();
  context.stroke();
  // The midrib from the cut edge to the round edge, and side veins.
  context.strokeStyle = withLight(kind.vein, light);
  context.globalAlpha = 0.75;
  context.lineWidth = 1.6 * size;
  context.beginPath();
  context.moveTo(radius * 0.05, -radius * 0.08);
  context.lineTo(-radius * 0.1, -radius * 0.58);
  for (const side of [-1, 1]) {
    for (const along of [0.25, 0.45]) {
      context.moveTo(-radius * 0.05 * along, -radius * along);
      context.lineTo(side * radius * 0.5, -radius * (along + 0.18));
    }
  }
  context.stroke();
  context.restore();
}

/** The light on the mound at a place: more at its top and at its side to the light, less at its foot in the shade. */
function lightAt(nx: number, ny: number, height: number): number {
  const facing = -(nx * LIGHT.x + ny * LIGHT.y);
  return 0.6 + 0.4 * height + 0.3 * facing * (1 - height * 0.5);
}

/** Paints the whole pile into a canvas of `LEAF_PILE_PICTURE`. */
export function paintLeafPile(context: CanvasRenderingContext2D): void {
  const { width, height, footX, footY } = LEAF_PILE_PICTURE;
  const middleX = width / 2;
  const middleY = height / 2 + 20;
  const random = cosmeticRandom(91);

  // The soft shade on the floor, toward the bottom right.
  context.save();
  context.translate(middleX + 30, middleY + 34);
  context.scale(1, footY / footX);
  const shade = context.createRadialGradient(0, 0, footX * 0.5, 0, 0, footX * 1.12);
  shade.addColorStop(0, "rgba(4, 8, 2, 0.55)");
  shade.addColorStop(1, "rgba(4, 8, 2, 0)");
  context.fillStyle = shade;
  context.beginPath();
  context.arc(0, 0, footX * 1.12, 0, Math.PI * 2);
  context.fill();
  context.restore();

  // The mound under the leaves: dark and damp, it fills the gaps between them.
  context.save();
  context.translate(middleX, middleY);
  context.scale(1, footY / footX);
  const mound = context.createRadialGradient(
    -footX * 0.3,
    -footX * 0.35,
    footX * 0.05,
    0,
    0,
    footX,
  );
  mound.addColorStop(0, "#5a7a34");
  mound.addColorStop(0.55, "#2f4a1e");
  mound.addColorStop(1, "#142010");
  context.fillStyle = mound;
  context.beginPath();
  context.arc(0, 0, footX * 0.97, 0, Math.PI * 2);
  context.fill();
  context.restore();

  // The pieces: from the foot of the pile to its top, so that the high pieces lie over the low ones.
  const leaves = Array.from({ length: 190 }, () => ({
    angle: random() * Math.PI * 2,
    reach: Math.sqrt(random()) * 0.98,
    turn: random() * Math.PI * 2,
    size: 0.8 + 0.45 * random(),
    kind: random(),
  })).sort((a, b) => b.reach - a.reach);
  for (const leaf of leaves) {
    const nx = Math.cos(leaf.angle) * leaf.reach;
    const ny = Math.sin(leaf.angle) * leaf.reach;
    const top = 1 - leaf.reach * leaf.reach;
    // A high piece is nearer to the camera: larger, and a little higher in the picture.
    const x = middleX + nx * footX;
    const y = middleY + ny * footY - top * 50;
    const size = leaf.size * (0.85 + 0.45 * top);
    paintPiece(context, kindOf(leaf.kind), x, y, leaf.turn, size, lightAt(nx, ny, top));
  }

  // Some pieces fell off: they lie loose on the floor around the foot of the pile.
  for (let index = 0; index < 16; index++) {
    const angle = random() * Math.PI * 2;
    const reach = 1.02 + random() * 0.22;
    const x = middleX + Math.cos(angle) * reach * footX;
    const y = middleY + Math.sin(angle) * reach * footY;
    paintPiece(context, kindOf(random()), x, y, random() * Math.PI * 2, 0.75, 0.7);
  }

  // A soft light on the top of the pile, at its side to the light.
  context.save();
  context.globalCompositeOperation = "lighter";
  context.translate(middleX - footX * 0.25, middleY - footY * 0.45);
  context.scale(1, footY / footX);
  const glow = context.createRadialGradient(0, 0, 0, 0, 0, footX * 0.55);
  glow.addColorStop(0, "rgba(200, 255, 150, 0.18)");
  glow.addColorStop(1, "rgba(200, 255, 150, 0)");
  context.fillStyle = glow;
  context.beginPath();
  context.arc(0, 0, footX * 0.55, 0, Math.PI * 2);
  context.fill();
  context.restore();
}
