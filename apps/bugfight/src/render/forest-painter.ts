import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { paintDung } from "./dung-painter.ts";
import { dungPlace, dungSpot, type Dung } from "./dung-shapes.ts";
import { butterflies, dungFlies, gnatColumn, type Fliers } from "./fliers.ts";
import {
  BARK,
  BERRY,
  BILBERRY_LEAF,
  BOLETE,
  CONE,
  coneScales,
  FOREST_MOSS,
  FOREST_TILE,
  forestTrails,
  domeLight,
  leavesFree,
  LOG,
  MOUND,
  MOUND_HOLES,
  moundTrails,
  NEEDLE_TONES,
  SOIL,
  SUN,
  sunAt,
  sunFlecks,
  WOOD,
  FOREST_FERN,
  FOREST_GRASS,
  SEEDLING,
  SORREL,
  type Fleck,
} from "./forest-shapes.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawMoved,
  drawTurned,
  fill,
  fillStrokes,
  FULL,
  glow,
  paintBlurLeaves,
  paintLump,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceBlob,
  traceLeaf,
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
  clearOf,
  blob,
  hsl,
  leaf,
  pick,
  toneColor,
  wrapShifts,
  type Point,
} from "./paint-shapes.ts";
import {
  paintFern,
  paintGrassTuft,
  paintMossCushion,
  paintSeedling,
  paintWoodSorrel,
} from "./plant-brushes.ts";
import type { ForestForm } from "../content/scenes.ts";
import type { SceneArt } from "./scene-art.ts";
import { placeWorkers, type Workers } from "./workers.ts";

/**
 * The painter of the forest floor: the camera looks down on the floor of a pine forest. A carpet of needles covers it,
 * with moss in the shade and warm flecks of sun where the roof of the leaves has gaps. On it lie a fallen trunk with
 * the galleries of bark beetles where its bark fell off, the large mound of the wood ants with their busy trails,
 * bilberry bushes with their berries, cones, boletes and twigs. Near the camera are the branches of spruces, and
 * large blurred leaves. It paints each layer one time into a 2D canvas, with the brushes of `paint-canvas.ts`.
 * The floor is a dull red brown and darker than the figures. Nothing is pink (the enemy shots) and nothing is golden
 * (the pollen): the sun is pale and soft.
 */

/** The color of all shade: a very dark brown. */
const SHADE = hsl(24, 30, 3);
const TILE = FOREST_TILE;
/** The tile of the near layer: another length than the floor, so that the layers do not repeat together. */
const NEAR_TILE = 2800;
/** The flecks of sun: the floor and the things on it need the same flecks. They get them from the same seed. */
const SUN_SEED = 8123;
const TRAIL_SEED = 8221;
const DUNG_SEED = 8231;
const FLIER_SEED = 8237;

function flecksOf(): Fleck[] {
  return sunFlecks(cosmeticRandom(SUN_SEED), TILE);
}

/**
 * A small heap of pellets of a deer or a rabbit, at the left side of the floor: away from the trunk, and away from the
 * mound and the trails of the wood ants at the right side. The things and the fliers need the same place: it comes
 * from its own seed.
 */
function dungOf(): Dung | null {
  const random = cosmeticRandom(DUNG_SEED);
  const center = dungPlace(
    random,
    TILE,
    (place) => place.x < WIDTH / 2 && leavesFree(place, 200, TILE),
  );
  return center === null ? null : { kind: "pellets", center, angle: 0 };
}

/**
 * The fleck of sun nearest to a side of the field (but not under the dark branches at the edge): there, a column of
 * gnats dances.
 */
function gnatFleck(flecks: Fleck[]): Fleck | undefined {
  const fromEdge = (fleck: Fleck) => Math.min(fleck.center.x, WIDTH - fleck.center.x);
  return flecks
    .filter((fleck) => fromEdge(fleck) >= 220 && fleck.radius >= 50)
    .sort((one, other) => fromEdge(one) - fromEdge(other))[0];
}

/**
 * The insects that fly over the floor: speckled woods that wander in the dappled sun (two of them chase each other), a
 * dancing column of gnats in a fleck of sun, and two house flies on the heap of pellets. Their shadows fall on the
 * floor.
 */
function fliersOf(): Fliers {
  const random = cosmeticRandom(FLIER_SEED);
  const dung = dungOf();
  const fleck = gnatFleck(flecksOf());
  return {
    speed: FLOOR_SPEED,
    tile: TILE,
    light: { kind: "sun" },
    lift: 0.12,
    fliers: [
      ...butterflies(random, "speckled-wood", [
        { center: { x: 260, y: 600 }, reach: 200, pair: true },
        { center: { x: WIDTH - 260, y: 1900 }, reach: 220, pair: false },
        { center: { x: 300, y: 2750 }, reach: 180, pair: false },
      ]),
      ...(fleck === undefined ? [] : gnatColumn(random, fleck.center, 14)),
      ...(dung === null ? [] : dungFlies(random, dung, 2)),
    ],
  };
}

