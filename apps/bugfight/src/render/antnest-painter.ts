import { Color } from "three";
import {
  BROOD_TONES,
  FUNGUS_TONES,
  grain,
  heap,
  larva,
  LOAM_TONES,
  nestPlan,
  nestTrails,
  PATCH_TONES,
  root,
  SAND_TONES,
  SEED_TONES,
  tunnelMouth,
  wallFoot,
  type Chamber,
  type ChamberKind,
  type NestPlan,
  type Tunnel,
} from "./antnest-shapes.ts";
import type { NestForm } from "../content/scenes.ts";
import { SURFACE_ART } from "./antnest-surface-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import type { SceneLights } from "./lights.ts";
import type { SceneArt } from "./scene-art.ts";
import {
  context2d,
  createSheet,
  drawMoved,
  fill,
  fillStrokes,
  FULL,
  glow,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceBlob,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
  type Stroke,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  lightAt,
  moved,
  pick,
  type Point,
  type Tone,
  toneColor,
  wrapShifts,
} from "./paint-shapes.ts";
import { placeWorkers, type Trail, type Workers } from "./workers.ts";

/**
 * The painter of the ant nest: the camera looks down on the floor of a large chamber under the earth, of packed loam.
 * At the two sides, tunnels lead away into the walls, and small side chambers hold piles of eggs, larvae and pupae,
 * stores of seeds, or a garden of fungus. Small worker ants walk in lines on worn paths from the tunnels to the side
 * chambers (see `workers.ts`). Roots come through the walls. A dim, warm light falls through some holes from above. It paints each
 * layer one time into a 2D canvas, with the brushes of `paint-canvas.ts`.
 * The floor is a dark gray brown and the middle is calm: many enemies are rust red or brown, and the ant queen will
 * fight here. Nothing is pink (the enemy shots), nothing is golden (the pollen), and the cream brood is small and dull
 * (the seeds of Seven are cream too).
 */

/** The color of all shade: a very dark brown. */
const SHADE = hsl(24, 40, 3);
/** The loam of the floor, if the list of the loam colors has no entry. */
const LOAM: Tone = { hue: 28, saturation: 12, lightness: 20.5 };
/** The darkest earth: deep in a tunnel. */
const DEEP = hsl(24, 30, 4);

/**
 * The side chambers and the tunnels. The floor and the things on it need the same plan: they get it from the same
 * seed. The plan changes only the picture.
 */
const PLAN_SEED = 4417;
const TILE = 1600;

/**
 * What the ant nest looks like: in the free play, or in one of its forms (`NEST_FORMS`): each level of chapter 1 shows
 * its own part of the nest, deeper from level to level (the user's wish, 2026-12-07). A form changes only what the
 * painter draws anyway: the side chambers, the walls, the light and the workers.
 */
type NestLook = {
  /**
   * The number of the plan: each form has its own places of the side chambers, the tunnels and the trails, and its own
   * wave of the walls (0: the plan of the free play).
   */
  variant: number;
  /** What the side chambers hold, one after the other (null: the mix of the free play), and their number at each side. */
  chambers: ChamberKind[] | null;
  perSide: number;
  /** The walls come this many field units farther into the field (less than 0: farther out). */
  narrow: number;
  /** The shape of the large chamber: where its walls are, and pillars in it. */
  shape: ChamberShape;
  /** The shafts of light from the roof: their number, how strong they are (1: as in the free play), and their hue. */
  shafts: { count: number; strength: number; hue: number };
  /** The soft areas of light on the floor: how strong they are (1: as in the free play), and their hue. */
  glow: { strength: number; hue: number };
  /** A color over the floor and the things on it: darker deep in the nest, warmer or cooler. Null: none. */
  wash: string | null;
  /**
   * The earth of this part of the nest: a filter of the colors (CSS) on the floor and the walls, but not on the things
   * on the floor (the brood stays cream). Each part has its own earth (the user found all floors the same color,
   * 2026-12-09). Null: the gray brown loam of the free play.
   */
  earth: string | null;
  /** The part of the workers that walk, from 0 to 1. */
  workers: number;
  /** Each `hanging`th root of the walls hangs far into the picture. */
  hanging: number;
  /** The lights of the figures. */
  lights: SceneLights;
  /**
   * What lies in the middle of the large chamber besides some stones and seeds (null: nothing more, as in the free
   * play): heaps of dug-out earth, roots across the floor, and small things in a mix (`scatter`). The user found the
   * empty middle too uniform (2026-12-07).
   */
  middle: {
    heaps: number;
    roots: number;
    /** Piles of small things: `piles` piles of `each` things of a kind. */
    scatter: { thing: SmallThing; piles: number; each: number }[];
  } | null;
};

/**
 * The shape of the large chamber (the user, 2026-12-09: each level of the nest was the same long corridor with one wall
 * at each side):
 * - "corridor": the two walls wave a little (the free play).
 * - "winding": the corridor winds: both walls swing `swing` field units to one side, then to the other, `turns` times in
 *   a tile.
 * - "bays": each wall has a deep, round bay for each side chamber (`depth` field units). The bays of the two sides come
 *   one after the other.
 * - "hall": a wide hall with `pillars` pillars of earth in a tile.
 * - "open": the wall at one `side` stands `out` field units farther out, out of the picture: the chamber opens to that
 *   side.
 */
type ChamberShape =
  | { kind: "corridor" }
  | { kind: "winding"; swing: number; turns: number }
  | { kind: "bays"; depth: number }
  | { kind: "hall"; pillars: number }
  | { kind: "open"; side: "left" | "right"; out: number };

/** A pillar of earth in a hall: its middle on the floor and its radius. */
type Pillar = { center: Point; radius: number };

const PILLAR_SEED = 7331;

/**
 * The pillars of a hall: one in each equal part of the tile, by turns in the left and the right half of the middle, so
 * that they do not stand in a line.
 */
function pillarsOf(look: NestLook): Pillar[] {
  if (look.shape.kind !== "hall") return [];
  const random = cosmeticRandom(PILLAR_SEED + 101 * look.variant);
  const count = look.shape.pillars;
  return Array.from({ length: count }, (_, index) => {
    const left = index % 2 === 0;
    return {
      center: {
        x: (left ? 0.34 : 0.66) * WIDTH + between(random, -90, 90),
        y: ((index + between(random, 0.35, 0.65)) * TILE) / count,
      },
      radius: between(random, 70, 105),
    };
  });
}

/** True if `place` is at least `margin` away from each pillar, also at the seam of the tile. */
function clearOfPillars(place: Point, pillars: Pillar[], margin: number): boolean {
  return pillars.every((pillar) => {
    const down = Math.abs(place.y - pillar.center.y) % TILE;
    const dy = Math.min(down, TILE - down);
    return Math.hypot(place.x - pillar.center.x, dy) > pillar.radius + margin;
  });
}

/** The small things that can lie in the middle of the chamber. */
type SmallThing = "grain" | "pupa" | "egg" | "larva" | "fungus" | "leafBit";

function planOf(look: NestLook): NestPlan {
  return nestPlan(
    cosmeticRandom(PLAN_SEED + 101 * look.variant),
    WIDTH,
    TILE,
    look.perSide,
    look.chambers ?? undefined,
    (y, right) => footInset(y, right, look),
  );
}

/**
 * The trails of the workers. The floor paints them as worn paths, and the workers walk on them: they get them from the
 * same seed.
 */
const TRAIL_SEED = 5821;

function trailsOf(look: NestLook): Trail[] {
  return nestTrails(
    cosmeticRandom(TRAIL_SEED + 101 * look.variant),
    planOf(look),
    WIDTH,
    TILE,
    (y, right) => footInset(y, right, look),
  );
}

/** The workers that walk on the trails: `look.workers` of them, spread evenly over the trails. */
function workersOf(look: NestLook): Workers {
  const trails = trailsOf(look);
  const all = placeWorkers(cosmeticRandom(TRAIL_SEED + 1 + 101 * look.variant), trails);
  const share = look.workers;
  const workers = all.filter(
    (_, index) => Math.floor((index + 1) * share) > Math.floor(index * share),
  );
  return { tile: TILE, trails, workers };
}

/** A color, lighter or darker by `lift` percent. */
function lifted(tone: Tone, lift: number): Tone {
  return { ...tone, lightness: tone.lightness + lift };
}

/** The phase of the wave of the left and of the right wall. */
const WALL_PHASE = { left: 0.7, right: 2.9 };

/** The distance of the foot of a wall from the edge of the field at the height `y`. */
function footInset(y: number, right: boolean, look: NestLook): number {
  const phase = (right ? WALL_PHASE.right : WALL_PHASE.left) + 1.3 * look.variant;
  return wallFoot(y, TILE, phase) + look.narrow + shapeInset(y, right, look);
}

/** How much farther in (more than 0) or out (less than 0) the shape of the chamber puts a wall at the height `y`. */
function shapeInset(y: number, right: boolean, look: NestLook): number {
  const { shape } = look;
  switch (shape.kind) {
    case "corridor":
    case "hall":
      return 0;
    case "winding":
      return (right ? -1 : 1) * shape.swing * Math.sin((FULL * shape.turns * y) / TILE);
    case "bays": {
      // The bays are where the side chambers are (`nestPlan`): in the middle of each part of the tile, half a part later
      // at the right side.
      const part = TILE / look.perSide;
      const from = (right ? part / 2 : 0) + part / 2;
      const along = ((((y - from) % part) + part) % part) / part;
      const off = Math.min(along, 1 - along);
      return -shape.depth * Math.exp(-((off / 0.17) ** 2));
    }
    case "open":
      return right === (shape.side === "right") ? -shape.out : 0;
  }
}

