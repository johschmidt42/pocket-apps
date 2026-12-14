import type { FossilName } from "../content/coal.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FULL } from "./paint-canvas.ts";

/**
 * The pictures of the coal chute (`coal-view.ts`), seen from above and painted one time: the chute of sheet iron, the lost
 * boot, the prints of the three creatures on a split face of the coal, and the parts of the creatures that Seven wakes: a
 * frond of the fern, the head and a ring of the millipede, the body and the wings of the dragonfly.
 */

type Context = CanvasRenderingContext2D;

/** The sizes of the pictures in field units. */
export const COAL_PICTURE = {
  chute: { width: 240, height: 190 },
  boot: 130,
  print: 120,
  frond: { width: 210, height: 300 },
  head: 150,
  ring: { width: 220, height: 110 },
  body: { width: 150, height: 330 },
  wing: { width: 260, height: 190 },
  bubble: 120,
  cracks: 320,
  blast: 440,
};

const LINE = "#10131f";

/** The colors of a creature: a print in the coal has only its pale lines, an awake one is made of light blue light. */
type Skin = { line: string; width: number; body: string | null; light: string };
const PRINT: Skin = { line: "#efe6cf", width: 2.6, body: null, light: "#efe6cf" };
const FERN: Skin = { line: "#17606b", width: 3, body: "#86e8dc", light: "#e6fff8" };
const AWAKE: Skin = { line: "#1d5f8e", width: 4, body: "#7fd6f5", light: "#e9fbff" };

function oval(context: Context, x: number, y: number, wide: number, high = wide, turn = 0): void {
  context.beginPath();
  context.ellipse(x, y, wide, high, turn, 0, FULL);
}

function line(
  context: Context,
  color: string,
  width: number,
  points: readonly (readonly [number, number])[],
): void {
  context.beginPath();
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
}

/** Fills and lines the path: a print gets only its lines. */
function ink(
  context: Context,
  { line: color, width, body }: Skin,
  fill: string | CanvasGradient | null = body,
): void {
  if (fill !== null) {
    context.fillStyle = fill;
    context.fill();
  }
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
}

/**
 * A frond of a fern that grows up from (0, 0): a stem with pairs of leaves that get smaller to its tip. `bow`: how far its
 * tip bends to the side, as a part of its length.
 */
function traceFrond(context: Context, skin: Skin, long: number, wide: number, bow: number): void {
  const pairs = skin.body === null ? 11 : 15;
  const at = (part: number) => ({
    x: bow * long * part * part,
    y: -long * (part - 0.22 * bow * part * part),
    turn: Math.atan(2 * bow * part),
  });
  for (let pair = 0; pair < pairs; pair++) {
    const part = 0.1 + (0.84 * pair) / (pairs - 1);
    const size = wide * 0.5 * Math.sin((1 - part * 0.82) * 1.9);
    const thick = (long / pairs) * (skin.body === null ? 0.42 : 0.6);
    const { x, y, turn } = at(part);
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    for (const side of [-1, 1]) {
      context.beginPath();
      context.moveTo(0, thick * 0.4);
      context.quadraticCurveTo(side * size * 0.5, thick * 0.65, side * size, -size * 0.42);
      context.quadraticCurveTo(side * size * 0.42, -thick * 1.1, 0, -thick * 0.5);
      ink(context, skin);
    }
    context.restore();
  }
  const stem = Array.from({ length: 15 }, (_, index) => {
    const { x, y } = at(index / 14);
    return [x, y] as const;
  });
  if (skin.body !== null) line(context, skin.line, skin.width * 2.6, stem);
  line(context, skin.light, skin.width, stem);
}

/** The light of an awake creature: bright at its middle, deeper at its sides. */
function glowAcross(context: Context, { body }: Skin, half: number): CanvasGradient | null {
  if (body === null) return null;
  const light = context.createLinearGradient(-half, 0, half, 0);
  light.addColorStop(0, "#3d93c9");
  light.addColorStop(0.3, body);
  light.addColorStop(0.45, "#c4f1ff");
  light.addColorStop(0.7, body);
  light.addColorStop(1, "#3583bd");
  return light;
}

