import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { pondDragonflies, type Fliers } from "./fliers.ts";
import { DAY_LIGHTS } from "./lights.ts";
import { DAY_DUST, PLANTS_SPEED, type SceneArt } from "./scene-art.ts";
import {
  createSheet,
  drawMoved,
  fill,
  FULL,
  glow,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceBlade,
  traceBlob,
  traceLeaf,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  blob,
  fan,
  hsl,
  leaf,
  litRim,
  near,
  sideX,
  tuft,
  wrapShifts,
  type Blade,
  type Leaf,
  type Point,
} from "./paint-shapes.ts";
import {
  depthAt,
  drift,
  lilyPad,
  padVeins,
  pondStriders,
  surfacePlan,
  thread,
  type SurfacePlan,
} from "./pond-shapes.ts";
import { workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the pond: the camera looks down on the surface of a garden pond.
 * It paints each layer one time into a 2D canvas, with the brushes of `paint-canvas.ts`.
 * The blue tones stay dark and dull: only the weapon capsule is a bright blue.
 */

/** The color of all shade on the water: a very dark blue green. */
const SHADE = hsl(185, 60, 4);
/** The color of the deep water. */
const WATER = hsl(184, 36, 13);

/**
 * The far layer: the deep water with its light and dark areas, plants under the water,
 * wide rays of light and the pale reflection of the sky. It is soft, because it is far.
 */
function paintWater(random: () => number): Painting {
  const tile = 1600;

  // First the large areas of color, small and blurred: deep places are darker and bluer, shallow places greener.
  const under = createSheet(256, 256, tile);
  under.context.fillStyle = WATER;
  under.context.fillRect(0, 0, WIDTH, tile);
  for (let index = 0; index < 70; index++) {
    const center = { x: between(random, -100, WIDTH + 100), y: random() * tile };
    const radius = between(random, 100, 280);
    const deep = depthAt(center.x, center.y, tile);
    const shape = blob(random, center, radius, 0.3, 7, between(random, 0.6, 1), random() * FULL);
    const color = hsl(
      150 + 40 * deep + between(random, -6, 6),
      between(random, 22, 38),
      24 - 15 * deep + 3 * random(),
      0.5,
    );
    fill(under.context, color, () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, tile)) {
        traceBlob(under.context, shape, shift);
      }
    });
  }

  // Shallow places at the edges: the brown green mud of the bottom shows through the water.
  for (let index = 0; index < 12; index++) {
    const center = { x: sideX(random, 1), y: random() * tile };
    const radius = between(random, 90, 200);
    const shape = blob(random, center, radius, 0.35, 7, between(random, 0.5, 0.9), random() * FULL);
    fill(under.context, hsl(between(random, 60, 85), 24, between(random, 18, 23), 0.45), () => {
      for (const shift of wrapShifts(center.y, radius * 1.4, tile)) {
        traceBlob(under.context, shape, shift);
      }
    });
  }

  const sheet = createSheet(1024, 1024, tile);
  const { context } = sheet;
  context.drawImage(soften(under, 3), 0, 0, WIDTH, tile);

  // Plants under the water: dark green fronds in groups, out of focus. Most are at the shallow edges.
  const weeds = createSheet(512, 512, tile);
  for (let group = 0; group < 16; group++) {
    const middle = { x: sideX(random, 0.7), y: random() * tile };
    const count = Math.floor(between(random, 2, 5));
    for (let index = 0; index < count; index++) {
      const center = near(random, middle, 120, tile);
      const size = between(random, 60, 120);
      const stalks = tuft(random, center, random() * FULL, 1.1, 9, size, 7);
      const outlines = stalks.map((one) =>
        blade(one.base, one.angle, one.length, one.width, one.width * 0.6, one.bend),
      );
      const colors = [hsl(150, 40, 9, 0.7), hsl(140, 34, 15, 0.6), hsl(130, 30, 20, 0.45)];
      for (const shift of wrapShifts(center.y, size * 1.2, tile)) {
        fill(weeds.context, glow(weeds.context, center, shift, size, colors), () => {
          for (const outline of outlines) traceBlade(weeds.context, outline, shift);
        });
      }
    }
  }
  for (let index = 0; index < 9; index++) {
    const center = { x: sideX(random, 0.5), y: random() * tile };
    paintAlgae(weeds, random, center, between(random, 110, 200));
  }
  context.drawImage(soften(weeds, 2), 0, 0, WIDTH, tile);

  // Wide rays of light that slant through the water, and the pale reflection of the sky. Both are very soft.
  const light = createSheet(256, 256, tile);
  for (let index = 0; index < 8; index++) {
    const center = { x: random() * WIDTH, y: random() * tile };
    const length = between(random, 900, 1400);
    const width = between(random, 70, 150);
    fill(light.context, hsl(160, 34, 60, 0.1), () => {
      for (const shift of wrapShifts(center.y, length / 2, tile)) {
        traceOval(light.context, center, length / 2, width / 2, -0.95, shift);
      }
    });
  }
  for (let index = 0; index < 7; index++) {
    const center = { x: between(random, 100, WIDTH - 100), y: random() * tile };
    const radius = between(random, 120, 220);
    const shape = blob(
      random,
      center,
      radius,
      0.3,
      7,
      between(random, 0.4, 0.7),
      between(random, -0.3, 0.3),
    );
    fill(light.context, hsl(192, 18, 52, 0.1), () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, tile)) {
        traceBlob(light.context, shape, shift);
      }
    });
  }
  context.drawImage(soften(light, 6), 0, 0, WIDTH, tile);

  return { canvas: softGround(sheet, 0.8, WATER), tile };
}