/** The wood ants that walk on their trails from the mound and back. */
function workersOf(): Workers {
  const trails = [
    ...forestTrails(cosmeticRandom(TRAIL_SEED)),
    ...moundTrails(cosmeticRandom(TRAIL_SEED + 2)),
  ];
  return { tile: TILE, trails, workers: placeWorkers(cosmeticRandom(TRAIL_SEED + 1), trails) };
}

/**
 * Up to `count` random places on the floor that leave the trunk, the mound and the heap of pellets free, for things of the size `reach`,
 * at least `inset` from the edges of the field. A place that is not free is left out: no thing lies on the trunk.
 */
function freePlaces(random: () => number, count: number, reach: number, inset: number): Point[] {
  const dung = dungOf();
  const piles = dung === null ? [] : [dungSpot(dung)];
  const places: Point[] = [];
  for (let tries = 0; places.length < count && tries < count * 20; tries++) {
    const place = { x: between(random, inset, WIDTH - inset), y: random() * TILE };
    if (leavesFree(place, reach, TILE) && clearOf(place, reach, piles, TILE)) places.push(place);
  }
  return places;
}

/**
 * Paints the warm flecks of sun into a small sheet and lays it over a layer, with the opacity `strength`. Sun that
 * comes through leaves is dappled: each fleck is a group of small bright spots of different sizes, with a faint glow
 * around them, not one soft cloud.
 */
function paintSunlight(
  sheet: Sheet,
  random: () => number,
  flecks: Fleck[],
  strength: number,
  mode: GlobalCompositeOperation,
): void {
  const { context, tile } = sheet;
  const light = createSheet(512, 1024, tile);
  for (const { center, radius } of flecks) {
    for (const shift of wrapShifts(center.y, radius * 1.3, tile)) {
      fill(
        light.context,
        glow(light.context, center, shift, radius * 1.2, [
          toneColor(SUN, 0, strength * 0.25),
          toneColor(SUN, 0, 0),
        ]),
        () => {
          traceOval(light.context, center, radius * 1.2, radius * 1.2, 0, shift);
        },
      );
    }
    fill(light.context, toneColor(SUN, 0, strength), () => {
      for (let spot = 0; spot < 4 + Math.round(radius / 12); spot++) {
        const at = away(center, random() * FULL, radius * 0.85 * Math.sqrt(random()));
        const size = radius * between(random, 0.08, 0.26);
        for (const shift of wrapShifts(at.y, size, tile)) {
          traceBlob(
            light.context,
            blob(random, at, size, 0.25, 7, between(random, 0.6, 1), random() * FULL),
            shift,
          );
        }
      }
    });
  }
  context.globalCompositeOperation = mode;
  context.drawImage(soften(light, 1.6), 0, 0, WIDTH, tile);
  context.globalCompositeOperation = "source-over";
}

/**
 * The far layer: the dark soil, a carpet of needles in all directions (lighter in the sun), cushions of moss in the
 * shade, small twigs, and the flecks of sun.
 */
function paintFloor(random: () => number): Painting {
  const tile = TILE;
  const flecks = flecksOf();
  const under = createSheet(256, 512, tile);
  under.context.fillStyle = toneColor(SOIL, 0);
  under.context.fillRect(0, 0, WIDTH, tile);
  for (let index = 0; index < 80; index++) {
    const center = { x: between(random, -100, WIDTH + 100), y: random() * tile };
    const radius = between(random, 80, 220);
    const tone = pick(random, NEEDLE_TONES, SOIL);
    const shape = blob(random, center, radius, 0.3, 7, between(random, 0.6, 1), random() * FULL);
    fill(under.context, toneColor(tone, -7, 0.3), () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, tile))
        traceBlob(under.context, shape, shift);
    });
  }
  const sheet = createSheet(1024, 2048, tile);
  const { context } = sheet;
  context.drawImage(soften(under, 3), 0, 0, WIDTH, tile);

  // The needles: thin and short, in all directions. Dark tones first, light tones on top; lighter in the sun.
  const groups: Stroke[][] = NEEDLE_TONES.map(() => []);
  for (let index = 0; index < 16000; index++) {
    const center = { x: random() * WIDTH, y: random() * tile };
    const sun = sunAt(center, flecks, tile);
    const tone = Math.min(
      Math.floor((0.7 * random() + 0.3 * sun) * NEEDLE_TONES.length),
      NEEDLE_TONES.length - 1,
    );
    groups[tone]?.push({
      center,
      length: between(random, 12, 24),
      width: between(random, 1.3, 2.2),
      angle: random() * FULL,
    });
  }
  groups.forEach((list, index) => {
    fillStrokes(sheet, list, toneColor(NEEDLE_TONES[index] ?? SOIL, 0, 0.9));
  });
  // Cushions of moss in the shade.
  for (let found = 0, tries = 0; found < 48 && tries < 500; tries++) {
    const center = { x: between(random, 100, WIDTH - 100), y: random() * tile };
    if (sunAt(center, flecks, tile) > 0.2) continue;
    found += 1;
    const tone = pick(random, FOREST_MOSS, SOIL);
    const size = between(random, 40, 110);
    const shape = blob(random, center, size, 0.35, 9, between(random, 0.6, 1), random() * FULL);
    fill(context, toneColor(tone, -4, 0.55), () => {
      for (const shift of wrapShifts(center.y, size * 1.3, tile)) traceBlob(context, shape, shift);
    });
    const dots: Stroke[] = Array.from({ length: Math.round(size * 1.4) }, () => ({
      center: away(center, random() * FULL, size * Math.sqrt(random())),
      length: between(random, 1.6, 3.2),
      width: between(random, 1.4, 2.6),
      angle: random() * FULL,
    }));
    fillStrokes(sheet, dots, toneColor(tone, 6, 0.6));
  }
  // Small twigs.
  stroke(context, hsl(24, 22, 14, 0.85), 2, () => {
    for (let index = 0; index < 70; index++) {
      const from = { x: random() * WIDTH, y: random() * tile };
      const angle = random() * FULL;
      const to = away(from, angle, between(random, 18, 46));
      const branch = away(
        { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 },
        angle + between(random, -0.8, 0.8),
        10,
      );
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
      context.moveTo((from.x + to.x) / 2, (from.y + to.y) / 2);
      context.lineTo(branch.x, branch.y);
    }
  });
  paintSunlight(sheet, random, flecks, 0.95, "overlay");
  return { canvas: softGround(sheet, 0.7, toneColor(SOIL, 0)), tile };
}

