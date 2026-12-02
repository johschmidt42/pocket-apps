import {
  fill,
  FULL,
  glow,
  paintLump,
  stroke,
  traceBlob,
  traceLeaf,
  traceLine,
  traceOval,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  leaf,
  pick,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";

/**
 * The brushes of small plants on the ground that more than one scene uses: ferns, cushions of moss, tufts of grass,
 * wood sorrel and seedlings of pines. Each brush paints in the units of its plant: its middle is at (0, 0). The light
 * comes from the top left, as the light of the figures. `light` (0 to 1) is the light of the scene at the place of the
 * plant: a plant in the light is a little lighter.
 */

type Context = CanvasRenderingContext2D;

/**
 * Paints a fern from above: three to five fronds of different lengths that arch out from one middle and bend to their
 * tips. Each frond has many small leaflets in pairs that get smaller to its tip; the leaflets of the far side are a
 * little darker. One young frond is still rolled up. `scale` makes the fern larger (1: fronds of 26 to 60 units).
 */
export function paintFern(
  context: Context,
  random: () => number,
  fern: Tone,
  light: number,
  scale: number,
): void {
  const fronds = 3 + Math.floor(random() * 3);
  const start = random() * FULL;
  for (let index = 0; index < fronds; index++) {
    const angle = start + (index / fronds) * FULL + between(random, -0.5, 0.5);
    const length = between(random, 26, 60) * scale;
    const bend = between(random, 0.4, 0.9) * (random() < 0.5 ? -1 : 1);
    const steps = 14;
    let place = { x: 0, y: 0 };
    let heading = angle;
    const tone = {
      ...fern,
      lightness: fern.lightness + 5 * light + between(random, -2, 2),
      saturation: fern.saturation + between(random, -4, 2),
    };
    const points = [place];
    // Each part of the stem: its end, the direction of the stem there, and how far along the frond it is.
    const parts: { point: Point; along: number; part: number }[] = [];
    for (let step = 1; step <= steps; step++) {
      heading += bend / steps;
      place = away(place, heading, length / steps);
      points.push(place);
      parts.push({ point: place, along: heading, part: step / steps });
    }
    parts.slice(1).forEach(({ point, along, part }) => {
      const size = ((1 - part) * 8 + 1.6) * scale;
      for (const side of [-1, 1]) {
        const shape = leaf(point, along + side * 0.95, size, size * 0.4, side * 1.2 * scale);
        fill(context, toneColor(tone, side * bend > 0 ? -4 : 2, 0.95), () => {
          traceLeaf(context, shape, 0);
        });
      }
    });
    stroke(context, toneColor(tone, -6), 1.3 * Math.sqrt(scale), () => {
      traceLine(context, points, 0);
    });
  }
  // A rolled-up young frond near the middle.
  stroke(context, toneColor(fern, -2 + 5 * light), 2.2 * Math.sqrt(scale), () => {
    context.arc(3 * scale, 2 * scale, 4 * scale, 0, 1.6 * Math.PI);
  });
}

/**
 * Paints a cushion of moss: a low lump with volume, made of many fine dots, and some thin stalks with a small capsule
 * at their tips. `tones` are the greens of the moss of the scene.
 */
export function paintMossCushion(
  context: Context,
  random: () => number,
  size: number,
  light: number,
  tones: Tone[],
): void {
  const tone = pick(random, tones, { hue: 100, saturation: 26, lightness: 20 });
  const shape = blob(
    random,
    { x: 0, y: 0 },
    size,
    0.35,
    11,
    between(random, 0.6, 0.95),
    random() * FULL,
  );
  paintLump(context, shape, size, tone, light);
  context.save();
  context.beginPath();
  traceBlob(context, shape, 0);
  context.clip();
  for (const [lift, count] of [
    [-6, 2.2],
    [6 + 6 * light, 1.6],
  ] as const) {
    fill(context, toneColor(tone, lift, 0.6), () => {
      for (let dot = 0; dot < size * count * 2; dot++) {
        const at = away({ x: 0, y: 0 }, random() * FULL, size * Math.sqrt(random()));
        traceOval(context, at, between(random, 0.8, 1.6), between(random, 0.7, 1.3), random(), 0);
      }
    });
  }
  context.restore();
  stroke(context, toneColor(tone, 14, 0.55), 0.6, () => {
    for (let stalk = 0; stalk < size * 0.25; stalk++) {
      const from = away({ x: 0, y: 0 }, random() * FULL, size * 0.6 * Math.sqrt(random()));
      const to = away(from, between(random, -2.6, -2.2), between(random, 4, 8));
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
}

/**
 * Paints a tuft of thin grass of the forest from above: many thin, bent blades from one middle, darker at their base
 * and lighter at their tips, a little dry at some tips.
 */
export function paintGrassTuft(
  context: Context,
  random: () => number,
  grass: Tone,
  light: number,
): void {
  const blades = 16 + Math.floor(random() * 14);
  fill(context, hsl(24, 30, 4, 0.35), () => {
    traceOval(context, { x: 2, y: 3 }, 9, 7, 0, 0);
  });
  for (let index = 0; index < blades; index++) {
    const angle = random() * FULL;
    const length = between(random, 18, 42);
    const bend = between(random, -0.5, 0.5);
    const tip = away({ x: 0, y: 0 }, angle + bend, length);
    const middle = away({ x: 0, y: 0 }, angle, length * 0.55);
    const dry = random() < 0.2;
    const tone = dry
      ? { hue: 44, saturation: 24, lightness: 44 }
      : { ...grass, lightness: grass.lightness + 6 * light + between(random, -3, 5) };
    const gradient = context.createLinearGradient(0, 0, tip.x, tip.y);
    gradient.addColorStop(0, toneColor(grass, -8));
    gradient.addColorStop(1, toneColor(tone, 6));
    // A blade with colors from its base to its tip: `stroke` takes one color only.
    context.strokeStyle = gradient;
    context.lineWidth = between(random, 1.1, 1.8);
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(0, 0);
    context.quadraticCurveTo(middle.x, middle.y, tip.x, tip.y);
    context.stroke();
  }
}

/**
 * Paints a group of wood sorrel: small plants, each with three leaflets shaped as hearts around its middle, folded a
 * little along their middle, light at their top left.
 */
export function paintWoodSorrel(
  context: Context,
  random: () => number,
  sorrel: Tone,
  light: number,
): void {
  const plants = 8 + Math.floor(random() * 10);
  for (let plant = 0; plant < plants; plant++) {
    const center: Point = away({ x: 0, y: 0 }, random() * FULL, 44 * Math.sqrt(random()));
    const size = between(random, 6, 9);
    const turn = random() * FULL;
    const lift = 4 * light + between(random, -3, 3);
    fill(context, hsl(24, 30, 4, 0.35), () => {
      traceOval(context, { x: center.x + 1.5, y: center.y + 2 }, size * 1.3, size * 1.3, 0, 0);
    });
    for (let leaflet = 0; leaflet < 3; leaflet++) {
      const angle = turn + (leaflet / 3) * FULL;
      const tip = away(center, angle, size);
      const side = angle + Math.PI / 2;
      const left = away(tip, side, size * 0.32);
      const right = away(tip, side, -size * 0.32);
      fill(
        context,
        glow(context, { x: center.x - size * 0.4, y: center.y - size * 0.4 }, 0, size * 1.8, [
          toneColor(sorrel, lift + 8),
          toneColor(sorrel, lift),
          toneColor(sorrel, lift - 6),
        ]),
        () => {
          for (const lobe of [left, right])
            traceOval(context, lobe, size * 0.38, size * 0.38, 0, 0);
          context.moveTo(center.x, center.y);
          context.lineTo(left.x, left.y);
          context.lineTo(right.x, right.y);
          context.closePath();
        },
      );
      // The fold along the middle of the leaflet.
      stroke(context, toneColor(sorrel, lift - 10, 0.55), 0.7, () => {
        context.moveTo(center.x, center.y);
        context.lineTo(tip.x, tip.y);
      });
    }
  }
}

/** Paints a young pine from above: a small star of green needles around a light bud. */
export function paintSeedling(context: Context, random: () => number, needle: Tone): void {
  stroke(context, toneColor(needle, 0), 1.3, () => {
    const count = 10 + Math.floor(random() * 6);
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * FULL + between(random, -0.15, 0.15);
      const end = away({ x: 0, y: 0 }, angle, between(random, 8, 13));
      context.moveTo(0, 0);
      context.lineTo(end.x, end.y);
    }
  });
  fill(context, toneColor(needle, 16), () => {
    traceOval(context, { x: 0, y: 0 }, 2.2, 2.2, 0, 0);
  });
}
