import { Color } from "three";
import {
  crystalOf,
  facetField,
  smoothBetween,
  wallDepth,
  wallInset,
  type Walls,
} from "./cave-form-shapes.ts";
import {
  CAVE_FORM_SPEED,
  darkShapes,
  groundNoise,
  groundThings,
  layPools,
  ORIGIN,
  paintNearRock,
  reliefSheet,
  shade,
  TO_LIGHT,
  type Pool,
  type Random,
} from "./cave-form-kit.ts";
import { FORM_TILE, thingsSheet, type Context } from "./forest-kit.ts";
import { paintAir } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  softGround,
  stroke,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  pick,
  tileDistance,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintGravel } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "crystals" of the cave: a hall like the inside of a giant stone full of crystals. The ground is
 * broken into flat dark faces. Clusters of crystals grow out of it at the sides, dull violet, smoky, pale rose and gray:
 * each crystal leans out of its cluster, its faces to the light are pale and the others are deep. A soft colored light
 * lies around each cluster, and small glints come and go. The middle stays calm: here the blind watchman fights.
 */

const TILE = FORM_TILE;
const WALLS: Walls = {
  inset: 110,
  left: [
    { turns: 2, reach: 34, phase: 2 },
    { turns: 7, reach: 20, phase: 0.9 },
  ],
  right: [
    { turns: 2, reach: 34, phase: 5.2 },
    { turns: 6, reach: 22, phase: 3.3 },
  ],
};

const SLATE: Tone[] = [
  { hue: 246, saturation: 20, lightness: 7 },
  { hue: 248, saturation: 14, lightness: 17 },
  { hue: 244, saturation: 12, lightness: 27 },
  { hue: 250, saturation: 12, lightness: 40 },
];
const DRUSE: Tone[] = [
  { hue: 262, saturation: 24, lightness: 8 },
  { hue: 262, saturation: 20, lightness: 22 },
  { hue: 258, saturation: 18, lightness: 42 },
];

/** The kinds of the crystals. The rose quartz is a dusty brown rose: never the pink of the enemy shots. */
type Mineral = { tone: Tone; glow: Tone };
const VIOLET: Mineral = {
  tone: { hue: 258, saturation: 16, lightness: 34 },
  glow: { hue: 258, saturation: 22, lightness: 54 },
};
const SMOKY: Mineral = {
  tone: { hue: 26, saturation: 12, lightness: 25 },
  glow: { hue: 30, saturation: 14, lightness: 44 },
};
const ROSE: Mineral = {
  tone: { hue: 12, saturation: 15, lightness: 42 },
  glow: { hue: 14, saturation: 20, lightness: 52 },
};
const CLEAR: Mineral = {
  tone: { hue: 200, saturation: 9, lightness: 43 },
  glow: { hue: 190, saturation: 14, lightness: 60 },
};

type Cluster = { at: Point; size: number; mineral: Mineral };

/** The clusters: large ones at the walls, small ones farther in. The same places for the ground and for the things. */
function clustersOf(random: Random): Cluster[] {
  const clusters: Cluster[] = [];
  const minerals = [VIOLET, CLEAR, VIOLET, SMOKY, VIOLET, ROSE];
  for (let index = 0; index < 22; index++) {
    const right = index % 2 === 1;
    const y = ((index + between(random, 0.2, 0.8)) / 22) * TILE;
    const far = wallInset(WALLS, y, TILE, right) + between(random, -20, 110);
    clusters.push({
      at: { x: right ? WIDTH - far : far, y },
      size: between(random, 96, 176),
      mineral: minerals[index % minerals.length] ?? VIOLET,
    });
  }
  for (let tries = 0; tries < 200 && clusters.length < 40; tries++) {
    const at = { x: between(random, 330, WIDTH - 330), y: random() * TILE };
    const size = between(random, 28, 62) * (Math.abs(at.x - WIDTH / 2) < 260 ? 0.7 : 1);
    if (clusters.some((one) => tileDistance(one.at, at, TILE) < one.size + size + 40)) continue;
    clusters.push({ at, size, mineral: pick(random, minerals, VIOLET) });
  }
  return clusters;
}

const CLUSTERS_SEED = 8301;

