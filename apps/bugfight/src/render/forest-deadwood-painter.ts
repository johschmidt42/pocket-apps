import { Color } from "three";
import type { Root } from "./antnest-shapes.ts";
import { branch, waveAt, winding } from "./forest-form-shapes.ts";
import {
  anywhere,
  castShade,
  floorSheet,
  FORM_TILE,
  onTile,
  paintEdgeTwigs,
  paintMossOnWood,
  paintShafts,
  paintStrokes,
  paintWood,
  scatter,
  thingsSheet,
  type Context,
} from "./forest-kit.ts";
import { FLOOR_SPEED, paintLog } from "./forest-painter.ts";
import { BARK, FOREST_FERN, FOREST_MOSS } from "./forest-shapes.ts";
import { butterflies } from "./fliers.ts";
import type { SceneLights } from "./lights.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  softGround,
  stroke,
  traceBlob,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintFern, paintMossCushion } from "./plant-brushes.ts";
import type { SceneArt } from "./scene-art.ts";
import { loneSpiders, workersOn } from "./workers.ts";

/**
 * The painter of the form "deadwood" of the forest: old trunks and thick branches lie across the floor, each at its
 * own place and angle. The fungus made their wood red brown and broke it into small cubes; the bark falls off in
 * plates with the galleries of the bark beetles, and bracket fungi grow on their sides. Between them lie wood dust and
 * splinters. The floor is a dull red brown, much darker than the rust red ants. Nothing is pink and nothing is golden.
 */

/** The rotten wood on the floor, from the dark earth to the dry splinters. */
const MULCH: Tone[] = [
  { hue: 30, saturation: 20, lightness: 16 },
  { hue: 32, saturation: 21, lightness: 22 },
  { hue: 31, saturation: 23, lightness: 27 },
  { hue: 31, saturation: 24, lightness: 34 },
  { hue: 33, saturation: 24, lightness: 43 },
];
const FLOOR: Tone = { hue: 32, saturation: 21, lightness: 22 };
/** The rotten wood of a trunk: red brown cubes. */
const ROT: Tone = { hue: 15, saturation: 36, lightness: 22 };
/** The dust that the beetles push out of their holes: pale and dull. */
const DUST: Tone = { hue: 30, saturation: 26, lightness: 44 };
/** The zones of a bracket fungus, from the trunk to its rim. */
const BRACKET: Tone[] = [
  { hue: 22, saturation: 26, lightness: 20 },
  { hue: 28, saturation: 22, lightness: 32 },
  { hue: 20, saturation: 30, lightness: 25 },
  { hue: 34, saturation: 18, lightness: 42 },
  { hue: 32, saturation: 14, lightness: 52 },
];
const SHADE = hsl(16, 40, 3);
const FLIER_SEED = 9203;
const SPIDER_SEED = 9209;

/** A trunk on the floor: its middle, its direction, its length and its radius. */
type Trunk = { center: Point; angle: number; length: number; radius: number };

/** The large rotten trunk that lies across the whole field, and a shorter one that broke open. */
const ROTTEN: Trunk[] = [
  { center: { x: 760, y: 2260 }, angle: -0.27, length: 1900, radius: 92 },
  { center: { x: 430, y: 560 }, angle: 0.42, length: 980, radius: 112 },
];
/** Two trunks with their bark on: one lies along the flight at the right, one at the left. */
const LOGS: Trunk[] = [
  { center: { x: 1290, y: 1420 }, angle: 1.2, length: 760, radius: 60 },
  { center: { x: 250, y: 2880 }, angle: 2.2, length: 520, radius: 46 },
];

/** Thick branches with forks that lie between the trunks. */
function branchesOf(): Root[] {
  const random = cosmeticRandom(9221);
  return [
    { start: { x: -60, y: 1290 }, angle: 0.32, length: 860, thick: 62 },
    { start: { x: WIDTH + 50, y: 2990 }, angle: Math.PI + 0.36, length: 760, thick: 54 },
    { start: { x: WIDTH + 40, y: 420 }, angle: Math.PI - 0.5, length: 560, thick: 44 },
    { start: { x: 620, y: 1790 }, angle: -0.5, length: 420, thick: 34 },
  ].flatMap(({ start, angle, length, thick }) => {
    const main = branch(random, winding(random, start, angle, length, 6, 0.22), thick, 14, 0.5);
    const forks = [0.4, 0.68].map((part, index) => {
      const at = main.points[Math.floor(main.points.length * part)] ?? start;
      const turn = angle + (index === 0 ? 1 : -1) * between(random, 0.6, 0.95);
      return branch(
        random,
        winding(random, at, turn, length * between(random, 0.28, 0.42), 3, 0.25),
        thick * (0.7 - 0.35 * part),
        7,
        0.4,
      );
    });
    return [...forks, main];
  });
}

