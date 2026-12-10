import { cosmeticRandom } from "./cosmetic-random.ts";

/**
 * The painted burrow of the bullet ant (`burrow-view.ts`), seen from above: one picture, in the style of the piles of
 * the seed cracker and the giant leafcutter, but a hole. A soft ring of dug soil on the floor, a dark round hole (the
 * inner wall under the light, at the top left, is in the shade; the far inner wall, at the bottom right, gets a little
 * light), a rim of loose crumbs of earth around it with the light from the top left, and some crumbs farther out.
 */

/** The size of the picture in pixels, and the half axes of the hole in it. */
export const BURROW_PICTURE = { width: 640, height: 480, holeX: 150, holeY: 112 };

/** The colors of the crumbs of earth: in the light, in the middle and in the shade. */
const EARTH = [
  { lit: "#a08060", middle: "#6e5236", shade: "#3a2a1a" },
  { lit: "#8f7a62", middle: "#5e4c38", shade: "#2e241a" },
  { lit: "#b0906a", middle: "#7a5a3a", shade: "#40301e" },
];

/** Paints one crumb of earth: an uneven lump, lit at its top left, with its own small shade. */
function paintCrumb(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  kind: number,
  turn: number,
): void {
  const colors = EARTH[kind % EARTH.length] ?? {
    lit: "#a08060",
    middle: "#6e5236",
    shade: "#3a2a1a",
  };
  context.save();
  context.translate(x, y);
  context.rotate(turn);
  context.fillStyle = "rgba(10, 6, 2, 0.4)";
  context.beginPath();
  context.ellipse(size * 0.25, size * 0.3, size, size * 0.8, 0, 0, Math.PI * 2);
  context.fill();
  const gradient = context.createLinearGradient(-size, -size, size, size);
  gradient.addColorStop(0, colors.lit);
  gradient.addColorStop(0.5, colors.middle);
  gradient.addColorStop(1, colors.shade);
  context.fillStyle = gradient;
  context.strokeStyle = "rgba(20, 12, 6, 0.7)";
  context.lineWidth = 1.2;
  context.beginPath();
  // An uneven lump: six corners at uneven distances.
  for (let corner = 0; corner <= 6; corner++) {
    const angle = (corner / 6) * Math.PI * 2;
    const reach = size * (0.75 + 0.25 * Math.sin(corner * 2.3 + kind));
    const pointX = Math.cos(angle) * reach;
    const pointY = Math.sin(angle) * reach * 0.8;
    if (corner === 0) context.moveTo(pointX, pointY);
    else context.lineTo(pointX, pointY);
  }
  context.fill();
  context.stroke();
  context.restore();
}

/** Paints the whole burrow into a canvas of `BURROW_PICTURE`. */
export function paintBurrow(context: CanvasRenderingContext2D): void {
  const { width, height, holeX, holeY } = BURROW_PICTURE;
  const middleX = width / 2;
  const middleY = height / 2;
  const random = cosmeticRandom(53);

  // The ring of dug soil on the floor, softer to its edge.
  context.save();
  context.translate(middleX, middleY);
  context.scale(1, holeY / holeX);
  const soil = context.createRadialGradient(0, 0, holeX * 0.9, 0, 0, holeX * 1.9);
  soil.addColorStop(0, "rgba(96, 70, 44, 0.9)");
  soil.addColorStop(1, "rgba(96, 70, 44, 0)");
  context.fillStyle = soil;
  context.beginPath();
  context.arc(0, 0, holeX * 1.9, 0, Math.PI * 2);
  context.fill();
  context.restore();

  // The hole: black in its depth, dark brown at its edge.
  context.save();
  context.translate(middleX, middleY);
  context.scale(1, holeY / holeX);
  const depth = context.createRadialGradient(0, 0, holeX * 0.15, 0, 0, holeX);
  depth.addColorStop(0, "#020101");
  depth.addColorStop(0.65, "#0c0705");
  depth.addColorStop(1, "#2a1c12");
  context.fillStyle = depth;
  context.beginPath();
  context.arc(0, 0, holeX, 0, Math.PI * 2);
  context.fill();
  // The far inner wall at the bottom right gets a little light; the near wall at the top left is in the shade.
  const wall = context.createLinearGradient(-holeX, -holeX, holeX, holeX);
  wall.addColorStop(0, "rgba(0, 0, 0, 0.6)");
  wall.addColorStop(0.55, "rgba(0, 0, 0, 0)");
  wall.addColorStop(1, "rgba(120, 86, 54, 0.45)");
  context.fillStyle = wall;
  context.beginPath();
  context.arc(0, 0, holeX, 0, Math.PI * 2);
  context.fill();
  context.restore();

  // The rim of loose crumbs: from the back of the ring to its front, so that the near crumbs lie over the far ones.
  const crumbs = Array.from({ length: 150 }, () => ({
    angle: random() * Math.PI * 2,
    reach: 1 + random() * 0.38,
    size: 7 + random() * 9,
    kind: Math.floor(random() * 3),
    turn: random() * Math.PI * 2,
  })).sort((a, b) => Math.sin(a.angle) - Math.sin(b.angle));
  for (const crumb of crumbs) {
    const x = middleX + Math.cos(crumb.angle) * holeX * crumb.reach;
    const y = middleY + Math.sin(crumb.angle) * holeY * crumb.reach;
    // The crumbs near the hole are larger: the earth that she dug out lies there.
    const size = crumb.size * (1.5 - (crumb.reach - 1));
    paintCrumb(context, x, y, size, crumb.kind, crumb.turn);
  }

  // Some crumbs farther out on the floor.
  for (let index = 0; index < 40; index++) {
    const angle = random() * Math.PI * 2;
    const reach = 1.45 + random() * 0.5;
    const x = middleX + Math.cos(angle) * holeX * reach;
    const y = middleY + Math.sin(angle) * holeY * reach;
    paintCrumb(context, x, y, 4 + random() * 5, Math.floor(random() * 3), random() * Math.PI * 2);
  }
}
