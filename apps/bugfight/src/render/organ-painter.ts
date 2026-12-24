import { ORGAN_PIPES, type OrganPipe } from "../content/dripstone-organ.ts";
import { FIELD } from "../sim/field.ts";
import { canvasOf } from "./canvas-of.ts";
import { coldLight, paintCaveSheet, paintSoftRing, paintSpot } from "./cave-sheet.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, glow, paintLump, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The painted pictures of the dripstone organ (`organ-view.ts`), from above. One large picture holds the pipes: hollow
 * dripstones that lie side by side on the floor, from the bottom edge up to their round mouths. One sheet holds the small
 * things: the crystals, the drops, the thin dripstones, the plugs, the air and the light.
 */

type Context = CanvasRenderingContext2D;

/** The picture of the pipes: the strip of the field from its bottom edge up. */
export const ORGAN_STRIP = { wide: FIELD.width, high: 420, y: -FIELD.height / 2 + 210 - 20 };

export const ORGAN_FRAMES = {
  ...{ crystal: 0, crystalLit: 1, drop: 2, ring: 3, shade: 4, spike: 5, plug: 6, dark: 7 },
} as const;
export const ORGAN_FRAME_COUNT = 8;
export const ORGAN_LIGHTS = { spot: 0, column: 1, streak: 2, crest: 3, mote: 4, ring: 5 } as const;
export const ORGAN_LIGHT_COUNT = 6;

/** Lime stone with the cold light of the cave on it: grey with a little brown. Each pipe is a little different. */
const LIME: readonly Tone[] = [
  { hue: 46, saturation: 13, lightness: 37 },
  { hue: 70, saturation: 9, lightness: 34 },
  { hue: 38, saturation: 15, lightness: 39 },
  { hue: 90, saturation: 8, lightness: 35 },
];

/** The mouth is an oval: the pipe rises a little to its end, and the camera sees into it. */
export const MOUTH_FLAT = 0.72;

/** The left and the right side of a pipe at the height `y`: it gets thinner to its mouth and swells at its rings. */
function sidesOf(pipe: OrganPipe, y: number, seed: number): { left: number; right: number } {
  const down = pipe.y - y;
  const wide = pipe.radius * (1.1 + down * 0.00055);
  const swell = Math.sin(down * 0.045 + seed) * 2.6 + Math.sin(down * 0.019 + seed * 2.3) * 3.4;
  return {
    left: pipe.x - wide - swell,
    right: pipe.x + wide + Math.sin(down * 0.041 + seed * 1.7) * 3 + swell * 0.5,
  };
}

function tracePipe(context: Context, pipe: OrganPipe, seed: number, shift: Point, grow = 0): void {
  const heights = Array.from({ length: 22 }, (_, index) => pipe.y - index * 18);
  const left = heights.map((y) => ({
    x: sidesOf(pipe, y, seed).left + shift.x - grow,
    y: -y + shift.y,
  }));
  const right = heights.map((y) => ({
    x: sidesOf(pipe, y, seed).right + shift.x + grow,
    y: -y + shift.y,
  }));
  traceLine(context, [...left.reverse(), ...right], 0, true);
}