/** The far layer: red brown rotten wood, dark earth, pale dust in drifts, and splinters that lie about one way. */
function paintFloor(random: () => number): Painting {
  const sheet = floorSheet(random, FLOOR, [
    { tones: MULCH.slice(0, 2), count: 46, sizes: [90, 240], alpha: 0.45 },
    { tones: MULCH.slice(2, 4), count: 34, sizes: [60, 170], alpha: 0.35 },
    { tones: FOREST_MOSS, count: 24, sizes: [60, 150], alpha: 0.42 },
  ]);
  // Crumbs of rotten wood: short and broad.
  paintStrokes(sheet, MULCH.slice(0, 4), 0.8, 5200, () => ({
    center: anywhere(random),
    length: between(random, 5, 13),
    width: between(random, 3, 7),
    angle: random() * FULL,
    light: random() * random() * 1.2,
  }));
  // Splinters: long and thin. They lie along the trunk that they broke from, so near splinters have one direction.
  paintStrokes(sheet, MULCH.slice(1), 0.85, 3600, () => {
    const center = anywhere(random);
    const lie = waveAt(center.y, FORM_TILE, [
      { turns: 2, reach: 0.7, phase: 0.6 },
      { turns: 3, reach: 0.5, phase: 2.2 },
    ]);
    return {
      center,
      length: between(random, 14, 44),
      width: between(random, 1.6, 3.6),
      angle: lie + between(random, -0.5, 0.5),
      light: random(),
    };
  });
  return { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile: FORM_TILE };
}

/** The shade of a trunk on the floor, in the units of the trunk (its direction is `angle`): always to the bottom right. */
function trunkShade(context: Context, trunk: Trunk): void {
  const { length, radius, angle } = trunk;
  const by = { x: Math.cos(0.9 - angle), y: Math.sin(0.9 - angle) };
  for (const [far, grow, alpha] of [
    [26, 10, 0.3],
    [13, 3, 0.4],
  ] as const) {
    stroke(context, hsl(16, 40, 3, alpha), radius * 2 + grow, () => {
      context.moveTo(-length / 2 + radius + by.x * far, by.y * far);
      context.lineTo(length / 2 - radius + by.x * far, by.y * far);
    });
  }
}

/**
 * Paints a rotten trunk in its own units, along x from its middle. Its upper edge in these units looks to the light. The
 * old bark with its furrows and moss is torn: in long holes, the wood under it shows, red brown and broken into
 * cubes. Its two ends are broken.
 */
