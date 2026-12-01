import { Color } from "three";
import {
  coalPiece,
  cornerWeb,
  crack,
  lampLight,
  sackOutline,
  slabFloor,
  slabOutline,
  STONE_TONES,
  type Lamp,
} from "./cellar-shapes.ts";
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
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";

/**
 * The painter of the vaulted cellar: the camera looks down on a floor of old stone slabs, with moss in the joints.
 * Along the walls stand wooden crates, potato sacks, barrels, preserving jars and a heap of coal. A lamp gives one
 * dim, warm pool of light. It paints each layer one time into a 2D canvas, with the brushes of `paint-canvas.ts`.
 * The stone is a cool, dark blue gray: the spiders are brown, gray brown and yellow, and they must stay easy to see.
 * Nothing is pink (the enemy shots), nothing is golden (the pollen), and no web is sharp (the webs of the orb weavers
 * catch the stones of Seven).
 */

/** The color of all shade: a very dark blue. */
const SHADE = hsl(222, 40, 3);
/** The dark mortar in the joints between the slabs. */
const MORTAR = hsl(220, 16, 8);
/** The stone, if the list of the stone colors has no entry. */
const STONE: Tone = { hue: 212, saturation: 10, lightness: 22 };

/** The pool of light of the lamp, in the layer of the things on the floor. */
const LAMP: Lamp = { center: { x: WIDTH * 0.42, y: 820 }, reach: 400 };

/** A stone color, lighter or darker by `lighter` percent. */
function toneColor(tone: Tone, lighter: number, alpha = 1): string {
  return hsl(tone.hue, tone.saturation, tone.lightness + lighter, alpha);
}

/** A random item of a list. */
function pick<Item>(random: () => number, list: Item[], fallback: Item): Item {
  return list[Math.floor(random() * list.length)] ?? fallback;
}

/**
 * Draws in the units of a thing: the middle of the thing is at (0, 0) and x goes in the direction `angle`.
 * The drawing shows a second time at the other edge of the tile if the thing reaches over an edge. `draw` takes its
 * random numbers from `own`.
 */
function drawTurned(
  sheet: Sheet,
  random: () => number,
  center: Point,
  angle: number,
  reach: number,
  draw: (context: CanvasRenderingContext2D, own: () => number) => void,
): void {
  const { context, tile } = sheet;
  // Each copy gets the same random numbers: the two copies at the seam must be the same picture.
  const seed = Math.floor(random() * 2 ** 31);
  for (const shift of wrapShifts(center.y, reach, tile)) {
    context.save();
    context.translate(center.x, center.y + shift);
    context.rotate(angle);
    draw(context, cosmeticRandom(seed));
    context.restore();
  }
}

/** Paints one slab: a cool gray stone, lighter at its worn top left edge, darker at its bottom right edge. */
function paintSlab(sheet: Sheet, random: () => number, outline: Point[], center: Point): void {
  const { context, tile } = sheet;
  const tone = pick(random, STONE_TONES, STONE);
  const lift = 3 * lightAt(center.x, center.y, tile) - 1.5 + between(random, -1.5, 1.5);
  const reach = Math.max(
    ...outline.map((point) => Math.hypot(point.x - center.x, point.y - center.y)),
  );
  const spot = (size: [number, number]): Stroke => ({
    center: away(center, random() * FULL, reach * Math.sqrt(random())),
    length: between(random, ...size),
    width: between(random, size[0] * 0.5, size[1] * 0.6),
    angle: random() * FULL,
  });
  // Soft patches of a lighter and a darker stone, and the grain: dark specks and light flecks.
  const patches = Array.from({ length: 5 }, () => ({ ...spot([40, 110]), light: random() < 0.5 }));
  const specks = Array.from({ length: 55 }, () => spot([2, 7]));
  const flecks = Array.from({ length: 30 }, () => spot([2, 6]));
  const cracks =
    random() < 0.35
      ? [crack(random, away(center, random() * FULL, reach * 0.7), random() * FULL, reach, 6)]
      : [];
  const damp = random() < 0.3 ? away(center, random() * FULL, reach * 0.3) : undefined;
  for (const shift of wrapShifts(center.y, reach, tile)) {
    context.save();
    context.beginPath();
    traceBlob(context, outline, shift);
    context.clip();
    const top = { x: center.x - reach, y: center.y - reach + shift };
    const gradient = context.createLinearGradient(
      top.x,
      top.y,
      center.x + reach,
      center.y + reach + shift,
    );
    gradient.addColorStop(0, toneColor(tone, lift + 2));
    gradient.addColorStop(0.5, toneColor(tone, lift));
    gradient.addColorStop(1, toneColor(tone, lift - 3));
    context.fillStyle = gradient;
    context.fillRect(top.x, top.y, 2 * reach, 2 * reach);
    for (const patch of patches) {
      const color = patch.light ? toneColor(tone, lift + 4, 0.35) : toneColor(tone, lift - 4, 0.4);
      fill(
        context,
        glow(context, patch.center, shift, patch.length, [color, toneColor(tone, lift, 0)]),
        () => {
          traceOval(context, patch.center, patch.length, patch.width, patch.angle, shift);
        },
      );
    }
    if (damp !== undefined) {
      // A dark, damp stain: cellars are wet.
      fill(
        context,
        glow(context, damp, shift, reach * 0.8, [hsl(220, 20, 8, 0.35), hsl(220, 20, 8, 0)]),
        () => {
          traceOval(context, damp, reach * 0.8, reach * 0.8, 0, shift);
        },
      );
    }
    fill(context, toneColor(tone, -9, 0.6), () => {
      for (const one of specks) {
        traceOval(context, one.center, one.length / 2, one.width / 2, one.angle, shift);
      }
    });
    fill(context, toneColor({ ...tone, saturation: tone.saturation - 4 }, 8, 0.4), () => {
      for (const one of flecks) {
        traceOval(context, one.center, one.length / 2, one.width / 2, one.angle, shift);
      }
    });
    // The worn edges: the outline, moved inward, shows as a light line at the top left and as a dark line at the
    // bottom right. The clip cuts the other half of each line.
    stroke(context, toneColor(tone, 7, 0.35), 3, () => {
      traceBlob(context, moved(outline, center, 1, { x: 2, y: 2 }), shift);
    });
    stroke(context, hsl(222, 30, 5, 0.5), 5, () => {
      traceBlob(context, moved(outline, center, 1, { x: -2.5, y: -2.5 }), shift);
    });
    for (const line of cracks) {
      stroke(context, toneColor(tone, 6, 0.3), 1.6, () => {
        traceLine(
          context,
          line.map((point) => ({ x: point.x + 1.2, y: point.y + 1.2 })),
          shift,
        );
      });
      stroke(context, hsl(222, 30, 5, 0.85), 1.8, () => {
        traceLine(context, line, shift);
      });
    }
    context.restore();
  }
}

