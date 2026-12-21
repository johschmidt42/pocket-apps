import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { paintLandingMark } from "./landing-mark.ts";
import { FULL } from "./paint-canvas.ts";

/**
 * The painted pictures of the Venus flytraps, from above, side by side on one sheet (`flytraps-view.ts`). A head lies along
 * +x: its stalk comes from the left, and its two lobes open to the top and to the bottom of the picture, red inside and
 * green outside, with long teeth at their rims. The heads in five steps from open to shut, the clay pot with its rosette,
 * the stalk, a soft shadow, the flecks of a snap, the lump of a caught enemy, the drops of nectar, and the mark of a bite.
 * No outlines: soft volume, as the painted figures have. The light comes from the top left; a head turns, so its light is
 * even, and the sprites add the shade at the bottom right (`gloss` of the batch).
 */

type Context = CanvasRenderingContext2D;

/** The pictures on the sheet. */
export const FLYTRAP_FRAMES = {
  /** The heads come first, from open (picture 0) to shut (picture 4): see `HEAD_OPENNESS`. */
  pot: 5,
  stalk: 6,
  shadow: 7,
  fleckGreen: 8,
  fleckRed: 9,
  lump: 10,
  nectar: 11,
  mark: 12,
} as const;
export const FLYTRAP_FRAME_COUNT = 13;
/** How far each head of `heads` is open, from 1 to 0. */
export const HEAD_OPENNESS = [1, 0.72, 0.46, 0.22, 0] as const;
/** Half the side of a picture, in field units. */
export const FLYTRAP_HALF = 80;
const SIDE = FLYTRAP_HALF * 2;

const GREEN = { light: "#93b257", base: "#668f3a", dark: "#3c5f28", deep: "#28421f" };
const RED = { light: "#a8473a", base: "#86282a", dark: "#561a1f" };
const TOOTH = { base: "#7ea446", tip: "#d9d68a" };
const CLAY = {
  light: "#d98c5c",
  base: "#b5683f",
  dark: "#7c4127",
  soil: "#3a2a20",
  soilDark: "#261b15",
};

/** The length of a head along its midrib, and the most width of one open lobe. */
const LONG = 60;
const WIDE = 50;

/** A point on the rim of a lobe: `part` goes from 0 (the base, at the stalk) to 1 (the tip). */
function rim(
  part: number,
  width: number,
  side: 1 | -1,
): { x: number; y: number; nx: number; ny: number } {
  const angle = Math.PI * (1 - part);
  const x = Math.cos(angle) * LONG;
  // The lobe is widest a little before its middle, as a kidney.
  const y = side * Math.sin(angle) * width * (1 + 0.12 * Math.sin(angle * 2));
  const nx = Math.cos(angle) / LONG;
  const ny = (side * Math.sin(angle)) / Math.max(width, 1);
  const length = Math.hypot(nx, ny);
  return { x, y, nx: nx / length, ny: ny / length };
}

function traceLobe(context: Context, width: number, side: 1 | -1, inset = 0): void {
  context.beginPath();
  context.moveTo(-LONG + inset, 0);
  for (let step = 1; step <= 40; step++) {
    const point = rim(step / 40, Math.max(width - inset, 0.5), side);
    context.lineTo(point.x * (1 - inset / LONG), point.y);
  }
  context.closePath();
}

/** The teeth (cilia) along the rim of a lobe. Open, they stand out. Shut, they cross the seam and lock. */
function teeth(context: Context, width: number, side: 1 | -1, open: number, seed: number): void {
  const random = cosmeticRandom(seed);
  for (let index = 0; index < 15; index++) {
    const part = 0.1 + (index / 14) * 0.82;
    const at = rim(part, width, side);
    // Shut, they are a short fringe that locks over the seam.
    const long = (15 + 7 * Math.sin(part * Math.PI) + random() * 3) * (0.5 + 0.5 * open);
    // Open: along the normal of the rim. Shut: slanted over the seam to the other side.
    const toward = {
      x: at.nx * open + (1 - open) * 0.6,
      y: at.ny * open - (1 - open) * side,
    };
    const length = Math.hypot(toward.x, toward.y) || 1;
    const bend = (random() - 0.5) * 0.35;
    const end = {
      x: at.x + (toward.x / length) * long + bend * 6,
      y: at.y + (toward.y / length) * long,
    };
    const gradient = context.createLinearGradient(at.x, at.y, end.x, end.y);
    gradient.addColorStop(0, TOOTH.base);
    gradient.addColorStop(1, TOOTH.tip);
    context.strokeStyle = gradient;
    context.lineWidth = 2.2;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(at.x, at.y);
    context.quadraticCurveTo((at.x + end.x) / 2 + bend * 8, (at.y + end.y) / 2, end.x, end.y);
    context.stroke();
  }
}

/** The width of the rim of an open lobe from the midrib (the teeth stand there), and of the outer side of a shut one. */
const rimWidth = (open: number) => 4 + (WIDE - 4) * open;
const bulgeOf = (open: number) => 26 * Math.pow(1 - open, 0.8);