function paintRottenTrunk(context: Context, random: () => number, trunk: Trunk): void {
  const { length, radius } = trunk;
  const half = length / 2;
  trunkShade(context, trunk);
  const ragged = (sign: number) =>
    Array.from({ length: 9 }, (_, index) => {
      const part = index / 8;
      const y = radius * (1 - 2 * part);
      const bulge = Math.sqrt(1 - (1 - 2 * part) ** 2) * 14;
      return { x: sign * (half + bulge + between(random, -26, 16)), y: sign * y };
    });
  const uneven = (sign: number) =>
    Array.from({ length: 24 }, (_, index) => ({
      x: -sign * half + (sign * length * (index + 0.5)) / 24,
      y: -sign * radius * between(random, 0.9, 1.02),
    }));
  const outline = [...uneven(1), ...ragged(1), ...uneven(-1), ...ragged(-1)];
  const body = () => {
    traceBlob(context, outline, 0);
  };
  fill(context, toneColor(BARK, -5), body);
  context.save();
  context.beginPath();
  body();
  context.clip();
  paintFurrows(context, random, trunk);
  // The holes in the bark, at their own places and of their own sizes.
  let x = -half - between(random, 0, 80);
  while (x < half) {
    const long = between(random, 150, 420);
    const center = { x: x + long / 2, y: between(random, -0.42, 0.3) * radius };
    paintRot(context, random, trunk, center, {
      x: long / 2,
      y: radius * between(random, 0.34, 0.8),
    });
    x += long + between(random, 30, 260);
  }
  // Moss on the upper side.
  for (let patch = 0; patch < length / 150; patch++) {
    const tone = pick(random, FOREST_MOSS, BARK);
    const at = { x: between(random, -half, half), y: between(random, -0.8, -0.1) * radius };
    const size = between(random, 20, 54);
    fill(context, toneColor(tone, -1, 0.9), () => {
      traceBlob(context, blob(random, at, size, 0.4, 11, 0.5), 0);
    });
    fill(context, toneColor(tone, 9, 0.7), () => {
      for (let dot = 0; dot < size * 2.4; dot++) {
        const turn = random() * FULL;
        const far = size * 1.05 * Math.sqrt(random());
        const dotAt = { x: at.x + Math.cos(turn) * far, y: at.y + Math.sin(turn) * far * 0.5 };
        traceOval(context, dotAt, 1.5, 1.2, 0, 0);
      }
    });
  }
  // The trunk is round: light on its side to the sun, shade on the other side.
  const round = context.createLinearGradient(0, -radius, 0, radius);
  round.addColorStop(0, hsl(16, 40, 4, 0.35));
  round.addColorStop(0.14, hsl(30, 30, 60, 0.06));
  round.addColorStop(0.35, hsl(30, 30, 60, 0.1));
  round.addColorStop(0.6, hsl(16, 40, 4, 0.14));
  round.addColorStop(1, hsl(16, 40, 3, 0.72));
  fill(context, round, () => {
    context.rect(-half - 60, -radius * 1.1, length + 120, radius * 2.2);
  });
  context.restore();
}

/** The furrows of the old bark along a trunk: long dark lines with light ridges. */
function paintFurrows(context: Context, random: () => number, { length, radius }: Trunk): void {
  for (const [color, width, up] of [
    [toneColor(BARK, -15, 0.75), 2.8, 0],
    [toneColor(BARK, 10, 0.35), 1.4, -2],
  ] as const) {
    stroke(context, color, width, () => {
      for (let furrow = 0; furrow < (length * radius) / 2600; furrow++) {
        let at = {
          x: between(random, -length / 2, length / 2),
          y: between(random, -1, 1) * radius + up,
        };
        const to = at.x + between(random, 100, 420);
        context.moveTo(at.x, at.y);
        while (at.x < to) {
          at = { x: at.x + between(random, 16, 40), y: at.y + between(random, -4, 4) };
          context.lineTo(at.x, at.y);
        }
      }
    });
  }
}

/**
 * Paints a torn hole in the bark of a trunk around `center`, `size` large to each side: the rotten wood in it is red
 * brown. Long cracks run along the trunk, and short cracks across it: the wood breaks into cubes. The thick lip of the
 * bark casts a shade on it.
 */