/** A tuft of moss in a joint: many small dull green strokes along the joint. */
function mossAt(random: () => number, place: Point, along: number, size: number): Stroke[] {
  const count = Math.floor(between(random, 14, 30) * size);
  return Array.from({ length: count }, () => {
    const off = (random() + random() - 1) * 30 * size;
    return {
      center: {
        x: place.x + Math.cos(along) * off + between(random, -4, 4),
        y: place.y + Math.sin(along) * off + between(random, -4, 4),
      },
      length: between(random, 4, 9),
      width: between(random, 2.5, 4.5),
      angle: random() * FULL,
    };
  });
}

/**
 * The far layer: the floor of old stone slabs in rows, with dark joints, moss in the joints (more at the walls),
 * cracks, damp stains, grit and crumbs of coal. It is a little soft, because it is far from the camera.
 */
function paintFloor(random: () => number): Painting {
  const tile = 1600;
  const sheet = createSheet(1024, 1024, tile);
  const { context } = sheet;
  context.fillStyle = MORTAR;
  context.fillRect(0, 0, WIDTH, tile);

  const slabs = slabFloor(random, WIDTH, tile, 9);
  const moss: Stroke[][] = [[], [], []];
  for (const slab of slabs) {
    const outline = slabOutline(random, slab, 12, 4.5, 8);
    const center = { x: (slab.left + slab.right) / 2, y: (slab.top + slab.bottom) / 2 };
    paintSlab(sheet, random, outline, center);
    // Moss grows in the joints where the slabs meet, most of all near the walls, where nobody walks.
    const fromWall = Math.min(slab.left, WIDTH - slab.left) / (WIDTH / 2);
    if (random() < 0.9 - 0.75 * fromWall) {
      const corner = { x: slab.left, y: slab.top };
      const size = between(random, 0.7, 1.8) * (1.3 - fromWall);
      moss[Math.floor(random() * 3)]?.push(
        ...mossAt(random, corner, 0, size),
        ...mossAt(random, corner, Math.PI / 2, size * 0.6),
      );
    }
  }
  moss.forEach((list, step) => {
    fillStrokes(sheet, list, hsl(86 + 8 * step, 30 + 3 * step, 15 + 5 * step, 0.9));
  });

  // Grit and crumbs of coal on the floor: small, dark and dull.
  const grit: Stroke[] = Array.from({ length: 420 }, () => ({
    center: { x: random() * WIDTH, y: random() * tile },
    length: between(random, 2, 5),
    width: between(random, 1.5, 3.5),
    angle: random() * FULL,
  }));
  fillStrokes(sheet, grit, hsl(222, 14, 7, 0.7));

  // Soft areas: darker and damper near the walls, and the cool, faint light from a cellar window here and there.
  const light = createSheet(256, 256, tile);
  fill(light.context, hsl(224, 30, 5, 0.4), () => {
    for (let index = 0; index < 10; index++) {
      const right = index % 2 === 1;
      const center = {
        x: right ? WIDTH - between(random, 0, 160) : between(random, 0, 160),
        y: random() * tile,
      };
      const radius = between(random, 160, 300);
      const shape = blob(random, center, radius, 0.3, 8, between(random, 0.6, 1), random() * FULL);
      for (const shift of wrapShifts(center.y, radius * 1.4, tile))
        traceBlob(light.context, shape, shift);
    }
  });
  fill(light.context, hsl(206, 30, 60, 0.07), () => {
    for (let index = 0; index < 5; index++) {
      const center = { x: between(random, 300, WIDTH - 300), y: random() * tile };
      const radius = between(random, 140, 240);
      const shape = blob(random, center, radius, 0.3, 7, between(random, 0.5, 0.8), 0.6);
      for (const shift of wrapShifts(center.y, radius * 1.3, tile))
        traceBlob(light.context, shape, shift);
    }
  });
  context.drawImage(soften(light, 6), 0, 0, WIDTH, tile);
  return { canvas: softGround(sheet, 0.7, MORTAR), tile };
}

