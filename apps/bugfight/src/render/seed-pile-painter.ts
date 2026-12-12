import { cosmeticRandom } from "./cosmetic-random.ts";

/**
 * The painted pile of grains of the seed cracker (`seed-pile-view.ts`), seen from above: one picture. A soft shade on
 * the floor, a mound of loose grains with the light from the top left, many grains over it (the high grains at its
 * middle are larger and lighter, the grains at its foot smaller and darker), and some grains that rolled off. The
 * grains are of four kinds, as in a real store of harvester ants: golden wheat, pale barley, dark seeds and a few
 * striped sunflower seeds.
 */

/** The size of the picture in pixels, and the half axes of the foot of the pile in it. */
export const PILE_PICTURE = { width: 1024, height: 640, footX: 430, footY: 225 };

/** A kind of grain: its color in the light, in the middle and in the shade, and its length and width in pixels. */
type GrainKind = {
  lit: string;
  middle: string;
  shade: string;
  length: number;
  width: number;
  stripes: boolean;
  /** Its share of all grains. */
  share: number;
};

const KINDS: GrainKind[] = [
  {
    lit: "#f6d58a",
    middle: "#d9a955",
    shade: "#7a4c1c",
    length: 42,
    width: 24,
    stripes: false,
    share: 0.55,
  },
  {
    lit: "#fbe8b4",
    middle: "#e3c27c",
    shade: "#8f6a34",
    length: 46,
    width: 21,
    stripes: false,
    share: 0.22,
  },
  {
    lit: "#b07a46",
    middle: "#7a4a22",
    shade: "#3a210e",
    length: 30,
    width: 22,
    stripes: false,
    share: 0.16,
  },
  {
    lit: "#5e4a3a",
    middle: "#2e231c",
    shade: "#140e0a",
    length: 44,
    width: 22,
    stripes: true,
    share: 0.07,
  },
];

/** The direction of the light: from the top left (in the picture, y goes down). */
const LIGHT = { x: -0.62, y: -0.78 };

/** A kind of grain by a random number from 0 to 1, by the shares. */
function kindOf(roll: number): GrainKind {
  let sum = 0;
  for (const kind of KINDS) {
    sum += kind.share;
    if (roll < sum) return kind;
  }
  return (
    KINDS[0] ?? {
      lit: "#ffffff",
      middle: "#cccccc",
      shade: "#333333",
      length: 30,
      width: 16,
      stripes: false,
      share: 1,
    }
  );
}

/** A color: red, green and blue from 0 to 255, and the alpha from 0 to 1. */
type Rgba = readonly [number, number, number, number];

/** The color of "#rrggbb". */
function rgbaOf(hex: string): Rgba {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255, 1];
}

/**
 * A color `light` times as bright, as the CSS filter "brightness": 0 is black, 1 keeps it. The painter does not use the
 * filter: a filter on each of the many grains stopped the game for some seconds at the start of the boss fight (the
 * user, 2026-12-12).
 */
function lit([red, green, blue, alpha]: Rgba, light: number): string {
  const part = (value: number) => String(Math.min(255, Math.round(value * light)));
  return `rgba(${part(red)}, ${part(green)}, ${part(blue)}, ${String(alpha)})`;
}

