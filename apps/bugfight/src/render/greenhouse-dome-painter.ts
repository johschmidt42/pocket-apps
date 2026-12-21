import { Color } from "three";
import { FORM_TILE, floorSheet, paintStrokes, thingsSheet } from "./forest-kit.ts";
import { palmFrond, rosetteLeaves, strapLeaf } from "./greenhouse-form-shapes.ts";
import {
  daylightOf,
  finishThings,
  GREENHOUSE_FORM_SPEED,
  ORIGIN,
  paintAir,
  paintGlassRoof,
  paintStones,
  shade,
  softShade,
  type Context,
  type Daylight,
  type Random,
} from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  context2d,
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
import { paintGravel } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "dome" of the greenhouse: the arena of the praying mantis, the end boss of chapter 6. Under the
 * glass dome in the middle of the greenhouse, a round bed lies in a floor of gravel, edged with old stones. In the bed
 * grows a giant bromeliad: its crown fills the field when the flight stops. Its broad leaves are olive outside and a dull
 * wine red inside, with pale bands across them, and in its middle is the dark water of its cup. Thus the large green
 * boss stands out on a calm, dark middle. The ribs of the dome throw their soft shades from the middle to the outside.
 */

/** The y of the middle of the crown in the tile: there the flight stops. */
const ARENA = FORM_TILE / 2;
/** The middle of the crown of the giant bromeliad, and of the round bed. */
const MIDDLE: Point = { x: WIDTH / 2, y: ARENA };
/** The radius of the round bed, to its stone edge. */
const BED = 900;

/** The look of a bromeliad: the tone of its outer leaves, of its inner leaves, and how strong its pale bands are. */
type Bromeliad = { outer: Tone; inner: Tone; bands: number };

/** The giant bromeliad: olive outside, a dark dull wine red inside (not pink: dark and with little color). */
const GIANT: Bromeliad = {
  outer: { hue: 78, saturation: 22, lightness: 27 },
  inner: { hue: 352, saturation: 24, lightness: 20 },
  bands: 0.2,
};
/** The small bromeliads at the edges of the gravel floor. */
const SMALL: Bromeliad[] = [
  {
    outer: { hue: 96, saturation: 16, lightness: 30 },
    inner: { hue: 10, saturation: 22, lightness: 24 },
    bands: 0.16,
  },
  {
    outer: { hue: 70, saturation: 20, lightness: 28 },
    inner: { hue: 40, saturation: 20, lightness: 26 },
    bands: 0,
  },
  {
    outer: { hue: 120, saturation: 12, lightness: 32 },
    inner: { hue: 100, saturation: 14, lightness: 24 },
    bands: 0.22,
  },
];

/** The gravel of the floor of the dome: gray and warm. */
const GRAVEL: Tone[] = [
  { hue: 34, saturation: 8, lightness: 30 },
  { hue: 28, saturation: 6, lightness: 26 },
  { hue: 200, saturation: 4, lightness: 30 },
];
/** The dark soil of the bed. */
const SOIL: Tone = { hue: 26, saturation: 22, lightness: 14 };
const STONE: Tone = { hue: 40, saturation: 6, lightness: 27 };
const FERN: Tone = { hue: 104, saturation: 18, lightness: 22 };

const LIGHT: Daylight = {
  seed: 6701,
  count: 10,
  sun: { hue: 60, saturation: 26, lightness: 76 },
  strength: 0.1,
  bars: 0,
};

/** The number of ribs of the dome. Their shades go out from the middle of the dome, the same above and below it. */
const RIBS = 16;

/** True if a point of the tile is in the round bed. */
function inBed(at: Point): boolean {
  return Math.hypot(at.x - MIDDLE.x, at.y - MIDDLE.y) < BED;
}

/**
 * The light under the dome: soft areas of sun, and the soft shades of the ribs of the dome. The shades start far from the
 * middle: the arena stays calm.
 */