/** The colors of the wood: old, dark and dull. */
const WOOD: Tone = { hue: 28, saturation: 26, lightness: 24 };

/** Paints a board: a box of wood with its grain along x, a lighter top left edge and a dark joint around it. */
function paintBoard(
  context: CanvasRenderingContext2D,
  random: () => number,
  x: number,
  y: number,
  long: number,
  wide: number,
  wood: Tone,
): void {
  context.fillStyle = toneColor(wood, between(random, -2, 2));
  context.fillRect(x, y, long, wide);
  stroke(context, toneColor(wood, -7, 0.5), 1.2, () => {
    for (let line = 0; line < Math.max(Math.floor(wide / 4), 1); line++) {
      const at = y + between(random, 0.15, 0.85) * wide;
      const start = x + between(random, 0, 0.3) * long;
      context.moveTo(start, at);
      context.lineTo(start + between(random, 0.3, 0.7) * long, at + between(random, -1, 1));
    }
  });
  stroke(context, toneColor(wood, 8, 0.5), 1.4, () => {
    context.moveTo(x + 1, y + wide - 1);
    context.lineTo(x + 1, y + 1);
    context.lineTo(x + long - 1, y + 1);
  });
  stroke(context, hsl(24, 30, 6, 0.8), 1.2, () => {
    context.rect(x, y, long, wide);
  });
}

/** Paints a potato: a dull brown oval with a light side at the top left and some dark eyes. */
function paintPotato(
  context: CanvasRenderingContext2D,
  random: () => number,
  center: Point,
  size: number,
): void {
  const shape = blob(random, center, size, 0.12, 7, between(random, 0.65, 0.85), random() * FULL);
  const gleam = away(center, -0.75 * Math.PI, size * 0.35);
  fill(
    context,
    glow(context, gleam, 0, size * 1.6, [hsl(34, 30, 36), hsl(30, 30, 27), hsl(26, 30, 17)]),
    () => {
      traceBlob(context, shape, 0);
    },
  );
  fill(context, hsl(26, 30, 14, 0.8), () => {
    for (let eye = 0; eye < 3; eye++) {
      traceOval(context, away(center, random() * FULL, size * 0.5), 1.2, 0.9, random() * FULL, 0);
    }
  });
}

/** Paints a wooden crate from above, open: four boards around it, the slats of its floor and potatoes or straw in it. */
function paintCrate(sheet: Sheet, random: () => number, center: Point, angle: number): void {
  const long = between(random, 140, 170);
  const wide = between(random, 95, 115);
  const wood = { ...WOOD, lightness: WOOD.lightness + between(random, -3, 3) };
  const full = random() < 0.65;
  const potatoes = Array.from({ length: 16 }, () => ({
    center: { x: between(random, -0.36, 0.36) * long, y: between(random, -0.3, 0.3) * wide },
    size: between(random, 10, 14),
  }));
  potatoes.sort((one, other) => one.center.y - other.center.y);
  drawTurned(sheet, random, center, angle, Math.hypot(long, wide) / 2, (context, own) => {
    const edge = 11;
    // The inside: the slats of the floor of the crate, in the shade of its walls.
    context.fillStyle = hsl(24, 26, 9);
    context.fillRect(-long / 2, -wide / 2, long, wide);
    for (let slat = 0; slat < 4; slat++) {
      const y = -wide / 2 + edge + ((wide - 2 * edge) * slat) / 4 + 2;
      paintBoard(context, own, -long / 2 + edge, y, long - 2 * edge, (wide - 2 * edge) / 4 - 4, {
        ...wood,
        lightness: wood.lightness - 9,
      });
    }
    if (full) {
      for (const potato of potatoes) paintPotato(context, own, potato.center, potato.size);
    } else {
      // Old straw: thin dull strokes in all directions.
      stroke(context, hsl(40, 22, 30, 0.7), 1.4, () => {
        for (let straw = 0; straw < 50; straw++) {
          const from = { x: between(own, -0.4, 0.4) * long, y: between(own, -0.35, 0.35) * wide };
          const to = away(from, own() * FULL, between(own, 10, 24));
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
        }
      });
    }
    // The shade of the walls on the inside, most at the top left, where the light comes from.
    fill(context, hsl(24, 30, 4, 0.45), () => {
      context.rect(-long / 2, -wide / 2, long, edge + 8);
      context.rect(-long / 2, -wide / 2 + edge + 8, edge + 8, wide - edge - 8);
    });
    paintBoard(context, own, -long / 2, -wide / 2, long, edge, wood);
    paintBoard(context, own, -long / 2, wide / 2 - edge, long, edge, wood);
    paintBoard(context, own, -long / 2, -wide / 2 + edge, edge, wide - 2 * edge, wood);
    paintBoard(context, own, long / 2 - edge, -wide / 2 + edge, edge, wide - 2 * edge, wood);
    // The nails at the corners.
    fill(context, hsl(220, 10, 10), () => {
      for (const x of [-1, 1]) {
        for (const y of [-1, 1]) {
          traceOval(context, { x: x * (long / 2 - 5.5), y: y * (wide / 2 - 5.5) }, 1.5, 1.5, 0, 0);
        }
      }
    });
  });
}