function paintRot(
  context: Context,
  random: () => number,
  trunk: Trunk,
  center: Point,
  size: Point,
): void {
  const { radius } = trunk;
  const corners = 30;
  const hole = Array.from({ length: corners }, (_, index) => {
    const turn = (index / corners) * FULL;
    const torn = between(random, 0.74, 1.1);
    return {
      x: center.x + Math.cos(turn) * size.x * torn,
      y: center.y + Math.sin(turn) * size.y * (0.4 + 0.6 * torn),
    };
  });
  fill(context, toneColor(ROT, -17), () => {
    traceLine(context, hole, 0, true);
  });
  context.save();
  context.beginPath();
  traceLine(context, hole, 0, true);
  context.clip();
  const rows = Math.max(Math.round(radius / 6.5), 7);
  const phase = random() * FULL;
  /** The height of the crack between two rows at `x`: the cracks wave a little, as the grain of the wood. */
  const crackAt = (row: number, x: number) =>
    Math.sin(-Math.PI / 2 + (row / rows) * Math.PI) * radius +
    5 * Math.sin(x / 74 + phase + row * 0.6) +
    2.6 * Math.sin(x / 13 + row * 2.1) +
    1.8 * Math.sin(x / 5.3 + row * 3.7);
  for (let row = 0; row < rows; row++) {
    let x = center.x - size.x * 1.2 - between(random, 0, 50);
    while (x < center.x + size.x * 1.2) {
      const wide = between(random, 8, 20) * (random() < 0.25 ? 2.4 : 1);
      const gap = between(random, 0.5, 1.7);
      const lift = between(random, -8, 6);
      const lean = between(random, -4, 4);
      const cube = [
        { x: x + gap, y: crackAt(row, x) + gap },
        { x: x + wide / 2, y: crackAt(row, x + wide / 2) + gap * 0.6 },
        { x: x + wide, y: crackAt(row, x + wide) + gap },
        { x: x + wide + lean, y: crackAt(row + 1, x + wide) - gap * 0.6 },
        { x: x + lean + gap, y: crackAt(row + 1, x) - gap * 0.6 },
      ];
      fill(context, toneColor(ROT, lift), () => {
        traceLine(context, cube, 0, true);
      });
      stroke(context, toneColor(ROT, lift + 8, 0.4), 1.1, () => {
        traceLine(context, cube.slice(0, 3), 0);
      });
      x += wide;
    }
  }
  // The grain of the wood over the cubes.
  stroke(context, toneColor(ROT, -11, 0.4), 0.9, () => {
    for (let line = 0; line < size.y / 2; line++) {
      const y = center.y + between(random, -1, 1) * size.y;
      const from = center.x + between(random, -1, 0.6) * size.x;
      context.moveTo(from, y);
      context.lineTo(from + between(random, 40, 130), y + between(random, -3, 3));
    }
  });
  // The shade of the lip of the bark, along the top left.
  stroke(context, hsl(16, 40, 3, 0.55), 9, () => {
    traceLine(
      context,
      hole.map((point) => ({ x: point.x + 3, y: point.y + 4 })),
      0,
      true,
    );
  });
  context.restore();
  stroke(context, toneColor(BARK, 14, 0.45), 1.6, () => {
    traceLine(
      context,
      hole.map((point) => ({ x: point.x + 0.8, y: point.y + 1 })),
      0,
      true,
    );
  });
  stroke(context, toneColor(BARK, -16, 0.8), 1.4, () => {
    traceLine(context, hole, 0, true);
  });
}

/**
 * Paints a bracket fungus from above, in its own units: a half disc that grows out of the wood at (0, 0) to the
 * direction x, in zones of brown and gray with a pale rim.
 */
function paintBracket(context: Context, random: () => number, size: number): void {
  const uneven = Array.from({ length: 13 }, () => between(random, 0.94, 1.06));
  const half = (part: number): Point[] =>
    uneven.map((own, index) => {
      const turn = -Math.PI / 2 + (index / 12) * Math.PI;
      return {
        x: Math.cos(turn) * size * 0.85 * part * own,
        y: Math.sin(turn) * size * part * own,
      };
    });
  fill(context, hsl(16, 40, 3, 0.5), () => {
    traceLine(
      context,
      half(1.06).map((point) => ({ x: point.x + 4, y: point.y + 4 })),
      0,
      true,
    );
  });
  [...BRACKET].reverse().forEach((tone, index) => {
    const part = 1 - index / (BRACKET.length + 0.6);
    fill(context, toneColor(tone, between(random, -2, 2)), () => {
      traceLine(context, half(part), 0, true);
    });
  });
  // Fine lines from the wood to the rim.
  stroke(context, hsl(20, 30, 10, 0.25), 0.8, () => {
    for (const end of half(0.95)) {
      context.moveTo(end.x * 0.3, end.y * 0.3);
      context.lineTo(end.x, end.y);
    }
  });
}