/** How much farther out the top of a wall is in the near layer: only an open side is out of the picture there too. */
function nearInset(right: boolean, look: NestLook): number {
  const { shape } = look;
  return shape.kind === "open" && right === (shape.side === "right") ? -shape.out : 0;
}

/** The place of the foot of a wall at the height `y`, as x in the field. */
function footX(y: number, right: boolean, look: NestLook): number {
  const inset = footInset(y, right, look);
  return right ? WIDTH - inset : inset;
}

/**
 * Paints the face of a wall at one side, from the edge of the field to its foot: layers of sand and loam along the
 * wall, lighter at the foot and darker up to the roof, small stones and the ends of roots in the earth, and a soft dark
 * line where the wall meets the floor. The right wall faces the light from the top left, the left wall faces away
 * from it.
 */
function paintWallFace(sheet: Sheet, random: () => number, right: boolean, look: NestLook): void {
  const { context, tile } = sheet;
  const steps = 64;
  const line = Array.from({ length: steps + 1 }, (_, step) => {
    const y = (tile * step) / steps;
    return { x: footX(y, right, look), y };
  });
  const edge = right ? WIDTH + 40 : -40;
  const top = line[0]?.x ?? 0;
  const band = [
    { x: edge, y: -10 },
    { x: top, y: -10 },
    ...line,
    { x: top, y: tile + 10 },
    { x: edge, y: tile + 10 },
  ];
  const face = right ? 3 : -3;
  const gradient = context.createLinearGradient(right ? WIDTH : 0, 0, right ? WIDTH - 250 : 250, 0);
  gradient.addColorStop(0, hsl(26, 20, 12 + face / 2));
  gradient.addColorStop(0.3, toneColor(SAND_TONES[3] ?? LOAM, face - 2));
  gradient.addColorStop(1, toneColor(SAND_TONES[0] ?? LOAM, face + 1));
  fill(context, gradient, () => {
    traceLine(context, band, 0, true);
  });
  context.save();
  context.beginPath();
  traceLine(context, band, 0, true);
  context.clip();
  // The rough earth of the wall: many lumps of sand and loam. Each lump has a dark side at the bottom right and a
  // light side at the top left. Near the roof (at the edge of the field), the earth is darker.
  const bands = 4;
  const lumps = Array.from({ length: bands }, (): { dark: Stroke[]; light: Stroke[] } => ({
    dark: [],
    light: [],
  }));
  for (let index = 0; index < 1500; index++) {
    const y = random() * tile;
    const from = right ? WIDTH - footX(y, true, look) : footX(y, false, look);
    const part = random() ** 0.6;
    const inset = from * part;
    const size = between(random, 6, 15);
    const center = { x: right ? WIDTH - inset : inset, y };
    const angle = random() * FULL;
    const width = size * between(random, 0.6, 0.9);
    const step = lumps[Math.min(Math.floor(part * bands), bands - 1)];
    step?.dark.push({
      center: { x: center.x + 1.6, y: center.y + 1.6 },
      length: size,
      width,
      angle,
    });
    step?.light.push({ center, length: size * 0.8, width: width * 0.8, angle });
  }
  lumps.forEach(({ dark, light }, step) => {
    const tone = SAND_TONES[step] ?? LOAM;
    const lift = face - 7 + 3 * step;
    fillStrokes(sheet, dark, hsl(24, 22, 9 + 3 * step, 0.5));
    fillStrokes(sheet, light, toneColor(tone, lift, 0.7));
  });
  // Dark cracks between the layers.
  stroke(context, hsl(24, 26, 8, 0.5), 1.6, () => {
    for (let index = 0; index < 50; index++) {
      const y = random() * tile;
      const inset =
        (right ? WIDTH - footX(y, true, look) : footX(y, false, look)) * between(random, 0.15, 0.9);
      const x = right ? WIDTH - inset : inset;
      const length = between(random, 30, 100);
      for (const shift of wrapShifts(y, length, tile)) {
        context.moveTo(x, y + shift);
        context.quadraticCurveTo(
          x + between(random, -4, 4),
          y + length / 2 + shift,
          x,
          y + length + shift,
        );
      }
    }
  });
  // Small stones in the earth of the wall, each with a dark edge.
  for (let index = 0; index < 26; index++) {
    const y = random() * tile;
    const inset =
      (right ? WIDTH - footX(y, true, look) : footX(y, false, look)) * between(random, 0.3, 0.9);
    const center = { x: right ? WIDTH - inset : inset, y };
    const size = between(random, 4, 9);
    const shape = blob(random, center, size, 0.2, 8, between(random, 0.6, 0.9), random() * FULL);
    const color = hsl(30, 8, between(random, 18, 26));
    for (const shift of wrapShifts(y, size, tile)) {
      fill(context, color, () => {
        traceBlob(context, shape, shift);
      });
      stroke(context, hsl(24, 20, 7, 0.6), 1, () => {
        traceBlob(context, shape, shift);
      });
    }
  }
  // The cut ends of thin roots in the wall: small dark dots with a light ring.
  for (let index = 0; index < 18; index++) {
    const y = random() * tile;
    const inset =
      (right ? WIDTH - footX(y, true, look) : footX(y, false, look)) * between(random, 0.2, 0.8);
    const center = { x: right ? WIDTH - inset : inset, y };
    const size = between(random, 2, 4);
    for (const shift of wrapShifts(y, size + 2, tile)) {
      fill(context, hsl(26, 24, 22, 0.8), () => {
        traceOval(context, center, size + 1.2, size + 1.2, 0, shift);
      });
      fill(context, hsl(24, 30, 8), () => {
        traceOval(context, center, size, size, 0, shift);
      });
    }
  }
  context.restore();
  // The soft dark line where the wall meets the floor: the floor at the foot of the wall is in its shade.
  stroke(context, hsl(24, 30, 5, right ? 0.3 : 0.5), 18, () => {
    traceLine(
      context,
      line.map((point) => ({ x: point.x + (right ? -8 : 8), y: point.y })),
      0,
    );
  });
  // The foot of the wall: a light line on the right wall, a dark line on the left wall.
  const footColor = right ? toneColor(SAND_TONES[2] ?? LOAM, 3, 0.5) : hsl(24, 26, 7, 0.6);
  stroke(context, footColor, 3, () => {
    traceLine(context, line, 0);
  });
}

/**
 * Paints the mouth of a tunnel in a wall: an arch that opens to the floor and leads into the wall. Its rim is crumbly
 * sand, lit at its top, where the light from the top left falls on it. In the mouth, the shade gets darker with the
 * depth. The packed track of the workers leads into it. The mouth is at the foot of the wall, out of the dark frame.
 */
function paintTunnel(sheet: Sheet, random: () => number, tunnel: Tunnel, look: NestLook): void {
  const { context, tile } = sheet;
  const half = tunnel.width * 0.6;
  const depth = half * 1.25;
  const base = footInset(tunnel.y, tunnel.right, look) + 16;
  const at = (inset: number, y: number): Point => ({
    x: tunnel.right ? WIDTH - inset : inset,
    y,
  });
  const arch = tunnelMouth(tunnel, base, WIDTH, half, depth, 24);
  const rim = tunnelMouth(tunnel, base + 2, WIDTH, half * 1.14, depth * 1.16, 40);
  const top = arch.slice(0, 13);
  const bottom = arch.slice(12);
  const deep = at(base - depth * 0.75, tunnel.y);
  const middle = at(base - depth * 0.4, tunnel.y);
  // The crumbs of the rim, lit on the top half of the arch. Each copy at the seam gets the same lumps.
  const lumps = rim.flatMap((point, index) =>
    Array.from({ length: 3 }, () => ({
      center: {
        x: point.x + between(random, -3, 3),
        y: point.y + between(random, -3, 3),
      },
      size: between(random, 3, 7),
      angle: random() * FULL,
      lit: index < rim.length / 2,
    })),
  );
  for (const shift of wrapShifts(tunnel.y, half * 1.7, tile)) {
    // The wall bends into the tunnel: a soft shade around the mouth.
    fill(
      context,
      glow(context, middle, shift, half * 1.7, [
        hsl(24, 28, 5, 0.55),
        hsl(24, 28, 5, 0.25),
        hsl(24, 28, 5, 0),
      ]),
      () => {
        traceOval(context, middle, depth * 1.6, half * 1.7, 0, shift);
      },
    );
    // The crumbly rim of sand: lit at the top of the arch, darker at its bottom.
    fill(context, hsl(24, 26, 7, 0.6), () => {
      for (const lump of lumps) {
        const under = { x: lump.center.x + 1.2, y: lump.center.y + 1.4 };
        traceOval(context, under, lump.size, lump.size * 0.75, lump.angle, shift);
      }
    });
    for (const lit of [true, false]) {
      const color = lit
        ? toneColor(SAND_TONES[2] ?? LOAM, 7, 0.95)
        : toneColor(SAND_TONES[3] ?? LOAM, -4, 0.85);
      fill(context, color, () => {
        for (const lump of lumps) {
          if (lump.lit !== lit) continue;
          traceOval(context, lump.center, lump.size * 0.85, lump.size * 0.62, lump.angle, shift);
        }
      });
    }
    // The hole: dark deep in the wall, a little lighter at the floor.
    fill(
      context,
      glow(context, deep, shift, depth * 1.45, [
        DEEP,
        hsl(24, 28, 5),
        hsl(24, 24, 8),
        toneColor(LOAM, -9),
      ]),
      () => {
        traceLine(context, arch, shift, true);
      },
    );
    // The throat: where the tunnel bends down into the earth, it is nearly black.
    context.save();
    context.beginPath();
    traceLine(context, arch, shift, true);
    context.clip();
    const throat = at(base - depth * 0.68, tunnel.y);
    fill(
      context,
      glow(context, throat, shift, half * 0.62, [DEEP, hsl(24, 30, 4, 0.8), hsl(24, 30, 4, 0)]),
      () => {
        traceOval(context, throat, depth * 0.45, half * 0.62, 0, shift);
      },
    );
    context.restore();
    // The packed track of the workers goes on into the tunnel, and the dark takes it.
    const into = context.createLinearGradient(at(base, 0).x, 0, at(base - depth * 0.6, 0).x, 0);
    into.addColorStop(0, hsl(30, 12, 22, 0.8));
    into.addColorStop(1, hsl(30, 12, 12, 0));
    fill(context, into, () => {
      traceOval(context, at(base - depth * 0.25, tunnel.y), depth * 0.45, half * 0.38, 0, shift);
    });
    // The edge of the arch: lit at its top, in the shade at its bottom.
    stroke(context, toneColor(SAND_TONES[2] ?? LOAM, 8, 0.8), 3.2, () => {
      traceLine(context, top, shift);
    });
    stroke(context, hsl(24, 30, 4, 0.7), 3, () => {
      traceLine(context, bottom, shift);
    });
  }
}