/**
 * Paints the fallen trunk in its own units: along x from its broken top end (0) to its sawn end (`length`), `radius`
 * thick to each side. A round trunk: lit at its top edge and dark at its bottom edge, with furrows in the bark, a part
 * where the bark fell off and the galleries of the bark beetles show in the pale wood, moss on its top, the splinters
 * of the broken end, and the rings of the sawn end.
 */
function paintLog(
  context: CanvasRenderingContext2D,
  random: () => number,
  length: number,
  radius: number,
): void {
  // The shade of the trunk on the needles: a wide line with round ends, a little to the bottom right.
  stroke(context, hsl(24, 30, 3, 0.45), radius * 2 + 8, () => {
    context.moveTo(radius * 0.4 + 4, 8);
    context.lineTo(length - radius * 0.4 + 4, 8);
  });
  const round = context.createLinearGradient(0, -radius, 0, radius);
  round.addColorStop(0, toneColor(BARK, 10));
  round.addColorStop(0.3, toneColor(BARK, 4));
  round.addColorStop(0.75, toneColor(BARK, -6));
  round.addColorStop(1, toneColor(BARK, -12));
  const body = () => {
    context.moveTo(14, -radius);
    context.lineTo(length - 6, -radius);
    context.quadraticCurveTo(length + 6, 0, length - 6, radius);
    context.lineTo(14, radius);
    // The broken end: splinters.
    for (let splinter = 0; splinter < 9; splinter++) {
      const y = radius - ((splinter + 1) / 10) * radius * 2;
      context.lineTo(splinter % 2 === 0 ? between(random, -14, 0) : between(random, 8, 16), y);
    }
    context.closePath();
  };
  fill(context, round, body);
  context.save();
  context.beginPath();
  body();
  context.clip();
  // The furrows of the bark: long dark lines along the trunk, with light ridges.
  for (const [color, width, lift] of [
    [toneColor(BARK, -14, 0.7), 2.4, 0],
    [toneColor(BARK, 14, 0.35), 1.2, -2],
  ] as const) {
    stroke(context, color, width, () => {
      for (let furrow = 0; furrow < 26; furrow++) {
        const y = between(random, -radius, radius) + lift;
        let x = between(random, 0, length * 0.2);
        context.moveTo(x, y);
        while (x < length) {
          x += between(random, 20, 50);
          context.lineTo(x, y + between(random, -3, 3));
        }
      }
    });
  }
  // The bark fell off here. The edge of the bark is torn, and the bark is thick: its lip casts a shade on the wood at
  // the top left, and catches the light at its bottom right. The wood is round as the trunk, weathered gray brown,
  // with a fine grain along the trunk, and the bark beetles left their galleries in it: grooves along the grain with
  // the galleries of the larvae out to the sides, each ending in a small chamber.
  const mother = { x: length * 0.55, y: -radius * 0.2 };
  const bare: Point[] = Array.from({ length: 26 }, (_, index) => {
    const angle = (index / 26) * FULL;
    const torn = between(random, 0.78, 1.08);
    return {
      x: mother.x + Math.cos(angle) * radius * 1.7 * torn,
      y: mother.y + Math.sin(angle) * radius * 0.72 * torn,
    };
  });
  const wood = context.createLinearGradient(0, -radius, 0, radius);
  wood.addColorStop(0, toneColor(WOOD, 12));
  wood.addColorStop(0.45, toneColor(WOOD, 0));
  wood.addColorStop(1, toneColor(WOOD, -20));
  fill(context, wood, () => {
    traceLine(context, bare, 0, true);
  });
  context.save();
  context.beginPath();
  traceLine(context, bare, 0, true);
  context.clip();
  stroke(context, toneColor(WOOD, -12, 0.3), 0.8, () => {
    for (let line = 0; line < 14; line++) {
      const y = mother.y - radius * 0.8 + (line / 13) * radius * 1.6;
      context.moveTo(mother.x - radius * 2, y);
      context.bezierCurveTo(
        mother.x - radius * 0.6,
        y + between(random, -3, 3),
        mother.x + radius * 0.6,
        y + between(random, -3, 3),
        mother.x + radius * 2,
        y,
      );
    }
  });
  // The mother gallery along the grain, and the galleries of the larvae out to its two sides: at their own places,
  // each wavy, of its own length, and wider to its end, where the larva became a beetle in a small chamber.
  const motherGallery = [
    { x: mother.x - radius * 1.05, y: mother.y + between(random, -2, 2) },
    { x: mother.x, y: mother.y + between(random, -3, 3) },
    { x: mother.x + radius * 1.05, y: mother.y + between(random, -2, 2) },
  ];
  const larvae: { path: Point[]; widths: number[] }[] = [];
  for (const side of [-1, 1]) {
    let x = mother.x - radius * 0.95;
    while (x < mother.x + radius * 0.95) {
      x += between(random, 6, 14);
      const path: Point[] = [{ x, y: mother.y }];
      const widths: number[] = [];
      let at = { x, y: mother.y };
      // Out from the middle, the galleries lean to the near end of the bare part.
      let heading = (side * Math.PI) / 2 + (x - mother.x) / (radius * 3);
      const steps = 3 + Math.floor(random() * 4);
      for (let step = 0; step < steps; step++) {
        heading += between(random, -0.35, 0.35);
        at = away(at, heading, between(random, 4, 7));
        path.push(at);
        widths.push(0.9 + (step / steps) * 1.6);
      }
      larvae.push({ path, widths });
    }
  }
  // A groove: a dark furrow, and a thin light edge at its bottom right, where the light falls into it.
  const groove = (path: Point[], width: number) => {
    stroke(context, toneColor(WOOD, 10, 0.45), width * 0.7, () => {
      traceLine(
        context,
        path.map((point) => ({ x: point.x + 0.8, y: point.y + 1 })),
        0,
      );
    });
    stroke(context, hsl(24, 28, 14, 0.85), width, () => {
      traceLine(context, path, 0);
    });
  };
  for (const { path, widths } of larvae) {
    path.slice(1).forEach((point, index) => {
      groove([path[index] ?? point, point], widths[index] ?? 1);
    });
    const end = path.at(-1);
    if (end !== undefined) {
      fill(context, hsl(24, 28, 12, 0.8), () => {
        traceOval(context, end, between(random, 1.6, 2.4), between(random, 1.2, 1.8), random(), 0);
      });
    }
  }
  groove(motherGallery, 2.6);
  // The shade of the lip of the bark on the wood, along the top left of the bare part.
  stroke(context, hsl(24, 30, 6, 0.5), 7, () => {
    traceLine(
      context,
      bare.map((point) => ({ x: point.x + 3, y: point.y + 3.5 })),
      0,
      true,
    );
  });
  context.restore();
  // The lip of the bark: lit at the bottom right of the hole, dark at its top left.
  stroke(context, toneColor(BARK, 16, 0.45), 1.4, () => {
    traceLine(
      context,
      bare.map((point) => ({ x: point.x + 0.6, y: point.y + 0.8 })),
      0,
      true,
    );
  });
  stroke(context, toneColor(BARK, -14, 0.8), 1.2, () => {
    traceLine(context, bare, 0, true);
  });
  // Moss on the top of the trunk.
  for (let patch = 0; patch < 5; patch++) {
    const center = {
      x: between(random, 0.1, 0.9) * length,
      y: -radius * between(random, 0.3, 0.7),
    };
    if (Math.abs(center.x - mother.x) < radius * 1.5) continue;
    const tone = pick(random, FOREST_MOSS, SOIL);
    fill(context, toneColor(tone, 4, 0.8), () => {
      traceBlob(context, blob(random, center, between(random, 12, 24), 0.4, 9, 0.6), 0);
    });
    fill(context, toneColor(tone, 12, 0.6), () => {
      for (let dot = 0; dot < 22; dot++) {
        traceOval(context, away(center, random() * FULL, 14 * Math.sqrt(random())), 1.2, 1, 0, 0);
      }
    });
  }
  context.restore();
  // The sawn end: the face of the cut, a little round in the view from above, with its rings.
  const end = { x: length - 4, y: 0 };
  fill(context, toneColor(WOOD, -4), () => {
    traceOval(context, end, 9, radius * 0.96, 0, 0);
  });
  stroke(context, toneColor(WOOD, -18, 0.6), 0.9, () => {
    for (let ring = 1; ring <= 5; ring++)
      traceOval(context, end, 9 * (ring / 6), radius * 0.96 * (ring / 6), 0, 0);
  });
}