/**
 * One lobe at this openness: its green outer side, which bulges out of a lobe that closes, and its red inner side with
 * the small trigger hairs.
 */
function lobe(context: Context, open: number, side: 1 | -1): void {
  const width = rimWidth(open);
  const bulge = bulgeOf(open);
  if (bulge > width) {
    traceLobe(context, bulge, side);
    const outer = context.createLinearGradient(0, 0, 0, side * bulge);
    outer.addColorStop(0, GREEN.base);
    outer.addColorStop(0.45, GREEN.light);
    outer.addColorStop(1, GREEN.dark);
    context.fillStyle = outer;
    context.fill();
  }
  if (width < 8) return;
  traceLobe(context, width, side);
  const rimColor = context.createLinearGradient(0, 0, 0, side * width);
  rimColor.addColorStop(0, GREEN.base);
  rimColor.addColorStop(1, GREEN.dark);
  context.fillStyle = rimColor;
  context.fill();
  // The red inside, lightest in the middle of the lobe, with a green edge at the rim.
  traceLobe(context, width, side, 5);
  const inside = context.createRadialGradient(
    2,
    side * width * 0.4,
    2,
    0,
    side * width * 0.35,
    LONG,
  );
  inside.addColorStop(0, RED.light);
  inside.addColorStop(0.5, RED.base);
  inside.addColorStop(1, RED.dark);
  context.fillStyle = inside;
  context.fill();
  // Three trigger hairs on each lobe.
  for (const [x, part] of [
    [-18, 0.35],
    [6, 0.48],
    [26, 0.32],
  ] as const) {
    context.fillStyle = "rgba(40, 10, 14, 0.5)";
    context.beginPath();
    context.ellipse(x, side * width * part, 1.7, 1.7 * open + 0.4, 0, 0, FULL);
    context.fill();
  }
}

/** A head at this openness, from 1 (open) to 0 (shut). */
function paintHead(context: Context, open: number): void {
  // The short neck where the stalk joins.
  context.fillStyle = GREEN.base;
  context.beginPath();
  context.ellipse(-LONG - 4, 0, 10, 7, 0, 0, FULL);
  context.fill();
  for (const side of [1, -1] as const) lobe(context, open, side);
  // The midrib along the hinge: a dark groove with a soft light ridge.
  context.strokeStyle = `rgba(52, 30, 24, ${String(0.35 + 0.35 * (1 - open))})`;
  context.lineWidth = 3.4;
  context.beginPath();
  context.moveTo(-LONG + 5, 0);
  context.lineTo(LONG - 5, 0);
  context.stroke();
  if (open < 0.5) {
    // Between the rims that meet, the red inside still shows a little.
    context.strokeStyle = `rgba(150, 52, 44, ${String(0.75 * (1 - open * 2))})`;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-LONG + 8, 0);
    context.lineTo(LONG - 8, 0);
    context.stroke();
  }
  for (const side of [1, -1] as const)
    teeth(context, rimWidth(open), side, open, side === 1 ? 7 : 13);
}

/** The clay pot from above: its rim, the dark wet soil with moss, and a small rosette of young traps on it. */
function paintPot(context: Context): void {
  const outer = 46;
  const rimGradient = context.createRadialGradient(-14, -14, 8, 0, 0, outer);
  rimGradient.addColorStop(0, CLAY.light);
  rimGradient.addColorStop(0.6, CLAY.base);
  rimGradient.addColorStop(1, CLAY.dark);
  context.fillStyle = rimGradient;
  context.beginPath();
  context.arc(0, 0, outer, 0, FULL);
  context.fill();
  // The light on the top left of the rim, and the shade in the pot.
  context.strokeStyle = "rgba(255, 214, 170, 0.45)";
  context.lineWidth = 3;
  context.beginPath();
  context.arc(0, 0, outer - 3, Math.PI * 0.95, Math.PI * 1.55);
  context.stroke();
  const soil = context.createRadialGradient(6, 6, 4, 0, 0, 37);
  soil.addColorStop(0, CLAY.soil);
  soil.addColorStop(1, CLAY.soilDark);
  context.fillStyle = soil;
  context.beginPath();
  context.arc(0, 0, 37, 0, FULL);
  context.fill();
  const random = cosmeticRandom(31);
  // Tufts of pale moss.
  for (let index = 0; index < 9; index++) {
    const angle = random() * FULL;
    const far = 10 + random() * 22;
    context.fillStyle = index % 2 === 0 ? "rgba(150, 176, 96, 0.8)" : "rgba(120, 150, 80, 0.75)";
    context.beginPath();
    context.ellipse(
      Math.cos(angle) * far,
      Math.sin(angle) * far,
      5 + random() * 3,
      4,
      angle,
      0,
      FULL,
    );
    context.fill();
  }
  // Young leaves of the rosette, each with a tiny trap.
  for (let index = 0; index < 5; index++) {
    const angle = (index / 5) * FULL + 0.5;
    const tip = { x: Math.cos(angle) * 30, y: Math.sin(angle) * 30 };
    context.strokeStyle = GREEN.base;
    context.lineWidth = 4.5;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(Math.cos(angle) * 4, Math.sin(angle) * 4);
    context.lineTo(tip.x * 0.8, tip.y * 0.8);
    context.stroke();
    context.fillStyle = RED.base;
    context.beginPath();
    context.ellipse(tip.x, tip.y, 6.5, 4.5, angle, 0, FULL);
    context.fill();
    context.fillStyle = GREEN.light;
    context.beginPath();
    context.ellipse(tip.x, tip.y, 6.5, 1.4, angle, 0, FULL);
    context.fill();
  }
}