/**
 * Paints the hollow of a side chamber, dug into a wall: dark at the back, in the wall, and lighter to its open side,
 * where it meets the floor of the large chamber. Its cut edge in the wall is light at the bottom and dark at the top.
 * Some sand that the ants dug out lies in front of it.
 */
function paintChamberHollow(sheet: Sheet, random: () => number, chamber: Chamber): void {
  const { context, tile } = sheet;
  const { center, radiusX, radiusY } = chamber;
  const right = center.x > WIDTH / 2;
  const back = { x: center.x + (right ? radiusX * 0.7 : -radiusX * 0.7), y: center.y };
  const spill: Stroke[] = Array.from({ length: 60 }, () => ({
    center: away(
      center,
      (right ? Math.PI : 0) + between(random, -1, 1),
      radiusX * between(random, 0.9, 1.35),
    ),
    length: between(random, 3, 7),
    width: between(random, 2, 4),
    angle: random() * FULL,
  }));
  fillStrokes(sheet, spill, toneColor(SAND_TONES[0] ?? LOAM, -2, 0.55));
  // The angles of the cut edge: the half of the outline at the back of the chamber, split at the middle of its side.
  const side = right ? 0 : Math.PI;
  for (const shift of wrapShifts(center.y, radiusY + 20, tile)) {
    const y = center.y + shift;
    fill(
      context,
      glow(context, back, shift, radiusX * 1.75, [
        hsl(24, 26, 6),
        hsl(26, 20, 10),
        toneColor(LOAM, -4, 0.9),
        toneColor(LOAM, -1, 0),
      ]),
      () => {
        traceOval(context, center, radiusX, radiusY, 0, shift);
      },
    );
    // The top half of the cut edge is in the shade, the bottom half gets the light.
    stroke(context, hsl(24, 30, 4, 0.55), 5, () => {
      const start = right ? -Math.PI / 2 : Math.PI;
      const end = right ? side + 0.15 : (3 * Math.PI) / 2;
      context.moveTo(center.x + Math.cos(start) * radiusX, y + Math.sin(start) * radiusY);
      context.ellipse(center.x, y, radiusX, radiusY, 0, start, end);
    });
    stroke(context, toneColor(SAND_TONES[2] ?? LOAM, 2, 0.55), 3, () => {
      const start = right ? side + 0.15 : Math.PI / 2;
      const end = right ? Math.PI / 2 : side - 0.15;
      context.moveTo(center.x + Math.cos(start) * radiusX, y + Math.sin(start) * radiusY);
      context.ellipse(center.x, y, radiusX, radiusY, 0, start, end);
    });
  }
}

/**
 * Paints the worn paths of the workers: on their trails, the loam is packed by many feet. It is a little lighter and
 * smoother than the floor around it. The trail across the middle has no path: the middle stays calm.
 */
function paintWornPaths(sheet: Sheet, trails: Trail[]): void {
  const { context, tile } = sheet;
  const looks = [
    { color: hsl(32, 12, 26, 0.28), width: 24 },
    { color: hsl(33, 11, 27, 0.3), width: 12 },
  ];
  for (const look of looks) {
    stroke(context, look.color, look.width, () => {
      for (const trail of trails) {
        if (trail.opacity < 1) continue;
        for (const shift of [-tile, 0, tile]) traceLine(context, trail.loop, shift, true);
      }
    });
  }
}

/** Paints small cracks in the dry loam: thin dark lines that fork. Most of them are at the sides. */
function paintCracks(sheet: Sheet, random: () => number): void {
  const { context, tile } = sheet;
  stroke(context, hsl(24, 22, 9, 0.45), 1.1, () => {
    for (let index = 0; index < 36; index++) {
      const inset = random() < 0.75 ? between(random, 240, 600) : between(random, 600, WIDTH / 2);
      let place = { x: random() < 0.5 ? inset : WIDTH - inset, y: random() * tile };
      let heading = random() * FULL;
      const line = [place];
      const parts = 3 + Math.floor(random() * 3);
      for (let part = 0; part < parts; part++) {
        heading += between(random, -0.7, 0.7);
        place = away(place, heading, between(random, 6, 14));
        line.push(place);
      }
      const fork = line[1] ?? place;
      const branch = [
        fork,
        away(fork, heading + between(random, 0.8, 1.4), between(random, 5, 10)),
      ];
      for (const shift of wrapShifts(fork.y, 70, tile)) {
        traceLine(context, line, shift);
        traceLine(context, branch, shift);
      }
    }
  });
}

/**
 * Paints a larger stone that lies partly in the floor: a soft dent of shade around it, the stone with its light at
 * the top left, and the loam that covers its bottom right part.
 */
function paintBuriedStone(sheet: Sheet, random: () => number, center: Point, size: number): void {
  const { context, tile } = sheet;
  const shape = blob(random, center, size, 0.18, 9, between(random, 0.6, 0.85), random() * FULL);
  const hue = between(random, 28, 44);
  const lightness = between(random, 22, 28);
  for (const shift of wrapShifts(center.y, size * 1.4, tile)) {
    fill(context, hsl(24, 30, 5, 0.35), () => {
      traceBlob(context, moved(shape, center, 1.15, { x: 1.5, y: 2 }), shift);
    });
    fill(
      context,
      glow(context, { x: center.x - size * 0.4, y: center.y - size * 0.4 }, shift, size * 1.8, [
        hsl(hue, 7, lightness + 6),
        hsl(hue, 8, lightness),
        hsl(hue, 9, lightness - 8),
      ]),
      () => {
        traceBlob(context, shape, shift);
      },
    );
    context.save();
    context.beginPath();
    traceBlob(context, shape, shift);
    context.clip();
    fill(context, toneColor(LOAM, -1, 0.85), () => {
      traceOval(
        context,
        { x: center.x + size * 0.55, y: center.y + size * 0.8 },
        size * 1.1,
        size * 0.6,
        -0.5,
        shift,
      );
    });
    context.restore();
  }
}

/**
 * A pillar of earth in a hall, from above: a lumpy round of earth in the colors of the walls, lit at its top left, with
 * a soft shade on the floor at its bottom right and lumps in its earth. (A dark middle looked like a hole.)
 */