/** Puts bracket fungi in groups along the two sides of a trunk, the large ones in the middle of a group. */
function paintBrackets(sheet: Sheet, random: () => number, trunk: Trunk, groups: number): void {
  const { center, angle, length, radius } = trunk;
  const ahead = { x: Math.cos(angle), y: Math.sin(angle) };
  for (let group = 0; group < groups; group++) {
    const side = group % 2 === 0 ? 1 : -1;
    const middle = ((group + between(random, 0.2, 0.8)) / groups - 0.5) * length * 0.9;
    const count = 3 + Math.floor(random() * 3);
    for (let index = 0; index < count; index++) {
      const off = middle + (index - (count - 1) / 2) * between(random, 24, 36);
      const out = radius * between(random, 0.78, 0.94) * side;
      const at = {
        x: center.x + ahead.x * off - ahead.y * out,
        y: center.y + ahead.y * off + ahead.x * out,
      };
      const size = between(random, 17, 34) * (1 - Math.abs(index - (count - 1) / 2) / count);
      const turn = angle + (side * Math.PI) / 2 + between(random, -0.25, 0.25);
      const y = ((at.y % FORM_TILE) + FORM_TILE) % FORM_TILE;
      drawTurned(sheet, random, { x: at.x, y }, turn, size * 1.5, (context, own) => {
        paintBracket(context, own, size);
      });
    }
  }
}

/** Paints a drift of wood dust under the holes of the beetles: soft and pale, with fine grains and no edge. */
function paintDust(context: Context, random: () => number): void {
  const reach = between(random, 34, 74);
  const flat = between(random, 0.4, 0.7);
  context.scale(1, flat);
  for (let heap = 0; heap < 4; heap++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, reach * 0.4 * random());
    const own = reach * between(random, 0.45, 0.85);
    fill(
      context,
      glow(context, at, 0, own, [
        toneColor(DUST, -14, 0.42),
        toneColor(DUST, -18, 0.2),
        toneColor(DUST, -18, 0),
      ]),
      () => {
        traceOval(context, at, own, own, 0, 0);
      },
    );
  }
  for (const lift of [-22, -12, -3]) {
    fill(context, toneColor(DUST, lift, 0.7), () => {
      for (let grain = 0; grain < reach * 2; grain++) {
        // The sum of random numbers: most grains lie in the middle.
        const at = {
          x: (random() + random() + random() - 1.5) * reach * 0.95,
          y: (random() + random() + random() - 1.5) * reach * 0.95,
        };
        const size = between(random, 0.7, 1.7);
        traceOval(context, at, size, size / flat, 0, 0);
      }
    });
  }
}

/**
 * Paints a plate of bark that fell off: a torn piece with furrows along it and a thick, lit edge. Some plates lie on
 * their back: their smooth inside shows the galleries of the bark beetles.
 */
function paintLoosePlate(context: Context, random: () => number): void {
  const long = between(random, 44, 92);
  const high = between(random, 20, 34);
  const corners = 15;
  const plate = Array.from({ length: corners }, (_, index) => {
    const turn = (index / corners) * FULL;
    // A torn rectangle, not an oval: the corners reach farther out.
    const square = 1 / Math.max(Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn)));
    const far = Math.min(square, 1.22) * between(random, 0.78, 1.04);
    return { x: Math.cos(turn) * long * far, y: Math.sin(turn) * high * far };
  });
  const inside = random() < 0.45;
  const tone = inside ? { hue: 20, saturation: 28, lightness: 25 } : toneOfBark(random);
  fill(
    context,
    glow(context, { x: -long * 0.3, y: -high * 0.4 }, 0, long * 1.4, [
      toneColor(tone, 6),
      toneColor(tone, -1),
      toneColor(tone, -9),
    ]),
    () => {
      traceLine(context, plate, 0, true);
    },
  );
  context.save();
  context.beginPath();
  traceLine(context, plate, 0, true);
  context.clip();
  if (inside) {
    const lean = between(random, -0.2, 0.2);
    stroke(context, toneColor(tone, -13, 0.8), 2.2, () => {
      context.moveTo(-long * 0.5, -long * 0.5 * lean);
      context.quadraticCurveTo(0, between(random, -4, 4), long * 0.45, long * 0.45 * lean);
    });
    stroke(context, toneColor(tone, -12, 0.65), 1.1, () => {
      for (let x = -long * 0.46; x < long * 0.42; x += between(random, 4, 11)) {
        const side = random() < 0.5 ? -1 : 1;
        const reach = high * between(random, 0.25, 0.75);
        const bend = between(random, -5, 9);
        context.moveTo(x, x * lean);
        context.quadraticCurveTo(
          x + bend * 0.3,
          x * lean + side * reach * 0.5,
          x + bend,
          x * lean + side * reach,
        );
      }
    });
  } else {
    stroke(context, toneColor(tone, -13, 0.75), 2.2, () => {
      for (let furrow = 0; furrow < high / 3; furrow++) {
        let at = { x: between(random, -1.2, -0.2) * long, y: between(random, -1, 1) * high };
        context.moveTo(at.x, at.y);
        for (let step = 0; step < 4; step++) {
          at = { x: at.x + long * 0.3, y: at.y + between(random, -3, 3) };
          context.lineTo(at.x, at.y);
        }
      }
    });
  }
  context.restore();
  stroke(context, toneColor(tone, 13, 0.5), 1.5, () => {
    traceLine(context, plate, 0, true);
  });
}