/** The far layer: the broken faces of the ground, the druse of small crystals at the walls, and the colored light. */
function paintFloor(random: Random): Painting {
  const depth = wallDepth(WALLS, TILE);
  const { wide, rough, fine } = groundNoise(random);
  const large = facetField(random, TILE, 150, 0.2);
  const small = facetField(random, TILE, 34, 0.9);
  const sheet = reliefSheet({
    height: (x, y) => {
      const rock = smoothBetween(-90, 40, depth(x, y) + 90 * (rough(x, y) - 0.5));
      return (
        (rock < 1 ? (1 - rock) * large(x, y) : 0) +
        (rock > 0 ? rock * small(x, y) : 0) +
        60 * wide(x, y) +
        26 * rough(x, y) +
        5 * fine(x, y)
      );
    },
    material: (x, y) => smoothBetween(-120, 30, depth(x, y) + 90 * (rough(x, y) - 0.5)),
    ramps: [SLATE, DRUSE],
    flat: 0.4,
    steep: 1.5,
    light: (x, y) => 0.34 * (wide(x, y) - 0.5) - 0.2 * smoothBetween(-10, 120, depth(x, y)),
  });
  paintGravel(sheet, random, {
    count: 900,
    sizes: [2, 6],
    tones: [
      { hue: 250, saturation: 12, lightness: 26 },
      { hue: 262, saturation: 18, lightness: 33 },
      { hue: 210, saturation: 8, lightness: 30 },
    ],
    where: (own) => ({ x: own() * WIDTH, y: own() * TILE }),
    shade: shade(0.36),
  });
  const pools = clustersOf(clusterRandom()).map(({ at, size, mineral }): Pool => ({
    // The light goes through the crystals: it falls to the side away from it.
    at: { x: at.x + size * 0.3, y: Math.min(at.y + size * 0.4, TILE - 1) },
    radius: size * 2.1,
    tone: mineral.glow,
    strength: 0.24,
  }));
  layPools(sheet, pools, "screen");
  return { canvas: softGround(sheet, 0.5, hsl(248, 14, 16)), tile: TILE };
}