/** How a water lily looks: the colors of its petals from the base to the tips, and of the petals on top. */
type LilyLook = { outer: string[]; inner: string[] };

const WHITE_LILY: LilyLook = {
  outer: [hsl(80, 14, 52), hsl(40, 14, 72), hsl(30, 18, 80)],
  inner: [hsl(70, 16, 64), hsl(40, 18, 80), hsl(30, 22, 86)],
};

/** A clear, soft pink. It is matte and not as hot as the pink of the enemy shots. */
const PINK_LILY: LilyLook = {
  outer: [hsl(342, 42, 52), hsl(336, 54, 66), hsl(332, 58, 76)],
  inner: [hsl(342, 46, 62), hsl(336, 56, 74), hsl(332, 58, 82)],
};

/**
 * Paints a water lily: two rings of pointed petals and a cup of small petals in the middle.
 * The center is dull: it must not look like the golden pollen that Seven collects.
 */
function paintLily(
  sheet: Sheet,
  random: () => number,
  center: Point,
  radius: number,
  look: LilyLook,
): void {
  const { context, tile } = sheet;
  const ring = (count: number, length: number, wide: number, start: number) =>
    fan(random, count, 0.25).map((angle) =>
      blade(
        away(center, angle + start, radius * 0.08),
        angle + start,
        radius * length * between(random, 0.9, 1.05),
        radius * 0.06,
        radius * wide,
        radius * between(random, -0.04, 0.04),
      ),
    );
  const outer = ring(10, 1, 0.34, 0);
  const inner = ring(9, 0.76, 0.3, 0.35);
  const cup = ring(7, 0.5, 0.24, 0.1);
  const stamens = fan(random, 12, 0.3);
  for (const shift of wrapShifts(center.y, radius * 1.2, tile)) {
    fill(context, glow(context, center, shift, radius, look.outer), () => {
      for (const petal of outer) traceBlade(context, petal, shift);
    });
    fill(context, glow(context, center, shift, radius * 0.8, look.inner), () => {
      for (const petal of inner) traceBlade(context, petal, shift);
    });
    fill(context, glow(context, center, shift, radius * 0.5, look.inner), () => {
      for (const petal of cup) traceBlade(context, petal, shift);
    });
    // A thin line along the middle of each outer petal gives it a shape.
    stroke(context, hsl(60, 10, 50, 0.25), radius * 0.02, () => {
      for (const petal of outer) {
        const base = {
          x: (petal.left.x + petal.right.x) / 2,
          y: (petal.left.y + petal.right.y) / 2,
        };
        traceLine(context, [base, petal.tip], shift);
      }
    });
    fill(context, hsl(60, 30, 34), () => {
      traceOval(context, center, radius * 0.17, radius * 0.17, 0, shift);
    });
    fill(context, hsl(46, 34, 44), () => {
      for (const angle of stamens) {
        traceOval(
          context,
          away(center, angle, radius * 0.15),
          radius * 0.05,
          radius * 0.03,
          angle,
          shift,
        );
      }
    });
    fill(context, hsl(70, 24, 40), () => {
      traceOval(context, center, radius * 0.08, radius * 0.08, 0, shift);
    });
  }
}