/** Paints a full potato sack of jute: lumpy, with the weave of the cloth, folds, and the neck tied with a string. */
function paintSack(sheet: Sheet, random: () => number, center: Point, angle: number): void {
  const length = between(random, 130, 160);
  const breadth = between(random, 90, 105);
  const outline = sackOutline(random, { x: 0, y: 0 }, length, breadth, 0, 0.07, 28);
  const neck = blob(random, { x: length / 2 + 10, y: 0 }, 17, 0.2, 7, 0.7, 0);
  const lumps = Array.from({ length: 7 }, () => ({
    x: between(random, -0.35, 0.35) * length,
    y: between(random, -0.3, 0.3) * breadth,
  }));
  drawTurned(sheet, random, center, angle, length * 0.7, (context) => {
    const cloth = [hsl(36, 22, 31), hsl(34, 22, 25), hsl(30, 22, 17)];
    fill(
      context,
      glow(context, { x: -length * 0.2, y: -breadth * 0.25 }, 0, length * 0.8, cloth),
      () => {
        traceBlob(context, outline, 0);
      },
    );
    context.save();
    context.beginPath();
    traceBlob(context, outline, 0);
    context.clip();
    // The potatoes in the sack push the cloth: soft light bumps with a shade at their bottom right.
    for (const lump of lumps) {
      fill(context, glow(context, lump, 0, 34, [hsl(36, 22, 36, 0.35), hsl(36, 22, 36, 0)]), () => {
        traceOval(context, lump, 34, 34, 0, 0);
      });
      fill(
        context,
        glow(context, { x: lump.x + 14, y: lump.y + 14 }, 0, 30, [
          hsl(26, 30, 8, 0.3),
          hsl(26, 30, 8, 0),
        ]),
        () => {
          traceOval(context, { x: lump.x + 14, y: lump.y + 14 }, 30, 30, 0, 0);
        },
      );
    }
    // The weave: fine lines in two directions.
    stroke(context, hsl(30, 24, 14, 0.18), 1, () => {
      for (let at = -length; at < length; at += 5) {
        context.moveTo(at, -breadth);
        context.lineTo(at, breadth);
        context.moveTo(-length, at);
        context.lineTo(length, at);
      }
    });
    // The folds run to the neck.
    stroke(context, hsl(28, 26, 12, 0.4), 2.2, () => {
      for (const side of [-0.3, 0, 0.3]) {
        context.moveTo(length / 2 - 2, side * 24);
        context.quadraticCurveTo(length * 0.36, side * 36, length * 0.22, side * 48);
      }
    });
    context.restore();
    stroke(context, hsl(26, 30, 9, 0.7), 2, () => {
      traceBlob(context, outline, 0);
    });
    fill(
      context,
      glow(context, { x: length / 2 + 6, y: -5 }, 0, 22, [hsl(36, 22, 32), hsl(30, 22, 18)]),
      () => {
        traceBlob(context, neck, 0);
      },
    );
    stroke(context, hsl(26, 30, 9, 0.7), 1.6, () => {
      traceBlob(context, neck, 0);
    });
    // The string around the neck.
    stroke(context, hsl(34, 14, 12), 3, () => {
      context.moveTo(length / 2 + 1, -13);
      context.quadraticCurveTo(length / 2 + 5, 0, length / 2 + 1, 13);
    });
  });
}

/**
 * How the inside of a preserving jar looks through its glass lid: dark and dull, so that no jar looks like a thing to
 * collect. Cherries are a dark red, never pink.
 */
