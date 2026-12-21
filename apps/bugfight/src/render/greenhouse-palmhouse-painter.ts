import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { butterflies, type Fliers } from "./fliers.ts";
import { FORM_TILE, thingsSheet } from "./forest-kit.ts";
import { bananaLeaf, palmFrond, type Frond, type TornLeaf } from "./greenhouse-form-shapes.ts";
import {
  antsOn,
  daylightOf,
  finishThings,
  floorWithThings,
  GREENHOUSE_FORM_SPEED,
  ORIGIN,
  paintAir,
  paintDarkBlade,
  paintGlassRoof,
  paintStones,
  shade,
  type Context,
  type Daylight,
  type Random,
} from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  glow,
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
import { PLANTS_SPEED, type SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "palmhouse" of the greenhouse: the tropical palm house, warm and green. The floor is made of
 * large wet tiles of pale stone. Small pools with round stones at their edges lie at the sides. Over all, the very large
 * leaves of the palms and the banana plants reach in from the two sides: they are high and near to the camera, and move
 * faster than the floor. The ants walk only in the band in the middle that no leaf reaches (`PALM_OPEN_BAND`).
 */

/** The tiles: a pale limestone, wet and a little green. */
const TILES: Tone[] = [
  { hue: 70, saturation: 8, lightness: 32 },
  { hue: 60, saturation: 9, lightness: 30 },
  { hue: 90, saturation: 7, lightness: 31 },
  { hue: 50, saturation: 8, lightness: 33 },
];
const TILE = 220;

/** The band in the middle that no large leaf reaches: the ants walk in it. */
export const PALM_OPEN_BAND = { left: 620, right: WIDTH - 620 };

/** The pools: their middles and their two radii. The second one is smaller. */
const POOLS = [
  { center: { x: 1210, y: 900 }, wide: 300, high: 230 },
  { center: { x: 400, y: 2350 }, wide: 250, high: 190 },
];

const LIGHT: Daylight = {
  seed: 6501,
  count: 14,
  sun: { hue: 70, saturation: 34, lightness: 66 },
  strength: 0.1,
  bars: 0.18,
};

/** The leaves: a deep, warm green, darker and bluer than the leaves that the leafcutter ants drop. */
const BANANA: Tone = { hue: 118, saturation: 28, lightness: 25 };
const PALM: Tone = { hue: 134, saturation: 26, lightness: 21 };

/** The far layer: the tiles, the joints with moss, the wet patches, and the pools with their stones. */
function paintFloor(random: Random): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  const { context, tile } = sheet;
  context.fillStyle = hsl(80, 12, 18);
  context.fillRect(0, 0, WIDTH, tile);
  // The tiles lie at 45 degrees, as in an old palm house: diamonds in rows. The pattern repeats after `step`.
  const step = tile / Math.round(tile / TILE);
  const diamonds: Point[] = [];
  for (let row = 0; row < tile / step; row++) {
    for (let column = -1; column <= WIDTH / step + 1; column++) {
      diamonds.push(
        { x: column * step, y: row * step },
        { x: column * step + step / 2, y: row * step + step / 2 },
      );
    }
  }
  const half = step / 2 - 4;
  for (const center of diamonds) {
    const tone = pick(random, TILES, { hue: 70, saturation: 8, lightness: 32 });
    const lift = between(random, -3, 3);
    for (const shift of wrapShifts(center.y, step, tile)) {
      const at = { x: center.x, y: center.y + shift };
      const corners = [
        { x: at.x, y: at.y - half },
        { x: at.x + half, y: at.y },
        { x: at.x, y: at.y + half },
        { x: at.x - half, y: at.y },
      ];
      fill(
        context,
        glow(context, { x: at.x - half * 0.4, y: at.y - half * 0.4 }, 0, half * 2.2, [
          toneColor(tone, lift + 3),
          toneColor(tone, lift - 3),
        ]),
        () => {
          traceLine(context, corners, 0, true);
        },
      );
      stroke(context, toneColor(tone, lift + 8, 0.3), 3, () => {
        traceLine(context, [corners[3] ?? at, corners[0] ?? at, corners[1] ?? at], 0);
      });
    }
  }
  // Moss in some joints.
  stroke(context, hsl(104, 30, 18, 0.7), 6, () => {
    for (let index = 0; index < 110; index++) {
      const center = pick(random, diamonds, ORIGIN);
      const corner = Math.floor(random() * 4);
      const angle = (corner * Math.PI) / 2;
      const from = away(center, angle - Math.PI / 2, step / 2);
      const to = away(from, angle + Math.PI / 4, between(random, 40, step * 0.6));
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
  // The wet floor: soft dark patches, and the green light of the leaves in the water on it.
  for (let index = 0; index < 12; index++) {
    const center = { x: random() * WIDTH, y: random() * tile };
    const radius = between(random, 90, 200);
    const shape = blob(random, center, radius, 0.3, 9, between(random, 0.5, 0.8), random() * 3);
    fill(context, hsl(150, 24, 8, 0.15), () => {
      for (const shift of wrapShifts(center.y, radius * 1.4, tile))
        traceBlob(context, shape, shift);
    });
  }
  for (const pool of POOLS) paintPool(sheet, random, pool);
  const light = daylightOf(LIGHT);
  context.drawImage(light, 0, 0, WIDTH, tile);
  return floorWithThings(sheet, hsl(80, 14, 12), light, (things) => {
    paintFloorThings(things, random);
  });
}

/** A pool in the floor: dark green water, deeper in its middle, with soft lights of the sky and small round pads. */
function paintPool(sheet: Sheet, random: Random, pool: (typeof POOLS)[number]): void {
  drawTurned(sheet, random, pool.center, 0, pool.wide * 1.2, (context, own) => {
    const shape = blob(own, ORIGIN, pool.wide, 0.12, 12, pool.high / pool.wide, 0.3);
    fill(
      context,
      glow(context, { x: pool.wide * 0.1, y: pool.high * 0.1 }, 0, pool.wide, [
        hsl(168, 34, 11),
        hsl(160, 30, 16),
        hsl(150, 26, 20),
      ]),
      () => {
        traceBlob(context, shape, 0);
      },
    );
    context.save();
    context.beginPath();
    traceBlob(context, shape, 0);
    context.clip();
    // The pale light of the glass roof in the water: soft, wide bands.
    fill(context, hsl(150, 14, 60, 0.08), () => {
      for (let band = 0; band < 3; band++) {
        traceOval(
          context,
          { x: between(own, -0.4, 0.2) * pool.wide, y: between(own, -0.5, 0.3) * pool.high },
          pool.wide * 0.5,
          pool.high * 0.12,
          -0.4,
          0,
        );
      }
    });
    // The shade of the rim in the water at the top left.
    stroke(context, shade(0.5), 30, () => {
      traceBlob(
        context,
        shape.map(({ x, y }) => ({ x: x + 10, y: y + 12 })),
        0,
      );
    });
    context.restore();
    // Small round water plants that float near the edge.
    for (let pad = 0; pad < 9; pad++) {
      const at = away(ORIGIN, own() * FULL, pool.wide * between(own, 0.45, 0.75));
      const at2 = { x: at.x, y: at.y * (pool.high / pool.wide) };
      const size = between(own, 18, 30);
      fill(context, shade(0.3), () => {
        traceOval(context, { x: at2.x + 4, y: at2.y + 5 }, size, size * 0.9, 0, 0);
      });
      fill(
        context,
        glow(context, { x: at2.x - size * 0.4, y: at2.y - size * 0.4 }, 0, size * 1.6, [
          hsl(118, 26, 30),
          hsl(124, 26, 20),
        ]),
        () => {
          context.moveTo(at2.x, at2.y);
          context.arc(at2.x, at2.y, size, own() * FULL, own() * FULL + FULL - 0.5);
          context.closePath();
        },
      );
    }
  });
}

/** The stones around the pools, and fallen leaflets of the palms on the tiles. */
function paintFloorThings(sheet: Sheet, random: Random): void {
  for (const pool of POOLS) {
    const count = Math.round(pool.wide / 14);
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * FULL;
      const at = {
        x: pool.center.x + Math.cos(angle) * pool.wide * between(random, 0.98, 1.06),
        y: pool.center.y + Math.sin(angle) * pool.high * between(random, 0.98, 1.06),
      };
      drawTurned(sheet, random, at, 0, 70, (context, own) => {
        paintStones(
          context,
          own,
          between(own, 22, 36),
          { hue: 40, saturation: 6, lightness: 34 },
          own() < 0.4 ? 2 : 1,
        );
      });
    }
  }
  for (let index = 0; index < 16; index++) {
    const at = { x: random() * WIDTH, y: random() * FORM_TILE };
    drawTurned(sheet, random, at, random() * FULL, 120, (context, own) => {
      paintFallenLeaflet(context, own);
    });
  }
}

/** A leaflet of a palm that fell on the tiles: long, narrow, dry at its tip. */
function paintFallenLeaflet(context: Context, random: Random): void {
  const long = between(random, 90, 140);
  const tone: Tone =
    random() < 0.5
      ? { hue: 60, saturation: 22, lightness: 30 }
      : { hue: 112, saturation: 22, lightness: 24 };
  fill(context, toneColor(tone, 0), () => {
    context.moveTo(-long / 2, 0);
    context.quadraticCurveTo(0, -9, long / 2, 0);
    context.quadraticCurveTo(0, 7, -long / 2, 0);
  });
  stroke(context, toneColor(tone, 8, 0.6), 1.4, () => {
    context.moveTo(-long / 2, 0);
    context.lineTo(long / 2, 0);
  });
}

/** Paints a leaf of a banana plant: the blade in a light and a dark half along the rib, the tears, the pale rib. */
function paintBanana(context: Context, leaf: TornLeaf, tone: Tone, sun: number): void {
  fill(context, toneColor(tone, 2 * sun), () => {
    traceLine(context, leaf.outline, 0, true);
  });
  // The half of the blade away from the sun is darker.
  const half = leaf.outline.slice(Math.floor(leaf.outline.length / 2));
  fill(context, toneColor(tone, -4 + 2 * sun, 0.6), () => {
    traceLine(context, [...leaf.rib, ...half], 0, true);
  });
  // The side veins: fine parallel lines from the rib to the edge.
  stroke(context, toneColor(tone, 5, 0.25), 1.2, () => {
    leaf.rib.forEach((point, index) => {
      const next = leaf.rib[index + 1];
      if (next === undefined) return;
      const angle = Math.atan2(next.y - point.y, next.x - point.x);
      for (let vein = 0; vein < 4; vein++) {
        const foot = {
          x: point.x + ((next.x - point.x) * vein) / 4,
          y: point.y + ((next.y - point.y) * vein) / 4,
        };
        for (const sign of [-1, 1]) {
          const tip = away(foot, angle + sign * 1.2, 90);
          context.moveTo(foot.x, foot.y);
          context.lineTo(tip.x, tip.y);
        }
      }
    });
  });
  // The tears: dark cuts.
  stroke(context, toneColor(tone, -14, 0.8), 3.5, () => {
    for (const tear of leaf.tears) traceLine(context, tear, 0);
  });
  stroke(context, hsl(70, 22, 46, 0.7), 7, () => {
    traceLine(context, leaf.rib, 0);
  });
  stroke(context, hsl(70, 22, 56, 0.5), 2.4, () => {
    traceLine(
      context,
      leaf.rib.map(({ x, y }) => ({ x: x - 1.5, y: y - 1.5 })),
      0,
    );
  });
}

/** Paints a frond of a palm: the stalk, and the narrow leaflets, the darker ones first. */
function paintFrond(context: Context, frond: Frond, tone: Tone): void {
  const leaflets = frond.leaflets.map((leaflet) => {
    const angle = Math.atan2(leaflet.tip.y - leaflet.base.y, leaflet.tip.x - leaflet.base.x);
    return { ...leaflet, angle, sun: Math.cos(angle + 2.36) };
  });
  leaflets.sort((one, other) => one.sun - other.sun);
  for (const [lift, part] of [
    [-3, 0],
    [3, 0.5],
  ] as const) {
    fill(context, toneColor(tone, lift), () => {
      for (const { base, tip, width, sun } of leaflets) {
        if ((sun > 0 ? 0.5 : 0) !== part) continue;
        const middle = { x: (base.x + tip.x) / 2, y: (base.y + tip.y) / 2 };
        const angle = Math.atan2(tip.y - base.y, tip.x - base.x);
        const side = away(middle, angle + Math.PI / 2, width);
        const other = away(middle, angle - Math.PI / 2, width * 0.4);
        context.moveTo(base.x, base.y);
        context.quadraticCurveTo(side.x, side.y, tip.x, tip.y);
        context.quadraticCurveTo(other.x, other.y, base.x, base.y);
      }
    });
  }
  stroke(context, toneColor(tone, 12, 0.45), 1, () => {
    for (const { base, tip } of leaflets) {
      context.moveTo(base.x, base.y);
      context.lineTo(tip.x, tip.y);
    }
  });
  stroke(context, hsl(60, 18, 30), 6, () => {
    traceLine(context, frond.stalk, 0);
  });
}

/** The middle layer: the leaves of the banana plants and the fronds of the palms, high over the floor at the two sides. */
function paintLeaves(random: Random): Painting {
  const sheet = thingsSheet();
  const { tile } = sheet;
  const plants = 7;
  for (let index = 0; index < plants * 2; index++) {
    const right = index % 2 === 1;
    const y =
      ((Math.floor(index / 2) + (right ? 0.5 : 0) + between(random, -0.15, 0.15)) * tile) / plants;
    const crown = { x: right ? WIDTH + 70 : -70, y };
    const inward = right ? Math.PI : 0;
    const banana = index % 4 < 2;
    drawTurned(sheet, random, crown, inward, 800, (context, own) => {
      const leaves = banana ? 4 : 7;
      for (let leaf = 0; leaf < leaves; leaf++) {
        const angle =
          ((leaf + 0.5) / leaves - 0.5) * (banana ? 2.2 : 2.8) + between(own, -0.12, 0.12);
        // The direction of the sun in the units of the plant: it is turned by `inward`.
        const sun = Math.cos(angle + inward + 2.36);
        if (banana) {
          const shape = bananaLeaf(
            own,
            ORIGIN,
            angle,
            between(own, 520, 660),
            between(own, 200, 250),
            Math.floor(between(own, 3, 7)),
          );
          paintBanana(context, shape, BANANA, sun);
        } else {
          const shape = palmFrond(
            own,
            ORIGIN,
            angle,
            between(own, 460, 600),
            16,
            between(own, -60, 60),
          );
          paintFrond(context, shape, PALM);
        }
      }
    });
  }
  finishThings(sheet, daylightOf({ ...LIGHT, bars: 0 }), {
    by: { x: 24, y: 32 },
    alpha: 0.55,
    soft: 3,
  });
  return { canvas: sheet.canvas, tile };
}

/** The near layer: the wet roof, with dark leaflets of the palms under it. */
function paintNear(random: Random): Painting {
  return paintGlassRoof(random, {
    mist: { hue: 150, saturation: 18, lightness: 80 },
    strength: 0.12,
    drops: 30,
    wash: 0,
    bars: { hue: 150, saturation: 12, lightness: 9 },
    under: (sheet, own) => {
      for (let index = 0; index < 30; index++) {
        const right = index % 2 === 1;
        const base = { x: right ? WIDTH + 40 : -40, y: own() * sheet.tile };
        paintDarkBlade(
          sheet,
          base,
          (right ? Math.PI : 0) + between(own, -0.8, 0.8),
          between(own, 160, 240),
          between(own, 14, 22),
          {
            hue: 136,
            saturation: 26,
            lightness: 9,
          },
        );
      }
    },
  });
}

/** The air: warm, wet steam, and very large dark leaves far out of focus. */
function paintSteam(random: Random): Painting {
  return paintAir(random, {
    shafts: { count: 3, hue: 90, saturation: 30, lightness: 70, strength: 0.025 },
    clouds: {
      count: 12,
      color: { hue: 140, saturation: 18, lightness: 84 },
      strength: 0.07,
      edge: 300,
    },
    more: (sheet, own) => {
      for (let index = 0; index < 3; index++) {
        const right = index % 2 === 1;
        const base = {
          x: right ? WIDTH + 200 : -200,
          y: ((index + between(own, 0.2, 0.8)) * sheet.tile) / 3,
        };
        const leaf = bananaLeaf(
          own,
          base,
          (right ? Math.PI : 0) + between(own, -0.4, 0.4),
          between(own, 700, 900),
          340,
          3,
        );
        for (const shift of wrapShifts(base.y, 900, sheet.tile)) {
          fill(sheet.context, hsl(130, 30, 6, 0.75), () => {
            traceLine(sheet.context, leaf.outline, shift, true);
          });
        }
      }
    },
  });
}

/** Two pairs of brown butterflies over the pools. */
function fliersOf(): Fliers {
  return {
    speed: GREENHOUSE_FORM_SPEED,
    tile: FORM_TILE,
    light: { kind: "sun" },
    lift: 0.12,
    fliers: butterflies(cosmeticRandom(6531), "speckled-wood", [
      { center: { x: 1250, y: 900 }, reach: 230, pair: true },
      { center: { x: 350, y: 2350 }, reach: 220, pair: false },
    ]),
  };
}

/** The warm light of the palm house, green from the leaves. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fbf6e2", strength: 1.8, from: [-0.6, 0.8, 1] }],
  around: { color: "#e4f0da", strength: 1.15 },
};

/** The ants on the tiles in the middle, along a joint. */
const ANT_LINES = [
  {
    points: [
      { x: 800, y: 3100 },
      { x: 800, y: 2000 },
    ],
  },
  {
    points: [
      { x: 700, y: 1500 },
      { x: 700, y: 400 },
    ],
  },
];

/** The form "palmhouse": the warm, green palm house. */
export const PALMHOUSE_ART: SceneArt = {
  ground: { paint: paintFloor, speed: GREENHOUSE_FORM_SPEED },
  plants: { paint: paintLeaves, speed: PLANTS_SPEED },
  workers: () => antsOn(ANT_LINES, 6521),
  fliers: fliersOf,
  near: paintNear,
  blur: paintSteam,
  haze: new Color(0.014, 0.03, 0.02),
  lights: LIGHTS,
  dust: 0.12,
};