/** One pipe: its shadow on the floor, the round body with its rings, and the mouth with a thick lip. */
function paintPipe(context: Context, pipe: OrganPipe, index: number): void {
  const random = cosmeticRandom(77 + index * 13);
  const seed = random() * 6;
  const tone = LIME[index % LIME.length] ?? { hue: 46, saturation: 13, lightness: 37 };
  const { x, radius } = pipe;
  const top = -pipe.y;
  for (const [grow, clear] of [
    [26, 0.1],
    [18, 0.14],
    [10, 0.2],
    [3, 0.26],
  ] as const) {
    fill(context, hsl(170, 30, 3, clear), () => {
      tracePipe(context, pipe, seed, { x: 16, y: 12 }, grow);
      traceOval(
        context,
        { x: x + 16, y: top + 12 },
        radius * 1.1 + grow,
        radius * MOUTH_FLAT + grow,
        0,
        0,
      );
    });
  }
  // The body is round: the light comes from the top left, and the right side is in the shade.
  const across = context.createLinearGradient(x - radius * 1.25, 0, x + radius * 1.25, 0);
  for (const [at, light] of [
    [0, -9],
    [0.16, 3],
    [0.32, 12],
    [0.5, 4],
    [0.74, -10],
    [0.92, -19],
    [1, -14],
  ] as const)
    across.addColorStop(at, toneColor(tone, light));
  fill(context, across, () => {
    tracePipe(context, pipe, seed, { x: 0, y: 0 });
  });
  context.save();
  context.beginPath();
  tracePipe(context, pipe, seed, { x: 0, y: 0 });
  context.clip();
  // The rings of the stone, one for each time that it grew: each one bends around the body.
  for (let y = top + radius * 0.9; y < 480; y += between(random, 24, 62)) {
    const bow = radius * 0.36;
    for (const [color, shift, wide] of [
      [toneColor(tone, -15, 0.3), 0, 8],
      [toneColor(tone, -18, 0.3), 1, 3.5],
      [toneColor(tone, 15, 0.26), 5, 4],
    ] as const)
      stroke(context, color, wide, () => {
        context.moveTo(x - radius * 1.4, y + shift);
        context.quadraticCurveTo(x, y + bow * 2 + shift, x + radius * 1.4, y + shift);
      });
  }
  // Flutes: the water ran down along the stone.
  for (let index_ = 0; index_ < 9; index_++) {
    const from = { x: x + between(random, -0.95, 0.95) * radius, y: between(random, top, 260) };
    const long = between(random, 60, 190);
    stroke(
      context,
      toneColor(tone, index_ % 2 === 0 ? 11 : -14, 0.22),
      between(random, 3, 8),
      () => {
        context.moveTo(from.x, from.y);
        context.bezierCurveTo(
          ...([from.x + between(random, -7, 7), from.y + long * 0.35] as const),
          ...([from.x + between(random, -7, 7), from.y + long * 0.7] as const),
          ...([from.x + between(random, -5, 5), from.y + long] as const),
        );
      },
    );
  }
  // Sinter: pale and dark spots of old water.
  for (let index_ = 0; index_ < 26; index_++) {
    const at = { x: x + between(random, -1, 1) * radius, y: between(random, top + 20, 470) };
    fill(context, toneColor(tone, random() < 0.5 ? 12 : -13, 0.16), () => {
      traceOval(context, at, between(random, 3, 13), between(random, 4, 24), 0, 0);
    });
  }
  // The body goes into the dark at the bottom edge.
  const down = context.createLinearGradient(0, 300, 0, 460);
  down.addColorStop(0, "rgba(6, 12, 12, 0)");
  down.addColorStop(1, "rgba(6, 12, 12, 0.62)");
  fill(context, down, () => {
    context.rect(x - radius * 2, 280, radius * 4, 220);
  });
  context.restore();
  // The lip: a thick ring of stone, light at the top left.
  const lip = blob(random, { x: 0, y: 0 }, radius * 1.17, 0.06, 14).map((point) => ({
    x: x + point.x,
    y: top + point.y * (MOUTH_FLAT + 0.06),
  }));
  fill(context, toneColor(tone, 2), () => {
    traceBlob(context, lip, 0);
  });
  context.save();
  context.beginPath();
  traceBlob(context, lip, 0);
  context.clip();
  fill(
    context,
    glow(context, { x: x - radius * 0.7, y: top - radius * 0.6 }, 0, radius * 1.7, [
      toneColor(tone, 24, 0.95),
      toneColor(tone, 10, 0.5),
      toneColor(tone, 0, 0),
    ]),
    () => {
      context.rect(x - radius * 1.5, top - radius * 1.5, radius * 3, radius * 3);
    },
  );
  fill(
    context,
    glow(context, { x: x + radius * 0.9, y: top + radius * 0.8 }, 0, radius * 1.3, [
      "rgba(8, 14, 13, 0.7)",
      "rgba(8, 14, 13, 0.25)",
      "rgba(8, 14, 13, 0)",
    ]),
    () => {
      context.rect(x - radius * 1.5, top - radius * 1.5, radius * 3, radius * 3);
    },
  );
  context.restore();
  // The hole: dark, with some light on its far inner wall.
  fill(context, "rgb(9, 15, 14)", () => {
    traceOval(context, { x, y: top }, radius * 0.9, radius * MOUTH_FLAT * 0.88, 0, 0);
  });
  fill(
    context,
    glow(context, { x: x + radius * 0.3, y: top + radius * 0.75 }, 0, radius * 1.05, [
      toneColor(tone, -8, 0.75),
      toneColor(tone, -18, 0.4),
      toneColor(tone, -26, 0),
    ]),
    () => {
      traceOval(context, { x, y: top }, radius * 0.88, radius * MOUTH_FLAT * 0.86, 0, 0);
    },
  );
}

/** Paints the pipes and some broken stones between them. The y axis of the painter goes down. */
export function paintOrganPipes(): HTMLCanvasElement {
  const random = cosmeticRandom(901);
  return canvasOf(ORGAN_STRIP.wide, ORGAN_STRIP.high, 1.4, (context) => {
    context.translate(0, ORGAN_STRIP.y);
    ORGAN_PIPES.forEach((pipe, index) => {
      paintPipe(context, pipe, index);
    });
    for (let index = 0; index < 8; index++) {
      const place = ORGAN_PIPES[Math.min(index, 6)];
      if (place === undefined) continue;
      const side = index === 7 ? 1 : -1;
      const size = between(random, 14, 26);
      context.save();
      context.translate(place.x + side * between(random, 92, 112), between(random, 350, 415));
      paintLump(
        context,
        blob(random, { x: 0, y: 0 }, size, 0.22, 8),
        size,
        { hue: 60, saturation: 9, lightness: 27 },
        0.4,
      );
      context.restore();
    }
  });
}