/** Paints one grain at (x, y), turned by `angle`, `size` times its length, `light` times its brightness. */
function paintGrain(
  context: CanvasRenderingContext2D,
  kind: GrainKind,
  x: number,
  y: number,
  angle: number,
  size: number,
  light: number,
): void {
  const halfLength = (kind.length / 2) * size;
  const halfWidth = (kind.width / 2) * size;
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  // Its own small shade on the grains under it, toward the bottom right.
  context.fillStyle = lit([20, 10, 4, 0.35], light);
  context.beginPath();
  context.ellipse(2.5 * size, 3 * size, halfWidth, halfLength, 0, 0, Math.PI * 2);
  context.fill();
  const gradient = context.createLinearGradient(-halfWidth, -halfLength, halfWidth, halfLength);
  gradient.addColorStop(0, lit(rgbaOf(kind.lit), light));
  gradient.addColorStop(0.5, lit(rgbaOf(kind.middle), light));
  gradient.addColorStop(1, lit(rgbaOf(kind.shade), light));
  context.fillStyle = gradient;
  context.strokeStyle = lit([40, 22, 8, 0.8], light);
  context.lineWidth = 1.4;
  context.beginPath();
  context.ellipse(0, 0, halfWidth, halfLength, 0, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  if (kind.stripes) {
    // A sunflower seed: pale stripes along it.
    context.strokeStyle = lit([236, 222, 196, 0.8], light);
    context.lineWidth = 1.6 * size;
    for (const across of [-0.45, 0, 0.45]) {
      context.beginPath();
      context.moveTo(across * halfWidth, -halfLength * 0.8);
      context.lineTo(across * halfWidth * 0.8, halfLength * 0.8);
      context.stroke();
    }
  } else {
    // The crease along the grain.
    context.strokeStyle = lit([70, 40, 14, 0.7], light);
    context.lineWidth = 1.5 * size;
    context.beginPath();
    context.moveTo(0, -halfLength * 0.78);
    context.quadraticCurveTo(halfWidth * 0.2, 0, 0, halfLength * 0.78);
    context.stroke();
  }
  // A small shine at the top left.
  context.fillStyle = lit([255, 248, 220, 0.7], light);
  context.beginPath();
  context.ellipse(
    -halfWidth * 0.35,
    -halfLength * 0.4,
    halfWidth * 0.22,
    halfLength * 0.28,
    0,
    0,
    Math.PI * 2,
  );
  context.fill();
  context.restore();
}

/** The light on the mound at a place: more at its top and at its side to the light, less at its foot in the shade. */
function lightAt(nx: number, ny: number, height: number): number {
  // The slope of the mound faces out from its middle: its normal leans that way, more at its foot.
  const facing = -(nx * LIGHT.x + ny * LIGHT.y);
  return 0.62 + 0.38 * height + 0.32 * facing * (1 - height * 0.5);
}

/** Paints the whole pile into a canvas of `PILE_PICTURE`. */
export function paintSeedPile(context: CanvasRenderingContext2D): void {
  const { width, height, footX, footY } = PILE_PICTURE;
  const middleX = width / 2;
  const middleY = height / 2 + 20;
  const random = cosmeticRandom(77);

  // The soft shade on the floor, toward the bottom right.
  context.save();
  context.translate(middleX + 30, middleY + 34);
  context.scale(1, footY / footX);
  const shade = context.createRadialGradient(0, 0, footX * 0.5, 0, 0, footX * 1.12);
  shade.addColorStop(0, "rgba(10, 6, 2, 0.55)");
  shade.addColorStop(1, "rgba(10, 6, 2, 0)");
  context.fillStyle = shade;
  context.beginPath();
  context.arc(0, 0, footX * 1.12, 0, Math.PI * 2);
  context.fill();
  context.restore();

  // The mound under the grains: it fills the gaps between them, lit at the top left.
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
  mound.addColorStop(0, "#c99a52");
  mound.addColorStop(0.55, "#8a5e2c");
  mound.addColorStop(1, "#3e2812");
  context.fillStyle = mound;
  context.beginPath();
  context.arc(0, 0, footX * 0.97, 0, Math.PI * 2);
  context.fill();
  context.restore();

  // The grains: from the foot of the pile to its top, so that the high grains lie over the low ones.
  const grains = Array.from({ length: 520 }, () => {
    const angle = random() * Math.PI * 2;
    const reach = Math.sqrt(random()) * 0.98;
    return {
      angle,
      reach,
      turn: random() * Math.PI * 2,
      size: 0.8 + 0.4 * random(),
      kind: random(),
    };
  }).sort((a, b) => b.reach - a.reach);
  for (const grain of grains) {
    const nx = Math.cos(grain.angle) * grain.reach;
    const ny = Math.sin(grain.angle) * grain.reach;
    const top = 1 - grain.reach * grain.reach;
    // A high grain is nearer to the camera: larger, and a little higher in the picture.
    const x = middleX + nx * footX;
    const y = middleY + ny * footY - top * 46;
    const size = grain.size * (0.85 + 0.4 * top);
    paintGrain(context, kindOf(grain.kind), x, y, grain.turn, size, lightAt(nx, ny, top));
  }

  // Some grains rolled off: they lie loose on the floor around the foot of the pile.
  for (let index = 0; index < 30; index++) {
    const angle = random() * Math.PI * 2;
    const reach = 1.02 + random() * 0.22;
    const x = middleX + Math.cos(angle) * reach * footX;
    const y = middleY + Math.sin(angle) * reach * footY;
    paintGrain(context, kindOf(random()), x, y, random() * Math.PI * 2, 0.8, 0.7);
  }

  // A soft light on the top of the pile, at its side to the light.
  context.save();
  context.globalCompositeOperation = "lighter";
  context.translate(middleX - footX * 0.25, middleY - footY * 0.45);
  context.scale(1, footY / footX);
  const glow = context.createRadialGradient(0, 0, 0, 0, 0, footX * 0.55);
  glow.addColorStop(0, "rgba(255, 220, 150, 0.22)");
  glow.addColorStop(1, "rgba(255, 220, 150, 0)");
  context.fillStyle = glow;
  context.beginPath();
  context.arc(0, 0, footX * 0.55, 0, Math.PI * 2);
  context.fill();
  context.restore();
}