/** A color of the old bark: brown or gray brown. */
function toneOfBark(random: () => number): Tone {
  return { ...BARK, lightness: BARK.lightness + between(random, -6, 2) };
}

/** Paints a broken piece of wood: a long pale splinter with a grain and a dark side. */
function paintShard(context: Context, random: () => number): void {
  const long = between(random, 34, 74);
  const high = between(random, 5, 10);
  const shard = [
    { x: -long / 2, y: -high * 0.2 },
    { x: -long * 0.2, y: -high / 2 },
    { x: long * 0.3, y: -high * 0.4 },
    { x: long / 2, y: high * 0.1 },
    { x: long * 0.1, y: high / 2 },
    { x: -long * 0.35, y: high * 0.35 },
  ];
  const tone = { hue: between(random, 18, 28), saturation: 30, lightness: between(random, 26, 37) };
  fill(context, toneColor(tone, 0), () => {
    traceLine(context, shard, 0, true);
  });
  stroke(context, toneColor(tone, -12, 0.6), 0.9, () => {
    for (const y of [-0.15, 0.1, 0.25]) {
      context.moveTo(-long * 0.36, high * y);
      context.lineTo(long * 0.34, high * (y - 0.05));
    }
  });
  stroke(context, toneColor(tone, 13, 0.6), 1, () => {
    traceLine(context, shard.slice(0, 4), 0);
  });
}

/** True if a thing of the size `reach` at `place` lies on no trunk. */
function offTrunks(place: Point, reach: number): boolean {
  return [...ROTTEN, ...LOGS].every(({ center, angle, length, radius }) =>
    [-FORM_TILE, 0, FORM_TILE].every((shift) => {
      const dx = place.x - center.x;
      const dy = place.y - center.y - shift;
      const ahead = dx * Math.cos(angle) + dy * Math.sin(angle);
      const aside = -dx * Math.sin(angle) + dy * Math.cos(angle);
      return Math.abs(ahead) > length / 2 + reach || Math.abs(aside) > radius + reach + 8;
    }),
  );
}

