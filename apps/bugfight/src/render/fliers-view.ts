import {
  CanvasTexture,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  NoColorSpace,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three";
import { FIELD } from "../sim/field.ts";
import {
  flierAt,
  flierInField,
  FLIER_MARKS,
  FLIER_TONES,
  type ButterflyLook,
  type FlierLook,
  type Fliers,
} from "./fliers.ts";
import { context2d, fill, glow, traceBlob, traceOval } from "./paint-canvas.ts";
import { FULL, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { LAYER } from "./stage.ts";
import { TO_LINEAR } from "./glsl.ts";

/**
 * The small insects that fly low over the ground of a scene, all in one mesh (one draw call): first the shadows of
 * all fliers, then the fliers. They are in front of the floor, the things on it and the walkers, and behind the near
 * layer, the haze and all figures and shots. They are soft, dull and pale: scenery, not enemies.
 */
export type FliersView = {
  object: InstancedMesh;
  /**
   * Puts the fliers and their shadows at their places. `time` is the time of the background in seconds: the fliers fly
   * for this time. `travel` is the way of the floor, as seconds at its full speed: in the arena of a boss the floor
   * stops, the shadows stop with it, and the fliers fly on. `high` is the height of the field: from the side, it is higher.
   */
  update: (time: number, travel: number, high?: number) => void;
  dispose: () => void;
};

/** The side of the square of a dragonfly, in field units: its wings reach to the edges, its body is nearly as long. */
export const DRAGONFLY_SIZE = 60;
/** The side of the square of a moth, in field units. */
export const MOTH_SIZE = 40;

/** A picture of the sheet: the picture of a look, or a shadow. */
type Picture = FlierLook | "dragonfly-shadow" | "moth-shadow" | "butterfly-shadow" | "round-shadow";

/** The number of pixels of one picture: square. */
const CELL = 128;
/**
 * The pictures in the order of the sheet: the ten looks and four shadows. The sheet has room for 16: its width is a
 * power of two (2048 pixels), for the smaller copies (mipmaps).
 */
const PICTURES: Picture[] = [
  "darter",
  "chaser",
  "pale-moth",
  "brown-moth",
  "cabbage-white",
  "speckled-wood",
  "red-admiral",
  "bumblebee",
  "house-fly",
  "gnat",
  "dragonfly-shadow",
  "moth-shadow",
  "butterfly-shadow",
  "round-shadow",
];
const SHEET_CELLS = 16;

/** The place of a picture in the sheet. */
function cellOf(picture: Picture): number {
  return PICTURES.indexOf(picture);
}

/**
 * Half the width of the body in each picture, as a part of the picture: the wings are outside of it. Only the wings get
 * narrower when they beat. 0.5: the picture never gets narrower.
 */
const BODIES: Record<Picture, number> = {
  darter: 0.06,
  chaser: 0.06,
  "pale-moth": 0.055,
  "brown-moth": 0.055,
  "cabbage-white": 0.04,
  "speckled-wood": 0.04,
  "red-admiral": 0.04,
  bumblebee: 0.125,
  "house-fly": 0.075,
  gnat: 0.11,
  "dragonfly-shadow": 0.08,
  "moth-shadow": 0.06,
  "butterfly-shadow": 0.045,
  "round-shadow": 0.5,
};

/**
 * How each look shows: the side of its square in field units, how strongly it shows (0 to 1: it is never fully there,
 * it is under the haze and out of focus), the picture of its shadow, how dark its shadow is (a part of
 * `SHADOW_OPACITY`), and the size of the picture of its shadow (a part of its size: the round shadow fills more of its
 * picture than a small fly fills of its picture).
 */
export const LOOKS: Record<
  FlierLook,
  { size: number; opacity: number; shadow: Picture; shade: number; spread: number }
> = {
  darter: { size: DRAGONFLY_SIZE, opacity: 0.9, shadow: "dragonfly-shadow", shade: 1, spread: 1 },
  chaser: { size: DRAGONFLY_SIZE, opacity: 0.9, shadow: "dragonfly-shadow", shade: 1, spread: 1 },
  "pale-moth": { size: MOTH_SIZE, opacity: 0.85, shadow: "moth-shadow", shade: 1, spread: 1 },
  "brown-moth": { size: MOTH_SIZE, opacity: 0.85, shadow: "moth-shadow", shade: 1, spread: 1 },
  "cabbage-white": { size: 62, opacity: 0.85, shadow: "butterfly-shadow", shade: 0.8, spread: 1 },
  "speckled-wood": { size: 58, opacity: 0.85, shadow: "butterfly-shadow", shade: 0.8, spread: 1 },
  "red-admiral": { size: 70, opacity: 0.85, shadow: "butterfly-shadow", shade: 0.8, spread: 1 },
  bumblebee: { size: 70, opacity: 0.9, shadow: "round-shadow", shade: 0.8, spread: 0.6 },
  "house-fly": { size: 56, opacity: 0.9, shadow: "round-shadow", shade: 0.7, spread: 0.4 },
  gnat: { size: 20, opacity: 0.85, shadow: "round-shadow", shade: 0.5, spread: 0.5 },
};

/** How dark the shadow of a flier at the height 0 is. A higher flier casts a larger, fainter shadow. */
const SHADOW_OPACITY = 0.7;

// The picture of one instance is a cell of the sheet. `flap` makes its wings narrower: from above, a wing that beats
// up or down looks shorter. The body in the middle (`bodies`, for each picture) keeps its width.
const VERTEX = `
  attribute float cell;
  attribute float opacity;
  attribute float flap;
  uniform float bodies[${SHEET_CELLS.toFixed(0)}];
  varying vec2 vUv;
  varying float vCell;
  varying float vOpacity;
  varying float vFlap;
  varying float vBody;
  void main() {
    vUv = uv;
    vCell = cell;
    vOpacity = opacity;
    vFlap = flap;
    vBody = bodies[int(cell + 0.5)];
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

// The same color conversion as the painted layers: the picture has its colors multiplied by its alpha.
const FRAGMENT = `
  uniform sampler2D map;
  varying vec2 vUv;
  varying float vCell;
  varying float vOpacity;
  varying float vFlap;
  varying float vBody;
  ${TO_LINEAR}
  void main() {
    float side = vUv.x - 0.5;
    float away = abs(side);
    float x = away < vBody ? away : vBody + (away - vBody) / max(vFlap, 0.05);
    if (x > 0.49) discard;
    vec2 uv = vec2((vCell + 0.5 + sign(side) * x) / ${SHEET_CELLS.toFixed(1)}, vUv.y);
    vec4 paint = texture2D(map, uv);
    vec3 color = toLinear(paint.rgb / max(paint.a, 0.001));
    float alpha = paint.a * vOpacity;
    gl_FragColor = vec4(color * alpha, alpha);
    #include <colorspace_fragment>
  }
`;

/** The x of a point in a picture, mirrored to the other side of the middle. */
const mirrored = (points: Point[]): Point[] =>
  points.map((point) => ({ x: CELL - point.x, y: point.y }));

/** The outline of the right forewing and the right hind wing of a dragonfly, in pixels of a picture. Head up. */
const DRAGONFLY_WINGS: Point[][] = [
  [
    { x: 66, y: 42 },
    { x: 92, y: 33 },
    { x: 121, y: 33 },
    { x: 124, y: 40 },
    { x: 96, y: 47 },
    { x: 68, y: 48 },
  ],
  [
    { x: 66, y: 50 },
    { x: 94, y: 49 },
    { x: 122, y: 53 },
    { x: 120, y: 62 },
    { x: 92, y: 64 },
    { x: 70, y: 60 },
  ],
];

/** The outline of the right forewing and the right hind wing of a moth, in pixels of a picture. Head up. */
const MOTH_WINGS: Point[][] = [
  [
    { x: 66, y: 40 },
    { x: 96, y: 30 },
    { x: 122, y: 36 },
    { x: 116, y: 58 },
    { x: 94, y: 72 },
    { x: 70, y: 64 },
  ],
  [
    { x: 67, y: 60 },
    { x: 96, y: 66 },
    { x: 104, y: 84 },
    { x: 86, y: 98 },
    { x: 70, y: 84 },
  ],
];

/** A part of a body with volume: lit at its top left, in shade at its bottom right. No dark outline. */
function paintLump(
  context: CanvasRenderingContext2D,
  tone: Tone,
  center: Point,
  radiusX: number,
  radiusY: number,
): void {
  const light = { x: center.x - radiusX * 0.4, y: center.y - radiusY * 0.45 };
  fill(
    context,
    glow(context, light, 0, Math.max(radiusX, radiusY) * 1.9, [
      toneColor(tone, 14),
      toneColor(tone, 0),
      toneColor(tone, -16),
    ]),
    () => {
      traceOval(context, center, radiusX, radiusY, 0, 0);
    },
  );
}

/**
 * Paints a dragonfly into its picture, head up: four wings as a pale blur (they beat too fast to see), a thorax, a
 * head with large eyes and a long thin abdomen. All of it is a little out of focus.
 */
function paintDragonfly(context: CanvasRenderingContext2D, left: number, tone: Tone): void {
  context.save();
  context.translate(left, 0);
  context.filter = "blur(3px)";
  fill(context, hsl(190, 16, 84, 0.34), () => {
    for (const wing of DRAGONFLY_WINGS) {
      traceBlob(context, wing, 0);
      traceBlob(context, mirrored(wing), 0);
    }
  });
  // The front edge of each wing catches a little more light.
  fill(context, hsl(190, 12, 90, 0.16), () => {
    traceOval(context, { x: 96, y: 37 }, 24, 3, -0.08, 0);
    traceOval(context, { x: 32, y: 37 }, 24, 3, 0.08, 0);
  });
  context.filter = "blur(1.2px)";
  // The abdomen: a row of segments that get a little thinner to the end.
  for (let segment = 0; segment < 9; segment++) {
    const y = 64 + segment * 6.4;
    paintLump(context, tone, { x: 64, y }, 4.6 - segment * 0.18, 4.6);
  }
  paintLump(context, tone, { x: 64, y: 47 }, 7, 9);
  // The eyes: two large round eyes that nearly touch.
  paintLump(context, { ...tone, lightness: tone.lightness - 6 }, { x: 60, y: 34 }, 5, 5);
  paintLump(context, { ...tone, lightness: tone.lightness - 6 }, { x: 68, y: 34 }, 5, 5);
  context.filter = "none";
  context.restore();
}

/**
 * Paints a moth into its picture, head up: broad dusty wings with a darker band, a furry body and short antennas.
 * All of it is a little out of focus.
 */
function paintMoth(context: CanvasRenderingContext2D, left: number, tone: Tone): void {
  context.save();
  context.translate(left, 0);
  context.filter = "blur(2px)";
  const [fore = [], hind = []] = MOTH_WINGS;
  fill(context, toneColor(tone, -6, 0.9), () => {
    traceBlob(context, hind, 0);
    traceBlob(context, mirrored(hind), 0);
  });
  // The forewings are lit at the top left and darker to the bottom right.
  fill(
    context,
    glow(context, { x: 40, y: 34 }, 0, 100, [
      toneColor(tone, 10, 0.95),
      toneColor(tone, 0, 0.95),
      toneColor(tone, -10, 0.95),
    ]),
    () => {
      traceBlob(context, fore, 0);
      traceBlob(context, mirrored(fore), 0);
    },
  );
  // A soft darker band across each forewing.
  fill(context, toneColor(tone, -14, 0.45), () => {
    traceOval(context, { x: 94, y: 52 }, 18, 5, 0.45, 0);
    traceOval(context, { x: 34, y: 52 }, 18, 5, -0.45, 0);
  });
  context.filter = "blur(1.2px)";
  paintLump(context, tone, { x: 64, y: 66 }, 5.5, 14);
  paintLump(context, { ...tone, lightness: tone.lightness + 4 }, { x: 64, y: 50 }, 7, 10);
  paintLump(context, tone, { x: 64, y: 38 }, 5, 4.5);
  context.strokeStyle = toneColor(tone, -8, 0.8);
  context.lineWidth = 1.6;
  context.beginPath();
  context.moveTo(61, 35);
  context.quadraticCurveTo(56, 26, 50, 22);
  context.moveTo(67, 35);
  context.quadraticCurveTo(72, 26, 78, 22);
  context.stroke();
  context.filter = "none";
  context.restore();
}

/** Paints the soft shadow of a flier: the shape of its wings and its body, dark and much blurred. */
function paintShadow(
  context: CanvasRenderingContext2D,
  left: number,
  wings: Point[][],
  body: number,
): void {
  context.save();
  context.translate(left, 0);
  context.filter = "blur(3px)";
  // The wings let some light through: their shadow is fainter than the shadow of the body.
  fill(context, hsl(220, 30, 3, 0.45), () => {
    for (const wing of wings) {
      traceBlob(context, wing, 0);
      traceBlob(context, mirrored(wing), 0);
    }
  });
  fill(context, hsl(220, 30, 3, 1), () => {
    traceOval(context, { x: 64, y: 40 + body / 2 }, 9, body / 2, 0, 0);
  });
  context.filter = "none";
  context.restore();
}

/** Paints a part of a picture, clipped to the outlines: a band or a spot that stays on a wing or on the body. */
function clipped(context: CanvasRenderingContext2D, outlines: () => void, paint: () => void): void {
  context.save();
  context.beginPath();
  outlines();
  context.clip();
  paint();
  context.restore();
}

/** The outline of the right forewing and the right hind wing of a butterfly, spread, in pixels of a picture. Head up. */
const BUTTERFLY_WINGS: Point[][] = [
  [
    { x: 66, y: 48 },
    { x: 80, y: 30 },
    { x: 100, y: 18 },
    { x: 120, y: 20 },
    { x: 124, y: 32 },
    { x: 114, y: 50 },
    { x: 92, y: 60 },
    { x: 70, y: 58 },
  ],
  [
    { x: 67, y: 58 },
    { x: 90, y: 60 },
    { x: 108, y: 70 },
    { x: 110, y: 88 },
    { x: 96, y: 104 },
    { x: 78, y: 102 },
    { x: 68, y: 84 },
  ],
];

/** The marks of each butterfly on its right wings, in pixels of a picture: spots of a color, as ovals. */
type WingMark = { center: Point; radiusX: number; radiusY: number; angle: number; tone: number };

const BUTTERFLY_MARKS: Record<ButterflyLook, { fore: WingMark[]; hind: WingMark[] }> = {
  // The gray tip of each forewing, and one gray spot.
  "cabbage-white": {
    fore: [
      { center: { x: 120, y: 24 }, radiusX: 16, radiusY: 12, angle: 0.3, tone: 0 },
      { center: { x: 100, y: 42 }, radiusX: 4, radiusY: 4, angle: 0, tone: 0 },
    ],
    hind: [],
  },
  // Pale spots all over, and a small eye near the tip of each forewing.
  "speckled-wood": {
    fore: [
      { center: { x: 100, y: 30 }, radiusX: 4, radiusY: 3.5, angle: 0, tone: 0 },
      { center: { x: 110, y: 38 }, radiusX: 3.5, radiusY: 3, angle: 0, tone: 0 },
      { center: { x: 92, y: 44 }, radiusX: 5, radiusY: 4, angle: 0.4, tone: 0 },
      { center: { x: 84, y: 36 }, radiusX: 3, radiusY: 3, angle: 0, tone: 0 },
    ],
    hind: [
      { center: { x: 96, y: 76 }, radiusX: 4, radiusY: 4, angle: 0, tone: 0 },
      { center: { x: 88, y: 88 }, radiusX: 3.5, radiusY: 3.5, angle: 0, tone: 0 },
      { center: { x: 101, y: 91 }, radiusX: 3, radiusY: 3, angle: 0, tone: 0 },
    ],
  },
  // A muted rust band across each forewing and along the edge of each hind wing, and pale spots at the tips.
  "red-admiral": {
    fore: [
      { center: { x: 98, y: 40 }, radiusX: 19, radiusY: 5.5, angle: 0.55, tone: 0 },
      { center: { x: 116, y: 26 }, radiusX: 2.6, radiusY: 2.6, angle: 0, tone: 1 },
      { center: { x: 108, y: 22 }, radiusX: 2, radiusY: 2, angle: 0, tone: 1 },
      { center: { x: 120, y: 33 }, radiusX: 2, radiusY: 2, angle: 0, tone: 1 },
    ],
    hind: [{ center: { x: 98, y: 100 }, radiusX: 20, radiusY: 6, angle: -0.55, tone: 0 }],
  },
};

/** Adds an oval, and its mirror on the other side of the middle. */
function traceMarks(context: CanvasRenderingContext2D, marks: WingMark[]): void {
  for (const mark of marks) {
    traceOval(context, mark.center, mark.radiusX, mark.radiusY, mark.angle, 0);
    traceOval(
      context,
      { x: CELL - mark.center.x, y: mark.center.y },
      mark.radiusX,
      mark.radiusY,
      -mark.angle,
      0,
    );
  }
}

/** Adds the outlines of wings on both sides. */
function traceWings(context: CanvasRenderingContext2D, wings: Point[][]): void {
  for (const wing of wings) {
    traceBlob(context, wing, 0);
    traceBlob(context, mirrored(wing), 0);
  }
}

/**
 * Paints a butterfly into its picture, head up, with its wings spread: the hind wings, the forewings lit at the top
 * left, the marks of its kind, a thin body and two antennas with small clubs. All of it is a little out of focus.
 */
function paintButterfly(
  context: CanvasRenderingContext2D,
  left: number,
  look: ButterflyLook,
): void {
  const tone = FLIER_TONES[look];
  const marks = FLIER_MARKS[look];
  const [fore = [], hind = []] = BUTTERFLY_WINGS;
  context.save();
  context.translate(left, 0);
  context.filter = "blur(1.4px)";
  fill(context, toneColor(tone, -5, 0.95), () => {
    traceWings(context, [hind]);
  });
  fill(
    context,
    glow(context, { x: 34, y: 22 }, 0, 120, [
      toneColor(tone, 8, 0.95),
      toneColor(tone, 0, 0.95),
      toneColor(tone, -8, 0.95),
    ]),
    () => {
      traceWings(context, [fore]);
    },
  );
  const { fore: foreMarks, hind: hindMarks } = BUTTERFLY_MARKS[look];
  for (const [wing, wingMarks] of [
    [fore, foreMarks],
    [hind, hindMarks],
  ] as const) {
    clipped(
      context,
      () => {
        traceWings(context, [wing]);
      },
      () => {
        marks.forEach((mark, index) => {
          fill(context, toneColor(mark, 0, 0.9), () => {
            traceMarks(
              context,
              wingMarks.filter((one) => one.tone === index),
            );
          });
        });
      },
    );
  }
  if (look === "speckled-wood") {
    // The small eye near the tip: a dark dot with a pale middle.
    fill(context, toneColor(tone, -16), () => {
      traceMarks(context, [
        { center: { x: 116, y: 30 }, radiusX: 3, radiusY: 3, angle: 0, tone: 0 },
      ]);
    });
  }
  context.filter = "blur(1px)";
  const body = { ...tone, lightness: Math.min(tone.lightness, 30) };
  paintLump(context, body, { x: 64, y: 74 }, 3.2, 14);
  paintLump(context, body, { x: 64, y: 54 }, 4.5, 7);
  paintLump(context, body, { x: 64, y: 44 }, 3.2, 3.2);
  context.strokeStyle = toneColor(body, 0, 0.8);
  context.lineWidth = 1.2;
  context.beginPath();
  context.moveTo(62, 42);
  context.lineTo(56, 24);
  context.moveTo(66, 42);
  context.lineTo(72, 24);
  context.stroke();
  fill(context, toneColor(body, 0, 0.9), () => {
    traceOval(context, { x: 56, y: 24 }, 1.6, 1.6, 0, 0);
    traceOval(context, { x: 72, y: 24 }, 1.6, 1.6, 0, 0);
  });
  context.filter = "none";
  context.restore();
}

/**
 * Paints a bumblebee into its picture, head up: two small pale wings, and a round, fuzzy, dark body with one muted
 * ochre band on the thorax and one on the abdomen, and a buff tail. It is round and dull: not slim and striped black
 * and yellow as a wasp or a hornet.
 */
function paintBumblebee(context: CanvasRenderingContext2D, left: number): void {
  const tone = FLIER_TONES.bumblebee;
  const [band = tone, tail = tone] = FLIER_MARKS.bumblebee;
  context.save();
  context.translate(left, 0);
  context.filter = "blur(2px)";
  fill(context, hsl(200, 10, 80, 0.35), () => {
    traceOval(context, { x: 86, y: 56 }, 18, 7, 0.4, 0);
    traceOval(context, { x: 42, y: 56 }, 18, 7, -0.4, 0);
  });
  context.filter = "blur(1.5px)";
  const abdomen = { x: 64, y: 76 };
  const thorax = { x: 64, y: 54 };
  paintLump(context, tone, abdomen, 15, 17);
  clipped(
    context,
    () => {
      traceOval(context, abdomen, 15, 17, 0, 0);
    },
    () => {
      fill(context, toneColor(band, 0, 0.85), () => {
        traceOval(context, { x: 64, y: 70 }, 16, 4, 0, 0);
      });
      fill(context, toneColor(tail, 0, 0.9), () => {
        traceOval(context, { x: 64, y: 92 }, 14, 7, 0, 0);
      });
    },
  );
  paintLump(context, tone, thorax, 13, 11);
  clipped(
    context,
    () => {
      traceOval(context, thorax, 13, 11, 0, 0);
    },
    () => {
      fill(context, toneColor(band, 0, 0.85), () => {
        traceOval(context, { x: 64, y: 46 }, 14, 4.5, 0, 0);
      });
    },
  );
  paintLump(context, tone, { x: 64, y: 38 }, 7.5, 6);
  // The fur: short hairs all around the edge of the body.
  context.strokeStyle = toneColor(tone, 4, 0.6);
  context.lineWidth = 1.2;
  context.beginPath();
  for (const [center, radiusX, radiusY] of [
    [abdomen, 15, 17],
    [thorax, 13, 11],
  ] as const) {
    for (let angle = 0; angle < FULL; angle += 0.22) {
      const x = center.x + Math.cos(angle) * radiusX;
      const y = center.y + Math.sin(angle) * radiusY;
      context.moveTo(x, y);
      context.lineTo(x + Math.cos(angle) * 2.5, y + Math.sin(angle) * 2.5);
    }
  }
  context.stroke();
  context.filter = "none";
  context.restore();
}

/** The outline of the right wing of a house fly, swept back, in pixels of a picture. Head up. */
const FLY_WING: Point[] = [
  { x: 68, y: 52 },
  { x: 90, y: 62 },
  { x: 100, y: 76 },
  { x: 92, y: 84 },
  { x: 76, y: 74 },
  { x: 68, y: 60 },
];

/**
 * Paints a house fly into its picture, head up: two pale wings swept back, a gray thorax with dark stripes, a gray
 * abdomen, and a head with two large, dull red brown eyes. It is compact: not long and thin as a mosquito.
 */
function paintHouseFly(context: CanvasRenderingContext2D, left: number): void {
  const tone = FLIER_TONES["house-fly"];
  const [eyes = tone, stripes = tone] = FLIER_MARKS["house-fly"];
  context.save();
  context.translate(left, 0);
  context.filter = "blur(1.5px)";
  fill(context, hsl(210, 10, 78, 0.35), () => {
    traceWings(context, [FLY_WING]);
  });
  context.filter = "blur(1.2px)";
  paintLump(context, tone, { x: 64, y: 70 }, 8, 11);
  const thorax = { x: 64, y: 53 };
  paintLump(context, tone, thorax, 8.5, 8.5);
  clipped(
    context,
    () => {
      traceOval(context, thorax, 8.5, 8.5, 0, 0);
    },
    () => {
      context.strokeStyle = toneColor(stripes, 0, 0.7);
      context.lineWidth = 1.3;
      context.beginPath();
      for (const x of [60, 63, 65, 68]) {
        context.moveTo(x, 45);
        context.lineTo(x, 61);
      }
      context.stroke();
    },
  );
  paintLump(context, tone, { x: 64, y: 42 }, 8.5, 5);
  paintLump(context, eyes, { x: 59.5, y: 41 }, 4.5, 5);
  paintLump(context, eyes, { x: 68.5, y: 41 }, 4.5, 5);
  context.filter = "none";
  context.restore();
}

/** Paints a gnat into its picture, head up: a thin dark body and two faint wings. On the screen, it is a dark speck. */
function paintGnat(context: CanvasRenderingContext2D, left: number): void {
  const tone = FLIER_TONES.gnat;
  context.save();
  context.translate(left, 0);
  context.filter = "blur(2.5px)";
  // The wings are very faint: a pale speck looks like a dot of dust or a grain of pollen. A gnat is a dark speck.
  fill(context, hsl(200, 8, 66, 0.16), () => {
    traceOval(context, { x: 84, y: 56 }, 16, 6, 0.3, 0);
    traceOval(context, { x: 44, y: 56 }, 16, 6, -0.3, 0);
  });
  paintLump(context, tone, { x: 64, y: 76 }, 11, 28);
  paintLump(context, tone, { x: 64, y: 48 }, 13, 13);
  paintLump(context, tone, { x: 64, y: 32 }, 8, 8);
  context.filter = "none";
  context.restore();
}

/** Paints a soft round shadow: for a small flier, its shape does not show. */
function paintRoundShadow(context: CanvasRenderingContext2D, left: number): void {
  context.save();
  context.translate(left, 0);
  context.filter = "blur(6px)";
  fill(context, hsl(220, 30, 3, 1), () => {
    traceOval(context, { x: 64, y: 64 }, 32, 34, 0, 0);
  });
  context.filter = "none";
  context.restore();
}

/** Paints the sheet of all pictures of the fliers. */
function fliersSheet(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CELL * SHEET_CELLS;
  canvas.height = CELL;
  const context = context2d(canvas);
  const at = (picture: Picture) => cellOf(picture) * CELL;
  paintDragonfly(context, at("darter"), FLIER_TONES.darter);
  paintDragonfly(context, at("chaser"), FLIER_TONES.chaser);
  paintMoth(context, at("pale-moth"), FLIER_TONES["pale-moth"]);
  paintMoth(context, at("brown-moth"), FLIER_TONES["brown-moth"]);
  for (const look of ["cabbage-white", "speckled-wood", "red-admiral"] as const) {
    paintButterfly(context, at(look), look);
  }
  paintBumblebee(context, at("bumblebee"));
  paintHouseFly(context, at("house-fly"));
  paintGnat(context, at("gnat"));
  paintShadow(context, at("dragonfly-shadow"), DRAGONFLY_WINGS, 82);
  paintShadow(context, at("moth-shadow"), MOTH_WINGS, 46);
  paintShadow(context, at("butterfly-shadow"), BUTTERFLY_WINGS, 60);
  paintRoundShadow(context, at("round-shadow"));
  return canvas;
}

/** Makes the mesh of the fliers and their shadows. */
export function createFliersView(fliers: Fliers): FliersView {
  const texture = new CanvasTexture(fliersSheet());
  texture.colorSpace = NoColorSpace;
  texture.premultiplyAlpha = true;
  // A flier is smaller on the screen than its picture: it needs the smaller copies (mipmaps), else it flickers.
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  const geometry = new PlaneGeometry(1, 1);
  // Each flier has a shadow: two instances.
  const most = fliers.fliers.length * 2;
  const cells = new InstancedBufferAttribute(new Float32Array(most), 1);
  const opacities = new InstancedBufferAttribute(new Float32Array(most), 1);
  const flaps = new InstancedBufferAttribute(new Float32Array(most), 1);
  for (const attribute of [cells, opacities, flaps]) attribute.setUsage(DynamicDrawUsage);
  geometry.setAttribute("cell", cells);
  geometry.setAttribute("opacity", opacities);
  geometry.setAttribute("flap", flaps);
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    uniforms: {
      map: { value: texture },
      bodies: {
        value: Array.from({ length: SHEET_CELLS }, (_, cell) => {
          const picture = PICTURES[cell];
          return picture === undefined ? 0.5 : BODIES[picture];
        }),
      },
    },
  });
  const mesh = new InstancedMesh(geometry, material, most);
  mesh.name = "fliers";
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.position.z = LAYER.fliers;
  mesh.count = 0;

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const zAxis = new Vector3(0, 0, 1);
  const place = new Vector3();
  const scale = new Vector3();
  /** Fliers and shadows out of the field by more than this are not drawn. */
  const margin = DRAGONFLY_SIZE * 1.5;
  const inField = (at: Point, high: number) =>
    at.y >= -FIELD.height / 2 - margin &&
    at.y <= high - FIELD.height / 2 + margin &&
    Math.abs(at.x) <= FIELD.width / 2 + margin;

  /** Adds one picture at the index `index`: a flier or a shadow. */
  const put = (
    index: number,
    at: Point,
    angle: number,
    size: number,
    cell: number,
    look: { opacity: number; flap: number },
  ) => {
    place.set(at.x, at.y, 0);
    // The floor has its y down and the field has its y up. The head of the picture points up in the field.
    turn.setFromAxisAngle(zAxis, -angle - Math.PI / 2);
    scale.set(size, size, 1);
    matrix.compose(place, turn, scale);
    mesh.setMatrixAt(index, matrix);
    cells.setX(index, cell);
    opacities.setX(index, look.opacity);
    flaps.setX(index, look.flap);
  };

  return {
    object: mesh,
    update(time, travel, high = FIELD.height) {
      const poses = fliers.fliers.map((flier) => {
        const pose = flierAt(flier, time, fliers.light);
        return { pose, field: flierInField(pose, travel, fliers) };
      });
      let count = 0;
      // The shadows first: the fliers are over them.
      for (const { pose, field } of poses) {
        if (!inField(field.shadow, high)) continue;
        const look = LOOKS[pose.look];
        put(
          count,
          field.shadow,
          pose.angle,
          look.size * look.spread * (1 + 0.25 * pose.height),
          cellOf(look.shadow),
          { opacity: SHADOW_OPACITY * look.shade * (1 - 0.4 * pose.height), flap: pose.flap },
        );
        count += 1;
      }
      for (const { pose, field } of poses) {
        if (!inField(field.body, high)) continue;
        const look = LOOKS[pose.look];
        put(count, field.body, pose.angle, look.size, cellOf(pose.look), {
          opacity: look.opacity,
          flap: pose.flap,
        });
        count += 1;
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      cells.needsUpdate = true;
      opacities.needsUpdate = true;
      flaps.needsUpdate = true;
    },
    dispose() {
      texture.dispose();
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