/** A ring of the great millipede, its head at -y: a broad plate with three lobes, and a pair of legs on each side. */
function traceRing(context: Context, skin: Skin, wide: number, long: number): void {
  for (const side of [-1, 1]) {
    for (const at of [-0.2, 0.22]) {
      const legs = [
        [side * wide * 0.36, at * long],
        [side * wide * 0.47, (at + 0.02) * long],
        [side * wide * 0.5, (at + 0.22) * long],
      ] as const;
      line(context, skin.line, skin.width * (skin.body === null ? 0.8 : 2.2), legs);
      if (skin.body !== null) line(context, skin.body, skin.width * 0.9, legs);
    }
  }
  context.beginPath();
  context.roundRect(-wide * 0.4, -long * 0.46, wide * 0.8, long * 0.92, [
    long * 0.3,
    long * 0.3,
    long * 0.42,
    long * 0.42,
  ]);
  ink(context, skin, glowAcross(context, skin, wide * 0.4));
  for (const side of [-1, 1]) {
    line(context, skin.line, skin.width * 0.8, [
      [side * wide * 0.15, -long * 0.42],
      [side * wide * 0.17, long * 0.42],
    ]);
    if (skin.body === null) continue;
    for (const [x, y] of [
      [0.27, -0.16],
      [0.3, 0.16],
    ] as const) {
      oval(context, side * wide * x, long * y, long * 0.07);
      context.fillStyle = skin.light;
      context.fill();
    }
  }
  if (skin.body !== null) {
    line(context, skin.light, skin.width * 1.3, [
      [-wide * 0.1, -long * 0.3],
      [wide * 0.1, -long * 0.3],
    ]);
  }
}

/** The head of the millipede: a round shield, two eyes and two short feelers. It looks up (-y). */
function traceHead(context: Context, skin: Skin, size: number): void {
  for (const side of [-1, 1]) {
    const feeler = [
      [side * size * 0.16, -size * 0.2],
      [side * size * 0.28, -size * 0.36],
      [side * size * 0.24, -size * 0.48],
    ] as const;
    line(context, skin.line, skin.width * 2.4, feeler);
    line(context, skin.body ?? skin.light, skin.width, feeler);
  }
  context.beginPath();
  context.moveTo(-size * 0.42, size * 0.3);
  context.quadraticCurveTo(-size * 0.44, -size * 0.3, 0, -size * 0.32);
  context.quadraticCurveTo(size * 0.44, -size * 0.3, size * 0.42, size * 0.3);
  context.quadraticCurveTo(0, size * 0.42, -size * 0.42, size * 0.3);
  ink(context, skin, glowAcross(context, skin, size * 0.42));
  for (const side of [-1, 1]) {
    oval(context, side * size * 0.17, -size * 0.1, size * 0.085, size * 0.1);
    ink(context, skin, skin.body === null ? null : "#1d5f8e");
    if (skin.body === null) continue;
    oval(context, side * size * 0.17 - size * 0.025, -size * 0.13, size * 0.032);
    context.fillStyle = skin.light;
    context.fill();
  }
}

