import { FIELD } from "../sim/field.ts";
import { between, clearOf, lineSpots, type Point, type Spot } from "./paint-shapes.ts";
import { smoothPath, trailAlong, type Trail } from "./workers.ts";

/**
 * The math of the painted garden only: the path, its stepping stones, the nest of the lawn ants and their trails, and
 * the places that the plants must keep free. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 * The math that all scenes use is in `paint-shapes.ts`.
 */

/** The lawn, the plants and the things on them repeat after this length. */
export const GARDEN_TILE = 1600;

/**
 * The middle of the garden path at the height `y`. The path swings to the left and to the right
 * of the middle of the field and fits at the seam.
 */
export function pathCenter(y: number, tile: number): number {
  const turn = (2 * Math.PI * y) / tile;
  return FIELD.width / 2 + 330 * Math.sin(turn + 1.3) + 110 * Math.sin(2 * turn + 4.1);
}

/** Half the width of the middle of the path, where the stones lie: no plant grows there. */
export const PATH_HALF = 70;

/** The flat stepping stones along the path, one after the other, at even distances. */
export function gardenStones(random: () => number, tile: number): Spot[] {
  const count = 8;
  return Array.from({ length: count }, (_, index) => {
    const y = ((index + 0.5 + between(random, -0.2, 0.2)) * tile) / count;
    return {
      center: { x: pathCenter(y, tile) + between(random, -24, 24), y },
      radius: between(random, 46, 62),
    };
  });
}

/** The large entrance of the nest of the lawn ants, at the start of both trails. */
const MAIN_HOLE: Spot = { center: { x: pathCenter(1060, GARDEN_TILE) + 108, y: 1060 }, radius: 24 };
/** The small entrance, at the end of the trail along the path. */
const SIDE_HOLE: Spot = { center: { x: pathCenter(260, GARDEN_TILE) + 104, y: 260 }, radius: 18 };

/**
 * The entrances of the nest of the lawn ants. Each is a small crater of fine crumbs of earth with a hole in its middle.
 * They are in the lawn at the right edge of the path. Ants like to nest at the edge of a path, where the sun warms the
 * earth. `radius` is the radius of the crater.
 */
export const NEST_HOLES: Spot[] = [MAIN_HOLE, SIDE_HOLE];

/** The distance from the middle of the path to the lane of the ants: they walk in the lawn along the edge. */
const EDGE_LANE = 100;

/**
 * The lines of the trails of the lawn ants, as soft curves. The first trail goes from the large entrance up along the
 * edge of the path to the small entrance. The second trail goes from the large entrance across the lawn to the right
 * edge, and out of the field to the aphids on a rose bush. The points can be out of the tile: the lawn repeats.
 */
export const TRAIL_LINES: Point[][] = [
  smoothPath(
    [
      MAIN_HOLE.center,
      ...[900, 740, 580, 420].map((y) => ({ x: pathCenter(y, GARDEN_TILE) + EDGE_LANE, y })),
      SIDE_HOLE.center,
    ],
    18,
  ),
  smoothPath(
    [
      MAIN_HOLE.center,
      { x: FIELD.width - 340, y: 1180 },
      { x: FIELD.width - 140, y: 1320 },
      { x: FIELD.width + 40, y: 1400 },
    ],
    18,
  ),
];

/**
 * The trails of the lawn ants. They are small and dark, as the workers of the other scenes. On the trail along the
 * path they walk empty from one entrance to the other. From the rose bush they carry crumbs back to the nest.
 */
export function gardenTrails(random: () => number): Trail[] {
  return TRAIL_LINES.map((line, index) =>
    trailAlong(line, {
      gap: 7,
      ends: index === 0 ? "holes" : "turn",
      speed: between(random, 14, 18),
      opacity: 1,
      spacing: index === 0 ? { least: 20, most: 60 } : { least: 12, most: 30 },
      carriers: index === 0 ? 0 : 0.4,
      load: index === 0 ? null : "grain",
      carried: "back",
      walker: "ant",
      gait: null,
    }),
  );
}

/** The trails of the ants as spots: a plant keeps them free, so that it does not hide the ants. */
const TRAIL_SPOTS = lineSpots(TRAIL_LINES, 14);

/**
 * True if a plant of the size `reach` at `point` leaves the path, its stones, the entrances of the nest and the trails
 * of the ants free. Else it grows on a stone or hides the ants. Then the plants do not seem to grow in the lawn.
 */
export function leavesFree(point: Point, reach: number, stones: Spot[], tile: number): boolean {
  if (Math.abs(point.x - pathCenter(point.y, tile)) < PATH_HALF + reach / 2) return false;
  return clearOf(point, reach, [...stones, ...NEST_HOLES, ...TRAIL_SPOTS], tile);
}
