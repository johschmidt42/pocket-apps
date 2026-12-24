import { fallenLeaf, type FallenKind } from "./autumn-form-shapes.ts";
import { huskSpines, LEAF_TONES } from "./autumn-shapes.ts";
import { branch, winding } from "./forest-form-shapes.ts";
import { castShade, onTile, paintEdgeTwigs, paintWood, type Shafts } from "./forest-kit.ts";
import { lightOver, ORIGIN, paintAir, type Context, type Random } from "./greenhouse-form-kit.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  stroke,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { putStamp, stampFor, type Stamp } from "./sunflower-form-kit.ts";

/**
 * The tools that the eleven forms of the autumn garden share (`autumn-forms.ts`): the fallen leaves of all trees, painted
 * one time as stamps and then laid by the hundred, the twigs near the camera, the leaves that fall past it, chestnuts and
 * webs with dew. All is seen from above, with the light from the top left.
 * Nothing is pink (the enemy shots) and nothing is golden (the pollen). Many enemies are red brown: the leaves are darker
 * and duller than the figures.
 */

/** The speed of the ground of each form and of all that lies or stands on it, in field units per second. */
export const AUTUMN_FORM_SPEED = 28;

/** The color of all shade by day: a very dark warm brown. */
export const autumnShade = (alpha: number) => hsl(20, 44, 4, alpha);

const RUST: Tone = { hue: 18, saturation: 50, lightness: 30 };

/** How the fallen leaves of a form look: their kinds, their colors, their sizes, and the hoarfrost on them. */
export type LeafLook = {
  kinds: FallenKind[];
  tones?: Tone[];
  sizes: [number, number];
  /** The hoarfrost at the edges and on the veins, from 0 to 1. */
  frost?: number;
};

/** The color of the hoarfrost: a pale gray green, never white and never blue. */
export const RIME: Tone = { hue: 150, saturation: 9, lightness: 62 };

/** Paints one fallen leaf around (0, 0): a fold along its middle, pale veins, dry spots and an edge in the light. */
export function paintAutumnLeaf(
  context: Context,
  random: Random,
  kind: FallenKind,
  size: number,
  tone: Tone,
  frost = 0,
): void {
  const angle = random() * FULL;
  const lift = between(random, -2.5, 2.5);
  const pale: Tone = {
    hue: tone.hue + 6,
    saturation: tone.saturation * 0.7,
    lightness: tone.lightness,
  };
  const blades = fallenLeaf(random, kind, angle, size);
  const moved = (points: Point[], by: number) =>
    points.map(({ x, y }) => ({ x: x + by, y: y + by * 1.3 }));
  if (kind !== "ivy") {
    // The stalk, under the blade.
    const foot = away(ORIGIN, angle + Math.PI, size * (kind === "hand" ? 0.42 : 0.5));
    stroke(context, toneColor(tone, -8), Math.max(size * 0.05, 1.4), () => {
      const end = away(foot, angle + Math.PI + between(random, -0.4, 0.4), size * 0.62);
      context.moveTo(foot.x, foot.y);
      context.lineTo(end.x, end.y);
    });
  }
  for (const { outline, veins, shaded } of blades) {
    fill(context, autumnShade(0.34), () => {
      traceLine(context, moved(outline, size * 0.06), 0, true);
    });
    const across = context.createLinearGradient(-size * 0.7, -size * 0.8, size * 0.6, size * 0.75);
    across.addColorStop(0, toneColor(tone, lift + 6));
    across.addColorStop(0.5, toneColor(tone, lift));
    across.addColorStop(1, toneColor(tone, lift - 6));
    fill(context, across, () => {
      traceLine(context, outline, 0, true);
    });
    fill(context, hsl(tone.hue - 6, 46, 5, 0.26), () => {
      traceLine(context, shaded, 0, true);
    });
    stroke(context, toneColor(pale, lift + 13, 0.55), Math.max(size * 0.028, 1), () => {
      for (const line of veins.slice(0, 1)) traceLine(context, line, 0);
    });
    stroke(context, toneColor(pale, lift + 11, 0.36), Math.max(size * 0.016, 0.7), () => {
      for (const line of veins.slice(1)) traceLine(context, line, 0);
    });
    // The edge that bends up into the light.
    stroke(context, toneColor(pale, lift + 16, 0.42), Math.max(size * 0.024, 0.9), () => {
      outline.forEach((point, index) => {
        const next = outline[(index + 1) % outline.length] ?? point;
        if (next.x - point.x > next.y - point.y) return;
        if (point.x + point.y > size * 0.35) return;
        context.moveTo(point.x, point.y);
        context.lineTo(next.x, next.y);
      });
    });
    if (frost > 0) paintRime(context, random, outline, veins, size, frost);
  }
  // Dry spots.
  fill(context, toneColor(tone, lift - 11, 0.4), () => {
    for (let spot = 0; spot < 4; spot++) {
      const at = away(ORIGIN, random() * FULL, size * 0.42 * Math.sqrt(random()));
      traceOval(context, at, size * between(random, 0.02, 0.06), size * 0.025, random() * 3, 0);
    }
  });
}

