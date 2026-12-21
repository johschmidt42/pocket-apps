import { ORIGIN, shade, softShade, type Context, type Random } from "./greenhouse-form-kit.ts";
import { paintGreenLeaf, paintSeedling } from "./greenhouse-painter.ts";
import { leaflet, LEAF_GREENS, trayCells } from "./greenhouse-shapes.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  pick,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";

/**
 * The things of the potting bench, each painted from above around its own middle: a large seed tray with seedlings, the
 * open bag of potting soil, a trowel, the labels of the seedlings and a ball of twine. The light comes from the top left.
 */

/** The black plastic of the seed trays: dull, a little blue. */
const PLASTIC: Tone = { hue: 200, saturation: 8, lightness: 13 };
/** The soil in the cells and in the bag: a dark, wet brown. */
export const SOIL: Tone = { hue: 26, saturation: 30, lightness: 12 };
const GREEN: Tone = { hue: 128, saturation: 30, lightness: 21 };

/** A young plant with its first two true leaves over its two seed leaves. */
function paintSprout(context: Context, random: Random, center: Point, size: number): void {
  paintSeedling(context, random, center, size * 0.8);
  const tone = pick(random, LEAF_GREENS, GREEN);
  const turn = random() * FULL;
  for (const side of [0.9, 0.9 + Math.PI]) {
    paintGreenLeaf(
      context,
      leaflet(random, center, turn + side, size * 2.1, size * 1.2, 3),
      { ...tone, lightness: tone.lightness + 5 },
      3 * Math.cos(turn + side + 2.36),
    );
  }
}

/**
 * Paints a seed tray of black plastic around (0, 0): `columns` x `rows` cells with soil, most with a seedling, some
 * with a young plant. Its rim is a little higher: lighter at the top left. x goes across the tray.
 */
export function paintSeedTray(
  context: Context,
  random: Random,
  width: number,
  height: number,
  columns: number,
  rows: number,
): void {
  const tray = { left: -width / 2, top: -height / 2, width, height };
  softShade(context, width * 0.5, height * 0.5, 10, 0.5);
  fill(context, toneColor(PLASTIC, 0), () => {
    context.roundRect(tray.left, tray.top, width, height, 10);
  });
  const cells = trayCells(
    { left: tray.left + 8, top: tray.top + 8, width: width - 16, height: height - 16 },
    columns,
    rows,
    6,
  );
  for (const cell of cells) {
    const middle = { x: cell.left + cell.width / 2, y: cell.top + cell.height / 2 };
    fill(
      context,
      glow(
        context,
        { x: middle.x + cell.width * 0.15, y: middle.y + cell.height * 0.15 },
        0,
        cell.width * 0.7,
        [toneColor(SOIL, between(random, 1, 4)), toneColor(SOIL, -5)],
      ),
      () => {
        context.roundRect(cell.left, cell.top, cell.width, cell.height, 5);
      },
    );
    // The wall of the cell throws a shade on the soil at the top left.
    fill(context, shade(0.45), () => {
      context.rect(cell.left, cell.top, cell.width, 5);
      context.rect(cell.left, cell.top + 5, 5, cell.height - 5);
    });
  }
  // The walls between the cells: their tops catch some light.
  stroke(context, toneColor(PLASTIC, 9, 0.5), 1.4, () => {
    for (const cell of cells) {
      context.moveTo(cell.left - 3, cell.top + cell.height);
      context.lineTo(cell.left - 3, cell.top - 3);
      context.lineTo(cell.left + cell.width, cell.top - 3);
    }
  });
  for (const cell of cells) {
    const middle = {
      x: cell.left + cell.width / 2 + between(random, -4, 4),
      y: cell.top + cell.height / 2 + between(random, -4, 4),
    };
    const kind = random();
    if (kind < 0.12) continue;
    if (kind < 0.4) paintSprout(context, random, middle, cell.width * 0.17);
    else paintSeedling(context, random, middle, cell.width * between(random, 0.15, 0.19));
  }
  stroke(context, toneColor(PLASTIC, 12, 0.6), 3, () => {
    context.moveTo(tray.left + 2, tray.top + height - 8);
    context.lineTo(tray.left + 2, tray.top + 2);
    context.lineTo(tray.left + width - 8, tray.top + 2);
  });
  stroke(context, hsl(200, 10, 4, 0.7), 3, () => {
    context.moveTo(tray.left + width - 1.5, tray.top + 6);
    context.lineTo(tray.left + width - 1.5, tray.top + height - 1.5);
    context.lineTo(tray.left + 6, tray.top + height - 1.5);
  });
}