/**
 * Paints one lily pad: a dark heart, a lighter edge, veins from the middle, and a rim.
 * Some pads have a red rim, as many water lilies have.
 */
function paintPad(sheet: Sheet, random: () => number, center: Point, radius: number): void {
  const { context, tile } = sheet;
  const notch = random() * FULL;
  const outline = lilyPad(random, center, radius, notch, 40);
  const veins = padVeins(center, radius, notch, Math.floor(between(random, 11, 16)));
  const hue = between(random, 112, 142);
  const light = between(random, 22, 30);
  const colors = [hsl(hue + 10, 38, light - 8), hsl(hue, 38, light), hsl(hue - 8, 36, light + 5)];
  const red = random() < 0.3;
  const rim = litRim(outline, center, 0.93);
  for (const shift of wrapShifts(center.y, radius * 1.1, tile)) {
    fill(context, glow(context, center, shift, radius, colors), () => {
      traceLine(context, outline, shift, true);
    });
    stroke(context, hsl(hue - 14, 26, light + 10, 0.2), radius * 0.02, () => {
      for (const vein of veins) traceLine(context, vein, shift);
    });
    stroke(
      context,
      red ? hsl(355, 34, 26, 0.75) : hsl(hue + 10, 40, light - 9, 0.7),
      radius * 0.04,
      () => {
        traceLine(context, outline, shift, true);
      },
    );
    // The edge of a pad bends up a little: a light line inside the rim.
    stroke(context, hsl(hue - 16, 30, light + 14, 0.3), radius * 0.03, () => {
      for (const line of rim) traceLine(context, line, shift);
    });
    // A soft light on the side of the sky, at the top left.
    fill(context, hsl(hue - 20, 24, light + 18, 0.14), () => {
      traceOval(
        context,
        { x: center.x - radius * 0.3, y: center.y - radius * 0.32 },
        radius * 0.42,
        radius * 0.26,
        -0.7,
        shift,
      );
    });
  }
}

/** Paints a drift of duckweed: many small round leaves in three tones of green. */
function paintDuckweed(sheet: Sheet, random: () => number, center: Point, reach: number): void {
  const { context, tile } = sheet;
  const fronds = drift(random, center, reach, Math.floor(reach * between(random, 1.4, 2)), tile);
  const tones = [hsl(92, 38, 24), hsl(86, 42, 31), hsl(80, 44, 38)];
  tones.forEach((color, tone) => {
    fill(context, color, () => {
      fronds.forEach((frond, index) => {
        if (index % tones.length !== tone) return;
        for (const shift of wrapShifts(frond.center.y, frond.radius, tile)) {
          traceOval(context, frond.center, frond.radius, frond.radius * 0.78, frond.angle, shift);
        }
      });
    });
  });
}

/** Paints a clump of threads of algae that float near the surface. */
function paintAlgae(sheet: Sheet, random: () => number, center: Point, size: number): void {
  const { context, tile } = sheet;
  const lean = random() * FULL;
  const threads = Array.from({ length: Math.floor(between(random, 18, 30)) }, () =>
    thread(
      random,
      near(random, center, size * 0.25, tile),
      lean + between(random, -0.6, 0.6),
      size * between(random, 0.5, 1),
      10,
      between(random, 4, 12),
    ),
  );
  const looks: [string, number][] = [
    [hsl(85, 36, 22, 0.55), 2.6],
    [hsl(76, 40, 32, 0.5), 1.6],
  ];
  for (const [color, width] of looks) {
    stroke(context, color, width, () => {
      for (const line of threads) {
        const start = line[0] ?? center;
        for (const shift of wrapShifts(start.y, size * 1.1, tile)) traceLine(context, line, shift);
      }
    });
  }
}

