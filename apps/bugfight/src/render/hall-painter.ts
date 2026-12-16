import { fill, traceOval } from "./paint-canvas.ts";
import { away, between, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import hillPicture from "./pictures/queen-hill.webp?inline";

/**
 * The hall of the queen of the ants (see `court.ts`): her hill, a painted picture (`pictures/queen-hill.webp`, the
 * user's picture of 2026-12-15). It is a sandy hill of dug-out earth from above, with the cup of an acorn on its top as
 * her seat, and the entrance to the nest under the floor in its slope at the bottom right. Twigs, needles, stones and
 * the trails of the ants lie on it. The light comes from the top left, as in all forms of the nest. The edge of the
 * picture is soft: the hill goes into the sand of the floor (`nest-anthill-painter.ts`) with no hard edge.
 *
 * The units of the hill: the hill has about the radius `ENTRANCE_UNITS` around (0, 0), and y points down.
 */
export const ENTRANCE_UNITS = 100;

/** The pixels of the picture of the hill, and the pixels of its radius (`ENTRANCE_UNITS`). */
export const HILL_PICTURE = { url: hillPicture, pixels: 1024, radius: 450 };

/** The picture of the hill reaches this far from its middle, in its units: its soft edge lies on the sand. */
export const ENTRANCE_REACH = (HILL_PICTURE.pixels / 2 / HILL_PICTURE.radius) * ENTRANCE_UNITS;

/** A place of the picture of the hill (in its pixels) in the units of the hill. */
function fromPicture(x: number, y: number): Point {
  const scale = ENTRANCE_UNITS / HILL_PICTURE.radius;
  return { x: (x - HILL_PICTURE.pixels / 2) * scale, y: (y - HILL_PICTURE.pixels / 2) * scale };
}

/**
 * The points of the way of an ant out of the tunnel, in the units of the hill: deep in the dark of the tunnel of the
 * picture, at its mouth, and at the foot of the hill, where the trails of the picture go out to the bottom right.
 */
export const ENTRANCE_WAY = {
  deep: fromPicture(655, 640),
  rampTop: fromPicture(700, 720),
  rampFoot: fromPicture(750, 860),
};

/** The crumbs that the ants carry out of a nest: a little lighter and warmer than the earth. */
const CRUMB: Tone = { hue: 30, saturation: 26, lightness: 30 };

/**
 * Small crumbs of earth in a circle of the radius `reach` around `center` (and out of the circle of the radius
 * `from`): each a small lump, lit at its top left, with a shade at its bottom right. The stands of the workshops use
 * them.
 */
export function paintCrumbs(
  context: CanvasRenderingContext2D,
  random: () => number,
  center: Point,
  reach: number,
  count: number,
  [small, big]: [number, number],
  from = 0,
): void {
  const crumbs = Array.from({ length: count }, () => {
    const at = away(center, random() * 2 * Math.PI, from + (reach - from) * Math.sqrt(random()));
    return { at, size: between(random, small, big), lighter: between(random, -8, 10) };
  });
  fill(context, hsl(24, 30, 4, 0.45), () => {
    for (const { at, size } of crumbs) {
      traceOval(context, { x: at.x + size * 0.5, y: at.y + size * 0.6 }, size, size * 0.85, 0, 0);
    }
  });
  for (const lighter of [-8, 0, 8]) {
    fill(context, toneColor(CRUMB, lighter), () => {
      for (const crumb of crumbs) {
        if (Math.abs(crumb.lighter - lighter) <= 4) {
          traceOval(context, crumb.at, crumb.size, crumb.size * 0.85, 0, 0);
        }
      }
    });
  }
  fill(context, toneColor(CRUMB, 18, 0.55), () => {
    for (const { at, size } of crumbs) {
      traceOval(
        context,
        { x: at.x - size * 0.35, y: at.y - size * 0.4 },
        size * 0.4,
        size * 0.35,
        0,
        0,
      );
    }
  });
}