const PRESERVES = [
  hsl(354, 42, 16),
  hsl(96, 28, 20),
  hsl(70, 26, 22),
  hsl(24, 46, 27),
  hsl(44, 24, 28),
];

/**
 * Paints a preserving jar from above: the rim of the glass around the lid, the preserves under the glass lid, the
 * thin orange rubber ring with its tab, two metal clips and a cool gleam on the glass. All is dull and dark: the jar
 * must not look like it glows.
 */
function paintJar(sheet: Sheet, random: () => number, center: Point, radius: number): void {
  const inside = pick(random, PRESERVES, hsl(354, 42, 16));
  const tab = random() * FULL;
  const clip = random() * FULL;
  drawTurned(sheet, random, center, 0, radius * 1.4, (context) => {
    const middle = { x: 0, y: 0 };
    // The rim of the jar: thick glass, cool and a little lighter at the top left.
    fill(
      context,
      glow(context, { x: -radius * 0.5, y: -radius * 0.5 }, 0, radius * 2, [
        hsl(205, 14, 44),
        hsl(212, 14, 26),
      ]),
      () => {
        traceOval(context, middle, radius, radius, 0, 0);
      },
    );
    fill(context, hsl(16, 50, 32), () => {
      traceOval(context, middle, radius * 0.86, radius * 0.86, 0, 0);
      traceOval(context, away(middle, tab, radius * 0.92), radius * 0.2, radius * 0.14, tab, 0);
    });
    fill(
      context,
      glow(context, { x: -radius * 0.25, y: -radius * 0.25 }, 0, radius * 1.1, [
        inside,
        hsl(220, 30, 7),
      ]),
      () => {
        traceOval(context, middle, radius * 0.78, radius * 0.78, 0, 0);
      },
    );
    stroke(context, hsl(205, 20, 70, 0.35), radius * 0.09, () => {
      context.moveTo(Math.cos(-2.7) * radius * 0.6, Math.sin(-2.7) * radius * 0.6);
      context.arc(0, 0, radius * 0.6, -2.7, -1.7);
    });
    // Two metal clips across the edge.
    stroke(context, hsl(215, 8, 30), radius * 0.12, () => {
      for (const turn of [clip, clip + Math.PI]) {
        const from = away(middle, turn, radius * 0.66);
        const to = away(middle, turn, radius * 1.04);
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    });
    stroke(context, hsl(222, 30, 5, 0.6), 1.4, () => {
      traceOval(context, middle, radius, radius, 0, 0);
    });
  });
}

/** Paints a barrel from above: its round lid of boards and two dark iron hoops. */
function paintBarrel(sheet: Sheet, random: () => number, center: Point, radius: number): void {
  const turn = random() * FULL;
  drawTurned(sheet, random, center, turn, radius * 1.1, (context, own) => {
    const middle = { x: 0, y: 0 };
    fill(context, hsl(220, 10, 13), () => {
      traceOval(context, middle, radius, radius, 0, 0);
    });
    context.save();
    context.beginPath();
    traceOval(context, middle, radius * 0.86, radius * 0.86, 0, 0);
    context.clip();
    const boards = 5;
    for (let board = 0; board < boards; board++) {
      const y = -radius + (2 * radius * board) / boards;
      paintBoard(context, own, -radius, y, 2 * radius, (2 * radius) / boards, {
        ...WOOD,
        lightness: WOOD.lightness - 2,
      });
    }
    fill(
      context,
      glow(context, { x: -radius * 0.4, y: -radius * 0.4 }, 0, radius * 1.8, [
        hsl(30, 20, 40, 0.12),
        hsl(24, 30, 5, 0.4),
      ]),
      () => {
        traceOval(context, middle, radius, radius, 0, 0);
      },
    );
    context.restore();
    stroke(context, hsl(215, 10, 30, 0.6), 2, () => {
      traceOval(context, middle, radius * 0.93, radius * 0.93, 0, 0);
    });
    fill(context, hsl(24, 30, 8), () => {
      traceOval(context, { x: radius * 0.45, y: 0 }, radius * 0.07, radius * 0.07, 0, 0);
    });
  });
}

/**
 * Paints a heap of coal: many dark pieces with sharp corners, more in the middle of the heap. Each piece has a cool
 * gleam on its edge at the top left.
 */
function paintCoal(
  sheet: Sheet,
  random: () => number,
  middle: Point,
  reach: number,
  count: number,
): void {
  const { context, tile } = sheet;
  const pieces = Array.from({ length: count }, () => {
    const size = between(random, 6, 15);
    const center = away(middle, random() * FULL, reach * random() ** 0.8);
    return {
      center,
      size,
      corners: coalPiece(random, center, size),
      light: between(random, 4, 11),
    };
  });
  pieces.sort((one, other) => one.center.y - other.center.y);
  for (const piece of pieces) {
    for (const shift of wrapShifts(piece.center.y, piece.size, tile)) {
      fill(context, hsl(222, 10, piece.light), () => {
        traceLine(context, piece.corners, shift, true);
      });
      stroke(context, hsl(212, 12, 34, 0.55), 1.2, () => {
        const lit = piece.corners.filter(
          (corner) => corner.x - piece.center.x + (corner.y - piece.center.y) < 0,
        );
        traceLine(context, lit, shift);
      });
    }
  }
}

/** The kinds of things that stand along the walls of the cellar. */
type Thing = "crate" | "sack" | "jars" | "barrel" | "coal";
const THINGS: Thing[] = ["crate", "sack", "jars", "crate", "sack", "barrel", "jars", "coal"];

/**
 * The middle layer: the things that stand along the walls (crates, sacks, barrels, groups of jars, a heap of coal),
 * some potatoes that rolled away, and the dim warm pool of light of the lamp. It is the sharp layer. The middle of the
 * field stays calm for the fight. Each thing casts a soft shade to the bottom right.
 */
function paintThings(random: () => number): Painting {
  const tile = 1600;
  const low = createSheet(2048, 2048, tile);
  const high = createSheet(2048, 2048, tile);
  for (const right of [false, true]) {
    let y = random() * 120;
    let index = Math.floor(random() * THINGS.length);
    while (y < tile - 60) {
      const kind = THINGS[index % THINGS.length] ?? "crate";
      index += 1;
      const inside = between(random, 80, 170);
      const center = { x: right ? WIDTH - inside : inside, y: y + 80 };
      const angle = (right ? Math.PI : 0) + between(random, -0.25, 0.25);
      switch (kind) {
        case "crate":
          paintCrate(high, random, center, angle + Math.PI / 2);
          break;
        case "sack": {
          paintSack(low, random, center, angle + between(random, -0.5, 0.5));
          // Some potatoes rolled out of the sack.
          for (let potato = 0; potato < 4; potato++) {
            const place = away(
              center,
              (right ? Math.PI : 0) + between(random, -0.9, 0.9),
              between(random, 95, 150),
            );
            drawTurned(low, random, place, 0, 16, (context, own) => {
              paintPotato(context, own, { x: 0, y: 0 }, between(own, 9, 12));
            });
          }
          break;
        }
        case "jars": {
          const count = Math.floor(between(random, 3, 6));
          for (let jar = 0; jar < count; jar++) {
            const place = {
              x: center.x + between(random, -45, 45),
              y: center.y + between(random, -60, 60),
            };
            paintJar(
              high,
              random,
              { x: place.x, y: (place.y + tile) % tile },
              between(random, 24, 30),
            );
          }
          break;
        }
        case "barrel":
          paintBarrel(high, random, { ...center, y: center.y % tile }, between(random, 56, 64));
          break;
        case "coal":
          paintCoal(low, random, { x: right ? WIDTH - 70 : 70, y: center.y % tile }, 120, 120);
          break;
      }
      y += between(random, 150, 230);
    }
  }
  // Some single pieces of coal and lost potatoes nearer to the middle.
  for (let index = 0; index < 5; index++) {
    paintCoal(low, random, { x: between(random, 300, WIDTH - 300), y: random() * tile }, 10, 2);
  }

  // The shade of the low things goes under them. The shade of the high things also falls on the low things.
  low.context.globalCompositeOperation = "destination-over";
  drawMoved(low, shadeOf(low, SHADE, 512, 1.5), { x: 6, y: 8 }, 0.55);
  low.context.globalCompositeOperation = "source-over";
  drawMoved(low, shadeOf(high, SHADE, 512, 2.5), { x: 10, y: 13 }, 0.65);
  drawMoved(low, high.canvas, { x: 0, y: 0 }, 1);
  paintLamp(low, LAMP);
  return { canvas: low.canvas, tile };
}

/**
 * Paints the dim, warm pool of light of the lamp. "screen" makes the things in the pool a little lighter and warm,
 * and they keep their shapes. Where the sheet is empty, it paints the pool on the floor of the layer below. The pool
 * is large, soft and dull: it must not look like gold or like a thing to collect.
 */
function paintLamp(sheet: Sheet, lamp: Lamp): void {
  const { context, tile } = sheet;
  const { center, reach } = lamp;
  const steps = 6;
  context.globalCompositeOperation = "screen";
  for (const shift of wrapShifts(center.y, reach, tile)) {
    const gradient = context.createRadialGradient(
      center.x,
      center.y + shift,
      0,
      center.x,
      center.y + shift,
      reach,
    );
    for (let step = 0; step <= steps; step++) {
      const part = step / steps;
      const light = lampLight({ x: center.x + part * reach, y: center.y }, lamp, tile);
      gradient.addColorStop(part, hsl(30 - 6 * part, 36, 32, 0.46 * light));
    }
    fill(context, gradient, () => {
      traceOval(context, center, reach, reach, 0, shift);
    });
  }
  context.globalCompositeOperation = "source-over";
}

/** Paints a shelf along a wall, from `top` down: a long dark board with jars and clay pots on it. */
function paintShelf(
  context: CanvasRenderingContext2D,
  random: () => number,
  right: boolean,
  top: number,
  length: number,
): void {
  const deep = between(random, 80, 100);
  const wood = { hue: 26, saturation: 24, lightness: 12 };
  const left = right ? WIDTH - deep : -10;
  paintBoard(context, random, left, top, deep + 10, length, wood);
  // The lit front edge of the board.
  stroke(context, hsl(28, 22, 24, 0.8), 3, () => {
    const edge = right ? left + 2 : left + deep + 8;
    context.moveTo(edge, top);
    context.lineTo(edge, top + length);
  });
  for (let y = top + 40; y < top + length - 30; y += between(random, 55, 80)) {
    const radius = between(random, 18, 27);
    const middle = { x: left + (deep + 10) / 2 + between(random, -8, 8), y };
    fill(context, hsl(220, 20, 4, 0.6), () => {
      traceOval(context, { x: middle.x + 6, y: middle.y + 8 }, radius, radius, 0, 0);
    });
    if (random() < 0.7) {
      // A jar: the glass rim, the dark preserves and a thin orange rubber ring.
      fill(context, hsl(210, 12, 24), () => {
        traceOval(context, middle, radius, radius, 0, 0);
      });
      fill(context, hsl(16, 40, 22), () => {
        traceOval(context, middle, radius * 0.86, radius * 0.86, 0, 0);
      });
      fill(context, pick(random, PRESERVES, hsl(354, 42, 16)), () => {
        traceOval(context, middle, radius * 0.76, radius * 0.76, 0, 0);
      });
      stroke(context, hsl(205, 16, 50, 0.4), 3, () => {
        context.moveTo(
          middle.x + Math.cos(-2.7) * radius * 0.6,
          middle.y + Math.sin(-2.7) * radius * 0.6,
        );
        context.arc(middle.x, middle.y, radius * 0.6, -2.7, -1.7);
      });
    } else {
      // A clay pot with a cloth tied over it.
      fill(context, hsl(22, 30, 18), () => {
        traceOval(context, middle, radius, radius, 0, 0);
      });
      fill(context, hsl(36, 12, 26), () => {
        traceOval(context, middle, radius * 0.75, radius * 0.75, 0, 0);
      });
      stroke(context, hsl(30, 14, 12), 2, () => {
        traceOval(context, middle, radius * 0.8, radius * 0.8, 0, 0);
      });
    }
  }
  stroke(context, hsl(222, 30, 4, 0.8), 2, () => {
    context.rect(left, top, deep + 10, length);
  });
}

/**
 * Paints a pillar of the vault at a wall: a square of stone blocks in rows, as a mason builds it, with a lighter top
 * left edge. From above, the camera sees the pillar where it goes up to the vault.
 */
function paintPillar(context: CanvasRenderingContext2D, random: () => number, center: Point): void {
  const size = between(random, 150, 175);
  const left = center.x - size / 2;
  const top = center.y - size / 2;
  context.fillStyle = hsl(220, 18, 6);
  context.fillRect(left, top, size, size);
  const rows = 4;
  const high = size / rows;
  for (let row = 0; row < rows; row++) {
    const y = top + row * high;
    const cut =
      left + size * (row % 2 === 0 ? between(random, 0.35, 0.45) : between(random, 0.55, 0.65));
    for (const { from, to } of [
      { from: left, to: cut },
      { from: cut, to: left + size },
    ]) {
      const tone = pick(random, STONE_TONES, STONE);
      const stone = { ...tone, lightness: tone.lightness - 7 };
      context.fillStyle = toneColor(stone, between(random, -1.5, 1.5));
      context.fillRect(from + 2.5, y + 2.5, to - from - 5, high - 5);
      stroke(context, toneColor(stone, 8, 0.45), 2.5, () => {
        context.moveTo(from + 4, y + high - 4);
        context.lineTo(from + 4, y + 4);
        context.lineTo(to - 4, y + 4);
      });
    }
  }
  stroke(context, hsl(222, 30, 3, 0.9), 3, () => {
    context.rect(left, top, size, size);
  });
}

/**
 * The near layer: the pillars of the vault at the two walls, and old shelves between them, higher than the things on
 * the floor, with jars and pots on their boards. They are dark and a little out of focus, because they are nearer to
 * the camera.
 */
function paintShelves(random: () => number): Painting {
  const tile = 3200;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  const pillars = 2;
  for (const right of [false, true]) {
    const start = random() * (tile / pillars);
    for (let index = 0; index < pillars; index++) {
      const y = start + (index * tile) / pillars;
      const pillar = { x: right ? WIDTH - 40 : 40, y };
      const shelfTop = y + 110;
      const shelfLength = between(random, 600, 1100);
      // Each copy at the seam gets the same random numbers: the two copies must be the same picture.
      const seed = Math.floor(random() * 2 ** 31);
      for (const shift of wrapShifts(y + 560, 680, tile)) {
        const own = cosmeticRandom(seed);
        context.save();
        context.translate(0, shift);
        paintShelf(context, own, right, shelfTop, shelfLength);
        paintPillar(context, own, pillar);
        context.restore();
      }
    }
  }
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 256, 3), { x: 26, y: 36 }, 0.5);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.2), tile };
}

