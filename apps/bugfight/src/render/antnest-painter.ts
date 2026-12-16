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
  tunnelOpening,
  wallFoot,
  type Chamber,
  type NestPlan,
  type Tunnel,
} from "./antnest-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import type { SceneLights } from "./lights.ts";
import type { SceneArt } from "./scene-art.ts";
import {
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

function planOf(): NestPlan {
  return nestPlan(cosmeticRandom(PLAN_SEED), WIDTH, TILE, 4, undefined, footInset);
}

/**
 * The trails of the workers. The floor paints them as worn paths, and the workers walk on them: they get them from the
 * same seed.
 */
const TRAIL_SEED = 5821;

function trailsOf(): Trail[] {
  return nestTrails(cosmeticRandom(TRAIL_SEED), planOf(), WIDTH, TILE, footInset);
}

/** The workers that walk on the trails, spread evenly over the trails. */
function workersOf(): Workers {
  const trails = trailsOf();
  const workers = placeWorkers(cosmeticRandom(TRAIL_SEED + 1), trails);
  return { tile: TILE, trails, workers };
}

/** A color, lighter or darker by `lift` percent. */
function lifted(tone: Tone, lift: number): Tone {
  return { ...tone, lightness: tone.lightness + lift };
}

/** The phase of the wave of the left and of the right wall. */
const WALL_PHASE = { left: 0.7, right: 2.9 };

/** The distance of the foot of a wall from the edge of the field at the height `y`. */
function footInset(y: number, right: boolean): number {
  return wallFoot(y, TILE, right ? WALL_PHASE.right : WALL_PHASE.left);
}

/** How far out of the picture the foot of the wall is in the middle of a tunnel, in field units. */
const TUNNEL_OUT = 60;

/**
 * The distance of the foot of a wall from the edge of the field at each height, with the tunnels: at a tunnel, the wall
 * bends away and the floor goes on into the dark.
 */
function openInset(tunnels: Tunnel[], right: boolean): (y: number) => number {
  const own = tunnels.filter((tunnel) => tunnel.right === right);
  return (y) => {
    const open = Math.max(0, ...own.map((tunnel) => tunnelOpening(y, tunnel, TILE)));
    return footInset(y, right) * (1 - open) - TUNNEL_OUT * open;
  };
}

/** The place of the foot of a wall at the height `y`, as x in the field. */
function footX(y: number, right: boolean): number {
  const inset = footInset(y, right);
  return right ? WIDTH - inset : inset;
}

/**
 * Paints the face of a wall at one side, from the edge of the field to its foot: layers of sand and loam along the
 * wall, lighter at the foot and darker up to the roof, small stones and the ends of roots in the earth, and a soft dark
 * line where the wall meets the floor. The right wall faces the light from the top left, the left wall faces away
 * from it.
 */
function paintWallFace(
  sheet: Sheet,
  random: () => number,
  right: boolean,
  insetAt: (y: number) => number,
): void {
  const { context, tile } = sheet;
  const steps = 160;
  const line = Array.from({ length: steps + 1 }, (_, step) => {
    const y = (tile * step) / steps;
    const inset = insetAt(y);
    return { x: right ? WIDTH - inset : inset, y };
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
    const from = insetAt(y);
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
      const inset = insetAt(y) * between(random, 0.15, 0.9);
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
    const inset = insetAt(y) * between(random, 0.3, 0.9);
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
    const inset = insetAt(y) * between(random, 0.2, 0.8);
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
 * Paints the floor of a tunnel at a side: it goes on from the large chamber, and the dark takes it. The walls come over
 * it (`paintWallFace`): they bend into the tunnel.
 */
function paintTunnel(sheet: Sheet, tunnel: Tunnel): void {
  const { context, tile } = sheet;
  const foot = footInset(tunnel.y, tunnel.right);
  const at = (inset: number) => (tunnel.right ? WIDTH - inset : inset);
  const dark = context.createLinearGradient(at(foot + 70), 0, at(foot - 150), 0);
  dark.addColorStop(0, hsl(24, 28, 5, 0));
  dark.addColorStop(0.35, hsl(24, 28, 5, 0.35));
  dark.addColorStop(0.75, hsl(24, 30, 4, 0.85));
  dark.addColorStop(1, DEEP);
  const high = tunnel.width * 1.5;
  for (const shift of wrapShifts(tunnel.y, high, tile)) {
    // A soft oval: the dark comes out of the tunnel a little, without an edge on the floor.
    context.filter = "blur(8px)";
    fill(context, dark, () => {
      traceOval(context, { x: at(foot - 150), y: tunnel.y }, 220, high, 0, shift);
    });
    context.filter = "none";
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
 * The far layer: the floor of the large chamber, of packed gray brown loam as short strokes of a brush, with patches
 * of dry sand, of damp loam and of cool gray loam, small cracks and larger stones that lie partly in it. The foot of
 * the walls with layers of sand at the two sides, the worn paths of the workers, the tunnels and the
 * hollows of the side chambers, crumbs and grains of sand, and soft areas of light from the holes above. It is a little soft, because it is far from the camera.
 */
function paintFloor(random: () => number): Painting {
  const tile = TILE;
  const plan = planOf();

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

  paintWornPaths(sheet, trailsOf());
  for (const tunnel of plan.tunnels) paintTunnel(sheet, tunnel);
  for (const right of [false, true]) {
    paintWallFace(sheet, random, right, openInset(plan.tunnels, right));
  }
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
  fill(light.context, hsl(34, 30, 52, 0.07), () => {
    for (let index = 0; index < 4; index++) {
      const center = { x: between(random, 260, WIDTH - 260), y: ((index + random()) * tile) / 4 };
      const radius = between(random, 150, 230);
      const shape = blob(random, center, radius, 0.25, 7, between(random, 0.55, 0.8), 0.7);
      for (const shift of wrapShifts(center.y, radius * 1.3, tile))
        traceBlob(light.context, shape, shift);
    }
  });
  context.drawImage(soften(light, 6), 0, 0, WIDTH, tile);
  return { canvas: softGround(sheet, 0.7, toneColor(LOAM, 0)), tile };
}

/** Paints one egg: a small dull cream oval with a soft light at its top left. */
export function paintEgg(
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
export function paintLarva(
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
export function paintPupa(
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
export function paintGrain(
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
export type PaintSmall = (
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
export function paintSmall(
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
export function moundLift(place: Point, middle: Point, reach: number): number {
  const dx = (place.x - middle.x) / reach;
  const dy = (place.y - middle.y) / reach;
  return 2.5 * Math.max(1 - Math.hypot(dx, dy), 0) - 2.5 * (dx + dy) - 4;
}

/** Paints one lump of the fungus: a soft, dull gray ball with a dark gap around it. */
export function paintFungusLump(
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
export function paintFungus(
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
function nearWall(random: () => number, plan: NestPlan): Point {
  for (let tries = 0; tries < 20; tries++) {
    const right = random() < 0.5;
    const y = random() * TILE;
    const inset = footInset(y, right) + between(random, -60, 210);
    const place = { x: right ? WIDTH - inset : inset, y };
    const free = plan.chambers.every((chamber) => {
      const down = Math.abs(place.y - chamber.center.y) % TILE;
      const dy = Math.min(down, TILE - down) / (chamber.radiusY + 24);
      const dx = (place.x - chamber.center.x) / (chamber.radiusX + 24);
      return dx * dx + dy * dy > 1;
    });
    if (free) return place;
  }
  const y = random() * TILE;
  return { x: footInset(y, false) - between(random, 10, 110), y };
}

/**
 * The middle layer: the things that lie on the floor. In the side chambers: piles of eggs, larvae and pupae, and stores
 * of seeds. At the walls: small stones, clods and crumbs of earth, and some lost seeds. The middle of the large chamber
 * stays calm and open for the fight. Each thing casts a short, soft shade that touches it: they lie on the floor.
 */
function paintThings(random: () => number): Painting {
  const tile = TILE;
  const plan = planOf();
  const low = createSheet(2048, 2048, tile);
  const high = createSheet(2048, 2048, tile);
  for (const chamber of plan.chambers) paintChamberThings(low, random, chamber);
  for (let index = 0; index < 34; index++) {
    paintPebble(high, random, nearWall(random, plan), between(random, 6, 13));
  }
  for (let index = 0; index < 70; index++) {
    paintClod(low, random, nearWall(random, plan), between(random, 3, 8));
  }
  for (let index = 0; index < 18; index++) {
    paintSmall(low, random, nearWall(random, plan), paintGrain);
  }
  // Thin roots that grew out of the foot of a wall and lie on the floor.
  for (let index = 0; index < 14; index++) {
    const right = index % 2 === 1;
    const y = random() * tile;
    const start = { x: footX(y, right) + (right ? 6 : -6), y };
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

  // The shades are short and touch the things: they lie on the floor and do not float over it.
  low.context.globalCompositeOperation = "destination-over";
  drawMoved(low, shadeOf(low, SHADE, 512, 1.2), { x: 2, y: 3 }, 0.6);
  low.context.globalCompositeOperation = "source-over";
  drawMoved(low, shadeOf(high, SHADE, 512, 1.5), { x: 3, y: 4 }, 0.65);
  drawMoved(low, high.canvas, { x: 0, y: 0 }, 1);
  return { canvas: low.canvas, tile };
}

/**
 * A piece of a leaf that a leafcutter ant cut and lost: a small green piece with straight cut edges and a lighter
 * middle vein. Its green is dull, darker than the green leaves of the leafcutter ants that fall in the fight.
 */
export function paintLeafBit(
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

/**
 * A heap of earth that the ants dug out of the nest: a low dome of crumbs of loam, lit at its top left, with a short
 * shade at its bottom right and no hard edge.
 */
export function paintHeap(sheet: Sheet, random: () => number, center: Point, radius: number): void {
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
function paintWalls(random: () => number): Painting {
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
      const hanging = index % 4 === 3;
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
  return { canvas: soften(sheet, 1.2), tile };
}

/**
 * The nearest layer, far out of focus: faint shafts of warm light from holes in the roof, with some dust in them, and
 * crumbs of earth and sand that trickle down near the walls. The light is soft and has no bright spot: a bright spot
 * looks like pollen or like a shot.
 */
function paintTrickle(random: () => number): Painting {
  const tile = 4000;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  const shafts = 3;
  for (let index = 0; index < shafts; index++) {
    const start = {
      x: between(random, -120, 200),
      y: ((index + between(random, 0.2, 0.8)) * tile) / shafts,
    };
    const end = away(start, between(random, 0.55, 0.8), between(random, 700, 950));
    const width = between(random, 80, 130);
    const side = { x: -Math.sin(0.65) * width, y: Math.cos(0.65) * width };
    const gradient = context.createLinearGradient(start.x, start.y, end.x, end.y);
    gradient.addColorStop(0, hsl(36, 30, 76, 0.022));
    gradient.addColorStop(1, hsl(36, 30, 76, 0));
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
      x: right ? WIDTH - between(random, 30, 200) : between(random, 30, 200),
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
 * The ant nest of the free play: the floor of the large chamber with the tunnels and the side chambers, the things on
 * the floor, the workers that walk on it, the tops of the walls with the roots, and the sand that trickles down in the
 * shafts of light. The floor is deep below the roof: it moves slower than the lawn of the garden. The brood, the seeds
 * and the stones lie on the floor: they move with it, at the same speed. Else they slide over the loam and seem to
 * float.
 */
export const ANTNEST_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: workersOf,
  fliers: null,
  near: paintWalls,
  blur: paintTrickle,
  haze: new Color(0.03, 0.022, 0.016),
  lights: ANTNEST_LIGHTS,
  dust: 0.1,
};