function domeLight(): HTMLCanvasElement {
  const light = daylightOf(LIGHT);
  const context = context2d(light);
  const scale = light.width / WIDTH;
  context.save();
  context.scale(scale, light.height / FORM_TILE);
  for (let rib = 0; rib < RIBS; rib++) {
    const angle = (rib / RIBS) * FULL + FULL / (RIBS * 2);
    const from = away(MIDDLE, angle, 560);
    const to = away(MIDDLE, angle, 2400);
    const line = context.createLinearGradient(from.x, from.y, to.x, to.y);
    line.addColorStop(0, shade(0));
    line.addColorStop(0.25, shade(0.1));
    line.addColorStop(1, shade(0.14));
    stroke(context, line, 44, () => {
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    });
  }
  context.restore();
  return light;
}

/** The far layer: the gravel of the floor, and the dark soil of the round bed. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(random, GRAVEL[0] ?? STONE, [
    { tones: GRAVEL, count: 30, sizes: [140, 300], alpha: 0.5 },
    {
      tones: [{ hue: 110, saturation: 18, lightness: 22 }],
      count: 14,
      sizes: [100, 220],
      alpha: 0.35,
      where: (own) => ({
        x: own() < 0.5 ? between(own, 0, 300) : WIDTH - between(own, 0, 300),
        y: own() * FORM_TILE,
      }),
    },
  ]);
  const { context } = sheet;
  paintGravel(sheet, random, {
    count: 3600,
    sizes: [4, 8],
    tones: GRAVEL,
    where: (own) => ({ x: own() * WIDTH, y: own() * FORM_TILE }),
    shade: shade(0.3),
  });
  // The bed: dark soil with moss, over the gravel.
  fill(
    context,
    glow(context, MIDDLE, 0, BED, [toneColor(SOIL, -3), toneColor(SOIL, 0), toneColor(SOIL, 3)]),
    () => {
      traceOval(context, MIDDLE, BED, BED, 0, 0);
    },
  );
  paintStrokes(
    sheet,
    [SOIL, { hue: 30, saturation: 20, lightness: 20 }, { hue: 96, saturation: 22, lightness: 22 }],
    0.7,
    2600,
    () => {
      const at = { x: random() * WIDTH, y: random() * FORM_TILE };
      if (!inBed(at)) return null;
      return {
        center: at,
        length: between(random, 8, 16),
        width: between(random, 4, 8),
        angle: random() * FULL,
        light: random(),
      };
    },
  );
  context.drawImage(domeLight(), 0, 0, WIDTH, FORM_TILE);
  return { canvas: softGround(sheet, 0.6, hsl(30, 10, 20)), tile: FORM_TILE };
}

/**
 * Paints a bromeliad around (0, 0): rings of broad leaves from above, the outer ones first, from `look.outer` outside to
 * `look.inner` inside. Each leaf has pale bands across it and a darker groove. In the middle is the dark water of its cup.
 */