/**
 * The middle layer: what floats on the surface. Drifts of duckweed lie flat on the water. Lily pads in groups and
 * water lilies lie on top of them. Most pads are at the sides of the field: the middle stays calm for the fight.
 * Each pad casts a soft shade on the water. The first version also had ripples and the dents of water striders:
 * their perfect round rings looked foreign (the user's remark).
 */
function paintSurface(random: () => number): Painting {
  const tile = SURFACE_TILE;
  const low = createSheet(2048, 2048, tile);
  const high = createSheet(2048, 2048, tile);

  const plan = planOf();
  // Duckweed floats on the water and casts a small shade, as the pads do.
  for (const { center, radius } of plan.weeds) paintDuckweed(high, random, center, radius);
  // Lily pads in groups. Each second group has a water lily that rises a little over the pads: more pink ones
  // than white ones (the user asked for pink water lilies).
  plan.groups.forEach(({ center: middle }, group) => {
    const count = Math.floor(between(random, 2, 6));
    for (let index = 0; index < count; index++) {
      paintPad(high, random, near(random, middle, 110, tile), between(random, 32, 76));
    }
    if (group % 2 === 0) {
      const look = (group / 2) % 3 === 0 ? WHITE_LILY : PINK_LILY;
      paintLily(high, random, near(random, middle, 50, tile), between(random, 26, 36), look);
    }
  });

  // The shade of the pads falls on the water and on the flat things.
  drawMoved(low, shadeOf(high, SHADE, 512, 2.5), { x: 10, y: 14 }, 0.55);
  drawMoved(low, high.canvas, { x: 0, y: 0 }, 1);
  return { canvas: low.canvas, tile };
}

/**
 * The near layer: reeds and rushes that lean into the picture from the left and the right edge.
 * They are dark and a little out of focus, because they are nearer to the camera than the surface.
 */
function paintReeds(random: () => number): Painting {
  const tile = 3200;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  const groups = 12;
  for (let group = 0; group < groups; group++) {
    const right = group % 2 === 1;
    const base = {
      x: right ? WIDTH + between(random, 10, 70) : -between(random, 10, 70),
      y: ((group + between(random, 0.2, 0.8)) * tile) / groups,
    };
    // Some groups are irises with broad, flat leaves. Most are reeds with long, narrow blades.
    const broad = random() < 0.3;
    const count = Math.floor(broad ? between(random, 4, 6) : between(random, 7, 12));
    const toward = right ? Math.PI : 0;
    const blades: Blade[] = [];
    const ribs: Blade[] = [];
    for (let index = 0; index < count; index++) {
      const angle = toward + between(random, -0.9, 0.9);
      const length = broad ? between(random, 260, 420) : between(random, 320, 560);
      const bend = between(random, -0.1, 0.1) * length;
      const baseWidth = broad ? between(random, 40, 56) : between(random, 16, 26);
      const width = broad ? between(random, 26, 36) : between(random, 9, 15);
      blades.push(blade(base, angle, length, baseWidth, width, bend));
      ribs.push(
        blade(base, angle, length * 0.95, baseWidth * 0.25, width * 0.25, bend + width * 0.1),
      );
    }
    const hue = broad ? between(random, 120, 140) : between(random, 72, 95);
    const light = between(random, 15, 21);
    const colors = [hsl(hue + 10, 36, light - 6), hsl(hue, 34, light), hsl(hue - 6, 32, light + 7)];
    for (const shift of wrapShifts(base.y, 600, tile)) {
      fill(context, glow(context, base, shift, 520, colors), () => {
        for (const one of blades) traceBlade(context, one, shift);
      });
      fill(context, hsl(hue - 10, 30, light + 12, 0.5), () => {
        for (const one of ribs) traceBlade(context, one, shift);
      });
    }
  }
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 256, 3), { x: 30, y: 42 }, 0.5);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.4), tile };
}