/** The random numbers of the clusters: the ground and the things ask for the same ones. */
function clusterRandom(): Random {
  let seed = CLUSTERS_SEED;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** Paints one crystal of a cluster: deep at its foot, pale at its tip, each face in its own light. */
function paintCrystal(
  context: Context,
  random: Random,
  base: Point,
  angle: number,
  length: number,
  width: number,
  tone: Tone,
): void {
  const { faces, tips, tip, outline } = crystalOf(base, angle, length, width, random());
  const across =
    (Math.cos(angle + Math.PI / 2) * TO_LIGHT.x + Math.sin(angle + Math.PI / 2) * TO_LIGHT.y) * -1;
  const ahead = Math.cos(angle) * TO_LIGHT.x + Math.sin(angle) * TO_LIGHT.y;
  fill(context, shade(0.26), () => {
    traceLine(
      context,
      outline.map(({ x, y }) => ({ x: x + width * 0.22, y: y + width * 0.3 })),
      0,
      true,
    );
  });
  // The three long faces: one looks to the one side, one up, one to the other side.
  faces.forEach((face, index) => {
    const lift = [across * 14, 3 + 3 * ahead, -across * 14][index] ?? 0;
    const slope = context.createLinearGradient(base.x, base.y, tip.x, tip.y);
    slope.addColorStop(0, toneColor(tone, lift * 0.5 - 19));
    slope.addColorStop(0.45, toneColor(tone, lift - 5));
    slope.addColorStop(1, toneColor(tone, lift + 8));
    fill(context, slope, () => {
      traceLine(context, face, 0, true);
    });
  });
  tips.forEach((face, index) => {
    const lift = [across * 12, 8 + 7 * ahead, -across * 12][index] ?? 0;
    fill(context, toneColor(tone, 9 + lift), () => {
      traceLine(context, face, 0, true);
    });
  });
  // Clouds and cracks in the stone.
  const [first, second] = [faces[1]?.[0] ?? base, faces[1]?.[2] ?? tip];
  stroke(context, toneColor(tone, 24, 0.22), Math.max(width * 0.05, 0.8), () => {
    for (let crack = 0; crack < 3; crack++) {
      const part = between(random, 0.25, 0.85);
      const at = {
        x: first.x + (second.x - first.x) * part,
        y: first.y + (second.y - first.y) * part,
      };
      const end = away(at, angle + between(random, 0.7, 1.9), width * between(random, 0.15, 0.36));
      context.moveTo(at.x, at.y);
      context.lineTo(end.x, end.y);
    }
  });
  // The ridges catch the light: thin and soft, not an outline.
  stroke(context, toneColor(tone, 32, 0.36), Math.max(width * 0.045, 0.9), () => {
    const face = across > 0 ? tips[0] : tips[2];
    if (face !== undefined) traceLine(context, face.slice(0, 2), 0);
    const ridge = across > 0 ? faces[0] : faces[1];
    if (ridge !== undefined) traceLine(context, ridge.slice(2), 0);
  });
}

/** Paints a cluster of crystals around (0, 0): long ones lean out at its edge, short ones stand up in its middle. */
function paintCluster(
  context: Context,
  random: Random,
  size: number,
  { tone, glow: shine }: Mineral,
): void {
  fill(
    context,
    glow(context, { x: size * 0.1, y: size * 0.14 }, 0, size * 0.86, [
      shade(0.72),
      shade(0.4),
      shade(0),
    ]),
    () => {
      traceOval(context, { x: size * 0.1, y: size * 0.14 }, size * 0.86, size * 0.8, 0, 0);
    },
  );
  const rings: {
    count: number;
    reach: [number, number];
    wide: number;
    out: number;
    lift: number;
  }[] = [
    { count: size > 80 ? 11 : 7, reach: [0.6, 1], wide: 0.21, out: 0.12, lift: -5 },
    { count: size > 80 ? 8 : 5, reach: [0.42, 0.7], wide: 0.24, out: 0.08, lift: 0 },
    { count: 4, reach: [0.26, 0.42], wide: 0.27, out: 0.03, lift: 5 },
  ];
  for (const { count, reach, wide, out, lift } of rings) {
    const start = random() * FULL;
    for (let index = 0; index < count; index++) {
      const angle = start + ((index + between(random, -0.35, 0.35)) / count) * FULL;
      const base = away(ORIGIN, angle, size * out);
      paintCrystal(
        context,
        random,
        base,
        angle,
        size * between(random, ...reach),
        size * wide * between(random, 0.7, 1.2),
        { ...tone, lightness: tone.lightness + lift + between(random, -3, 3) },
      );
    }
  }
  // A faint glow in the heart of the cluster: light that goes through the stones.
  const heart = { x: -size * 0.1, y: -size * 0.12 };
  fill(
    context,
    glow(context, heart, 0, size * 0.55, [toneColor(shine, 12, 0.16), toneColor(shine, 12, 0)]),
    () => {
      traceOval(context, heart, size * 0.55, size * 0.55, 0, 0);
    },
  );
}

/** The middle layer: the clusters, and single crystals that broke off and lie on the ground. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const clusters = clustersOf(clusterRandom());
  for (let index = 0; index < 46; index++) {
    const at = { x: between(random, 200, WIDTH - 200), y: random() * TILE };
    const long = between(random, 16, 44);
    const { tone } = pick(random, clusters, { at, size: 0, mineral: VIOLET }).mineral;
    drawTurned(sheet, random, at, 0, long * 1.3, (context, own) => {
      paintCrystal(context, own, ORIGIN, own() * FULL, long, long * 0.34, {
        ...tone,
        lightness: tone.lightness - 4,
      });
    });
  }
  for (const { at, size, mineral } of clusters.toSorted((one, two) => one.size - two.size)) {
    drawTurned(sheet, random, at, 0, size * 1.3, (context, own) => {
      paintCluster(context, own, size, mineral);
    });
  }
  return groundThings(sheet, 11, 0.55);
}

/** The near layer: dark rock with points of large crystals that reach in from the two edges. */
function paintNear(random: Random): Painting {
  return paintNearRock(random, {
    tile: 3500,
    tone: { hue: 250, saturation: 16, lightness: 12 },
    inset: 34,
    bend: 26,
    lumps: [20, 44],
    light: 0.3,
    soft: 1.5,
    more: (sheet, own, edge) => {
      for (let index = 0; index < 16; index++) {
        const right = index % 2 === 1;
        const at = edge(((index + own()) / 16) * sheet.tile, right);
        const heart = { x: at.x + (right ? 40 : -40), y: at.y };
        drawTurned(sheet, own, heart, 0, 190, (context, inner) => {
          for (let point = 0; point < 4; point++) {
            const angle = (right ? Math.PI : 0) + between(inner, -0.9, 0.9);
            paintCrystal(
              context,
              inner,
              ORIGIN,
              angle,
              between(inner, 80, 160),
              between(inner, 26, 44),
              {
                ...VIOLET.tone,
                lightness: 21,
              },
            );
          }
        });
      }
    },
  });
}

/** Cool light with a touch of violet: the crystals give it back from all sides. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#f2effc", strength: 1.95, from: [-0.6, 0.8, 1] }],
  around: { color: "#dcd9ee", strength: 0.94 },
};

/** The form "crystals": the hall of the crystals. */
export const CRYSTALS_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CAVE_FORM_SPEED },
  plants: { paint: paintThings, speed: CAVE_FORM_SPEED },
  // Nothing lives here: only the light moves.
  workers: null,
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: { count: 4, hue: 252, saturation: 22, lightness: 76, strength: 0.045 },
      clouds: {
        count: 6,
        color: { hue: 256, saturation: 16, lightness: 66 },
        strength: 0.05,
        edge: 300,
      },
      more: darkShapes(6, { hue: 250, saturation: 26, lightness: 5 }, 0.5),
    }),
  haze: new Color(0.017, 0.015, 0.03),
  lights: LIGHTS,
  dust: 0.1,
  sparks: { count: 34, color: "#a59cd0", strength: 0.55, flight: "wander" },
};