/** The points of a group of crystals: from above, they lean out from the middle to all sides. The one in the middle stands. */
const POINTS = [
  { long: 48, wide: 13, turn: 2.95 },
  { long: 62, wide: 12, turn: -2.35 },
  { long: 44, wide: 14, turn: 2.1 },
  { long: 70, wide: 14, turn: -1.45 },
  { long: 88, wide: 17, turn: 1.25 },
  { long: 58, wide: 15, turn: 0.35 },
  { long: 95, wide: 18, turn: -0.4 },
] as const;
/** The light comes from the top left. */
const TO_LIGHT = { x: -0.7, y: -0.7 };

/** A group of crystals on the floor, from above. `lit`: a light burns in it. */
export function paintCrystal(context: Context, lit: boolean): void {
  const random = cosmeticRandom(35);
  paintLump(
    context,
    blob(random, { x: 0, y: 0 }, 42, 0.2, 9),
    42,
    { hue: 60, saturation: 8, lightness: lit ? 26 : 19 },
    0.4,
  );
  const tone = lit
    ? { hue: 122, saturation: 36, lightness: 62 }
    : { hue: 150, saturation: 12, lightness: 29 };
  type Corner = readonly [number, number];
  for (const { long, wide, turn } of POINTS) {
    // A side of a crystal that looks to the light is lighter.
    const side = { x: -Math.cos(turn), y: -Math.sin(turn) };
    const light = side.x * TO_LIGHT.x + side.y * TO_LIGHT.y;
    context.save();
    context.rotate(turn);
    const facet = (color: string, corners: readonly Corner[]) => {
      fill(context, color, () => {
        for (const [x, y] of corners) context.lineTo(x * wide, -y * long);
        context.closePath();
      });
    };
    fill(context, "rgba(4, 9, 8, 0.32)", () => {
      traceOval(context, { x: 5, y: -long * 0.5 + 5 }, wide * 1.15, long * 0.52, 0, 0);
    });
    const left: Corner[] = [
      [-0.55, 0.05],
      [-1, 0.72],
      [0, 1.02],
      [0.05, 0.6],
      [0.02, 0.05],
    ];
    const right: Corner[] = [
      [0.02, 0.05],
      [0.05, 0.6],
      [0, 1.02],
      [1, 0.7],
      [0.55, 0.05],
    ];
    facet(toneColor(tone, light * 14), left);
    facet(toneColor(tone, -light * 14), right);
    // The bright tip.
    facet(toneColor(tone, 15 + light * 8, 0.75), [
      [-1, 0.72],
      [0, 1.02],
      [0.05, 0.6],
    ]);
    context.restore();
  }
  const top = (color: string, corners: readonly Corner[]) => {
    fill(context, color, () => {
      for (const [x, y] of corners) context.lineTo(x, y);
      context.closePath();
    });
  };
  // The crystal in the middle stands: the camera sees its six faces around its tip.
  const ring = Array.from({ length: 6 }, (_, index): Corner => {
    const angle = 0.3 + (index * Math.PI) / 3;
    return [Math.cos(angle) * 23, Math.sin(angle) * 23];
  });
  ring.forEach((corner, index) => {
    const next = ring[(index + 1) % 6] ?? corner;
    const angle = 0.3 + ((index + 0.5) * Math.PI) / 3;
    const light = Math.cos(angle) * TO_LIGHT.x + Math.sin(angle) * TO_LIGHT.y;
    top(toneColor(tone, 6 + light * 15), [[-2, -3], corner, next]);
  });
  if (lit) paintSpot(context, 80, [coldLight(0.42, 92), coldLight(0.12, 84), coldLight(0, 80)]);
}

/** A drop of water from above: a bead with a glint. */
function paintBead(context: Context): void {
  paintSpot(
    context,
    70,
    [
      "rgba(206, 226, 210, 0.92)",
      "rgba(142, 178, 160, 0.9)",
      "rgba(72, 108, 98, 0.86)",
      "rgba(40, 66, 60, 0)",
    ],
    { x: 0, y: 0 },
  );
  fill(context, "rgba(244, 252, 240, 0.95)", () => {
    traceOval(context, { x: -22, y: -26 }, 15, 10, -0.6, 0);
  });
}