/** One side of the wings of the dragonfly: the long front wing and the hind wing go to the right, out of (0, 0). */
function traceWings(context: Context, skin: Skin, long: number): void {
  for (const [turn, wide, length] of [
    [0.2, 0.2, 0.92],
    [-0.16, 0.16, 1],
  ] as const) {
    context.save();
    context.translate(0, turn > 0 ? long * 0.1 : -long * 0.05);
    context.rotate(turn);
    const high = long * wide;
    context.beginPath();
    context.moveTo(0, -high * 0.14);
    context.bezierCurveTo(
      long * 0.3,
      -high * 0.62,
      long * 0.8,
      -high * 0.6,
      long * length,
      -high * 0.2,
    );
    context.bezierCurveTo(
      long * (length + 0.03),
      high * 0.2,
      long * 0.6,
      high * 0.66,
      long * 0.3,
      high * 0.5,
    );
    context.quadraticCurveTo(long * 0.08, high * 0.36, 0, high * 0.14);
    context.closePath();
    context.globalAlpha = skin.body === null ? 1 : 0.8;
    ink(context, skin, skin.body === null ? null : "#bfeefc");
    context.globalAlpha = skin.body === null ? 0.8 : 0.75;
    for (const [from, to, bow] of [
      [0, 0.86, -0.28],
      [0, 0.8, 0.02],
      [0.04, 0.62, 0.3],
    ] as const) {
      context.beginPath();
      context.moveTo(long * from, 0);
      context.quadraticCurveTo(long * 0.4, high * bow * 1.4, long * to * length, high * bow);
      context.strokeStyle = skin.line;
      context.lineWidth = skin.width * 0.6;
      context.stroke();
    }
    for (let vein = 1; vein < 8; vein++) {
      const x = long * length * (vein / 8.4);
      line(context, skin.line, skin.width * 0.4, [
        [x, -high * 0.42],
        [x + long * 0.03, high * 0.36 * (1 - vein / 14)],
      ]);
    }
    context.restore();
  }
  context.globalAlpha = 1;
}

/** The body of the dragonfly: its head with the two large eyes, its chest with six legs, and the long belly with rings. */
function traceDragonfly(context: Context, skin: Skin, long: number): void {
  const wide = long * 0.075;
  const awake = skin.body !== null;
  for (const side of [-1, 1]) {
    for (const [from, to] of [
      [-0.34, -0.46],
      [-0.3, -0.33],
      [-0.26, -0.18],
    ] as const) {
      const leg = [
        [side * wide * 0.8, long * from],
        [side * wide * 2, long * (from + to) * 0.5 - long * 0.01],
        [side * wide * 2.5, long * to],
      ] as const;
      line(context, skin.line, skin.width * (awake ? 2 : 0.9), leg);
      if (awake) line(context, skin.light, skin.width * 0.7, leg);
    }
  }
  // The belly: ten rings, thick at the chest, thin in the middle, with the two claspers at its end.
  const thick = (part: number) => wide * (0.74 - 0.5 * part + 0.28 * part * part);
  for (const side of [-1, 1]) {
    line(context, skin.line, skin.width * 1.3, [
      [side * wide * 0.2, long * 0.45],
      [side * wide * 0.42, long * 0.495],
    ]);
  }
  for (let ring = 9; ring >= 0; ring--) {
    const part = ring / 9;
    const half = thick(part);
    const y = long * (-0.19 + 0.585 * part);
    context.beginPath();
    context.roundRect(-half, y, half * 2, long * 0.072, half * 0.42);
    ink(context, skin);
    if (!awake) continue;
    context.beginPath();
    context.roundRect(-half * 0.62, y + long * 0.014, half * 0.5, long * 0.036, half * 0.2);
    context.fillStyle = skin.light;
    context.fill();
  }
  // The chest: a broad shield with two stripes.
  oval(context, 0, -long * 0.27, wide * 1.25, long * 0.1);
  ink(context, skin, glowAcross(context, skin, wide * 1.25));
  for (const side of awake ? [-1, 1] : []) {
    line(context, skin.line, skin.width * 0.9, [
      [side * wide * 0.42, -long * 0.34],
      [side * wide * 0.55, -long * 0.21],
    ]);
  }
  // The eyes meet on the top of the head.
  for (const side of [-1, 1]) {
    oval(context, side * wide * 0.62, -long * 0.41, wide * 0.78, wide * 0.92, side * 0.42);
    ink(context, skin, awake ? "#3a9ad0" : null);
    if (!awake) continue;
    oval(context, side * wide * 0.62 - wide * 0.18, -long * 0.428, wide * 0.26, wide * 0.2, -0.5);
    context.fillStyle = skin.light;
    context.fill();
  }
}

