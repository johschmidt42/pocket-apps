import { away, between, FULL, type Point } from "./paint-shapes.ts";

/**
 * The math of the forms of the picnic (chapter 3 of the campaign, `PICNIC_FORMS`): the stripes of a mown lawn, the
 * scalloped edge of a lace paper, the rosette of whipped cream, slices and rinds, the boards of a table, the bars of a
 * grate, the cells of a comb and the shells of a nest of paper. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/**
 * The stripe of a mown lawn at a place: 1 where the mower went up (the grass looks light), -1 where it came back down
 * (the grass looks dark), with a soft change between two stripes. The stripes run slanted over the field: `slope` is how
 * far a stripe goes down for each unit to the right. `count` (an even number) stripes fit in the tile: it has no seam.
 */
export function mownAt(place: Point, tile: number, count: number, slope: number): number {
  const turn = (FULL * (count / 2) * (place.y - slope * place.x)) / tile;
  return Math.max(-1, Math.min(1, Math.sin(turn) * 9));
}

/**
 * A closed line around (0, 0) with round lobes: the edge of a lace paper, of a paper cup of a muffin, or of a cloth
 * that is tied over a jar. `deep` is the depth of the cut between two lobes, as a part of the radius.
 */
export function lobedRing(radius: number, lobes: number, deep: number, corners: number): Point[] {
  return Array.from({ length: corners }, (_, index) => {
    const angle = (FULL * index) / corners;
    const lobe = Math.abs(Math.sin((angle * lobes) / 2));
    return away({ x: 0, y: 0 }, angle, radius * (1 - deep * (1 - Math.sqrt(lobe))));
  });
}

/**
 * One ring of a rosette of whipped cream from a star nozzle, around (0, 0): `ridges` ridges that turn with the cream by
 * `twist` radians.
 */
export function creamRing(radius: number, ridges: number, deep: number, twist: number): Point[] {
  const corners = ridges * 8;
  return Array.from({ length: corners }, (_, index) => {
    const part = (index / corners) * ridges;
    const inRidge = part - Math.floor(part);
    // Steep at the one side of a ridge and flat at the other one: the cream folds over as the nozzle turns.
    const wave = inRidge < 0.3 ? inRidge / 0.3 : 1 - (inRidge - 0.3) / 0.7;
    return away(
      { x: 0, y: 0 },
      twist + (FULL * index) / corners,
      radius * (1 - deep + deep * Math.sqrt(wave)),
    );
  });
}

/**
 * The outline of a ring piece around (0, 0), from the radius `inner` to the radius `outer`, from the angle `from` to the
 * angle `to`: a rind of a melon, a wedge of a cake (`inner` 0), a band of a shell.
 */
export function ringPiece(
  inner: number,
  outer: number,
  from: number,
  to: number,
  steps: number,
): Point[] {
  const arc = (radius: number) =>
    Array.from({ length: steps + 1 }, (_, step) =>
      away({ x: 0, y: 0 }, from + ((to - from) * step) / steps, radius),
    );
  return inner <= 0 ? [{ x: 0, y: 0 }, ...arc(outer)] : [...arc(outer), ...arc(inner).reverse()];
}

/** One board of a table: from `from` to `to` across the board, and its own random value from 0 to 1. */
export type Plank = { from: number; to: number; own: number };

/** `count` boards next to each other that fill `length`, each a little wider or narrower than its neighbor. */
export function planksIn(random: () => number, length: number, count: number): Plank[] {
  const cuts = Array.from({ length: count + 1 }, (_, index) =>
    index === 0 || index === count
      ? (index * length) / count
      : ((index + between(random, -0.14, 0.14)) * length) / count,
  );
  return cuts.slice(1).map((to, index) => ({ from: cuts[index] ?? 0, to, own: random() }));
}

/** One bar of a grate: its place across the grate, and half of its length. */
export type Bar = { at: number; half: number };

/** The bars of a round grate with the radius `radius` around (0, 0): `count` bars at even distances, cut by its ring. */
export function grateBars(radius: number, count: number): Bar[] {
  return Array.from({ length: count }, (_, index) => {
    const at = -radius + ((index + 0.5) * 2 * radius) / count;
    return { at, half: Math.sqrt(radius * radius - at * at) };
  });
}

/** The middles of the cells of a comb that lie in a circle around (0, 0). `size` is the distance from cell to cell. */
export function combCells(radius: number, size: number): Point[] {
  const cells: Point[] = [];
  const high = size * (Math.sqrt(3) / 2);
  const rows = Math.ceil(radius / high);
  for (let row = -rows; row <= rows; row++) {
    const shift = Math.abs(row % 2) === 1 ? size / 2 : 0;
    const columns = Math.ceil(radius / size) + 1;
    for (let column = -columns; column <= columns; column++) {
      const cell = { x: column * size + shift, y: row * high };
      if (Math.hypot(cell.x, cell.y) <= radius) cells.push(cell);
    }
  }
  return cells;
}

/** The six corners of a cell around `center`, with a corner at its top. `size` is the distance from side to side. */
export function hexagon(center: Point, size: number): Point[] {
  return Array.from({ length: 6 }, (_, corner) =>
    away(center, Math.PI / 6 + (corner * Math.PI) / 3, size / Math.sqrt(3)),
  );
}

/** One band of paper in a shell of a nest: the part of the radius where it starts (from 0 to 1), and its color. */
export type PaperBand = { from: number; tone: number };

/**
 * The bands of one shell of a nest of paper, from its outer edge to its middle. A wasp brings one ball of chewed wood
 * at a time and pulls it out to one thin band: each band has the color of its wood (`tone`, an index under `tones`).
 * Two bands next to each other never have the same color.
 */
export function paperBands(
  random: () => number,
  tones: number,
  least: number,
  most: number,
): PaperBand[] {
  const bands: PaperBand[] = [];
  let before = -1;
  for (let from = 1; from > 0.04; from -= between(random, least, most)) {
    const step = 1 + Math.floor(random() * (tones - 1));
    const tone = before < 0 ? Math.floor(random() * tones) : (before + step) % tones;
    bands.push({ from, tone });
    before = tone;
  }
  return bands;
}