/**
 * Paints the mound of the wood ants in its own units: a heap of needles and small twigs with the shape of a dome. Each
 * needle gets the light of its place on the dome (`domeLight`): light at the top left, dark at the bottom right. On the
 * slopes, the needles lie down the slope. The edge is not smooth: needles spill onto the ground. The mound casts a
 * wide soft shade to the bottom right, and its entrances are dark holes. The ants that swarm on it are walkers (see
 * `moundTrails`).
 */
function paintMound(context: CanvasRenderingContext2D, random: () => number, radius: number): void {
  // The shade of the heap on the floor.
  fill(
    context,
    glow(context, { x: radius * 0.3, y: radius * 0.36 }, 0, radius * 1.35, [
      hsl(24, 30, 3, 0.7),
      hsl(24, 30, 3, 0.4),
      hsl(24, 30, 3, 0),
    ]),
    () => {
      traceOval(context, { x: radius * 0.3, y: radius * 0.36 }, radius * 1.35, radius * 1.35, 0, 0);
    },
  );
  // The body of the heap under the needles, lit as a dome: no black shows between the needles.
  const body = blob(random, { x: 0, y: 0 }, radius * 0.98, 0.06, 18, 0.95);
  fill(
    context,
    glow(context, { x: -radius * 0.4, y: -radius * 0.45 }, 0, radius * 1.6, [
      hsl(32, 32, 38),
      hsl(28, 28, 22),
      hsl(22, 26, 9),
    ]),
    () => {
      traceBlob(context, body, 0);
    },
  );
  // The needles, from the shade to the light, so that the light needles lie on top.
  const steps = 7;
  const groups: { from: Point; to: Point }[][] = Array.from({ length: steps }, () => []);
  for (let needle = 0; needle < 11000; needle++) {
    const reach = Math.sqrt(random()) * 1.03;
    const angle = random() * FULL;
    const at = { x: Math.cos(angle) * reach * radius, y: Math.sin(angle) * reach * radius };
    const u = Math.min(reach, 0.999) * Math.cos(angle);
    const v = Math.min(reach, 0.999) * Math.sin(angle);
    const light = reach > 1 ? 0.15 : domeLight(u, v);
    // On the slopes, the needles lie down the slope; near the top, in all directions.
    const along = reach > 0.45 ? angle + between(random, -0.6, 0.6) : random() * FULL;
    const length = between(random, 5, 9);
    const group = Math.min(Math.floor(light * 0.92 * steps + random() * 0.08 * steps), steps - 1);
    groups[group]?.push({ from: at, to: away(at, along, length) });
  }
  groups.forEach((list, index) => {
    const part = index / (steps - 1);
    stroke(context, hsl(24 + 10 * part, 24 + 12 * part, 9 + 42 * part), 1.2, () => {
      for (const { from, to } of list) {
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    });
  });
  // Small twigs on the heap, lit on their top.
  for (let twig = 0; twig < 26; twig++) {
    const reach = Math.sqrt(random()) * 0.9;
    const angle = random() * FULL;
    const at = { x: Math.cos(angle) * reach * radius, y: Math.sin(angle) * reach * radius };
    const light = domeLight(at.x / radius, at.y / radius);
    const end = away(at, random() * FULL, between(random, 14, 28));
    stroke(context, hsl(24, 24, 8 + 12 * light), 3, () => {
      context.moveTo(at.x, at.y);
      context.lineTo(end.x, end.y);
    });
    stroke(context, hsl(30, 22, 22 + 26 * light, 0.7), 1, () => {
      context.moveTo(at.x - 0.8, at.y - 1);
      context.lineTo(end.x - 0.8, end.y - 1);
    });
  }
  // The entrances.
  for (const hole of MOUND_HOLES) {
    const at = { x: hole.x * radius, y: hole.y * radius };
    fill(context, hsl(20, 30, 4, 0.95), () => {
      traceOval(context, at, between(random, 5, 7), between(random, 3.5, 5), random(), 0);
    });
  }
}

/**
 * Paints a bilberry bush from above: many small oval leaves on thin green stems, lit at their top, and some dark blue
 * berries with the pale bloom of a bilberry and the small crown at their top.
 */
function paintBilberry(context: CanvasRenderingContext2D, random: () => number, sun: number): void {
  const stems = 5 + Math.floor(random() * 4);
  for (let stem = 0; stem < stems; stem++) {
    const angle = (stem / stems) * FULL + between(random, -0.3, 0.3);
    const length = between(random, 24, 44);
    stroke(context, toneColor(BILBERRY_LEAF, -6), 1.4, () => {
      context.moveTo(0, 0);
      const end = away({ x: 0, y: 0 }, angle, length);
      context.lineTo(end.x, end.y);
    });
    for (let index = 1; index <= 5; index++) {
      const at = away({ x: 0, y: 0 }, angle, (length * index) / 5);
      const side = index % 2 === 0 ? 1 : -1;
      const size = between(random, 8, 12);
      const shape = leaf(at, angle + side * 0.9, size, size * 0.55, side * 1.5);
      const lift = between(random, -3, 4) + 8 * sun;
      fill(
        context,
        glow(context, { x: at.x - 3, y: at.y - 3 }, 0, size * 1.2, [
          toneColor(BILBERRY_LEAF, lift + 8),
          toneColor(BILBERRY_LEAF, lift),
          toneColor(BILBERRY_LEAF, lift - 6),
        ]),
        () => {
          traceLeaf(context, shape, 0);
        },
      );
      stroke(context, toneColor(BILBERRY_LEAF, lift + 10, 0.4), 0.7, () => {
        context.moveTo(at.x, at.y);
        context.lineTo(shape.tip.x, shape.tip.y);
      });
    }
  }
  const berries = 2 + Math.floor(random() * 5);
  for (let index = 0; index < berries; index++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, between(random, 6, 30));
    const size = between(random, 3.6, 4.8);
    fill(context, hsl(230, 30, 6, 0.6), () => {
      traceOval(context, { x: at.x + 1, y: at.y + 1.2 }, size + 0.8, size + 0.8, 0, 0);
    });
    fill(
      context,
      glow(context, { x: at.x - 1.2, y: at.y - 1.2 }, 0, size * 1.6, [
        toneColor(BERRY, 14),
        toneColor(BERRY, 0),
        toneColor(BERRY, -6),
      ]),
      () => {
        traceOval(context, at, size, size, 0, 0);
      },
    );
    fill(context, hsl(220, 14, 70, 0.22), () => {
      traceOval(context, at, size * 0.85, size * 0.85, 0, 0);
    });
    stroke(context, hsl(230, 30, 8, 0.8), 0.8, () => {
      traceOval(
        context,
        { x: at.x + size * 0.15, y: at.y + size * 0.1 },
        size * 0.3,
        size * 0.3,
        0,
        0,
      );
    });
  }
}