function paintPillar(sheet: Sheet, random: () => number, pillar: Pillar): void {
  const { context, tile } = sheet;
  const { center, radius } = pillar;
  const outline = blob(random, center, radius, 0.16, 11, between(random, 0.85, 1), random() * FULL);
  for (const shift of wrapShifts(center.y, radius * 1.6, tile)) {
    context.filter = "blur(10px)";
    fill(context, hsl(24, 30, 4, 0.55), () => {
      traceBlob(context, moved(outline, center, 1.12, { x: 22, y: 30 }), shift);
    });
    context.filter = "none";
    fill(
      context,
      glow(context, { x: center.x - radius * 0.5, y: center.y - radius * 0.5 }, shift, radius * 2, [
        toneColor(SAND_TONES[0] ?? LOAM, 2),
        toneColor(SAND_TONES[3] ?? LOAM, -4),
        hsl(26, 20, 10),
      ]),
      () => {
        traceBlob(context, outline, shift);
      },
    );
    context.save();
    context.beginPath();
    traceBlob(context, outline, shift);
    context.clip();
    for (let index = 0; index < 90; index++) {
      const at = away(center, random() * FULL, radius * Math.sqrt(random()));
      const size = between(random, 5, 12);
      const lit = -Math.cos(Math.atan2(at.y - center.y, at.x - center.x) + Math.PI / 4);
      fill(context, hsl(24, 22, 9, 0.5), () => {
        traceOval(context, { x: at.x + 1.6, y: at.y + 1.6 }, size, size * 0.75, 0, shift);
      });
      fill(context, toneColor(SAND_TONES[1] ?? LOAM, -6 + 6 * lit, 0.6), () => {
        traceOval(context, at, size * 0.8, size * 0.6, 0, shift);
      });
    }
    // Its round top is nearer to the light: lighter at its top left, darker to its edge at the bottom right.
    fill(
      context,
      glow(
        context,
        { x: center.x - radius * 0.3, y: center.y - radius * 0.3 },
        shift,
        radius * 1.2,
        [
          toneColor(SAND_TONES[2] ?? LOAM, 6, 0.55),
          toneColor(SAND_TONES[0] ?? LOAM, 0, 0.2),
          hsl(24, 26, 10, 0),
        ],
      ),
      () => {
        traceOval(context, center, radius, radius, 0, shift);
      },
    );
    context.restore();
    stroke(context, hsl(24, 26, 7, 0.6), 3, () => {
      traceBlob(context, outline, shift);
    });
  }
}

/**
 * The far layer: the floor of the large chamber, of packed gray brown loam as short strokes of a brush, with patches
 * of dry sand, of damp loam and of cool gray loam, small cracks and larger stones that lie partly in it. The foot of
 * the walls with layers of sand at the two sides, the worn paths of the workers, the mouths of the tunnels and the
 * hollows of the side chambers, crumbs and grains of sand, and soft areas of light from the holes above. It is a little soft, because it is far from the camera.
 */
function paintFloor(random: () => number, look: NestLook): Painting {
  const tile = TILE;
  const plan = planOf(look);

  // First the large areas of color, small and blurred: each part of the floor gets its own loam.
  const under = createSheet(256, 256, tile);
  under.context.fillStyle = toneColor(LOAM, 0);
  under.context.fillRect(0, 0, WIDTH, tile);
  for (let index = 0; index < 60; index++) {
    const center = { x: between(random, -100, WIDTH + 100), y: random() * tile };
    const radius = between(random, 100, 260);
    const tone = pick(random, LOAM_TONES, LOAM);
    const shape = blob(random, center, radius, 0.3, 7, between(random, 0.6, 1), random() * FULL);
    fill(under.context, toneColor(tone, between(random, -2, 1.5), 0.5), () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, tile))
        traceBlob(under.context, shape, shift);
    });
  }

  // Patches of dry sand, of damp loam and of cool gray loam: most of them at the sides. In the middle, they are fainter.
  for (let index = 0; index < 22; index++) {
    const side = random() < 0.7;
    const inset = side ? between(random, 200, 560) : between(random, 560, WIDTH / 2);
    const center = { x: random() < 0.5 ? inset : WIDTH - inset, y: random() * tile };
    const radius = between(random, 70, 190);
    const tone = PATCH_TONES[index % PATCH_TONES.length] ?? LOAM;
    const shape = blob(random, center, radius, 0.35, 8, between(random, 0.5, 0.9), random() * FULL);
    fill(under.context, toneColor(tone, 0, side ? 0.5 : 0.3), () => {
      for (const shift of wrapShifts(center.y, radius * 1.4, tile))
        traceBlob(under.context, shape, shift);
    });
  }

  const sheet = createSheet(1024, 1024, tile);
  const { context } = sheet;
  context.drawImage(soften(under, 3), 0, 0, WIDTH, tile);

  // The strokes of the brush: short and flat, in all directions, as the feet of the ants packed the loam. Dark tones
  // come first, light tones lie on top, as a painter works.
  const tones = 7;
  const strokes: Stroke[][] = Array.from({ length: tones }, () => []);
  for (let index = 0; index < 3400; index++) {
    const center = { x: random() * WIDTH, y: random() * tile };
    const lit = lightAt(center.x, center.y, tile);
    const tone = Math.min(Math.floor((0.7 * random() + 0.3 * lit) * tones), tones - 1);
    strokes[tone]?.push({
      center,
      length: between(random, 10, 26),
      width: between(random, 4, 8),
      angle: random() * FULL,
    });
  }
  strokes.forEach((list, tone) => {
    const light = tone / (tones - 1);
    fillStrokes(sheet, list, hsl(26 + 8 * light, 10 + 4 * light, 15 + 10 * light, 0.45));
  });

  paintCracks(sheet, random);
  for (let index = 0; index < 18; index++) {
    const middle = index < 4;
    const inset = middle ? between(random, 520, 700) : between(random, 330, 560);
    const center = { x: random() < 0.5 ? inset : WIDTH - inset, y: random() * tile };
    paintBuriedStone(
      sheet,
      random,
      center,
      middle ? between(random, 7, 11) : between(random, 10, 22),
    );
  }

  for (const right of [false, true]) paintWallFace(sheet, random, right, look);
  for (const pillar of pillarsOf(look)) paintPillar(sheet, random, pillar);
  paintWornPaths(sheet, trailsOf(look));
  for (const tunnel of plan.tunnels) paintTunnel(sheet, random, tunnel, look);
  for (const chamber of plan.chambers) paintChamberHollow(sheet, random, chamber);

  // Crumbs of earth: small and dark. Grains of sand: small and a little lighter, most of them at the walls.
  const crumbs: Stroke[] = Array.from({ length: 520 }, () => ({
    center: { x: random() * WIDTH, y: random() * tile },
    length: between(random, 2.5, 6),
    width: between(random, 2, 4.5),
    angle: random() * FULL,
  }));
  fillStrokes(sheet, crumbs, hsl(26, 16, 8, 0.65));
  const sand: Stroke[] = Array.from({ length: 420 }, () => {
    const edge = between(random, 60, 360) * random();
    const right = random() < 0.5;
    return {
      center: { x: right ? WIDTH - 60 - edge : 60 + edge, y: random() * tile },
      length: between(random, 2, 4.5),
      width: between(random, 1.5, 3.5),
      angle: random() * FULL,
    };
  });
  fillStrokes(sheet, sand, toneColor(SAND_TONES[2] ?? LOAM, -2, 0.55));
  // Fine grains of sand on all the floor: very small and faint.
  const fine: Stroke[] = Array.from({ length: 700 }, () => ({
    center: { x: random() * WIDTH, y: random() * tile },
    length: between(random, 1.2, 2.6),
    width: between(random, 1, 2),
    angle: random() * FULL,
  }));
  fillStrokes(sheet, fine, toneColor(SAND_TONES[0] ?? LOAM, 0, 0.35));

  // Soft areas: darker near the walls, and the faint, warm light that falls through the holes above.
  const light = createSheet(256, 256, tile);
  fill(light.context, hsl(24, 30, 4, 0.35), () => {
    for (let index = 0; index < 10; index++) {
      const right = index % 2 === 1;
      const center = {
        x: right ? WIDTH + between(random, 40, 120) : -between(random, 40, 120),
        y: random() * tile,
      };
      const radius = between(random, 120, 200);
      const shape = blob(random, center, radius, 0.3, 8, between(random, 0.6, 1), random() * FULL);
      for (const shift of wrapShifts(center.y, radius * 1.4, tile))
        traceBlob(light.context, shape, shift);
    }
  });
  fill(light.context, hsl(look.glow.hue, 30, 52, 0.07 * look.glow.strength), () => {
    for (let index = 0; index < 4; index++) {
      const center = { x: between(random, 260, WIDTH - 260), y: ((index + random()) * tile) / 4 };
      const radius = between(random, 150, 230);
      const shape = blob(random, center, radius, 0.25, 7, between(random, 0.55, 0.8), 0.7);
      for (const shift of wrapShifts(center.y, radius * 1.3, tile))
        traceBlob(light.context, shape, shift);
    }
  });
  context.drawImage(soften(light, 6), 0, 0, WIDTH, tile);
  if (look.wash !== null) {
    context.fillStyle = look.wash;
    context.fillRect(0, 0, WIDTH, tile);
  }
  return { canvas: graded(softGround(sheet, 0.7, toneColor(LOAM, 0)), look.earth), tile };
}

/** The canvas with the colors of the earth of a part of the nest (`NestLook.earth`): a new canvas, or the same one. */
function graded(canvas: HTMLCanvasElement, earth: string | null): HTMLCanvasElement {
  if (earth === null) return canvas;
  const result = document.createElement("canvas");
  result.width = canvas.width;
  result.height = canvas.height;
  const context = context2d(result);
  context.filter = earth;
  context.drawImage(canvas, 0, 0);
  context.filter = "none";
  return result;
}