/**
 * The nearest layer, far out of focus: dust that drifts in faint shafts of light near the camera, and some old webs in
 * the corners of the vault. The webs are only soft gray shapes: a sharp web would look like a web of an orb weaver,
 * which catches the stones of Seven.
 */
function paintDust(random: () => number): Painting {
  const tile = 4000;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  // The shafts of light come from the cellar windows at the top left.
  const shafts = 3;
  for (let index = 0; index < shafts; index++) {
    const start = { x: -80, y: ((index + between(random, 0.2, 0.8)) * tile) / shafts };
    const end = away(start, between(random, 0.5, 0.8), between(random, 700, 1000));
    const width = between(random, 90, 140);
    const side = { x: -Math.sin(0.65) * width, y: Math.cos(0.65) * width };
    const gradient = context.createLinearGradient(start.x, start.y, end.x, end.y);
    gradient.addColorStop(0, hsl(210, 20, 80, 0.07));
    gradient.addColorStop(1, hsl(210, 20, 80, 0));
    for (const shift of wrapShifts(start.y, 1000, tile)) {
      fill(context, gradient, () => {
        context.moveTo(start.x - side.x, start.y - side.y + shift);
        context.lineTo(start.x + side.x, start.y + side.y + shift);
        context.lineTo(end.x + side.x * 1.6, end.y + side.y * 1.6 + shift);
        context.lineTo(end.x - side.x * 1.6, end.y - side.y * 1.6 + shift);
        context.closePath();
      });
    }
    // The dust in the shaft: few and faint, so that a grain does not look like a thing to collect.
    fill(context, hsl(210, 16, 78, 0.16), () => {
      for (let grain = 0; grain < 14; grain++) {
        const along = random();
        const place = {
          x: start.x + (end.x - start.x) * along + side.x * between(random, -1, 1),
          y: start.y + (end.y - start.y) * along + side.y * between(random, -1, 1),
        };
        const size = between(random, 3, 7);
        for (const shift of wrapShifts(place.y, size, tile))
          traceOval(context, place, size, size, 0, shift);
      }
    });
  }
  // Old webs in the corners of the vault, at the two sides. They have their own sheet: they are less blurred than the
  // light, so that they still read as webs, but no thread is sharp.
  const webSheet = createSheet(512, 1024, tile);
  const webs = 4;
  for (let index = 0; index < webs; index++) {
    const right = index % 2 === 1;
    const corner = {
      x: right ? WIDTH + 20 : -20,
      y: ((index + between(random, 0.2, 0.8)) * tile) / webs,
    };
    const facing = right ? Math.PI : 0;
    const lines = cornerWeb(corner, facing - 1.1, facing + 1.1, between(random, 220, 290), 6, 4);
    stroke(webSheet.context, hsl(210, 10, 70, 0.2), 4.5, () => {
      for (const shift of wrapShifts(corner.y, 300, tile)) {
        for (const line of lines) traceLine(webSheet.context, line, shift);
      }
    });
  }
  const canvas = soften(sheet, 3);
  context2d(canvas).drawImage(soften(webSheet, 2.4), 0, 0);
  return { canvas, tile };
}

/**
 * The lights of the cellar: the cool light of a cellar window from the top left, a little weaker than the sun, the
 * warm light of the lamp from the front, and a cool gray light from all sides. No surface gets more light than by day:
 * no figure glows.
 */
export const CELLAR_LIGHTS: SceneLights = {
  beams: [
    { color: "#eef2ff", strength: 2, from: [-0.6, 0.8, 1] },
    { color: "#ffd2a0", strength: 0.55, from: [0.3, -0.2, 1] },
  ],
  around: { color: "#dde3ee", strength: 0.85 },
};

/**
 * The vaulted cellar: the floor of stone slabs, the things along the walls with the pool of the lamp, the shelves at
 * the walls and the dust in the light. The floor is far below the tops of the shelves: it moves a little slower than
 * the lawn of the garden.
 */
export const CELLAR_ART: SceneArt = {
  ground: { paint: paintFloor, speed: 28 },
  plants: paintThings,
  near: paintShelves,
  blur: paintDust,
  haze: new Color(0.02, 0.024, 0.034),
  lights: CELLAR_LIGHTS,
  dust: 0.1,
};