/** Paints a pine cone that lies on its side: a dark core, and its scales in rows, each lit at its top left. */
function paintCone(context: CanvasRenderingContext2D, random: () => number): void {
  const length = between(random, 38, 50);
  const wide = length * 0.5;
  const core = Array.from({ length: 12 }, (_, index) => {
    const angle = (index / 12) * FULL;
    return { x: Math.cos(angle) * length * 0.5, y: Math.sin(angle) * wide * 0.5 };
  });
  paintLump(context, core, wide * 0.6, { ...CONE, lightness: CONE.lightness - 8 }, 0.2);
  for (const { center, size } of coneScales(length, wide, 8)) {
    const lift = between(random, -3, 3);
    fill(context, hsl(20, 30, 6, 0.7), () => {
      traceOval(context, { x: center.x + 1.2, y: center.y + 1.4 }, size * 0.75, size * 0.62, 0, 0);
    });
    fill(
      context,
      glow(context, { x: center.x - size * 0.3, y: center.y - size * 0.35 }, 0, size * 1.1, [
        toneColor(CONE, 12 + lift),
        toneColor(CONE, lift),
        toneColor(CONE, -8 + lift),
      ]),
      () => {
        traceOval(context, center, size * 0.72, size * 0.58, 0, 0);
      },
    );
    fill(context, toneColor(CONE, 22, 0.5), () => {
      traceOval(
        context,
        { x: center.x + size * 0.38, y: center.y },
        size * 0.16,
        size * 0.22,
        0,
        0,
      );
    });
  }
  stroke(context, toneColor(CONE, -10), 2.4, () => {
    context.moveTo(-length / 2, 0);
    context.lineTo(-length / 2 - 6, between(random, -2, 2));
  });
}