/** The middle layer: the trunks, the branches, the fungi on them, and what fell off them. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const { context } = sheet;
  const free = (reach: number) => (place: Point) => offTrunks(place, reach);
  const floor = (inset: number) => (own: () => number) => anywhere(own, inset);
  scatter(sheet, random, {
    count: 22,
    apart: 170,
    where: floor(40),
    reach: 110,
    turned: true,
    paint: paintDust,
  });
  scatter(sheet, random, {
    count: 22,
    apart: 130,
    where: floor(40),
    free: free(26),
    reach: 60,
    turned: true,
    paint: (inner, own) => {
      paintMossCushion(inner, own, between(own, 18, 38), 0.3, FOREST_MOSS);
    },
  });
  scatter(sheet, random, {
    count: 9,
    apart: 320,
    where: floor(40),
    free: free(90),
    reach: 170,
    turned: true,
    paint: (inner, own) => {
      paintFern(
        inner,
        own,
        { ...FOREST_FERN, hue: 94, saturation: 24, lightness: 25 },
        0.3,
        between(own, 1.7, 2.5),
      );
    },
  });
  scatter(sheet, random, {
    count: 40,
    apart: 70,
    where: floor(30),
    free: free(10),
    reach: 44,
    turned: true,
    paint: paintShard,
  });
  scatter(sheet, random, {
    count: 15,
    apart: 190,
    where: floor(80),
    free: free(50),
    reach: 120,
    turned: true,
    paint: paintLoosePlate,
  });
  for (const one of branchesOf()) {
    onTile(sheet, one.points, 60, () => {
      const own = cosmeticRandom(Math.floor(one.points[0]?.x ?? 0) + 9301);
      paintWood(context, own, one, { hue: 22, saturation: 22, lightness: 22 }, 7);
      paintMossOnWood(context, own, one, FOREST_MOSS, 3);
    });
  }
  for (const trunk of LOGS) {
    const { center, angle, length, radius } = trunk;
    drawTurned(sheet, random, center, angle, length * 0.6, (inner, own) => {
      inner.translate(-length / 2, 0);
      paintLog(inner, own, length, radius);
    });
    paintBrackets(sheet, random, trunk, 3);
  }
  for (const trunk of ROTTEN) {
    const { center, angle, length } = trunk;
    paintBrackets(sheet, random, trunk, 4);
    drawTurned(sheet, random, center, angle, length * 0.6, (inner, own) => {
      paintRottenTrunk(inner, own, trunk);
    });
    paintBrackets(sheet, random, trunk, 3);
  }
  castShade(sheet, SHADE, { x: 5, y: 7 }, 0.5);
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** A bare, broken twig that reaches in from an edge: dark wood with short side twigs and gray lichen. */
function growTwig(
  sheet: Sheet,
  random: () => number,
  start: Point,
  angle: number,
  length: number,
): void {
  const { context, tile } = sheet;
  const main = branch(random, winding(random, start, angle, length, 5, 0.3), 26, 5, 0.5);
  const sides = [0.35, 0.55, 0.75].map((part, index) => {
    const at = main.points[Math.floor(main.points.length * part)] ?? start;
    const turn = angle + (index % 2 === 0 ? 1 : -1) * between(random, 0.6, 1);
    return branch(random, winding(random, at, turn, length * 0.32, 3, 0.3), 11, 3, 0.4);
  });
  for (const shift of wrapShifts(start.y, length + 60, tile)) {
    for (const one of [...sides, main]) {
      one.points.slice(1).forEach((point, index) => {
        const from = one.points[index] ?? point;
        const width = one.widths[index] ?? 4;
        stroke(context, hsl(18, 22, 8), width, () => {
          context.moveTo(from.x, from.y + shift);
          context.lineTo(point.x, point.y + shift);
        });
        stroke(context, hsl(24, 18, 18, 0.7), width * 0.3, () => {
          context.moveTo(from.x - width * 0.2, from.y - width * 0.22 + shift);
          context.lineTo(point.x - width * 0.2, point.y - width * 0.22 + shift);
        });
      });
    }
  }
}

/** The lights of the dead wood: the sun comes through the gap that the fallen trees left, warm and a little weaker. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff2e0", strength: 2.05, from: [-0.6, 0.8, 1] }],
  around: { color: "#f4ebe0", strength: 0.9 },
};

/** The form "deadwood": the fallen trunks. */
export const DEADWOOD_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: () =>
    workersOn(
      FORM_TILE,
      loneSpiders(cosmeticRandom(SPIDER_SEED), {
        tile: FORM_TILE,
        count: 8,
        left: 160,
        right: WIDTH - 160,
        keepFree: [],
      }),
      SPIDER_SEED + 1,
    ),
  fliers: () => ({
    speed: FLOOR_SPEED,
    tile: FORM_TILE,
    light: { kind: "sun" },
    lift: 0.12,
    fliers: butterflies(cosmeticRandom(FLIER_SEED), "speckled-wood", [
      { center: { x: 320, y: 1700 }, reach: 200, pair: false },
      { center: { x: WIDTH - 300, y: 2600 }, reach: 200, pair: true },
    ]),
  }),
  near: (random) =>
    paintEdgeTwigs(random, {
      tile: 2800,
      count: 6,
      lengths: [200, 330],
      grow: growTwig,
      shade: SHADE,
    }),
  blur: (random) => paintShafts(random, { count: 3, hue: 34, saturation: 50, strength: 0.075 }),
  haze: new Color(0.042, 0.033, 0.02),
  lights: LIGHTS,
  dust: 0.3,
};