/** Hoarfrost on a leaf: a crust of small needles along its edge, and dust on its veins. */
function paintRime(
  context: Context,
  random: Random,
  outline: Point[],
  veins: Point[][],
  size: number,
  frost: number,
): void {
  stroke(context, toneColor(RIME, -12, 0.34 * frost), size * 0.13, () => {
    traceLine(
      context,
      outline.map(({ x, y }) => ({ x: x * 0.94, y: y * 0.94 })),
      0,
      true,
    );
  });
  stroke(context, toneColor(RIME, 0, 0.75 * frost), Math.max(size * 0.035, 1), () => {
    traceLine(context, outline, 0, true);
  });
  stroke(context, toneColor(RIME, 0, 0.5 * frost), 0.9, () => {
    outline.forEach((point, index) => {
      const next = outline[(index + 1) % outline.length] ?? point;
      for (const part of [0.2, 0.7]) {
        const from = {
          x: point.x + (next.x - point.x) * part,
          y: point.y + (next.y - point.y) * part,
        };
        const to = away(
          from,
          Math.atan2(from.y, from.x) + between(random, -0.7, 0.7),
          size * between(random, 0.03, 0.09),
        );
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    });
  });
  stroke(context, toneColor(RIME, -4, 0.4 * frost), Math.max(size * 0.02, 0.8), () => {
    for (const vein of veins) traceLine(context, vein, 0);
  });
}

/** Paints `count` different leaves as stamps for a sheet: each at its own angle, all in the same light. */
export function leafStamps(sheet: Sheet, random: Random, look: LeafLook, count: number): Stamp[] {
  const { kinds, tones = LEAF_TONES, sizes, frost = 0 } = look;
  return Array.from({ length: count }, (_, index) => {
    const kind = kinds[index % kinds.length] ?? "long";
    const size = between(random, ...sizes);
    return stampFor(sheet, size * 1.3, (context) => {
      paintAutumnLeaf(context, random, kind, size, pick(random, tones, RUST), frost);
    });
  });
}

/** Lays leaves from their stamps on a sheet: one at each place, in the order of the places. */
export function layLeaves(sheet: Sheet, random: Random, stamps: Stamp[], places: Point[]): void {
  for (const place of places) {
    const stamp = stamps[Math.floor(random() * stamps.length)];
    if (stamp !== undefined) putStamp(sheet, stamp, place);
  }
}

/** `count` tries for a place in the tile. `chance` (0 to 1) says how likely a leaf stays at a place. */
export function driftOf(
  random: Random,
  tile: number,
  count: number,
  chance: (place: Point) => number,
): Point[] {
  return Array.from({ length: count }, () => ({
    x: between(random, -30, WIDTH + 30),
    y: random() * tile,
  })).filter((place) => random() < chance(place));
}

/** How near a place is to one of the two sides: 1 at the edge of the field, 0 at `reach` from it and in the middle. */
export function sideness(x: number, reach: number): number {
  return Math.min(Math.max(1 - Math.min(x, WIDTH - x) / reach, 0), 1);
}

/** Finishes the sheet of the things: their soft shade on the ground, and the same light on them as on the ground. */
export function settle(
  sheet: Sheet,
  light: HTMLCanvasElement | null,
  look: { by: number; alpha: number; soft?: number; color?: string },
): void {
  const by = { x: look.by * 0.75, y: look.by };
  castShade(sheet, look.color ?? autumnShade(1), by, look.alpha, look.soft ?? 1.6);
  if (light !== null) lightOver(sheet, light);
}

// ---------------------------------------------------------------------------------------------------------------
// Things of more than one form
// ---------------------------------------------------------------------------------------------------------------

/** Paints a chestnut around (0, 0): a shiny dark brown nut with its large dull base. */
export function paintAutumnChestnut(context: Context, random: Random, radius: number): void {
  const angle = random() * FULL;
  const body = (grow: number) => () => {
    traceOval(context, ORIGIN, radius * grow, radius * 0.88 * grow, angle, 0);
  };
  fill(context, autumnShade(0.42), () => {
    traceOval(
      context,
      { x: radius * 0.18, y: radius * 0.26 },
      radius * 1.06,
      radius * 0.95,
      angle,
      0,
    );
  });
  const light = { x: -radius * 0.36, y: -radius * 0.42 };
  fill(
    context,
    glow(context, light, 0, radius * 1.6, [
      hsl(17, 52, 31),
      hsl(14, 54, 20),
      hsl(10, 54, 11),
      hsl(10, 50, 8),
    ]),
    body(1),
  );
  const base = away(ORIGIN, angle + Math.PI / 2, radius * 0.62);
  context.save();
  context.beginPath();
  body(1)();
  context.clip();
  fill(context, hsl(32, 20, 37, 0.95), () => {
    traceOval(context, base, radius * 0.66, radius * 0.38, angle, 0);
  });
  stroke(context, hsl(14, 40, 9, 0.35), radius * 0.05, () => {
    for (const grow of [0.6, 0.76, 0.9]) {
      traceOval(
        context,
        { x: base.x * 0.5, y: base.y * 0.5 },
        radius * grow,
        radius * 0.7 * grow,
        angle,
        0,
      );
    }
  });
  context.restore();
  fill(context, hsl(24, 34, 66, 0.5), () => {
    traceOval(context, light, radius * 0.24, radius * 0.1, -0.8, 0);
  });
}

/** Paints the open husk of a chestnut around (0, 0): three thick valves with short spines, pale inside, and its nut. */
export function paintOpenHusk(
  context: Context,
  random: Random,
  radius: number,
  nut: boolean,
): void {
  const start = random() * FULL;
  fill(
    context,
    glow(context, { x: radius * 0.14, y: radius * 0.2 }, 0, radius * 1.4, [
      autumnShade(0.6),
      autumnShade(0.45),
      autumnShade(0),
    ]),
    () => {
      traceOval(context, { x: radius * 0.14, y: radius * 0.2 }, radius * 1.4, radius * 1.4, 0, 0);
    },
  );
  for (let valve = 0; valve < 3; valve++) {
    const angle = start + (valve / 3) * FULL + between(random, -0.2, 0.2);
    const middle = away(ORIGIN, angle, radius * 0.5);
    const sun = -(Math.cos(angle) * 0.6 + Math.sin(angle) * 0.8);
    stroke(context, hsl(48, 26, 21), Math.max(radius * 0.055, 1.5), () => {
      for (const spine of huskSpines(random, middle, radius * 0.6, radius * 0.36, 23))
        traceLine(context, spine, 0);
    });
    fill(context, hsl(54, 26, 21 + 5 * sun), () => {
      traceOval(context, middle, radius * 0.5, radius * 0.66, angle, 0);
    });
    fill(context, hsl(36, 22, 32 + 5 * sun), () => {
      traceOval(context, away(ORIGIN, angle, radius * 0.4), radius * 0.4, radius * 0.54, angle, 0);
    });
  }
  fill(
    context,
    glow(context, ORIGIN, 0, radius * 0.6, [autumnShade(0.75), autumnShade(0.3), autumnShade(0)]),
    () => {
      traceOval(context, ORIGIN, radius * 0.6, radius * 0.6, 0, 0);
    },
  );
  if (nut) paintAutumnChestnut(context, random, radius * 0.5);
}

/**
 * Paints the web of a spider with dew on it, around (0, 0): its spokes, its threads in rings that hang through, and the
 * beads. `alpha` is how strong it shows.
 */
export function paintAutumnWeb(
  context: Context,
  random: Random,
  radius: number,
  alpha: number,
): void {
  const spokes = 14;
  const ends = Array.from({ length: spokes }, (_, index) =>
    away(
      ORIGIN,
      ((index + between(random, -0.22, 0.22)) / spokes) * FULL,
      radius * between(random, 0.8, 1.15),
    ),
  );
  stroke(context, hsl(180, 8, 68, 0.6 * alpha), 1.4, () => {
    for (const end of ends) {
      context.moveTo(0, 0);
      context.lineTo(end.x, end.y);
    }
  });
  const beads: { at: Point; size: number }[] = [];
  stroke(context, hsl(180, 8, 68, 0.5 * alpha), 1, () => {
    for (let ring = 2; ring < 15; ring++) {
      const part = (ring / 15.2) ** 0.92;
      ends.forEach((end, index) => {
        const next = ends[(index + 1) % spokes] ?? end;
        if (random() < 0.03) return;
        const from = { x: end.x * part, y: end.y * part };
        const to = { x: next.x * part, y: next.y * part };
        const middle = { x: (from.x + to.x) * 0.462, y: (from.y + to.y) * 0.462 };
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(middle.x, middle.y, to.x, to.y);
        for (const along of [0, 0.25, 0.5, 0.75]) {
          const left = (1 - along) ** 2;
          const mid = 2 * along * (1 - along);
          beads.push({
            at: {
              x: from.x * left + middle.x * mid + to.x * along ** 2,
              y: from.y * left + middle.y * mid + to.y * along ** 2,
            },
            size: between(random, 1, 2.4) * (0.7 + 0.5 * part),
          });
        }
      });
    }
  });
  for (const [color, grow, by] of [
    [hsl(190, 12, 36, 0.7 * alpha), 1.2, 0.4],
    [hsl(180, 10, 70, 0.9 * alpha), 0.8, -0.2],
  ] as const) {
    fill(context, color, () => {
      for (const { at, size } of beads)
        traceOval(context, { x: at.x + by, y: at.y + by }, size * grow, size * grow, 0, 0);
    });
  }
}

/** The places and the sizes of the caps of a tuft of mushrooms around (0, 0), in the order to paint them. */
export function tuftPlaces(
  random: Random,
  count: number,
  reach: number,
): { at: Point; size: number }[] {
  return Array.from({ length: count }, (_, index) => ({
    at: away(ORIGIN, index * 2.4, reach * Math.sqrt((index + 0.3) / count)),
    size: between(random, 0.6, 1) * (1 - 0.3 * (index / count)),
  })).sort((one, other) => one.at.y - other.at.y);
}

// ---------------------------------------------------------------------------------------------------------------
// The layers near the camera
// ---------------------------------------------------------------------------------------------------------------

/** How the twigs near the camera look: how many, their bark, and the last leaves at their ends (none: bare twigs). */
export type AutumnTwigs = {
  count: number;
  lengths: [number, number];
  bark: Tone;
  leaves: LeafLook & { each: number };
  shade?: string;
  tile?: number;
};

/** The near layer: dark twigs with their last leaves, which reach in from the two edges, a little out of focus. */
export function paintAutumnTwigs(random: Random, look: AutumnTwigs): Painting {
  const { leaves } = look;
  return paintEdgeTwigs(random, {
    tile: look.tile ?? 3400,
    count: look.count,
    lengths: look.lengths,
    shade: look.shade ?? autumnShade(1),
    grow: (sheet, own, start, angle, length) => {
      const main = branch(own, winding(own, start, angle, length, 5, 0.3), 17, 5, 0.3);
      const sides = [0.35, 0.55, 0.75].map((part, index) => {
        const from = main.points[Math.floor(main.points.length * part)] ?? start;
        const turn = angle + (index % 2 === 0 ? 1 : -1) * between(own, 0.5, 0.95);
        return branch(
          own,
          winding(own, from, turn, length * between(own, 0.25, 0.4), 3, 0.3),
          8,
          3,
          0.3,
        );
      });
      onTile(sheet, main.points, 260, () => {
        for (const wood of [...sides, main]) paintWood(sheet.context, own, wood, look.bark, 0);
      });
      for (const wood of [main, ...sides]) {
        const end = wood.points.at(-1) ?? start;
        for (let leaf = 0; leaf < leaves.each; leaf++) {
          const size = between(own, ...leaves.sizes);
          const at = away(end, own() * FULL, size * between(own, 0.2, 0.9));
          const y = (at.y + sheet.tile) % sheet.tile;
          drawTurned(sheet, own, { x: at.x, y }, 0, size * 1.4, (context, dice) => {
            const kind = pick(dice, leaves.kinds, "maple");
            paintAutumnLeaf(
              context,
              dice,
              kind,
              size,
              pick(dice, leaves.tones ?? LEAF_TONES, RUST),
              leaves.frost,
            );
          });
        }
      }
    },
  });
}

/** How the air near the camera looks: its light, its haze, and large leaves that fall past, far out of focus. */
export type AutumnAir = {
  shafts: Shafts | null;
  clouds: { count: number; color: Tone; strength: number; edge: number };
  leaves: { kinds: FallenKind[]; count: number; color: string; small: string } | null;
};

/** The nearest layer: soft light, haze, and fallen leaves far out of focus at the edges. */
export function paintAutumnAir(random: Random, look: AutumnAir): Painting {
  return paintAir(random, {
    shafts: look.shafts,
    clouds: look.clouds,
    more: (sheet, own) => {
      if (look.leaves === null) return;
      const { kinds, count, color, small } = look.leaves;
      for (let index = 0; index < count; index++) {
        const right = index % 2 === 1;
        const near = index % 3 !== 2;
        const size = near ? between(own, 210, 290) : between(own, 80, 120);
        const inside = near ? between(own, -140, -20) : between(own, 60, 190);
        const at = {
          x: right ? WIDTH - inside : inside,
          y: ((index + between(own, 0.25, 0.75)) * sheet.tile) / count,
        };
        const blades = fallenLeaf(own, pick(own, kinds, "maple"), own() * FULL, size);
        fill(sheet.context, near ? color : small, () => {
          for (const { outline } of blades) {
            const placed = outline.map(({ x, y }) => ({ x: x + at.x, y: y + at.y }));
            for (const shift of wrapShifts(at.y, size * 1.3, sheet.tile))
              traceLine(sheet.context, placed, shift, true);
          }
        });
      }
    },
  });
}