/**
 * Paints one bolete, a little from the side as it leans: the thick pale stem below, the olive yellow pores under the
 * edge of the cap, and the brown cap with volume and fine specks. `size` is the radius of the cap.
 */
function paintBolete(context: CanvasRenderingContext2D, random: () => number, size: number): void {
  const stem = { x: size * 0.15, y: size * 0.7 };
  // The shade on the floor, and the stem: wide at its foot, lit at its left.
  fill(context, hsl(24, 30, 3, 0.45), () => {
    traceOval(context, { x: size * 0.4, y: size * 1.05 }, size * 1.1, size * 0.55, 0, 0);
  });
  fill(
    context,
    glow(context, { x: stem.x - size * 0.25, y: stem.y }, 0, size * 0.8, [
      hsl(40, 22, 74),
      hsl(36, 20, 58),
      hsl(32, 18, 42),
    ]),
    () => {
      context.moveTo(stem.x - size * 0.42, stem.y - size * 0.4);
      context.quadraticCurveTo(
        stem.x - size * 0.62,
        stem.y + size * 0.35,
        stem.x - size * 0.35,
        stem.y + size * 0.62,
      );
      context.lineTo(stem.x + size * 0.38, stem.y + size * 0.62);
      context.quadraticCurveTo(
        stem.x + size * 0.62,
        stem.y + size * 0.35,
        stem.x + size * 0.42,
        stem.y - size * 0.4,
      );
      context.closePath();
    },
  );
  // The fine net on the top of the stem.
  stroke(context, hsl(32, 18, 48, 0.5), 0.6, () => {
    for (let line = 0; line < 5; line++) {
      const y = stem.y - size * 0.25 + line * size * 0.12;
      context.moveTo(stem.x - size * 0.3, y);
      context.lineTo(stem.x + size * 0.3, y + size * 0.05);
    }
  });
  // The pores under the cap: an olive yellow band at its lower edge.
  fill(context, hsl(58, 30, 46), () => {
    traceOval(context, { x: 0, y: size * 0.12 }, size * 1.02, size * 0.82, 0, 0);
  });
  // The cap.
  const cap = blob(random, { x: 0, y: -size * 0.08 }, size, 0.04, 12, 0.86);
  context.save();
  paintLump(context, cap, size, BOLETE, 0.4);
  context.beginPath();
  traceBlob(context, cap, 0);
  context.clip();
  fill(context, toneColor(BOLETE, -8, 0.35), () => {
    for (let speck = 0; speck < size * 1.5; speck++) {
      const at = away({ x: 0, y: 0 }, random() * FULL, size * Math.sqrt(random()));
      traceOval(context, at, between(random, 0.6, 1.4), between(random, 0.5, 1.1), random(), 0);
    }
  });
  context.restore();
}