/**
 * Shapes very near to the camera, far out of focus: large dark lily pads and reed leaves at the left
 * and the right edge. They pass fast, which gives the picture depth.
 */
function paintPondBlur(random: () => number): Painting {
  const tile = 4000;
  const sheet = createSheet(256, 512, tile);
  const { context } = sheet;
  const count = 6;
  for (let index = 0; index < count; index++) {
    const right = index % 2 === 1;
    const y = ((index + between(random, 0.25, 0.75)) * tile) / count;
    const color = hsl(175, 45, 5, 0.62);
    if (index % 3 === 2) {
      const radius = between(random, 280, 360);
      const center = { x: right ? WIDTH + 120 : -120, y };
      const outline = lilyPad(random, center, radius, right ? Math.PI : 0, 30);
      fill(context, color, () => {
        for (const shift of wrapShifts(y, radius, tile)) traceLine(context, outline, shift, true);
      });
    } else {
      const base = { x: right ? WIDTH + 260 : -260, y };
      const length = between(random, 560, 780);
      const shape: Leaf = leaf(
        base,
        (right ? Math.PI : 0) + between(random, -0.5, 0.5),
        length,
        between(random, 200, 280),
        between(random, -60, 60),
      );
      fill(context, color, () => {
        for (const shift of wrapShifts(y, length, tile)) traceLeaf(context, shape, shift);
      });
    }
  }
  return { canvas: soften(sheet, 4), tile };
}

/** The surface of the pond repeats after this distance. */
const SURFACE_TILE = 1600;
const DRAGONFLY_SEED = 2203;
/** The surface and the water striders need the same places of the pads. They get them from the same seed. */
const PLAN_SEED = 2207;
const STRIDER_SEED = 2213;

function planOf(): SurfacePlan {
  return surfacePlan(cosmeticRandom(PLAN_SEED), SURFACE_TILE);
}

/** The water striders that row on the open water. They walk on the surface: they move with it. */
function stridersOf(): Workers {
  const trails = pondStriders(cosmeticRandom(STRIDER_SEED), planOf(), SURFACE_TILE);
  return { ...workersOn(SURFACE_TILE, trails, STRIDER_SEED + 1), layer: "plants" };
}

/**
 * The dragonflies over the pond. Each one patrols its own part of the pond at a side of the field, and flies out of the
 * field and back now and then: the middle stays calm. Their shadows fall on the surface and move with it.
 */
function dragonfliesOf(): Fliers {
  const random = cosmeticRandom(DRAGONFLY_SEED);
  return {
    speed: PLANTS_SPEED,
    tile: SURFACE_TILE,
    light: { kind: "sun" },
    // The dragonflies fly over the surface: they move faster than their shadows (53 to 56 field units per second),
    // and slower than the reeds (85). A larger lift puts the flier too far from its shadow at the top of the field.
    lift: 0.12,
    fliers: pondDragonflies(random, [
      { home: { x: 250, y: 250 }, reach: { x: 200, y: 170 }, stops: 9 },
      { home: { x: 1350, y: 800 }, reach: { x: 200, y: 170 }, stops: 9 },
      { home: { x: 260, y: 1350 }, reach: { x: 200, y: 150 }, stops: 8 },
    ]),
  };
}

/**
 * The pond: the deep water, the lily pads on the surface, water striders on it, dragonflies over it, the reeds at the edges and blurred pads
 * and leaves.
 * The deep water is farther from the surface than the lawn is from the plants: it moves slower.
 */
export const POND_ART: SceneArt = {
  ground: { paint: paintWater, speed: 24 },
  plants: { paint: paintSurface, speed: PLANTS_SPEED },
  workers: stridersOf,
  fliers: dragonfliesOf,
  near: paintReeds,
  blur: paintPondBlur,
  haze: new Color(0.016, 0.07, 0.075),
  lights: DAY_LIGHTS,
  dust: DAY_DUST,
};
