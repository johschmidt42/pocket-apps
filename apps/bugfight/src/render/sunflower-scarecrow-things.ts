import { ORIGIN, type Context, type Random } from "./greenhouse-form-kit.ts";
import {
  createSheet,
  fill,
  FULL,
  glow,
  soften,
  stroke,
  traceBlade,
  traceBlob,
  traceLine,
  traceOval,
  WIDTH,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  blob,
  hsl,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { facing, shade, TOP_LEFT } from "./sunflower-form-kit.ts";
import { raggedEdge } from "./sunflower-form-shapes.ts";

/**
 * The scarecrow of the form "scarecrow", seen from above: a wooden cross that stands in the field, an old dark coat with
 * torn sleeves on its arms, straw that comes out of them, and a large straw hat over all. From above, a scarecrow shows
 * only its hat and its arms. Its long shade on the ground shows the whole figure: the pole, the arms with their rags, and
 * the head with the hat. The feathers of the crows are here too.
 */

/** The straw of the hat: old and gray. */
const HAT: Tone = { hue: 36, saturation: 32, lightness: 33 };
/** The coat: an old dark cloth between blue gray and violet. */
const COAT: Tone = { hue: 248, saturation: 10, lightness: 19 };
const PATCH: Tone = { hue: 10, saturation: 34, lightness: 26 };
const WOOD: Tone = { hue: 26, saturation: 16, lightness: 28 };
const STRAW: Tone[] = [
  { hue: 36, saturation: 32, lightness: 31 },
  { hue: 40, saturation: 31, lightness: 38 },
  { hue: 42, saturation: 28, lightness: 44 },
];

/** The half length of the arms, from the pole to the end of the sleeve, and the radius of the brim of the hat. */
export const ARM = 430;
export const BRIM = 186;

/** The outline of one arm of the coat, along x from the shoulder to the ragged end of the sleeve. */
export function sleeveOutline(random: Random): Point[] {
  const end = ARM;
  return [
    { x: 40, y: -88 },
    { x: 150, y: -76 },
    { x: 290, y: -66 },
    ...raggedEdge(random, { x: end, y: -74 }, { x: end - 6, y: 74 }, 5, 58),
    // The cloth hangs from the arm at its lower side: a ragged edge there too.
    ...raggedEdge(random, { x: end - 40, y: 78 }, { x: 110, y: 104 }, 6, 34),
    { x: 40, y: 104 },
  ];
}

/** Paints some straws that come out of a hole of the coat at (0, 0), to the direction `angle`. */
function paintBunch(
  context: Context,
  random: Random,
  at: Point,
  angle: number,
  long: number,
  count: number,
): void {
  for (const [color, wide, by] of [
    [shade(0.4), 5, 5],
    [toneColor(STRAW[0] ?? HAT, -6), 4, 0],
  ] as const) {
    stroke(context, color, wide, () => {
      for (let one = 0; one < 6; one++) {
        const to = away(at, angle + (one - 2.5) * 0.14, long * 0.8);
        context.moveTo(at.x + by, at.y + by);
        context.lineTo(to.x + by, to.y + by);
      }
    });
  }
  for (const tone of STRAW) {
    stroke(context, toneColor(tone, 0), 2.4, () => {
      for (let one = 0; one < count / 3; one++) {
        const turn = angle + (random() + random() - 1) * 0.8;
        const from = away(at, random() * FULL, 12);
        const to = away(from, turn, long * between(random, 0.55, 1.1));
        const over = away(from, turn + between(random, -0.3, 0.3), long * 0.5);
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(over.x, over.y, to.x, to.y);
      }
    });
  }
}

/** Paints a square patch of red cloth around `at` with large stitches. `patch` are its corners. */
function paintPatch(context: Context, at: Point, patch: Point[]): void {
  fill(context, toneColor(PATCH, 0), () => {
    traceLine(context, patch, 0, true);
  });
  stroke(context, toneColor(PATCH, -9, 0.7), 7, () => {
    for (let line = -24; line <= 24; line += 24) {
      context.moveTo(at.x - 40, at.y + line);
      context.lineTo(at.x + 42, at.y + line - 4);
      context.moveTo(at.x + line, at.y - 38);
      context.lineTo(at.x + line + 4, at.y + 36);
    }
  });
  stroke(context, hsl(40, 14, 52, 0.75), 2.6, () => {
    patch.forEach((from, index) => {
      const to = patch[(index + 1) % 4] ?? from;
      for (let stitch = 0.1; stitch < 1; stitch += 0.2) {
        const x = from.x + (to.x - from.x) * stitch;
        const y = from.y + (to.y - from.y) * stitch;
        const across = Math.atan2(to.y - from.y, to.x - from.x) + Math.PI / 2;
        const [start, end] = [away({ x, y }, across, -7), away({ x, y }, across, 7)];
        context.moveTo(start.x, start.y);
        context.lineTo(end.x, end.y);
      }
    });
  });
}

/** Paints one arm along x: the wood of the cross, the straw hand, and the torn sleeve with its folds and a patch. */
function paintArm(context: Context, random: Random, mirrored: boolean): void {
  // In the units of the arm, the light is mirrored too: the shades stay at the bottom right of the picture.
  const light = { x: mirrored ? -TOP_LEFT.x : TOP_LEFT.x, y: TOP_LEFT.y };
  // The wood sticks out of the sleeve.
  for (const [color, wide, by] of [
    [shade(0.4), 44, 9],
    [toneColor(WOOD, -9), 38, 0],
    [toneColor(WOOD, 0), 26, -4],
    [toneColor(WOOD, 8, 0.6), 7, -11],
  ] as const) {
    stroke(context, color, wide, () => {
      context.moveTo(0, by);
      context.lineTo(ARM + 92, by * 0.9);
    });
  }
  fill(context, toneColor(WOOD, 11), () => {
    traceOval(context, { x: ARM + 106, y: 0 }, 7, 18, 0, 0);
  });
  paintBunch(context, random, { x: ARM - 14, y: 6 }, 0.12, 118, 54);
  const outline = sleeveOutline(random);
  fill(context, shade(0.4), () => {
    traceLine(
      context,
      outline.map(({ x, y }) => ({ x: x - light.x * 20, y: y - light.y * 20 })),
      0,
      true,
    );
  });
  // The sleeve is a loose roll around the arm: light along its top, dark at its lower side.
  const roll = context.createLinearGradient(0, -90, 0, 110);
  for (const [stop, lift] of [
    [0, 1],
    [0.22, 8],
    [0.45, 2],
    [0.75, -6],
    [1, -11],
  ] as const) {
    roll.addColorStop(stop, toneColor(COAT, lift));
  }
  fill(context, roll, () => {
    traceLine(context, outline, 0, true);
  });
  context.save();
  context.beginPath();
  traceLine(context, outline, 0, true);
  context.clip();
  // The folds of the cloth, across the arm.
  for (let fold = 0; fold < 11; fold++) {
    const x = between(random, 70, ARM - 20);
    const lean = between(random, -34, 34);
    for (const [color, wide, by] of [
      [shade(0.17), between(random, 9, 20), 0],
      [toneColor(COAT, 15, 0.3), 5, -10],
    ] as const) {
      stroke(context, color, wide, () => {
        context.moveTo(x + by, -70);
        context.quadraticCurveTo(x + lean + by, 10, x + lean * 0.4 + by, 96);
      });
    }
  }
  // A square patch of a red cloth with large stitches.
  const at = { x: 292, y: -8 };
  const patch = [
    { x: at.x - 40, y: at.y - 34 },
    { x: at.x + 38, y: at.y - 40 },
    { x: at.x + 43, y: at.y + 32 },
    { x: at.x - 36, y: at.y + 38 },
  ];
  if (!mirrored) paintPatch(context, at, patch);
  context.restore();
  // Straw comes out of a tear in the sleeve.
  paintBunch(context, random, { x: 224, y: 70 }, 1.35, 62, 21);
}

/** Paints the straw hat from above, around (0, 0): the wide frayed brim, the crown with a dent, a band and a feather. */
function paintHat(context: Context, random: Random): void {
  const crown = BRIM * 0.5;
  // The brim throws a wide shade on the coat.
  for (let step = 0; step < 7; step++) {
    fill(context, shade(0.12), () => {
      const by = 8 + step * 6;
      traceOval(context, { x: by * 0.75, y: by }, BRIM * 1.01, BRIM * 0.97, 0, 0);
    });
  }
  // The frayed edge: single straws stick out.
  for (const tone of [toneColor(HAT, -9), toneColor(HAT, 1)]) {
    stroke(context, tone, 3, () => {
      for (let one = 0; one < 84; one++) {
        const angle = random() * FULL;
        const from = away(ORIGIN, angle, BRIM * 0.9);
        const to = away(
          from,
          angle + between(random, -0.9, 0.9),
          BRIM * between(random, 0.1, 0.24),
        );
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    });
  }
  const brim = blob(random, ORIGIN, BRIM, 0.035, 22, 0.97, 0.3);
  fill(
    context,
    glow(context, { x: -BRIM * 0.42, y: -BRIM * 0.5 }, 0, BRIM * 1.75, [
      toneColor(HAT, 6),
      toneColor(HAT, 0),
      toneColor(HAT, -11),
    ]),
    () => {
      traceBlob(context, brim, 0);
    },
  );
  context.save();
  context.beginPath();
  traceBlob(context, brim, 0);
  context.clip();
  // The braids of straw go around in rings, with short slanted stitches between them.
  for (let ring = crown + 7; ring < BRIM * 1.02; ring += 11) {
    stroke(context, toneColor(HAT, -14, 0.55), 2.4, () => {
      traceOval(context, ORIGIN, ring, ring * 0.97, 0.3, 0);
    });
    for (const [lift, turn] of [
      [8, 0.4],
      [-7, -0.4],
    ] as const) {
      stroke(context, toneColor(HAT, lift, 0.45), 1.8, () => {
        const count = Math.round(ring * 0.42);
        for (let one = 0; one < count; one++) {
          const angle = (one / count) * FULL + turn * 0.1;
          const from = away(ORIGIN, angle, ring + 1.5);
          const to = away(from, angle + turn * 2, 9);
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
        }
      });
    }
  }
  // A hole in the brim: the dark coat shows through it, with broken straws at its edge.
  const hole = away(ORIGIN, 0.5, BRIM * 0.78);
  fill(context, toneColor(COAT, -12), () => {
    traceBlob(context, blob(random, hole, 19, 0.3, 8), 0);
  });
  stroke(context, toneColor(HAT, 3), 2.4, () => {
    for (let one = 0; one < 9; one++) {
      const from = away(hole, (one / 9) * FULL, 21);
      const to = away(from, (one / 9) * FULL + Math.PI + between(random, -0.6, 0.6), 13);
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
  context.restore();
  // The crown is high: a shade on the brim, the dark red band around its foot, then its round top with a dent.
  for (let step = 0; step < 5; step++) {
    fill(context, shade(0.13), () => {
      const by = 5 + step * 7;
      traceOval(context, { x: by * 0.75, y: by }, crown * 1.06, crown * 1.04, 0, 0);
    });
  }
  fill(context, toneColor(PATCH, -11), () => {
    traceOval(context, ORIGIN, crown * 1.06, crown * 1.03, 0, 0);
  });
  fill(
    context,
    glow(context, { x: -crown * 0.45, y: -crown * 0.5 }, 0, crown * 1.7, [
      toneColor(HAT, 9),
      toneColor(HAT, 2),
      toneColor(HAT, -13),
    ]),
    () => {
      traceOval(context, { x: -3, y: -4 }, crown * 0.94, crown * 0.92, 0, 0);
    },
  );
  for (let ring = 12; ring < crown * 0.9; ring += 10) {
    stroke(context, toneColor(HAT, -13, 0.42), 2, () => {
      traceOval(context, { x: -3, y: -4 }, ring, ring * 0.96, 0.3, 0);
    });
  }
  const dent = blade({ x: -crown * 0.5, y: crown * 0.24 }, -0.45, crown, 16, 17, 0);
  fill(context, shade(0.34), () => {
    traceBlade(context, dent, 0);
  });
  context.save();
  context.translate(crown * 0.86, -crown * 0.42);
  context.rotate(-0.75);
  paintFeather(context, random, 128);
  context.restore();
}

/** Paints a feather of a crow along x from (0, 0): black, with a dull gray blue shine and a pale quill. */
export function paintFeather(context: Context, random: Random, long: number): void {
  const wide = long * 0.17;
  const vane = (sign: number): Point[] => [
    { x: long * 0.16, y: 0 },
    { x: long * 0.3, y: sign * wide * 0.7 },
    { x: long * 0.62, y: sign * wide * (sign > 0 ? 1 : 0.72) },
    { x: long * 0.88, y: sign * wide * 0.56 },
    { x: long, y: sign * 2 },
  ];
  const outline = [...vane(-1), ...vane(1).reverse()];
  fill(context, shade(0.4), () => {
    traceBlob(
      context,
      outline.map(({ x, y }) => ({ x: x + 5, y: y + 6 })),
      0,
    );
  });
  fill(context, hsl(230, 10, 9), () => {
    traceBlob(context, outline, 0);
  });
  // The barbs, and the dull shine on the half that faces the light.
  stroke(context, hsl(226, 12, 24, 0.6), 1.6, () => {
    for (let barb = 0; barb < 17; barb++) {
      const x = long * (0.22 + 0.042 * barb);
      const out = wide * 0.66 * Math.sin(Math.PI * Math.min(barb / 17 + 0.12, 1));
      context.moveTo(x, 0);
      context.lineTo(x + long * 0.09, -out);
    }
  });
  // One gap: the wind tore the vane.
  const gap = long * between(random, 0.5, 0.72);
  stroke(context, shade(0.7), 3, () => {
    context.moveTo(gap, 2);
    context.lineTo(gap + long * 0.09, wide * 0.8);
  });
  stroke(context, hsl(40, 10, 50, 0.85), Math.max(long * 0.018, 1.4), () => {
    context.moveTo(0, 0);
    context.quadraticCurveTo(long * 0.5, 3, long * 0.93, 0);
  });
}

/** Paints the scarecrow from above, around the foot of its pole at (0, 0), with its arms along x. */
export function paintScarecrow(context: Context, random: Random): void {
  for (const mirrored of [true, false]) {
    context.save();
    if (mirrored) context.scale(-1, 1);
    paintArm(context, random, mirrored);
    context.restore();
  }
  // The shoulders under the hat, and the front of the coat that hangs down.
  const coat = [
    { x: -150, y: -84 },
    { x: 150, y: -84 },
    { x: 166, y: 70 },
    ...raggedEdge(random, { x: 138, y: 168 }, { x: -134, y: 164 }, 6, 42),
    { x: -166, y: 70 },
  ];
  fill(context, shade(0.36), () => {
    traceLine(
      context,
      coat.map(({ x, y }) => ({ x: x + 14, y: y + 20 })),
      0,
      true,
    );
  });
  fill(
    context,
    glow(context, { x: -90, y: -70 }, 0, 330, [
      toneColor(COAT, 7),
      toneColor(COAT, 0),
      toneColor(COAT, -9),
    ]),
    () => {
      traceLine(context, coat, 0, true);
    },
  );
  stroke(context, shade(0.34), 9, () => {
    for (const x of [-96, -40, 30, 92]) {
      context.moveTo(x, 40);
      context.quadraticCurveTo(x * 1.1, 110, x * 1.2, 168);
    }
  });
  // The collar of straw: it comes out between the coat and the hat.
  for (let one = 0; one < 9; one++) {
    const angle = 0.2 + one * 0.33;
    paintBunch(context, random, away(ORIGIN, angle, BRIM * 0.68), angle, 92, 9);
  }
  paintHat(context, random);
}

/** The direction of the long shade on the ground: to the bottom right, as the sun is low at the top left. */
export const SHADE_WAY = 0.86;

/**
 * Lays the long shade of the scarecrow on the ground, from the foot of its pole at `foot`: the pole, the two arms with
 * their rags, the coat and the head with the hat. `lean` is the turn of the scarecrow. The arms are level: their shade is
 * as long as they are and has their direction.
 */
export function layScarecrowShade(sheet: Sheet, random: Random, foot: Point, lean: number): void {
  const soft = createSheet(768, 1536, sheet.tile);
  const { context } = soft;
  const along = (far: number): Point => away(foot, SHADE_WAY, far);
  const neck = along(560);
  const head = along(742);
  // Each part is its own dark shape on a sheet of its own: where two of them meet, the shade is not darker.
  const across = SHADE_WAY + Math.PI / 2;
  const [start, end] = [away(neck, lean, -ARM - 80), away(neck, lean, ARM + 80)];
  const parts: Point[][] = [
    // The pole, and the coat that hangs around it.
    [
      away(foot, across, 17),
      away(neck, across, 17),
      away(neck, across, -17),
      away(foot, across, -17),
    ],
    [
      ...raggedEdge(random, away(along(300), across, 122), away(along(296), across, -128), 6, 44),
      away(neck, across, -112),
      away(neck, across, 112),
    ],
    // The arms are level. The rags hang down: in the shade, they point to the foot of the pole.
    [
      away(start, lean + Math.PI / 2, 15),
      ...raggedEdge(
        random,
        away(away(start, lean, 90), lean - Math.PI / 2, 60),
        away(away(end, lean, -90), lean - Math.PI / 2, 56),
        11,
        50,
      ),
      away(end, lean + Math.PI / 2, 15),
    ],
  ];
  for (const part of parts) {
    fill(context, shade(1), () => {
      traceLine(context, part, 0, true);
    });
  }
  // The head, the wide flat brim of the hat, and its crown.
  for (const [at, long, wide] of [
    [along(660), 80, 78],
    [head, 30, BRIM * 1.05],
    [along(792), 66, 84],
  ] as const) {
    fill(context, shade(1), () => {
      traceOval(context, at, long, wide, SHADE_WAY, 0);
    });
  }
  sheet.context.globalAlpha = 0.6;
  sheet.context.drawImage(soften(soft, 2.4), 0, 0, WIDTH, sheet.tile);
  sheet.context.globalAlpha = 1;
}

/** Paints a dry stalk of a sunflower that lies trampled on the ground, along x from (0, 0), with its broken leaves. */
export function paintTrampled(context: Context, random: Random, long: number): void {
  const tone: Tone = {
    hue: between(random, 34, 62),
    saturation: 24,
    lightness: between(random, 23, 31),
  };
  const knick = { x: long * between(random, 0.4, 0.65), y: between(random, -26, 26) };
  const tip = { x: long, y: knick.y + between(random, -34, 34) };
  for (const [color, wide, by] of [
    [shade(0.45), 15, 6],
    [toneColor(tone, -8), 13, 0],
    [toneColor(tone, 1), 8, -2],
    [toneColor(tone, 9, 0.55), 2.4, -4],
  ] as const) {
    stroke(context, color, wide, () => {
      traceLine(
        context,
        [ORIGIN, knick, tip].map(({ x, y }) => ({ x: x + by * 0.7, y: y + by })),
        0,
      );
    });
  }
  for (let leaf = 0; leaf < 3; leaf++) {
    const from = { x: long * (0.25 + 0.25 * leaf), y: knick.y * 0.6 };
    const angle = (leaf % 2 === 0 ? 1 : -1) * between(random, 0.5, 1.2);
    const shape = blade(from, angle, long * 0.27, 6, 20, between(random, -8, 8));
    fill(context, shade(0.36), () => {
      context.save();
      context.translate(4, 6);
      traceBlade(context, shape, 0);
      context.restore();
    });
    fill(context, toneColor(tone, -5 + 4 * facing(angle, TOP_LEFT)), () => {
      traceBlade(context, shape, 0);
    });
  }
}