/** The outline of the split face of a lump with a print: an uneven plate. */
function tracePlate(context: Context, size: number): void {
  const random = cosmeticRandom(17);
  context.beginPath();
  for (let corner = 0; corner < 9; corner++) {
    const turn = (corner / 9) * FULL;
    const far = size * (0.88 + 0.16 * random());
    const [x, y] = [Math.cos(turn) * far, Math.sin(turn) * far];
    if (corner === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.closePath();
}

/** The print of a creature: pale lines on the flat split face of a lump. */
export function paintPrint(fossil: FossilName): HTMLCanvasElement {
  const { print } = COAL_PICTURE;
  return canvasOf(print, print, 2, (context) => {
    tracePlate(context, 54);
    const slate = context.createLinearGradient(-50, -50, 50, 50);
    slate.addColorStop(0, "#6f7f9f");
    slate.addColorStop(0.5, "#485472");
    slate.addColorStop(1, "#333c56");
    context.fillStyle = slate;
    context.fill();
    // The coal split off here: the face lies a little deeper. Its upper left rim is dark, its lower right one shines.
    const rim = context.createLinearGradient(-40, -40, 40, 40);
    rim.addColorStop(0, "#0b0f1c");
    rim.addColorStop(0.5, "#1c2338");
    rim.addColorStop(0.62, "#8fa5cf");
    rim.addColorStop(1, "#c3d4f2");
    context.strokeStyle = rim;
    context.lineWidth = 2.6;
    context.stroke();
    context.save();
    context.clip();
    const random = cosmeticRandom(5);
    for (let stroke = 0; stroke < 9; stroke++) {
      const [x, y] = [(random() - 0.5) * 100, (random() - 0.5) * 100];
      line(
        context,
        random() < 0.5 ? "rgba(160,182,224,0.16)" : "rgba(12,16,32,0.2)",
        3 + random() * 8,
        [
          [x - 22, y + 14],
          [x + 22, y - 14],
        ],
      );
    }
    context.restore();
    context.shadowColor = "rgba(8,10,24,0.9)";
    context.shadowOffsetX = 2;
    context.shadowOffsetY = 3;
    switch (fossil) {
      case "fern":
        context.rotate(0.35);
        context.translate(0, 44);
        traceFrond(context, PRINT, 90, 62, 0.1);
        return;
      case "millipede":
        context.rotate(-0.5);
        context.scale(0.86, 0.86);
        traceMillipede(context);
        return;
      case "dragonfly":
        context.rotate(0.3);
        traceDragonfly(context, PRINT, 84);
        for (const side of [1, -1]) {
          context.save();
          context.translate(side * 5, -22);
          context.scale(side, 1);
          traceWings(context, PRINT, 39);
          context.restore();
        }
    }
  });
}

/** The whole print of the millipede: six rings in a bow, and its head. */
function traceMillipede(context: Context): void {
  for (let ring = 5; ring >= 0; ring--) {
    context.save();
    context.translate(9 * Math.sin(ring * 0.7), -22 + ring * 13);
    context.rotate(0.14 * Math.cos(ring * 0.7));
    traceRing(context, { ...PRINT, width: 1.9 }, 54 - ring * 4, 13);
    context.restore();
  }
  context.translate(0, -36);
  traceHead(context, { ...PRINT, width: 2 }, 34);
}

/** A part of a creature that is awake. All look up (-y). */
export const CREATURE_PARTS = ["frond", "head", "ring", "body", "wing"] as const;
export type CreaturePart = (typeof CREATURE_PARTS)[number];

export function paintCreature(part: CreaturePart): HTMLCanvasElement {
  const { frond, head, ring, body, wing } = COAL_PICTURE;
  switch (part) {
    case "frond":
      return canvasOf(frond.width, frond.height, 1.3, (context) => {
        context.translate(-frond.width * 0.2, frond.height / 2 - 6);
        traceFrond(context, FERN, frond.height - 24, frond.width * 0.66, 0.36);
      });
    case "head":
      return canvasOf(head, head, 1.4, (context) => {
        traceHead(context, { ...AWAKE, width: 5 }, head - 14);
      });
    case "ring":
      return canvasOf(ring.width, ring.height, 1.4, (context) => {
        traceRing(context, { ...AWAKE, width: 5 }, ring.width - 14, ring.height - 22);
      });
    case "body":
      return canvasOf(body.width, body.height, 1.4, (context) => {
        traceDragonfly(context, { ...AWAKE, width: 4.5 }, body.height - 16);
      });
    case "wing":
      // The joint of the wing is at the left edge, a little over the middle.
      return canvasOf(wing.width, wing.height, 1.4, (context) => {
        context.translate(-wing.width / 2 + 4, 0);
        traceWings(context, { ...AWAKE, width: 4 }, wing.width - 22);
      });
  }
}

/** The cracks in the giant block: they show more and more, until it breaks. A pale light comes out of them. */
export function paintCracks(): HTMLCanvasElement {
  return canvasOf(COAL_PICTURE.cracks, COAL_PICTURE.cracks, 1.6, (context) => {
    const random = cosmeticRandom(63);
    const cracks = Array.from({ length: 9 }, (_, index) => {
      const turn = ((index + random() * 0.6) / 9) * FULL;
      const points: [number, number][] = [];
      for (let far = 24 + random() * 30; far < 150; far += 14 + random() * 16) {
        const bend = turn + (random() - 0.5) * (14 / far) * 2.4;
        points.push([Math.cos(bend) * far, Math.sin(bend) * far]);
      }
      return points;
    });
    for (const points of cracks) line(context, "rgba(4,6,14,0.95)", 8, points);
    for (const points of cracks) line(context, "rgba(170,222,255,0.9)", 2.4, points);
  });
}

/**
 * The burst of a briquette: tongues of fire out of a bright middle, with glowing pieces at their tips. Its middle is thin:
 * the player sees the lumps in it.
 */
export function paintBlast(): HTMLCanvasElement {
  const size = COAL_PICTURE.blast;
  return canvasOf(size, size, 1, (context) => {
    const random = cosmeticRandom(88);
    const tongues = 13;
    const reaches = Array.from(
      { length: tongues },
      (_, index) => (index % 3 === 0 ? 0.92 : 0.68) + 0.08 * random(),
    );
    // Each layer takes other tongues as its long ones: the fire has no even teeth.
    const flame = (far: number, between: number, turn: number, shift: number) => {
      context.beginPath();
      for (let index = 0; index <= tongues; index++) {
        const middle = turn + (index / tongues) * FULL;
        const reach = far * (reaches[(index + shift) % tongues] ?? 1);
        const low = between * far;
        const half = (0.5 / tongues) * FULL;
        if (index === 0)
          context.moveTo(Math.cos(middle - half) * low, Math.sin(middle - half) * low);
        // Each tongue bends to one side, as fire does.
        context.quadraticCurveTo(
          Math.cos(middle - half * 0.7) * reach * 0.86,
          Math.sin(middle - half * 0.7) * reach * 0.86,
          Math.cos(middle + half * 0.3) * reach,
          Math.sin(middle + half * 0.3) * reach,
        );
        context.quadraticCurveTo(
          Math.cos(middle + half * 0.2) * reach * 0.8,
          Math.sin(middle + half * 0.2) * reach * 0.8,
          Math.cos(middle + half) * low,
          Math.sin(middle + half) * low,
        );
      }
      context.closePath();
    };
    const most = size / 2 - 8;
    const layers = [
      { far: most, between: 0.56, color: "rgba(196,52,14,", thin: 0.12, thick: 0.85 },
      { far: most * 0.88, between: 0.58, color: "rgba(255,122,30,", thin: 0.16, thick: 0.95 },
      { far: most * 0.72, between: 0.6, color: "rgba(255,206,92,", thin: 0.3, thick: 0.9 },
    ];
    for (const [index, { far, between, color, thin, thick }] of layers.entries()) {
      const heat = context.createRadialGradient(0, 0, far * 0.2, 0, 0, far);
      heat.addColorStop(0, `${color}${String(thin)})`);
      heat.addColorStop(0.62, `${color}${String((thin + thick) / 2)})`);
      heat.addColorStop(1, `${color}${String(thick)})`);
      flame(far, between, index * 0.13, index);
      context.fillStyle = heat;
      context.fill();
    }
    for (let piece = 0; piece < 26; piece++) {
      const turn = random() * FULL;
      const far = most * (0.62 + 0.36 * random());
      oval(context, Math.cos(turn) * far, Math.sin(turn) * far, 2 + random() * 5);
      context.fillStyle = random() < 0.5 ? "#fff0bd" : "#2a1a1c";
      context.fill();
    }
  });
}

/** The bubble around a free slab: light blue, as around each thing that helps Seven. */
export function paintBubble(): HTMLCanvasElement {
  return canvasOf(COAL_PICTURE.bubble, COAL_PICTURE.bubble, 1.4, (context) => {
    const film = context.createRadialGradient(0, 0, 20, 0, 0, 56);
    film.addColorStop(0, "rgba(160,226,255,0.08)");
    film.addColorStop(0.75, "rgba(160,226,255,0.22)");
    film.addColorStop(1, "rgba(190,240,255,0.75)");
    oval(context, 0, 0, 55);
    context.fillStyle = film;
    context.fill();
    context.strokeStyle = "rgba(214,247,255,0.95)";
    context.lineWidth = 4;
    context.stroke();
    context.lineWidth = 7;
    context.beginPath();
    context.arc(0, 0, 43, 1.08 * Math.PI, 1.42 * Math.PI);
    context.strokeStyle = "rgba(255,255,255,0.9)";
    context.stroke();
    context.beginPath();
    context.arc(0, 0, 43, 1.52 * Math.PI, 1.56 * Math.PI);
    context.stroke();
  });
}

/** The end of the chute: a trough of sheet iron that comes out of the wall at the top, with its lip at the bottom. */
export function paintChute(): HTMLCanvasElement {
  const { width, height } = COAL_PICTURE.chute;
  return canvasOf(width, height, 1.5, (context) => {
    const random = cosmeticRandom(33);
    const top = -height / 2 - 10;
    const lip = height / 2 - 26;
    const trough = () => {
      context.beginPath();
      context.moveTo(-84, top);
      context.lineTo(-98, lip - 8);
      context.quadraticCurveTo(-60, lip + 16, 0, lip + 18);
      context.quadraticCurveTo(60, lip + 16, 98, lip - 8);
      context.lineTo(84, top);
      context.closePath();
    };
    // Its shade on the floor.
    context.save();
    context.translate(6, 5);
    trough();
    context.fillStyle = "rgba(4,6,18,0.5)";
    context.fill();
    context.restore();
    trough();
    // The daylight of the street falls into the trough, and the coal made its middle black.
    const iron = context.createLinearGradient(0, top, 0, lip + 18);
    iron.addColorStop(0, "#c8d6e8");
    iron.addColorStop(0.3, "#8593ad");
    iron.addColorStop(0.75, "#56607a");
    iron.addColorStop(1, "#78859f");
    context.fillStyle = iron;
    context.fill();
    context.save();
    context.clip();
    for (let streak = 0; streak < 34; streak++) {
      const x = (random() - 0.5) * 150;
      const from = top + random() * 90;
      const long = 30 + random() * 90;
      line(
        context,
        random() < 0.7
          ? `rgba(14,17,32,${(0.14 + random() * 0.3).toFixed(2)})`
          : "rgba(214,228,248,0.4)",
        2 + random() * 9,
        [
          [x, from],
          [x * 1.08, from + long],
        ],
      );
    }
    // Two seams of the sheets, with rivets.
    for (const y of [top + 62, lip - 34]) {
      line(context, "rgba(16,19,31,0.8)", 4, [
        [-110, y],
        [0, y + 9],
        [110, y],
      ]);
      line(context, "rgba(210,224,245,0.5)", 2.4, [
        [-110, y + 4],
        [0, y + 13],
        [110, y + 4],
      ]);
      for (let rivet = -4; rivet <= 4; rivet++) {
        oval(context, rivet * 20, y - 9 + 9 * (1 - Math.abs(rivet) / 5), 3.6);
        context.fillStyle = "#b9c7dd";
        context.fill();
        context.strokeStyle = LINE;
        context.lineWidth = 1.6;
        context.stroke();
      }
    }
    context.restore();
    trough();
    context.strokeStyle = LINE;
    context.lineWidth = 7;
    context.stroke();
    // The bent rims at both sides, and the bright lip.
    for (const side of [-1, 1]) {
      const rim = [
        [side * 86, top],
        [side * 100, lip - 10],
      ] as const;
      line(context, LINE, 19, rim);
      line(context, side < 0 ? "#a9b8d2" : "#68748f", 11, rim);
    }
    context.beginPath();
    context.moveTo(-90, lip - 3);
    context.quadraticCurveTo(-56, lip + 11, 0, lip + 13);
    context.quadraticCurveTo(56, lip + 11, 90, lip - 3);
    context.strokeStyle = "#dbe7f8";
    context.lineWidth = 4;
    context.stroke();
  });
}

/** The boot of the coal merchant. It lies on its side: an old boot of brown leather with its laces and a hole in its sole. */
export function paintBoot(): HTMLCanvasElement {
  return canvasOf(COAL_PICTURE.boot, COAL_PICTURE.boot, 1.8, (context) => {
    const boot = () => {
      context.beginPath();
      context.moveTo(-32, -52);
      context.lineTo(12, -54);
      context.quadraticCurveTo(13, -24, 16, -10);
      context.quadraticCurveTo(48, -4, 54, 18);
      context.quadraticCurveTo(57, 32, 50, 36);
      context.lineTo(-34, 36);
      context.quadraticCurveTo(-40, 0, -32, -52);
      context.closePath();
    };
    const leather = context.createLinearGradient(-30, -50, 40, 40);
    leather.addColorStop(0, "#b07a4a");
    leather.addColorStop(0.5, "#80502e");
    leather.addColorStop(1, "#5a3522");
    boot();
    context.fillStyle = leather;
    context.fill();
    context.strokeStyle = LINE;
    context.lineWidth = 6;
    context.stroke();
    // The sole and the heel.
    context.beginPath();
    context.roundRect(-38, 33, 92, 13, 5);
    context.fillStyle = "#39415a";
    context.fill();
    context.stroke();
    context.beginPath();
    context.roundRect(-38, 42, 28, 13, 4);
    context.fill();
    context.stroke();
    // The dark opening, the folds and the cap of the toe.
    oval(context, -10, -52, 22, 8);
    context.fillStyle = "#231a22";
    context.fill();
    context.lineWidth = 4;
    context.stroke();
    for (const [x, y, wide] of [
      [-30, -2, 34],
      [-28, 10, 38],
    ] as const) {
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(x + wide * 0.5, y + 8, x + wide, y - 2);
      context.strokeStyle = "rgba(35,20,20,0.65)";
      context.lineWidth = 3.4;
      context.stroke();
    }
    context.beginPath();
    context.moveTo(27, -4);
    context.quadraticCurveTo(22, 14, 28, 32);
    context.strokeStyle = LINE;
    context.lineWidth = 3.4;
    context.stroke();
    context.beginPath();
    context.ellipse(41, 8, 8, 4, 0.5, 0, FULL);
    context.fillStyle = "rgba(255,226,186,0.75)";
    context.fill();
    // The laces, one of them open.
    for (const y of [-38, -26, -14]) {
      line(context, LINE, 7, [
        [-4, y],
        [14, y + 5],
      ]);
      line(context, "#e8dcc2", 3.4, [
        [-4, y],
        [14, y + 5],
      ]);
    }
    context.beginPath();
    context.moveTo(14, -34);
    context.bezierCurveTo(34, -44, 30, -20, 46, -30);
    context.strokeStyle = LINE;
    context.lineWidth = 6.4;
    context.stroke();
    context.strokeStyle = "#e8dcc2";
    context.lineWidth = 3;
    context.stroke();
  });
}