/** The brown paper of the bag of soil. */
const PAPER: Tone = { hue: 30, saturation: 26, lightness: 33 };

/**
 * Paints the open bag of potting soil around (0, 0), seen from above: its top is rolled down to a thick rim of paper with
 * folds, and in it lies the dark soil with crumbs and some bits of bark. A hand scoop sticks in the soil.
 */
export function paintSoilBag(context: Context, random: Random, wide: number, high: number): void {
  softShade(context, wide * 0.55, high * 0.55, 22, 0.6);
  const outline = blob(random, ORIGIN, wide * 0.5, 0.1, 16, high / wide, 0);
  const inner = blob(random, ORIGIN, wide * 0.37, 0.12, 14, high / wide, 0);
  const trace = (grow: number) => () => {
    traceBlob(
      context,
      outline.map(({ x, y }) => ({ x: x * grow, y: y * grow })),
      0,
    );
  };
  fill(
    context,
    glow(context, { x: -wide * 0.25, y: -high * 0.25 }, 0, wide * 0.9, [
      toneColor(PAPER, 6),
      toneColor(PAPER, 0),
      toneColor(PAPER, -10),
    ]),
    trace(1),
  );
  // The folds of the rolled rim: soft creases around it, some long, some short, each with a light side.
  for (const [color, by] of [
    [toneColor(PAPER, -13, 0.6), 0],
    [toneColor(PAPER, 9, 0.4), -3],
  ] as const) {
    stroke(context, color, 3.5, () => {
      for (let fold = 0; fold < 22; fold++) {
        const angle = (fold / 22) * FULL + between(random, -0.1, 0.1);
        const reach = between(random, 0.37, 0.43);
        const from = {
          x: Math.cos(angle) * wide * reach + by,
          y: Math.sin(angle) * high * reach + by,
        };
        const to = {
          x: Math.cos(angle + 0.12) * wide * 0.5 + by,
          y: Math.sin(angle + 0.12) * high * 0.5 + by,
        };
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(
          (from.x + to.x) / 2 + between(random, -6, 6),
          (from.y + to.y) / 2 + between(random, -6, 6),
          to.x,
          to.y,
        );
      }
    });
  }
  stroke(context, toneColor(PAPER, 10, 0.45), 2.2, () => {
    traceBlob(
      context,
      outline.map(({ x, y }) => ({ x: x * 0.94 - 2, y: y * 0.94 - 2 })),
      0,
    );
  });
  // The soil in the bag: dark at the top left under the rim, lighter where the sun falls in.
  const soil = () => {
    traceBlob(context, inner, 0);
  };
  fill(
    context,
    glow(context, { x: wide * 0.12, y: high * 0.12 }, 0, wide * 0.42, [
      toneColor(SOIL, 4),
      toneColor(SOIL, -2),
      toneColor(SOIL, -7),
    ]),
    soil,
  );
  context.save();
  context.beginPath();
  soil();
  context.clip();
  for (const [lift, count] of [
    [-6, 90],
    [6, 70],
  ] as const) {
    fill(context, toneColor(SOIL, lift, 0.8), () => {
      for (let crumb = 0; crumb < count; crumb++) {
        const at = { x: between(random, -0.4, 0.4) * wide, y: between(random, -0.4, 0.4) * high };
        const size = between(random, 3, 8);
        traceOval(context, at, size, size * 0.8, random() * 3, 0);
      }
    });
  }
  // Bits of bark and of white perlite in the soil: few, small and dull.
  fill(context, hsl(24, 26, 24, 0.9), () => {
    for (let bit = 0; bit < 16; bit++) {
      const at = { x: between(random, -0.35, 0.35) * wide, y: between(random, -0.35, 0.35) * high };
      traceOval(context, at, between(random, 6, 11), between(random, 3, 5), random() * 3, 0);
    }
  });
  fill(context, hsl(60, 6, 62, 0.7), () => {
    for (let bit = 0; bit < 22; bit++) {
      const at = { x: between(random, -0.36, 0.36) * wide, y: between(random, -0.36, 0.36) * high };
      traceOval(context, at, 2.2, 1.8, 0, 0);
    }
  });
  context.restore();
  // The shade of the rim on the soil, at the top left: all of the soil but a moved copy of it.
  context.save();
  context.beginPath();
  soil();
  context.clip();
  context.beginPath();
  context.rect(-wide, -high, wide * 2, high * 2);
  traceBlob(
    context,
    inner.map(({ x, y }) => ({ x: x * 0.95 + 18, y: y * 0.95 + 18 })),
    0,
  );
  context.fillStyle = shade(0.35);
  context.fill("evenodd");
  context.restore();
  paintScoop(context, { x: wide * 0.08, y: high * 0.1 }, 0.6);
}