/** Paints one to three boletes that grow together, the large one in the middle, each leaning a little. */
function paintBoletes(context: CanvasRenderingContext2D, random: () => number): void {
  const count = 1 + Math.floor(random() * 3);
  const places = [
    { x: 0, y: 0, size: between(random, 15, 20) },
    { x: between(random, -26, -18), y: between(random, -6, 8), size: between(random, 8, 12) },
    { x: between(random, 18, 26), y: between(random, 4, 14), size: between(random, 9, 13) },
  ].slice(0, count);
  // The far boletes first: the near ones lie over them.
  for (const { x, y, size } of places.toSorted((one, two) => one.y - two.y)) {
    context.save();
    context.translate(x, y);
    context.rotate(between(random, -0.25, 0.25));
    paintBolete(context, random, size);
    context.restore();
  }
}

/**
 * The middle layer: the fallen trunk, the mound of the wood ants, bilberry bushes, cones, boletes and sticks. It is the
 * sharp layer. Each thing casts a short shade that touches it: the things lie on the floor. The flecks of sun light
 * the things too.
 */
function paintThings(random: () => number): Painting {
  const sheet = createSheet(2048, 4096, TILE);
  const { context } = sheet;
  const flecks = flecksOf();
  const length = Math.hypot(LOG.to.x - LOG.from.x, LOG.to.y - LOG.from.y);
  const angle = Math.atan2(LOG.to.y - LOG.from.y, LOG.to.x - LOG.from.x);
  context.save();
  context.translate(LOG.from.x, LOG.from.y);
  context.rotate(angle);
  paintLog(context, random, length, LOG.radius);
  context.restore();
  drawTurned(sheet, random, MOUND.center, 0, MOUND.radius * 1.3, (inner, own) => {
    paintMound(inner, own, MOUND.radius);
  });
  // The green of the floor: ferns, wood sorrel, cushions of moss, tufts of grass and young pines. The floor of a forest
  // is not only brown.
  const green = (
    count: number,
    reach: number,
    paint: (inner: CanvasRenderingContext2D, own: () => number, sun: number) => void,
  ) => {
    for (const at of freePlaces(random, count, reach, 60)) {
      const sun = sunAt(at, flecks, TILE);
      drawTurned(sheet, random, at, random() * FULL, reach * 1.2, (inner, own) => {
        paint(inner, own, sun);
      });
    }
  };
  green(24, 130, (inner, own, sun) => {
    paintFern(inner, own, FOREST_FERN, sun, between(own, 1.6, 2.4));
  });
  green(34, 50, (inner, own, sun) => {
    paintWoodSorrel(inner, own, SORREL, sun);
  });
  green(40, 46, (inner, own, sun) => {
    paintMossCushion(inner, own, between(own, 18, 40), sun, FOREST_MOSS);
  });
  green(40, 44, (inner, own, sun) => {
    paintGrassTuft(inner, own, FOREST_GRASS, sun);
  });
  green(10, 16, (inner, own) => {
    paintSeedling(inner, own, SEEDLING);
  });
  for (const at of freePlaces(random, 22, 50, 120)) {
    const sun = sunAt(at, flecks, TILE);
    drawTurned(sheet, random, at, random() * FULL, 60, (inner, own) => {
      paintBilberry(inner, own, sun);
    });
  }
  for (const at of freePlaces(random, 28, 30, 80)) {
    drawTurned(sheet, random, at, random() * FULL, 34, (inner, own) => {
      paintCone(inner, own);
    });
  }
  for (const at of freePlaces(random, 9, 34, 120)) {
    drawTurned(sheet, random, at, 0, 52, (inner, own) => {
      paintBoletes(inner, own);
    });
  }
  // Some fallen beech leaves: a beech stands among the pines.
  for (const at of freePlaces(random, 26, 20, 60)) {
    drawTurned(sheet, random, at, random() * FULL, 26, (inner, own) => {
      const tone = {
        hue: between(own, 20, 30),
        saturation: between(own, 34, 44),
        lightness: between(own, 28, 36),
      };
      const length = between(own, 26, 36);
      const shape = leaf({ x: -length / 2, y: 0 }, 0, length, length * 0.36, between(own, -4, 4));
      fill(
        inner,
        glow(inner, { x: -4, y: -4 }, 0, length, [toneColor(tone, 6), toneColor(tone, -4)]),
        () => {
          traceLeaf(inner, shape, 0);
        },
      );
      stroke(inner, toneColor(tone, -10, 0.7), 0.9, () => {
        inner.moveTo(-length / 2, 0);
        inner.lineTo(shape.tip.x, shape.tip.y);
        for (let vein = 1; vein < 6; vein++) {
          const x = -length / 2 + (vein / 6) * length;
          for (const side of [-1, 1]) {
            inner.moveTo(x, 0);
            inner.lineTo(x + length * 0.08, side * length * 0.13);
          }
        }
      });
    });
  }
  // Sticks.
  for (const from of freePlaces(random, 12, 60, 120)) {
    const to = away(from, random() * FULL, between(random, 60, 120));
    for (const shift of wrapShifts(from.y, 130, TILE)) {
      stroke(context, hsl(24, 20, 12), between(random, 4, 6), () => {
        context.moveTo(from.x, from.y + shift);
        context.lineTo(to.x, to.y + shift);
      });
      stroke(context, hsl(28, 18, 26, 0.6), 1.4, () => {
        context.moveTo(from.x - 1, from.y - 1.5 + shift);
        context.lineTo(to.x - 1, to.y - 1.5 + shift);
      });
    }
  }
  const dung = dungOf();
  if (dung !== null) paintDung(sheet, random, dung);
  paintSunlight(sheet, random, flecks, 0.18, "source-atop");
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 512, 1.5), { x: 4, y: 5 }, 0.55);
  context.globalCompositeOperation = "source-over";
  return { canvas: sheet.canvas, tile: TILE };
}