/** Paints one egg: a small dull cream oval with a soft light at its top left. */
function paintEgg(
  context: CanvasRenderingContext2D,
  random: () => number,
  center: Point,
  shift: number,
  lift: number,
): void {
  const tone = lifted(pick(random, BROOD_TONES, BROOD_TONES[0] ?? LOAM), lift);
  const size = between(random, 3.6, 4.8);
  const angle = random() * FULL;
  fill(
    context,
    glow(context, { x: center.x - size * 0.35, y: center.y - size * 0.35 }, shift, size * 1.6, [
      toneColor(tone, 2),
      toneColor(tone, -6),
      toneColor(tone, -18),
    ]),
    () => {
      traceOval(context, center, size, size * 0.72, angle, shift);
    },
  );
  stroke(context, hsl(30, 24, 12, 0.55), 0.8, () => {
    traceOval(context, center, size, size * 0.72, angle, shift);
  });
}

/** Paints one larva: a fat dull cream grub curled into a C, with its rings and a small brown head. */
function paintLarva(
  context: CanvasRenderingContext2D,
  random: () => number,
  center: Point,
  shift: number,
  lift: number,
): void {
  const tone = lifted(pick(random, BROOD_TONES, BROOD_TONES[0] ?? LOAM), lift);
  const size = between(random, 6.5, 8.5);
  const rings = larva(center, random() * FULL, size, 9);
  // The outline first, then the body: each ring hides the outline of the ring before it.
  fill(context, hsl(30, 24, 12, 0.7), () => {
    for (const ring of rings)
      traceOval(context, ring.center, ring.radius + 0.9, ring.radius + 0.9, 0, shift);
  });
  for (const ring of rings) {
    fill(
      context,
      glow(
        context,
        { x: ring.center.x - ring.radius * 0.4, y: ring.center.y - ring.radius * 0.4 },
        shift,
        ring.radius * 1.8,
        [toneColor(tone, 0), toneColor(tone, -14)],
      ),
      () => {
        traceOval(context, ring.center, ring.radius, ring.radius, 0, shift);
      },
    );
  }
  const head = rings.at(-1);
  if (head !== undefined) {
    fill(context, hsl(28, 30, 26), () => {
      traceOval(context, head.center, head.radius * 0.8, head.radius * 0.8, 0, shift);
    });
  }
}

/** Paints one pupa: a long dull cream cocoon with a darker end, lit at its top left. */
function paintPupa(
  context: CanvasRenderingContext2D,
  random: () => number,
  center: Point,
  shift: number,
  lift: number,
): void {
  const tone = lifted(pick(random, BROOD_TONES, BROOD_TONES[0] ?? LOAM), lift);
  const length = between(random, 9, 11.5);
  const breadth = length * between(random, 0.5, 0.58);
  const angle = random() * FULL;
  fill(
    context,
    glow(context, { x: center.x - length * 0.3, y: center.y - length * 0.3 }, shift, length * 1.4, [
      toneColor(tone, -1),
      toneColor(tone, -8),
      toneColor(tone, -20),
    ]),
    () => {
      traceOval(context, center, length, breadth, angle, shift);
    },
  );
  // The dark end of the cocoon.
  fill(context, toneColor({ ...tone, saturation: 22 }, -30, 0.8), () => {
    traceOval(
      context,
      away(center, angle, length * 0.78),
      length * 0.22,
      breadth * 0.5,
      angle,
      shift,
    );
  });
  stroke(context, hsl(30, 24, 12, 0.6), 0.9, () => {
    traceOval(context, center, length, breadth, angle, shift);
  });
}

/** Paints one seed or grain: a dull brown pointed oval with a groove along it and a light side at its top left. */
function paintGrain(
  context: CanvasRenderingContext2D,
  random: () => number,
  center: Point,
  shift: number,
  lift: number,
): void {
  const tone = lifted(pick(random, SEED_TONES, SEED_TONES[0] ?? LOAM), lift);
  const length = between(random, 9, 14);
  const angle = random() * FULL;
  const outline = grain(center, angle, length, length * between(random, 0.42, 0.55), 14);
  fill(
    context,
    glow(context, { x: center.x - length * 0.25, y: center.y - length * 0.25 }, shift, length, [
      toneColor(tone, 4),
      toneColor(tone, -6),
    ]),
    () => {
      traceBlob(context, outline, shift);
    },
  );
  stroke(context, toneColor(tone, -14, 0.8), 0.9, () => {
    const from = away(center, angle, length * 0.32);
    const to = away(center, angle + Math.PI, length * 0.32);
    context.moveTo(from.x, from.y + shift);
    context.lineTo(to.x, to.y + shift);
  });
  stroke(context, hsl(26, 26, 9, 0.6), 0.8, () => {
    traceBlob(context, outline, shift);
  });
}

/** Paints one small thing: an egg, a larva, a pupa or a grain. `lift` makes it lighter or darker in percent. */
type PaintSmall = (
  context: CanvasRenderingContext2D,
  own: () => number,
  center: Point,
  shift: number,
  lift: number,
) => void;

/**
 * Paints a thing as small as a grain, and a second time at the other edge of the tile if it is near an edge. `lift`
 * makes it lighter or darker in percent.
 */
function paintSmall(
  sheet: Sheet,
  random: () => number,
  center: Point,
  paint: PaintSmall,
  lift = 0,
): void {
  // Each copy gets the same random numbers: the two copies at the seam must be the same picture.
  const seed = Math.floor(random() * 2 ** 31);
  for (const shift of wrapShifts(center.y, 16, sheet.tile))
    paint(sheet.context, cosmeticRandom(seed), center, shift, lift);
}

/**
 * How much lighter a thing in a pile is, in percent: a pile is a low mound. Its top left side gets the light, its
 * bottom right side and its edge are in the shade.
 */
function moundLift(place: Point, middle: Point, reach: number): number {
  const dx = (place.x - middle.x) / reach;
  const dy = (place.y - middle.y) / reach;
  return 2.5 * Math.max(1 - Math.hypot(dx, dy), 0) - 2.5 * (dx + dy) - 4;
}

/** Paints one lump of the fungus: a soft, dull gray ball with a dark gap around it. */
function paintFungusLump(
  context: CanvasRenderingContext2D,
  random: () => number,
  center: Point,
  shift: number,
  lift: number,
): void {
  const tone = pick(random, FUNGUS_TONES, FUNGUS_TONES[0] ?? LOAM);
  const size = between(random, 2.5, 5);
  fill(context, hsl(30, 10, 16, 0.6), () => {
    traceOval(context, { x: center.x + 0.8, y: center.y + 1 }, size + 0.8, size + 0.8, 0, shift);
  });
  fill(
    context,
    glow(context, { x: center.x - size * 0.4, y: center.y - size * 0.4 }, shift, size * 1.7, [
      toneColor(tone, lift),
      toneColor(tone, lift - 12),
    ]),
    () => {
      traceOval(context, center, size, size * 0.9, 0, shift);
    },
  );
}

/**
 * Paints the garden of fungus in a side chamber: a spongy mound of small dull gray lumps, with fine threads that reach
 * out of it over the floor.
 */
function paintFungus(
  sheet: Sheet,
  random: () => number,
  middle: Point,
  reach: number,
  squash: number,
): void {
  const { context, tile } = sheet;
  const base = FUNGUS_TONES[1] ?? LOAM;
  for (const shift of wrapShifts(middle.y, reach + 20, tile)) {
    fill(
      context,
      glow(context, { x: middle.x - reach * 0.3, y: middle.y - reach * 0.3 }, shift, reach * 1.5, [
        toneColor(base, -8),
        toneColor(base, -18),
        toneColor(base, -26, 0.9),
      ]),
      () => {
        traceOval(context, middle, reach * 1.05, reach * squash * 1.05, 0, shift);
      },
    );
  }
  for (const place of heap(random, middle, reach, squash, 110))
    paintSmall(sheet, random, place, paintFungusLump, moundLift(place, middle, reach));
  // The fine threads: thin, pale and faint, from the mound out over the floor.
  const threads = Array.from({ length: 80 }, () => {
    const around = random() * FULL;
    const out = away(middle, around, reach * between(random, 0.5, 1));
    const from = { x: out.x, y: middle.y + (out.y - middle.y) * squash };
    const via = away(from, around + between(random, -0.5, 0.5), between(random, 3, 9));
    const to = away(from, around + between(random, -0.6, 0.6), between(random, 6, 18));
    return { from, via, to };
  });
  stroke(context, toneColor(FUNGUS_TONES[2] ?? LOAM, 0, 0.4), 0.6, () => {
    for (const thread of threads) {
      for (const shift of wrapShifts(thread.from.y, 30, tile)) {
        context.moveTo(thread.from.x, thread.from.y + shift);
        context.quadraticCurveTo(
          thread.via.x,
          thread.via.y + shift,
          thread.to.x,
          thread.to.y + shift,
        );
      }
    }
  });
}

/**
 * The things in a side chamber: a pile of eggs, larvae with some eggs, pupae in rows, a store of seeds, or a garden of
 * fungus.
 */