/** A hand scoop of green gray plastic that sticks in the soil: a round bowl and a short handle. */
function paintScoop(context: Context, at: Point, turn: number): void {
  const tone: Tone = { hue: 160, saturation: 10, lightness: 34 };
  const end = away(at, turn, 150);
  stroke(context, shade(0.4), 26, () => {
    context.moveTo(at.x + 8, at.y + 11);
    context.lineTo(end.x + 14, end.y + 18);
  });
  stroke(context, toneColor(tone, -6), 22, () => {
    context.moveTo(at.x, at.y);
    context.lineTo(end.x, end.y);
  });
  stroke(context, toneColor(tone, 6, 0.8), 7, () => {
    context.moveTo(at.x - 2, at.y - 6);
    context.lineTo(end.x - 2, end.y - 6);
  });
  fill(
    context,
    glow(context, { x: at.x - 18, y: at.y - 18 }, 0, 80, [
      toneColor(tone, 6),
      toneColor(tone, -10),
    ]),
    () => {
      traceOval(context, at, 54, 44, turn, 0);
    },
  );
  fill(context, toneColor(SOIL, 2), () => {
    traceOval(context, { x: at.x + 4, y: at.y + 4 }, 40, 31, turn, 0);
  });
}

/** The steel of the trowel and the wood of its handle. */
const STEEL: Tone = { hue: 205, saturation: 8, lightness: 42 };
const HANDLE: Tone = { hue: 26, saturation: 34, lightness: 32 };

/**
 * Paints a trowel that lies on the bench, along x around (0, 0): the pointed blade of steel with a ridge, the neck, and
 * the round wooden handle with a hole at its end. Some soil sticks to the tip.
 */