/** The stalk across the whole picture: thick at the pot (left), thinner at the head, with a light ridge. */
function paintStalk(context: Context): void {
  const half = FLYTRAP_HALF;
  const body = context.createLinearGradient(0, -12, 0, 12);
  body.addColorStop(0, GREEN.light);
  body.addColorStop(0.45, GREEN.base);
  body.addColorStop(1, GREEN.deep);
  context.fillStyle = body;
  context.beginPath();
  context.moveTo(-half, -13);
  context.quadraticCurveTo(0, -9, half, -6);
  context.lineTo(half, 6);
  context.quadraticCurveTo(0, 9, -half, 13);
  context.closePath();
  context.fill();
  context.strokeStyle = "rgba(214, 226, 150, 0.6)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-half, -4);
  context.lineTo(half, -2);
  context.stroke();
}

function paintShadow(context: Context): void {
  const shade = context.createRadialGradient(0, 0, 4, 0, 0, 70);
  shade.addColorStop(0, "rgba(6, 14, 8, 0.5)");
  shade.addColorStop(0.6, "rgba(6, 14, 8, 0.22)");
  shade.addColorStop(1, "rgba(6, 14, 8, 0)");
  context.fillStyle = shade;
  context.beginPath();
  context.ellipse(0, 0, 76, 60, 0, 0, FULL);
  context.fill();
}

/** A fleck of a snap: a small torn bit with soft light. */
function paintFleck(context: Context, light: string, dark: string): void {
  const gradient = context.createRadialGradient(-12, -12, 4, 0, 0, 60);
  gradient.addColorStop(0, light);
  gradient.addColorStop(1, dark);
  context.fillStyle = gradient;
  context.beginPath();
  context.moveTo(-50, -20);
  context.quadraticCurveTo(-10, -62, 40, -36);
  context.quadraticCurveTo(66, 8, 30, 44);
  context.quadraticCurveTo(-30, 60, -56, 18);
  context.closePath();
  context.fill();
}

/** The lump of a caught enemy that presses against the shut lobes from inside. */
function paintLump(context: Context): void {
  const lump = context.createRadialGradient(-10, -10, 6, 0, 0, 60);
  lump.addColorStop(0, "rgba(170, 196, 104, 0.9)");
  lump.addColorStop(0.7, "rgba(84, 120, 50, 0.85)");
  lump.addColorStop(1, "rgba(40, 64, 30, 0)");
  context.fillStyle = lump;
  context.beginPath();
  context.ellipse(0, 0, 62, 50, 0, 0, FULL);
  context.fill();
}

/** Small drops of nectar on the open lobes: they shine when the trap is ready. In the frame of an open head. */
function paintNectar(context: Context): void {
  for (const [x, y, size] of [
    [-22, 22, 3.6],
    [4, 30, 3],
    [24, 18, 3.4],
    [-10, -26, 3.2],
    [16, -30, 3.8],
    [34, -14, 2.6],
  ] as const) {
    const drop = context.createRadialGradient(x - size * 0.3, y - size * 0.3, 0.2, x, y, size);
    drop.addColorStop(0, "rgba(255, 250, 236, 0.95)");
    drop.addColorStop(0.5, "rgba(255, 226, 210, 0.5)");
    drop.addColorStop(1, "rgba(255, 226, 210, 0)");
    context.fillStyle = drop;
    context.beginPath();
    context.arc(x, y, size, 0, FULL);
    context.fill();
  }
}

/** The sheet with all pictures side by side. */
export function paintFlytraps(): HTMLCanvasElement {
  const paints: ((context: Context) => void)[] = [
    ...HEAD_OPENNESS.map((open) => (context: Context) => {
      paintHead(context, open);
    }),
    paintPot,
    paintStalk,
    paintShadow,
    (context) => {
      paintFleck(context, GREEN.light, GREEN.dark);
    },
    (context) => {
      paintFleck(context, RED.light, RED.dark);
    },
    paintLump,
    paintNectar,
    (context) => {
      paintLandingMark(context, 66, "rgba(42, 20, 24, 0.75)");
    },
  ];
  return canvasOf(SIDE * FLYTRAP_FRAME_COUNT, SIDE, 1.5, (context) => {
    paints.forEach((paint, index) => {
      context.save();
      context.translate((index - (FLYTRAP_FRAME_COUNT - 1) / 2) * SIDE, 0);
      paint(context);
      context.restore();
    });
  });
}