function paintChamberThings(sheet: Sheet, random: () => number, chamber: Chamber): void {
  const { center, radiusX, radiusY } = chamber;
  const right = center.x > WIDTH / 2;
  // The pile lies a little toward the wall of the chamber, away from the large chamber.
  const middle = { x: center.x + (right ? 10 : -10), y: center.y };
  const reach = radiusX * 0.55;
  const squash = radiusY / radiusX;
  switch (chamber.kind) {
    case "eggs":
      for (const place of heap(random, middle, reach * 0.85, squash, 120))
        paintSmall(sheet, random, place, paintEgg, moundLift(place, middle, reach));
      break;
    case "larvae": {
      const places = heap(random, middle, reach, squash, 30);
      for (const place of places) {
        const lift = moundLift(place, middle, reach);
        paintSmall(sheet, random, place, random() < 0.6 ? paintLarva : paintEgg, lift);
      }
      break;
    }
    case "pupae":
      for (const place of heap(random, middle, reach * 0.9, squash, 46))
        paintSmall(sheet, random, place, paintPupa, moundLift(place, middle, reach));
      break;
    case "seeds":
      for (const place of heap(random, middle, reach, squash, 150))
        paintSmall(sheet, random, place, paintGrain, moundLift(place, middle, reach));
      break;
    case "fungus":
      paintFungus(sheet, random, middle, reach, squash);
      break;
  }
}

/** Paints a small stone: a gray brown pebble with a lit edge at the top left. */
function paintPebble(sheet: Sheet, random: () => number, center: Point, size: number): void {
  const { context, tile } = sheet;
  const shape = blob(random, center, size, 0.18, 9, between(random, 0.65, 0.9), random() * FULL);
  const lightness = between(random, 22, 30);
  const hue = between(random, 24, 40);
  for (const shift of wrapShifts(center.y, size * 1.2, tile)) {
    fill(
      context,
      glow(context, { x: center.x - size * 0.4, y: center.y - size * 0.4 }, shift, size * 1.8, [
        hsl(hue, 8, lightness + 6),
        hsl(hue, 9, lightness),
        hsl(hue, 10, lightness - 10),
      ]),
      () => {
        traceBlob(context, shape, shift);
      },
    );
    stroke(context, hsl(26, 20, 7, 0.6), 1.2, () => {
      traceBlob(context, shape, shift);
    });
  }
}

/** Paints a clod of earth: a lumpy, dark piece of loam. */
function paintClod(sheet: Sheet, random: () => number, center: Point, size: number): void {
  const { context, tile } = sheet;
  const shape = blob(random, center, size, 0.3, 8, between(random, 0.6, 0.95), random() * FULL);
  const tone = pick(random, LOAM_TONES, LOAM);
  for (const shift of wrapShifts(center.y, size * 1.4, tile)) {
    fill(
      context,
      glow(context, { x: center.x - size * 0.4, y: center.y - size * 0.4 }, shift, size * 1.9, [
        toneColor(tone, 5),
        toneColor(tone, -1),
        toneColor(tone, -8),
      ]),
      () => {
        traceBlob(context, shape, shift);
      },
    );
  }
}

/** A place near the walls, out of the side chambers, the tunnels and the calm middle. */
function nearWall(random: () => number, plan: NestPlan, look: NestLook): Point {
  const pillars = pillarsOf(look);
  for (let tries = 0; tries < 20; tries++) {
    const right = random() < 0.5;
    const y = random() * TILE;
    const inset = footInset(y, right, look) + between(random, -60, 210);
    const place = { x: right ? WIDTH - inset : inset, y };
    const free =
      clearOfPillars(place, pillars, 20) &&
      plan.chambers.every((chamber) => {
        const down = Math.abs(place.y - chamber.center.y) % TILE;
        const dy = Math.min(down, TILE - down) / (chamber.radiusY + 24);
        const dx = (place.x - chamber.center.x) / (chamber.radiusX + 24);
        return dx * dx + dy * dy > 1;
      });
    if (free) return place;
  }
  const y = random() * TILE;
  return { x: footInset(y, false, look) - between(random, 10, 110), y };
}

/**
 * The middle layer: the things that lie on the floor. In the side chambers: piles of eggs, larvae and pupae, and stores
 * of seeds. At the walls: small stones, clods and crumbs of earth, and some lost seeds. The middle of the large chamber
 * stays calm and open for the fight. Each thing casts a short, soft shade that touches it: they lie on the floor.
 */
function paintThings(random: () => number, look: NestLook): Painting {
  const tile = TILE;
  const plan = planOf(look);
  const low = createSheet(2048, 2048, tile);
  const high = createSheet(2048, 2048, tile);
  for (const chamber of plan.chambers) paintChamberThings(low, random, chamber);
  for (let index = 0; index < 34; index++) {
    paintPebble(high, random, nearWall(random, plan, look), between(random, 6, 13));
  }
  for (let index = 0; index < 70; index++) {
    paintClod(low, random, nearWall(random, plan, look), between(random, 3, 8));
  }
  for (let index = 0; index < 18; index++) {
    paintSmall(low, random, nearWall(random, plan, look), paintGrain);
  }
  // Thin roots that grew out of the foot of a wall and lie on the floor.
  for (let index = 0; index < 14; index++) {
    const right = index % 2 === 1;
    const y = random() * tile;
    const start = { x: footX(y, right, look) + (right ? 6 : -6), y };
    const length = between(random, 60, 150);
    const one = root(
      random,
      start,
      (right ? Math.PI : 0) + between(random, -0.9, 0.9),
      length,
      between(random, 2.5, 4),
      7,
    );
    for (const shift of wrapShifts(y, length, tile)) {
      paintRoot(high.context, one.points, one.widths, shift, 17);
    }
  }
  // Some single stones and lost seeds in the large chamber: few and small, so that the middle stays calm.
  for (let index = 0; index < 6; index++) {
    paintPebble(
      high,
      random,
      { x: between(random, 380, WIDTH - 380), y: random() * tile },
      between(random, 4, 7),
    );
  }
  for (let index = 0; index < 6; index++) {
    paintSmall(
      low,
      random,
      { x: between(random, 360, WIDTH - 360), y: random() * tile },
      paintGrain,
    );
  }

  if (look.middle !== null) paintMiddle(low, high, random, look.middle, pillarsOf(look));

  // The shades are short and touch the things: they lie on the floor and do not float over it.
  low.context.globalCompositeOperation = "destination-over";
  drawMoved(low, shadeOf(low, SHADE, 512, 1.2), { x: 2, y: 3 }, 0.6);
  low.context.globalCompositeOperation = "source-over";
  drawMoved(low, shadeOf(high, SHADE, 512, 1.5), { x: 3, y: 4 }, 0.65);
  drawMoved(low, high.canvas, { x: 0, y: 0 }, 1);
  // The color of the form lies on the things too, and only on them: they get as dark as the floor.
  if (look.wash !== null) {
    low.context.globalCompositeOperation = "source-atop";
    low.context.fillStyle = look.wash;
    low.context.fillRect(0, 0, WIDTH, tile);
    low.context.globalCompositeOperation = "source-over";
  }
  return { canvas: low.canvas, tile };
}

/**
 * A piece of a leaf that a leafcutter ant cut and lost: a small green piece with straight cut edges and a lighter
 * middle vein. Its green is dull, darker than the green leaves of the leafcutter ants that fall in the fight.
 */
function paintLeafBit(
  context: CanvasRenderingContext2D,
  random: () => number,
  center: Point,
  shift: number,
): void {
  const size = between(random, 10, 17);
  const angle = random() * FULL;
  const corners = Array.from({ length: 5 }, (_, index) =>
    away(
      center,
      angle + (FULL * index) / 5 + between(random, -0.3, 0.3),
      size * between(random, 0.6, 1),
    ),
  );
  const tone = {
    hue: between(random, 80, 100),
    saturation: 26,
    lightness: between(random, 24, 30),
  };
  fill(context, toneColor(tone, 0), () => {
    corners.forEach((corner, index) => {
      if (index === 0) context.moveTo(corner.x, corner.y + shift);
      else context.lineTo(corner.x, corner.y + shift);
    });
    context.closePath();
  });
  stroke(context, toneColor(tone, 8, 0.6), 1, () => {
    const from = corners[0] ?? center;
    context.moveTo(from.x, from.y + shift);
    context.lineTo(center.x, center.y + shift);
  });
}

/** The painter of each small thing of the middle. */
const SMALL_PAINTERS: Record<SmallThing, PaintSmall> = {
  grain: paintGrain,
  pupa: paintPupa,
  egg: paintEgg,
  larva: paintLarva,
  fungus: paintFungusLump,
  leafBit: paintLeafBit,
};

/**
 * A heap of earth that the ants dug out of the nest: a low dome of crumbs of loam, lit at its top left, with a short
 * shade at its bottom right and no hard edge.
 */
function paintHeap(sheet: Sheet, random: () => number, center: Point, radius: number): void {
  const { context, tile } = sheet;
  const tone = pick(random, SAND_TONES, LOAM);
  type Crumb = { at: Point; size: number; lit: number };
  const crumbs: Crumb[] = Array.from({ length: Math.round(radius * 9) }, () => {
    const at = away(center, random() * FULL, radius * Math.sqrt(random()));
    const facing = (center.x - at.x + (center.y - at.y)) / (radius * 1.4);
    return { at, size: between(random, 1.2, 2.8), lit: facing + between(random, -0.4, 0.4) };
  });
  for (const shift of wrapShifts(center.y, radius * 1.4, tile)) {
    fill(
      context,
      glow(
        context,
        { x: center.x - radius * 0.3, y: center.y - radius * 0.3 },
        shift,
        radius * 1.3,
        [toneColor(tone, 2), toneColor(tone, -4, 0.9), toneColor(tone, -8, 0)],
      ),
      () => {
        traceOval(context, center, radius * 1.15, radius * 1.05, 0, shift);
      },
    );
    for (const [low, high, lighter] of [
      [-9, -0.3, -9],
      [-0.3, 0.3, 0],
      [0.3, 9, 9],
    ] as const) {
      fill(context, toneColor(tone, lighter), () => {
        for (const crumb of crumbs) {
          if (crumb.lit >= low && crumb.lit < high) {
            traceOval(context, crumb.at, crumb.size, crumb.size * 0.85, 0, shift);
          }
        }
      });
    }
  }
}