export function paintTrowel(context: Context, random: Random): void {
  const blade = [
    { x: 40, y: 0 },
    { x: 80, y: -52 },
    { x: 190, y: -48 },
    { x: 290, y: -6 },
    { x: 300, y: 0 },
    { x: 290, y: 6 },
    { x: 190, y: 48 },
    { x: 80, y: 52 },
  ];
  const handle = (by: number) => () => {
    context.roundRect(-230 + by * 0.7, -24 + by, 220, 48, 24);
  };
  fill(context, shade(0.4), handle(10));
  fill(context, shade(0.35), () => {
    traceBlob(
      context,
      blade.map(({ x, y }) => ({ x: x + 8, y: y + 10 })),
      0,
    );
  });
  // The handle: round, lit along its top.
  fill(context, toneColor(HANDLE, -6), handle(0));
  fill(context, toneColor(HANDLE, 2), () => {
    context.roundRect(-226, -20, 212, 26, 14);
  });
  fill(context, toneColor(HANDLE, 10, 0.6), () => {
    context.roundRect(-218, -16, 190, 8, 4);
  });
  stroke(context, toneColor(HANDLE, -12, 0.5), 1.4, () => {
    for (let line = 0; line < 4; line++) {
      const y = between(random, -16, 16);
      context.moveTo(-210, y);
      context.lineTo(-40, y + between(random, -3, 3));
    }
  });
  fill(context, hsl(26, 30, 6), () => {
    traceOval(context, { x: -200, y: 0 }, 8, 7, 0, 0);
  });
  // The neck and the ferrule.
  fill(context, toneColor(STEEL, -8), () => {
    context.roundRect(-16, -14, 62, 28, 8);
  });
  fill(context, toneColor(STEEL, 6, 0.7), () => {
    context.roundRect(-12, -11, 54, 7, 4);
  });
  // The blade: lighter at its top left half, with a ridge along its middle.
  fill(
    context,
    glow(context, { x: 120, y: -40 }, 0, 260, [
      toneColor(STEEL, 10),
      toneColor(STEEL, 0),
      toneColor(STEEL, -10),
    ]),
    () => {
      traceBlob(context, blade, 0);
    },
  );
  stroke(context, toneColor(STEEL, 16, 0.55), 3, () => {
    context.moveTo(60, -2);
    context.lineTo(286, -1);
  });
  stroke(context, toneColor(STEEL, -16, 0.5), 3, () => {
    context.moveTo(60, 4);
    context.lineTo(286, 2);
  });
  // Old soil at the tip.
  fill(context, toneColor(SOIL, 6, 0.85), () => {
    for (let lump = 0; lump < 7; lump++) {
      const at = { x: between(random, 200, 280), y: between(random, -22, 22) };
      traceOval(context, at, between(random, 6, 14), between(random, 5, 10), random() * 3, 0);
    }
  });
}

/** The pale wood of the labels, with the dark marks of a pencil. */
const LABEL: Tone = { hue: 38, saturation: 18, lightness: 52 };

/** Paints a label of thin wood along x around (0, 0): a narrow strip with a point, and some words in pencil. */
export function paintLabel(context: Context, random: Random, length: number): void {
  const outline = [
    { x: -length / 2, y: -9 },
    { x: length / 2 - 22, y: -9 },
    { x: length / 2, y: 0 },
    { x: length / 2 - 22, y: 9 },
    { x: -length / 2, y: 9 },
  ];
  fill(context, shade(0.4), () => {
    traceLine(
      context,
      outline.map(({ x, y }) => ({ x: x + 4, y: y + 5 })),
      0,
      true,
    );
  });
  fill(context, toneColor(LABEL, 0), () => {
    traceLine(context, outline, 0, true);
  });
  fill(context, toneColor(LABEL, 8, 0.6), () => {
    context.rect(-length / 2 + 2, -8, length - 26, 4);
  });
  // The lower part was in the soil: it is darker.
  fill(context, toneColor(SOIL, 12, 0.5), () => {
    context.rect(length / 2 - 60, -9, 40, 18);
  });
  stroke(context, hsl(220, 6, 22, 0.75), 1.6, () => {
    let x = -length / 2 + 12;
    while (x < length / 2 - 72) {
      const word = between(random, 10, 28);
      context.moveTo(x, between(random, -2, 2));
      for (let step = 1; step <= 4; step++) {
        context.lineTo(x + (word * step) / 4, (step % 2 === 0 ? -3 : 3) + between(random, -1, 1));
      }
      x += word + 7;
    }
  });
}

/** The jute of the twine: a dull straw brown. */
const JUTE: Tone = { hue: 34, saturation: 24, lightness: 40 };