/** The thin dripstone that falls: the camera looks at its broken root, its tip points down to the floor. */
function paintSpike(context: Context): void {
  const random = cosmeticRandom(66);
  const tone = { hue: 46, saturation: 14, lightness: 44 };
  for (const [size, light] of [
    [84, -14],
    [66, -4],
    [46, 5],
    [28, 13],
  ] as const) {
    const ring = blob(random, { x: -(84 - size) * 0.1, y: -(84 - size) * 0.1 }, size, 0.09, 12);
    fill(
      context,
      glow(context, { x: -size * 0.5, y: -size * 0.5 }, 0, size * 1.7, [
        toneColor(tone, light + 13),
        toneColor(tone, light),
        toneColor(tone, light - 17),
      ]),
      () => {
        traceBlob(context, ring, 0);
      },
    );
  }
  fill(context, "rgba(20, 22, 18, 0.75)", () => {
    traceOval(context, { x: -7, y: -7 }, 8, 7, 0, 0);
  });
}

/** The plug: the broken end of a dripstone that sticks out of a mouth. */
function paintPlug(context: Context): void {
  const random = cosmeticRandom(12);
  paintLump(
    context,
    blob(random, { x: 0, y: 0 }, 72, 0.13, 10),
    72,
    { hue: 40, saturation: 17, lightness: 45 },
    0.9,
  );
  stroke(context, "rgba(24, 22, 16, 0.5)", 4, () => {
    context.moveTo(-34, -30);
    context.lineTo(-8, -6);
    context.lineTo(-18, 18);
    context.lineTo(12, 44);
    context.moveTo(-8, -6);
    context.lineTo(36, -18);
  });
}

/** The small things that hide what is under them. */
export function paintOrganThings(): HTMLCanvasElement {
  return paintCaveSheet(1.1, [
    (context) => {
      paintCrystal(context, false);
    },
    (context) => {
      paintCrystal(context, true);
    },
    paintBead,
    paintSoftRing,
    (context) => {
      paintSpot(context, 98, [
        "rgba(4, 8, 8, 0.8)",
        "rgba(4, 8, 8, 0.72)",
        "rgba(4, 8, 8, 0.3)",
        "rgba(4, 8, 8, 0)",
      ]);
    },
    paintSpike,
    paintPlug,
    // The edge of the shade of a dripstone: pale pink, because it hurts.
    (context) => {
      const parts = [0, 0, 0, 0, 0, 0, 0, 0.05, 0.16, 0.5, 0.75, 0.2, 0];
      paintSpot(
        context,
        98,
        parts.map((part) => hsl(338, 60, 70, part)),
      );
    },
  ]);
}

/** The light and the air: they make what is under them brighter. */
export function paintOrganLights(): HTMLCanvasElement {
  const soft = (context: Context, wide: number, high: number, strength: number) => {
    // Many ovals with little light: a soft streak without a filter.
    for (let index = 0; index < 14; index++) {
      const part = 1 - index / 14;
      fill(context, coldLight(strength / 14, 82), () => {
        traceOval(context, { x: 0, y: 0 }, wide * part, high * (0.55 + 0.45 * part), 0, 0);
      });
    }
  };
  return paintCaveSheet(1, [
    (context) => {
      paintSpot(context, 98, [coldLight(0.95), coldLight(0.5), coldLight(0.18), coldLight(0)]);
    },
    // The column of air: soft at its sides, brightest at its front (the top edge), fading to its foot.
    (context) => {
      for (let index = 0; index < 20; index++) {
        const half = 96 * (1 - index / 20);
        const up = context.createLinearGradient(0, -98, 0, 98);
        up.addColorStop(0, coldLight(0));
        up.addColorStop(0.09, coldLight(0.075, 84));
        up.addColorStop(0.35, coldLight(0.045, 80));
        up.addColorStop(0.7, coldLight(0.022, 78));
        up.addColorStop(1, coldLight(0, 76));
        fill(context, up, () => {
          context.roundRect(-half, -98 + half * 0.12, half * 2, 196, half * 0.7);
        });
      }
    },
    (context) => {
      soft(context, 34, 96, 0.9);
    },
    // A piece of the crest of a wave. Its sides fade out, so that a row of pieces is one smooth line.
    (context) => {
      for (let column = -98; column < 98; column += 4) {
        const side = Math.cos(((column + 2) / 98) * (Math.PI / 2)) ** 2;
        const down = context.createLinearGradient(0, -60, 0, 90);
        down.addColorStop(0, coldLight(0));
        down.addColorStop(0.1, coldLight(0.85 * side, 86));
        down.addColorStop(0.3, coldLight(0.34 * side, 80));
        down.addColorStop(1, coldLight(0, 76));
        fill(context, down, () => {
          context.rect(column, -98, 4, 196);
        });
      }
    },
    (context) => {
      paintSpot(context, 60, [coldLight(1, 94), coldLight(0.7, 84), coldLight(0.1), coldLight(0)]);
    },
    paintSoftRing,
  ]);
}