function paintBromeliad(context: Context, random: Random, radius: number, look: Bromeliad): void {
  softShade(context, radius * 0.95, radius * 0.95, radius * 0.08, 0.55);
  const rings = radius > 400 ? 5 : 2;
  const leaves = rosetteLeaves(random, radius > 400 ? 13 : 8, rings, radius, radius * 0.27);
  leaves.forEach(({ angle, length, width }, index) => {
    const ring = Math.floor(index / (leaves.length / rings));
    const part = ring / Math.max(rings - 1, 1);
    const tone: Tone = {
      hue: look.outer.hue + (((look.inner.hue - look.outer.hue + 540) % 360) - 180) * part,
      saturation: look.outer.saturation + (look.inner.saturation - look.outer.saturation) * part,
      lightness: look.outer.lightness + (look.inner.lightness - look.outer.lightness) * part,
    };
    const turn = angle + between(random, -0.06, 0.06);
    const base = away(ORIGIN, turn, radius * 0.08);
    const outline = strapLeaf(base, turn, length, width, 0.5, 10);
    const sun = Math.cos(turn + 2.36);
    const tip = away(base, turn, length);
    fill(context, shade(0.3), () => {
      traceLine(
        context,
        outline.map(({ x, y }) => ({ x: x + radius * 0.02, y: y + radius * 0.03 })),
        0,
        true,
      );
    });
    // The leaf arches: its middle is high in the light, its base is deep in the crown, its tip bends down.
    const arch = context.createLinearGradient(base.x, base.y, tip.x, tip.y);
    arch.addColorStop(0, toneColor(tone, -7));
    arch.addColorStop(0.55, toneColor(tone, 2 + 3 * sun));
    arch.addColorStop(1, toneColor(tone, -1 + 2 * sun));
    fill(context, arch, () => {
      traceLine(context, outline, 0, true);
    });
    // The groove along the middle: a leaf of a bromeliad is a gutter that leads the rain to the cup.
    fill(context, toneColor(tone, -5 + 2 * sun, 0.35), () => {
      traceLine(context, strapLeaf(base, turn, length * 0.9, width * 0.3, 0.5, 6), 0, true);
    });
    const bands = look.bands * (1 - part);
    if (bands > 0) {
      context.save();
      context.beginPath();
      traceLine(context, outline, 0, true);
      context.clip();
      stroke(context, hsl(80, 8, 56, bands), width * 0.05, () => {
        for (let along = 0.3; along < 0.85; along += between(random, 0.1, 0.16)) {
          const middle = away(base, turn, length * along);
          const left = away(middle, turn + Math.PI / 2, width);
          const right = away(middle, turn - Math.PI / 2, width);
          const bow = away(middle, turn + Math.PI, width * 0.12);
          context.moveTo(left.x, left.y);
          context.quadraticCurveTo(bow.x, bow.y, right.x, right.y);
        }
      });
      context.restore();
    }
    stroke(context, toneColor(tone, 10, 0.2), Math.max(radius * 0.004, 1.5), () => {
      traceLine(context, outline, 0, true);
    });
  });
  // The cup: dark, still water, with a soft light of the sky at its top left.
  const cup = radius * 0.17;
  // The leaves go down into the cup: dark at its edge.
  fill(context, glow(context, ORIGIN, 0, cup * 1.9, [shade(0.6), shade(0.4), shade(0)]), () => {
    traceOval(context, ORIGIN, cup * 1.9, cup * 1.9, 0, 0);
  });
  fill(
    context,
    glow(context, ORIGIN, 0, cup, [hsl(180, 12, 10), hsl(180, 12, 9), hsl(150, 14, 8)]),
    () => {
      traceOval(context, ORIGIN, cup, cup * 0.92, random() * FULL, 0);
    },
  );
  // The flat water shows the sky of the dome as a soft, faint patch, not as a bright spot.
  fill(
    context,
    glow(context, { x: -cup * 0.25, y: -cup * 0.3 }, 0, cup * 0.6, [
      hsl(170, 8, 50, 0.07),
      hsl(170, 8, 50, 0),
    ]),
    () => {
      traceOval(context, { x: -cup * 0.25, y: -cup * 0.3 }, cup * 0.6, cup * 0.4, -0.6, 0);
    },
  );
}

/** Paints a small fern around (0, 0): some fronds from its middle, with small leaflets. */
function paintFern(context: Context, random: Random, radius: number): void {
  softShade(context, radius * 0.7, radius * 0.7, radius * 0.1, 0.35);
  const fronds = Math.floor(between(random, 5, 8));
  for (let index = 0; index < fronds; index++) {
    const angle = (index / fronds) * FULL + between(random, -0.2, 0.2);
    const frond = palmFrond(
      random,
      ORIGIN,
      angle,
      radius * between(random, 0.8, 1),
      12,
      between(random, -20, 20),
    );
    const sun = Math.cos(angle + 2.36);
    stroke(context, toneColor(FERN, 2 + 4 * sun), radius * 0.05, () => {
      for (const { base, tip } of frond.leaflets) {
        context.moveTo(base.x, base.y);
        context.lineTo(tip.x, tip.y);
      }
    });
    stroke(context, toneColor(FERN, -2), 2, () => {
      traceLine(context, frond.stalk, 0);
    });
  }
}

/** The places of the stones at the edge of the round bed, where they are in the field. */
function edgeStones(random: Random): { at: Point; size: number }[] {
  const stones: { at: Point; size: number }[] = [];
  let angle = 0;
  while (angle < FULL) {
    const size = between(random, 18, 42);
    const at = away(MIDDLE, angle, BED + between(random, -14, 14));
    if (at.x > -40 && at.x < WIDTH + 40) stones.push({ at, size });
    angle += (size * between(random, 1.5, 2.4)) / BED;
  }
  return stones;
}