/** The things in the middle of the large chamber: heaps of earth, roots across the floor, and small things. */
function paintMiddle(
  low: Sheet,
  high: Sheet,
  random: () => number,
  middle: NonNullable<NestLook["middle"]>,
  pillars: Pillar[],
): void {
  const tile = low.tile;
  /** A place in the middle, out of the pillars (after some tries, any place in the middle). */
  const inMiddle = (): Point => {
    let place = { x: between(random, 380, WIDTH - 380), y: random() * tile };
    for (let tries = 0; tries < 12 && !clearOfPillars(place, pillars, 70); tries++) {
      place = { x: between(random, 380, WIDTH - 380), y: random() * tile };
    }
    return place;
  };
  for (let index = 0; index < middle.heaps; index++) {
    paintHeap(low, random, inMiddle(), between(random, 34, 64));
  }
  for (let index = 0; index < middle.roots; index++) {
    const start = inMiddle();
    const length = between(random, 140, 260);
    const one = root(random, start, random() * FULL, length, between(random, 8, 13), 9);
    for (const shift of wrapShifts(start.y, length, tile)) {
      paintRoot(high.context, one.points, one.widths, shift, 21);
    }
  }
  for (const { thing, piles, each } of middle.scatter) {
    for (let pile = 0; pile < piles; pile++) {
      const reach = 6 + Math.sqrt(each) * 7;
      for (const place of heap(random, inMiddle(), reach, 0.8, each)) {
        paintSmall(low, random, place, SMALL_PAINTERS[thing]);
      }
    }
  }
}

/** Paints a root: dark brown, thick at the wall and thin at its tip, with a lit line along its top left side. */
function paintRoot(
  context: CanvasRenderingContext2D,
  points: Point[],
  widths: number[],
  shift: number,
  lightness = 13,
): void {
  points.slice(1).forEach((point, index) => {
    const from = points[index] ?? point;
    const width = widths[index] ?? 1;
    stroke(context, hsl(26, 28, lightness), width, () => {
      context.moveTo(from.x, from.y + shift);
      context.lineTo(point.x, point.y + shift);
    });
  });
  points.slice(1).forEach((point, index) => {
    const from = points[index] ?? point;
    const width = widths[index] ?? 1;
    stroke(context, hsl(32, 26, lightness + 17, 0.6), Math.max(width * 0.3, 0.9), () => {
      context.moveTo(from.x - width * 0.25, from.y - width * 0.25 + shift);
      context.lineTo(point.x - width * 0.25, point.y - width * 0.25 + shift);
    });
  });
}

/**
 * The near layer: the tops of the walls at the two sides, dark and lumpy, with stones in the earth, and the roots that
 * come through them. Some long roots hang from the roof of the chamber far into the picture. They are dark and a
 * little out of focus, because they are nearer to the camera.
 */
function paintWalls(random: () => number, look: NestLook): Painting {
  const tile = 3200;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  for (const right of [false, true]) {
    // The top of the wall: a dark band with lumps along its edge.
    const steps = 80;
    const phase = random() * FULL;
    const edge = Array.from({ length: steps + 1 }, (_, step) => {
      const y = (tile * step) / steps;
      const turn = (FULL * y) / tile;
      const inset =
        70 +
        look.narrow +
        nearInset(right, look) +
        24 * Math.sin(3 * turn + phase) +
        12 * Math.sin(7 * turn + 2 * phase) +
        between(random, -6, 6);
      return { x: right ? WIDTH - inset : inset, y };
    });
    // The ends of the edge meet at the seam.
    const first = edge[0];
    if (first !== undefined) edge[steps] = { x: first.x, y: tile };
    const outside = right ? WIDTH + 30 : -30;
    fill(context, hsl(26, 22, 8), () => {
      context.moveTo(outside, 0);
      traceLine(context, edge, 0);
      context.lineTo(outside, tile);
      context.closePath();
    });
    // Lumps of earth along the edge, and stones in the earth.
    for (let index = 0; index < 40; index++) {
      const at = edge[Math.floor(random() * steps)] ?? { x: 0, y: 0 };
      const center = { x: at.x + (right ? 1 : -1) * between(random, 0, 20), y: at.y };
      const size = between(random, 16, 36);
      const shape = blob(random, center, size, 0.25, 8, between(random, 0.6, 0.9), random() * FULL);
      fill(context, hsl(26, 22, between(random, 8, 14)), () => {
        for (const shift of wrapShifts(center.y, size, tile)) traceBlob(context, shape, shift);
      });
    }
    // The lit top of the edge of the right wall faces the light; the left wall has only a faint line.
    stroke(context, hsl(32, 20, right ? 27 : 19, 0.6), 4, () => {
      traceLine(context, edge, 0);
    });
    // Roots that come through the wall, and some long roots that hang far into the picture.
    for (let index = 0; index < 12; index++) {
      const hanging = index % look.hanging === look.hanging - 1;
      const start = { x: right ? WIDTH + 10 : -10, y: random() * tile };
      const length = hanging ? between(random, 320, 460) : between(random, 140, 300);
      const angle = (right ? Math.PI : 0) + between(random, -0.6, 0.6);
      const main = root(random, start, angle, length, hanging ? 11 : between(random, 13, 20), 8);
      const branches = [3, 5].map((step) => {
        const from = main.points[step] ?? start;
        const side = random() < 0.5 ? -1 : 1;
        return root(
          random,
          from,
          angle + side * between(random, 0.5, 1.1),
          length * between(random, 0.2, 0.35),
          (main.widths[step] ?? 4) * 0.6,
          4,
        );
      });
      for (const shift of wrapShifts(start.y, length, tile)) {
        for (const one of [...branches, main]) paintRoot(context, one.points, one.widths, shift);
      }
    }
  }
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 256, 3), { x: 22, y: 30 }, 0.5);
  context.globalCompositeOperation = "source-over";
  return { canvas: graded(soften(sheet, 1.2), look.earth), tile };
}

/**
 * The nearest layer, far out of focus: faint shafts of warm light from holes in the roof, with some dust in them, and
 * crumbs of earth and sand that trickle down near the walls. The light is soft and has no bright spot: a bright spot
 * looks like pollen or like a shot.
 */
function paintTrickle(random: () => number, look: NestLook): Painting {
  const tile = 4000;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  const shafts = look.shafts.count;
  for (let index = 0; index < shafts; index++) {
    const start = {
      x: between(random, -120, 200),
      y: ((index + between(random, 0.2, 0.8)) * tile) / shafts,
    };
    const end = away(start, between(random, 0.55, 0.8), between(random, 700, 950));
    const width = between(random, 80, 130);
    const side = { x: -Math.sin(0.65) * width, y: Math.cos(0.65) * width };
    const gradient = context.createLinearGradient(start.x, start.y, end.x, end.y);
    gradient.addColorStop(0, hsl(look.shafts.hue, 30, 76, 0.022 * look.shafts.strength));
    gradient.addColorStop(1, hsl(look.shafts.hue, 30, 76, 0));
    // Three shapes on top of each other, each narrower: the shaft is lighter in its middle and has soft edges.
    for (const part of [1.3, 0.85, 0.45]) {
      for (const shift of wrapShifts(start.y, 1000, tile)) {
        fill(context, gradient, () => {
          context.moveTo(start.x - side.x * part, start.y - side.y * part + shift);
          context.lineTo(start.x + side.x * part, start.y + side.y * part + shift);
          context.lineTo(end.x + side.x * 1.6 * part, end.y + side.y * 1.6 * part + shift);
          context.lineTo(end.x - side.x * 1.6 * part, end.y - side.y * 1.6 * part + shift);
          context.closePath();
        });
      }
    }
    // The dust in the shaft: few and faint, so that a grain does not look like a thing to collect.
    fill(context, hsl(34, 18, 70, 0.14), () => {
      for (let grainIndex = 0; grainIndex < 12; grainIndex++) {
        const along = random();
        const place = {
          x: start.x + (end.x - start.x) * along + side.x * between(random, -1, 1),
          y: start.y + (end.y - start.y) * along + side.y * between(random, -1, 1),
        };
        const size = between(random, 3, 6);
        for (const shift of wrapShifts(place.y, size, tile))
          traceOval(context, place, size, size, 0, shift);
      }
    });
  }
  // Sand and crumbs that trickle down from the roof near the walls: a loose stream of small grains, and some dark
  // clods far out of focus.
  const streams = 6;
  for (let index = 0; index < streams; index++) {
    const right = index % 2 === 1;
    const middle = {
      x: right
        ? WIDTH - look.narrow - between(random, 30, 200)
        : look.narrow + between(random, 30, 200),
      y: ((index + between(random, 0.2, 0.8)) * tile) / streams,
    };
    fill(context, hsl(32, 18, 34, 0.3), () => {
      for (let grainIndex = 0; grainIndex < 40; grainIndex++) {
        const place = {
          x: middle.x + (random() + random() - 1) * 28,
          y: middle.y + (random() - 0.5) * 360,
        };
        const size = between(random, 2.5, 5);
        for (const shift of wrapShifts(place.y, size, tile))
          traceOval(context, place, size, size * 1.6, 0, shift);
      }
    });
    fill(context, hsl(24, 26, 6, 0.6), () => {
      for (let clod = 0; clod < 3; clod++) {
        const center = {
          x: middle.x + between(random, -60, 60),
          y: middle.y + between(random, -200, 200),
        };
        const size = between(random, 24, 60);
        const shape = blob(
          random,
          center,
          size,
          0.3,
          8,
          between(random, 0.6, 0.9),
          random() * FULL,
        );
        for (const shift of wrapShifts(center.y, size * 1.3, tile))
          traceBlob(context, shape, shift);
      }
    });
  }
  return { canvas: soften(sheet, 3), tile };
}