/**
 * Paints a branch of a spruce that reaches in from an edge: a twig with side twigs, all dense with short dark needles
 * that are a little lighter at their tips.
 */
function paintSpruce(sheet: Sheet, random: () => number, start: Point, angle: number): void {
  const { context, tile } = sheet;
  const length = between(random, 200, 340);
  const twigs: { from: Point; angle: number; length: number }[] = [{ from: start, angle, length }];
  for (let index = 1; index < 7; index++) {
    const from = away(start, angle, (length * index) / 7);
    for (const side of [-1, 1]) {
      twigs.push({
        from,
        angle: angle + side * between(random, 0.7, 1.1),
        length: length * 0.32 * (1 - index / 9),
      });
    }
  }
  for (const shift of wrapShifts(start.y, length, tile)) {
    for (const twig of twigs) {
      const end = away(twig.from, twig.angle, twig.length);
      stroke(context, hsl(28, 20, 10), 2.2, () => {
        context.moveTo(twig.from.x, twig.from.y + shift);
        context.lineTo(end.x, end.y + shift);
      });
      for (const [color, reach] of [
        [hsl(146, 28, 9), 9],
        [hsl(140, 26, 17, 0.8), 6],
      ] as const) {
        stroke(context, color, 1.6, () => {
          for (let needle = 0; needle < twig.length / 2.5; needle++) {
            const at = away(twig.from, twig.angle, (needle / (twig.length / 2.5)) * twig.length);
            for (const side of [-1, 1]) {
              const tip = away(at, twig.angle + side * 1.1, reach * between(random, 0.7, 1));
              context.moveTo(at.x, at.y + shift);
              context.lineTo(tip.x, tip.y + shift);
            }
          }
        });
      }
    }
  }
}

/** The near layer: branches of spruces that reach in from the two edges, dark and a little out of focus. */
function paintNear(random: () => number): Painting {
  const tile = NEAR_TILE;
  const sheet = createSheet(512, 1024, tile);
  for (let index = 0; index < 9; index++) {
    const right = index % 2 === 1;
    const start = { x: right ? WIDTH + 30 : -30, y: ((index + random()) * tile) / 9 };
    paintSpruce(sheet, random, start, (right ? Math.PI : 0) + between(random, -0.45, 0.45));
  }
  const { context } = sheet;
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 256, 3), { x: 26, y: 36 }, 0.45);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.4), tile };
}

/** The nearest layer: large leaves very near to the camera, far out of focus. */
function paintBlur(random: () => number): Painting {
  return paintBlurLeaves(random, hsl(120, 36, 6, 0.6));
}

/**
 * The lights of the forest: the warm sun from the top left, a little weaker than on the open lawn, and a warm light
 * from all sides.
 */
export const FOREST_LIGHTS: SceneLights = {
  beams: [{ color: "#fff4e2", strength: 2.1, from: [-0.6, 0.8, 1] }],
  around: { color: "#f2eee4", strength: 0.9 },
};

/** The speed of the floor and of the things on it, in field units per second. */
const FLOOR_SPEED = 28;

/**
 * The forest floor: the needles with the flecks of sun, the trunk, the mound and the other things on it, the wood ants
 * on their trails, speckled woods, gnats and flies on a heap of pellets, the branches of spruces near the camera, and large blurred leaves. The things lie on the floor:
 * they move with it, at the same speed.
 */
export const FOREST_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: paintNear,
  blur: paintBlur,
  haze: new Color(0.03, 0.035, 0.02),
  lights: FOREST_LIGHTS,
  dust: 0.25,
};

/** The picture of each form of the forest (`FOREST_FORMS`). */
export const FOREST_ARTS: Record<ForestForm, SceneArt> = {
  edge: FOREST_ART,
  deadwood: FOREST_ART,
  leafroad: FOREST_ART,
  glade: FOREST_ART,
  thicket: FOREST_ART,
  oak: FOREST_ART,
  sapstump: FOREST_ART,
};