/** Paints a ball of twine around (0, 0): round, wound in bands of thread, and its loose end on the bench. */
export function paintTwine(context: Context, radius: number): void {
  softShade(context, radius, radius, radius * 0.3, 0.6);
  stroke(context, toneColor(JUTE, -4), 3, () => {
    context.moveTo(radius * 0.7, radius * 0.6);
    context.bezierCurveTo(
      radius * 1.6,
      radius * 0.9,
      radius * 1.4,
      radius * 2,
      radius * 2.4,
      radius * 2.1,
    );
  });
  fill(
    context,
    glow(context, { x: -radius * 0.4, y: -radius * 0.45 }, 0, radius * 1.8, [
      toneColor(JUTE, 8),
      toneColor(JUTE, 0),
      toneColor(JUTE, -14),
    ]),
    () => {
      traceOval(context, ORIGIN, radius, radius, 0, 0);
    },
  );
  context.save();
  context.beginPath();
  traceOval(context, ORIGIN, radius, radius, 0, 0);
  context.clip();
  for (const turn of [0.5, 1.6, 2.6]) {
    stroke(context, toneColor(JUTE, -10, 0.5), 1.4, () => {
      for (let line = -6; line <= 6; line++) {
        const offset = (line / 6) * radius;
        const cos = Math.cos(turn);
        const sin = Math.sin(turn);
        context.moveTo(-cos * radius * 1.2 - sin * offset, -sin * radius * 1.2 + cos * offset);
        context.lineTo(cos * radius * 1.2 - sin * offset, sin * radius * 1.2 + cos * offset);
      }
    });
  }
  context.restore();
}

/** The paper of a packet of seeds: a dull cream. */
const PACKET: Tone = { hue: 42, saturation: 20, lightness: 58 };

/**
 * Paints a packet of seeds around (0, 0): a paper bag with a printed picture of its plant (a tomato, a leaf) and some
 * lines of print, its top torn open. `ripe` paints the fruit red, else green.
 */
export function paintSeedPacket(context: Context, random: Random, ripe: boolean): void {
  const [wide, high] = [130, 190];
  const torn = Array.from({ length: 9 }, (_, step) => ({
    x: -wide / 2 + (wide * step) / 8,
    y: -high / 2 + between(random, -4, 5),
  }));
  const outline = [...torn, { x: wide / 2, y: high / 2 }, { x: -wide / 2, y: high / 2 }];
  fill(context, shade(0.4), () => {
    traceLine(
      context,
      outline.map(({ x, y }) => ({ x: x + 6, y: y + 8 })),
      0,
      true,
    );
  });
  fill(context, toneColor(PACKET, 0), () => {
    traceLine(context, outline, 0, true);
  });
  fill(context, toneColor(PACKET, -8, 0.8), () => {
    context.rect(-wide / 2 + 10, -high / 2 + 20, wide - 20, 92);
  });
  const fruit = { x: -6, y: -high / 2 + 68 };
  fill(context, ripe ? hsl(6, 50, 36) : hsl(98, 30, 30), () => {
    traceOval(context, fruit, 30, 27, 0, 0);
  });
  fill(context, hsl(14, 40, 58, 0.45), () => {
    traceOval(context, { x: fruit.x - 10, y: fruit.y - 10 }, 9, 6, -0.6, 0);
  });
  fill(context, hsl(118, 30, 24), () => {
    for (let sepal = 0; sepal < 5; sepal++) {
      traceLine(
        context,
        leaflet(random, { x: fruit.x, y: fruit.y - 22 }, (sepal / 5) * FULL, 13, 6, 2, 0),
        0,
        true,
      );
    }
  });
  paintGreenLeaf(
    context,
    leaflet(random, { x: fruit.x + 22, y: fruit.y - 14 }, -0.5, 46, 26, 4),
    { hue: 128, saturation: 26, lightness: 30 },
    0,
  );
  stroke(context, hsl(30, 14, 28, 0.7), 4, () => {
    for (const [y, long] of [
      [high / 2 - 60, 0.8],
      [high / 2 - 44, 0.6],
      [high / 2 - 28, 0.7],
    ] as const) {
      context.moveTo(-wide / 2 + 14, y);
      context.lineTo(-wide / 2 + 14 + (wide - 28) * long, y);
    }
  });
  stroke(context, toneColor(PACKET, 10, 0.6), 2, () => {
    context.moveTo(-wide / 2 + 1, high / 2 - 2);
    context.lineTo(-wide / 2 + 1, -high / 2 + 4);
  });
}