/** The middle layer: the stones at the edge of the bed, the small plants around it, and the giant bromeliad. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  for (const { at, size } of edgeStones(random)) {
    drawTurned(sheet, random, at, 0, size * 1.6, (context, own) => {
      paintStones(
        context,
        own,
        size,
        { ...STONE, lightness: STONE.lightness + between(own, -4, 4) },
        1,
      );
    });
  }
  // Small bromeliads and ferns on the gravel, at the sides: the way to the bed stays free.
  const plants: { at: Point; size: number }[] = [];
  for (let tries = 0; tries < 300 && plants.length < 18; tries++) {
    const inside = between(random, 20, 420);
    const at = { x: random() < 0.5 ? inside : WIDTH - inside, y: random() * FORM_TILE };
    const size = between(random, 70, 150);
    const near = Math.hypot(at.x - MIDDLE.x, at.y - MIDDLE.y) < BED + size;
    const free = plants.every(
      (other) => Math.hypot(other.at.x - at.x, other.at.y - at.y) > (other.size + size) * 0.9,
    );
    if (!near && free) plants.push({ at, size });
  }
  plants.forEach(({ at, size }, index) => {
    drawTurned(sheet, random, at, 0, size * 1.2, (context, own) => {
      if (index % 3 === 2) paintFern(context, own, size);
      else paintBromeliad(context, own, size, pick(own, SMALL, GIANT));
    });
  });
  drawTurned(sheet, random, MIDDLE, 0, BED, (context, own) => {
    paintBromeliad(context, own, BED - 40, GIANT);
  });
  finishThings(sheet, domeLight(), { by: { x: 14, y: 20 }, alpha: 0.6 });
  return { canvas: sheet.canvas, tile: sheet.tile };
}

/** Paints the gray beard of a hanging air plant under the glass: a tangle of thin strands, out of focus. */
function paintHangingMoss(sheet: Sheet, random: Random): void {
  const { context, tile } = sheet;
  for (let clump = 0; clump < 16; clump++) {
    const right = clump % 2 === 1;
    const center = {
      x: right ? WIDTH - between(random, 20, 130) : between(random, 20, 130),
      y: random() * tile,
    };
    for (const shift of wrapShifts(center.y, 120, tile)) {
      stroke(context, hsl(100, 8, 22, 0.7), 2.5, () => {
        for (let strand = 0; strand < 26; strand++) {
          const from = away(center, random() * FULL, between(random, 0, 40));
          let at = from;
          context.moveTo(from.x, from.y + shift);
          for (let step = 0; step < 4; step++) {
            at = away(at, random() * FULL, between(random, 14, 28));
            context.lineTo(at.x, at.y + shift);
          }
        }
      });
    }
  }
}

/** The near layer: the glass of the dome, warm and a little misty, with air plants under it. */
function paintNear(random: Random): Painting {
  return paintGlassRoof(random, {
    mist: { hue: 80, saturation: 12, lightness: 82 },
    strength: 0.12,
    drops: 14,
    wash: 0,
    bars: { hue: 150, saturation: 12, lightness: 9 },
    under: paintHangingMoss,
  });
}

/** The light under the dome: from high above, warm and even. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#f8f4e4", strength: 1.75, from: [-0.5, 0.75, 1] }],
  around: { color: "#e6eee0", strength: 1.12 },
};

/** The form "dome": the arena of the praying mantis, on the crown of the giant bromeliad. */
export const DOME_ART: SceneArt = {
  ground: { paint: paintFloor, speed: GREENHOUSE_FORM_SPEED },
  plants: { paint: paintThings, speed: GREENHOUSE_FORM_SPEED },
  workers: null,
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: { count: 4, hue: 70, saturation: 24, lightness: 76, strength: 0.03 },
      clouds: {
        count: 6,
        color: { hue: 90, saturation: 14, lightness: 84 },
        strength: 0.05,
        edge: 260,
      },
    }),
  haze: new Color(0.026, 0.03, 0.022),
  lights: LIGHTS,
  dust: 0.1,
  arena: ARENA,
};