/**
 * The lights of the ant nest: the dim, warm light that falls through the holes from above, from the top left as the
 * sun, a little weaker than the sun, and a warm light from all sides. No surface gets more light than by day: no
 * figure glows.
 */
export const ANTNEST_LIGHTS: SceneLights = {
  beams: [{ color: "#fff6ea", strength: 2, from: [-0.6, 0.8, 1] }],
  around: { color: "#f2ebe2", strength: 0.9 },
};

/** The speed of the floor and of the things on it, in field units per second. */
const FLOOR_SPEED = 26;

/**
 * The ant nest in the free play: the mix of the side chambers, the walls at their place, three faint shafts of light,
 * and all workers.
 */
const FREE_LOOK: NestLook = {
  variant: 0,
  chambers: null,
  perSide: 4,
  narrow: 0,
  shape: { kind: "corridor" },
  shafts: { count: 3, strength: 1, hue: 36 },
  glow: { strength: 1, hue: 34 },
  wash: null,
  earth: null,
  workers: 1,
  hanging: 4,
  lights: ANTNEST_LIGHTS,
  middle: null,
};

/**
 * The forms of the ant nest in chapter 1, from the surface down: the deeper, the darker and the warmer (the levels of
 * chapter 1 in CAMPAIGN.md). All floors stay much darker than the brown enemies.
 * The form "entrance" is no look of the nest: it is the ground over the nest (`antnest-surface-painter.ts`).
 * - "tunnels": the walls come close, the light is dim, few side chambers.
 * - "storerooms": side chambers full of seeds.
 * - "fungus": the gardens of fungus of the leafcutter ants: damp, cool and dim.
 * - "brood": the brood chambers near the queen: eggs, larvae and pupae, in a warm, red light, with no shaft of light.
 */
const NEST_LOOKS: Record<Exclude<NestForm, "entrance">, NestLook> = {
  tunnels: {
    variant: 1,
    chambers: ["pupae", "seeds"],
    perSide: 1,
    narrow: 110,
    // A winding tunnel.
    shape: { kind: "winding", swing: 170, turns: 1 },
    shafts: { count: 1, strength: 0.7, hue: 36 },
    glow: { strength: 0.5, hue: 34 },
    wash: "hsla(24, 40%, 3%, 0.2)",
    // Cool, gray clay: the tunnels are deep in the clay under the garden.
    earth: "saturate(0.35) brightness(1.04)",
    workers: 0.7,
    hanging: 3,
    middle: { heaps: 5, roots: 7, scatter: [{ thing: "grain", piles: 3, each: 5 }] },
    lights: {
      beams: [{ color: "#fff0e0", strength: 1.8, from: [-0.6, 0.8, 1] }],
      around: { color: "#eee4d8", strength: 0.85 },
    },
  },
  storerooms: {
    variant: 2,
    chambers: ["seeds"],
    perSide: 2,
    narrow: -120,
    // A wide hall with pillars of earth: the store of the nest.
    shape: { kind: "hall", pillars: 3 },
    shafts: { count: 2, strength: 0.8, hue: 36 },
    glow: { strength: 0.8, hue: 34 },
    wash: "hsla(24, 40%, 3%, 0.12)",
    // Dry, light, sandy loam: the stores must stay dry.
    earth: "sepia(0.4) saturate(1.5) brightness(1.2)",
    workers: 1,
    hanging: 4,
    middle: { heaps: 3, roots: 2, scatter: [{ thing: "grain", piles: 7, each: 22 }] },
    lights: ANTNEST_LIGHTS,
  },
  fungus: {
    variant: 3,
    chambers: ["fungus", "fungus", "seeds"],
    perSide: 2,
    narrow: 60,
    // The garden lies at the left wall and opens to the right, into the dark.
    shape: { kind: "open", side: "right", out: 450 },
    shafts: { count: 1, strength: 0.6, hue: 190 },
    glow: { strength: 1.4, hue: 170 },
    wash: "hsla(185, 35%, 16%, 0.24)",
    // Damp, dark, olive earth: the fungus needs it wet.
    earth: "hue-rotate(38deg) saturate(1.5) brightness(0.95)",
    workers: 1,
    hanging: 4,
    middle: {
      heaps: 2,
      roots: 2,
      scatter: [
        { thing: "leafBit", piles: 8, each: 7 },
        { thing: "fungus", piles: 5, each: 26 },
      ],
    },
    lights: {
      beams: [{ color: "#eef4f0", strength: 1.8, from: [-0.6, 0.8, 1] }],
      around: { color: "#e4ebe8", strength: 0.85 },
    },
  },
  // The hall of the queen (the user's wish, 2026-12-08: her place looks like no other): a wide, clean floor with the
  // eggs that she laid, chambers full of eggs, one shaft of warm light on the middle, and a warm amber glow. Her court
  // stands along the walls (`court-view.ts`).
  throne: {
    variant: 5,
    chambers: ["eggs"],
    perSide: 3,
    // The walls stand out of the picture: her hall is wide and open, her court walks in from all sides (the user's
    // wish, 2026-12-08).
    narrow: -300,
    shape: { kind: "corridor" },
    shafts: { count: 1, strength: 1.3, hue: 32 },
    glow: { strength: 2.2, hue: 26 },
    wash: "hsla(16, 50%, 12%, 0.16)",
    earth: null,
    workers: 1,
    hanging: 6,
    middle: { heaps: 0, roots: 0, scatter: [{ thing: "egg", piles: 9, each: 26 }] },
    lights: {
      beams: [{ color: "#fff0dc", strength: 2, from: [-0.6, 0.8, 1] }],
      around: { color: "#f2e2d0", strength: 0.85 },
    },
  },
  brood: {
    variant: 4,
    chambers: ["eggs", "larvae", "pupae"],
    perSide: 2,
    narrow: 150,
    // Deep, round bays for the brood, by turns at the left and at the right.
    shape: { kind: "bays", depth: 230 },
    shafts: { count: 0, strength: 0, hue: 36 },
    glow: { strength: 2.6, hue: 12 },
    wash: "hsla(6, 55%, 16%, 0.22)",
    // Red clay, warm near the queen.
    earth: "hue-rotate(-12deg) saturate(1.6) brightness(0.95)",
    workers: 1,
    hanging: 5,
    middle: {
      heaps: 2,
      roots: 1,
      scatter: [
        { thing: "pupa", piles: 4, each: 12 },
        { thing: "egg", piles: 4, each: 20 },
        { thing: "larva", piles: 3, each: 7 },
      ],
    },
    lights: {
      beams: [{ color: "#ffe8dc", strength: 1.9, from: [-0.6, 0.8, 1] }],
      around: { color: "#f0dcd0", strength: 0.85 },
    },
  },
};

/**
 * The ant nest with a look: the floor of the large chamber with the tunnels and the side chambers, the things on the
 * floor, the workers that walk on it, the tops of the walls with the roots, and the sand that trickles down in the
 * shafts of light. The floor is deep below the roof: it moves slower than the lawn of the garden. The brood, the seeds
 * and the stones lie on the floor: they move with it, at the same speed. Else they slide over the loam and seem to
 * float.
 */
function nestArt(look: NestLook): SceneArt {
  return {
    ground: { paint: (random) => paintFloor(random, look), speed: FLOOR_SPEED },
    plants: { paint: (random) => paintThings(random, look), speed: FLOOR_SPEED },
    workers: () => workersOf(look),
    fliers: null,
    near: (random) => paintWalls(random, look),
    blur: (random) => paintTrickle(random, look),
    haze: new Color(0.03, 0.022, 0.016),
    lights: look.lights,
    dust: 0.1,
  };
}

/** The ant nest of the free play. */
export const ANTNEST_ART: SceneArt = nestArt(FREE_LOOK);

/** The ant nest in each of its forms (chapter 1 of the campaign). */
export const NEST_ARTS: Record<NestForm, SceneArt> = {
  entrance: SURFACE_ART,
  tunnels: nestArt(NEST_LOOKS.tunnels),
  storerooms: nestArt(NEST_LOOKS.storerooms),
  fungus: nestArt(NEST_LOOKS.fungus),
  brood: nestArt(NEST_LOOKS.brood),
  throne: nestArt(NEST_LOOKS.throne),
};
