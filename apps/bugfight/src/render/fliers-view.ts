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
import { flierAt, flierInField, FLIER_TONES, type FlierLook, type Fliers } from "./fliers.ts";
import { context2d, fill, glow, traceBlob, traceOval } from "./paint-canvas.ts";
import { hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { LAYER } from "./stage.ts";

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
   * stops, the shadows stop with it, and the fliers fly on.
   */
  update: (time: number, travel: number) => void;
  dispose: () => void;
};

/** The side of the square of a dragonfly, in field units: its wings reach to the edges, its body is nearly as long. */
export const DRAGONFLY_SIZE = 60;
/** The side of the square of a moth, in field units. */
export const MOTH_SIZE = 40;

/** The number of pixels of one picture: square. */
const CELL = 128;
/**
 * The pictures: the two dragonflies, the two moths, the shadow of a dragonfly and the shadow of a moth. The sheet has
 * room for 8: its width is a power of two (1024 pixels), for the smaller copies (mipmaps).
 */
const SHEET_CELLS = 8;
const CELLS: Record<FlierLook | "dragonfly-shadow" | "moth-shadow", number> = {
  darter: 0,
  chaser: 1,
  "pale-moth": 2,
  "brown-moth": 3,
  "dragonfly-shadow": 4,
  "moth-shadow": 5,
};
/** Half the width of the body in a picture, as a part of the picture: the wings are outside of it. */
const BODY = 0.06;

/** How strongly a flier shows, from 0 to 1. It is never fully there: it is under the haze, out of focus. */
const BODY_OPACITY = { dragonfly: 0.9, moth: 0.85 };
/** How dark the shadow of a flier at the height 0 is. A higher flier casts a larger, fainter shadow. */
const SHADOW_OPACITY = 0.7;

// The picture of one instance is a cell of the sheet. `flap` makes its wings narrower: from above, a wing that beats
// up or down looks shorter. The body in the middle (`BODY`) keeps its width.
const VERTEX = `
  attribute float cell;
  attribute float opacity;
  attribute float flap;
  varying vec2 vUv;
  varying float vCell;
  varying float vOpacity;
  varying float vFlap;
  void main() {
    vUv = uv;
    vCell = cell;
    vOpacity = opacity;
    vFlap = flap;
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
  vec3 toLinear(vec3 color) {
    vec3 low = color / 12.92;
    vec3 high = pow((color + 0.055) / 1.055, vec3(2.4));
    return mix(low, high, step(0.04045, color));
  }
  void main() {
    float side = vUv.x - 0.5;
    float away = abs(side);
    float x = away < ${BODY.toFixed(3)} ? away : ${BODY.toFixed(3)} + (away - ${BODY.toFixed(3)}) / max(vFlap, 0.05);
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

/** Paints the sheet of all pictures of the fliers. */
function fliersSheet(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CELL * SHEET_CELLS;
  canvas.height = CELL;
  const context = context2d(canvas);
  paintDragonfly(context, CELLS.darter * CELL, FLIER_TONES.darter);
  paintDragonfly(context, CELLS.chaser * CELL, FLIER_TONES.chaser);
  paintMoth(context, CELLS["pale-moth"] * CELL, FLIER_TONES["pale-moth"]);
  paintMoth(context, CELLS["brown-moth"] * CELL, FLIER_TONES["brown-moth"]);
  paintShadow(context, CELLS["dragonfly-shadow"] * CELL, DRAGONFLY_WINGS, 82);
  paintShadow(context, CELLS["moth-shadow"] * CELL, MOTH_WINGS, 46);
  return canvas;
}

/** True for the looks of a dragonfly. */
function isDragonfly(look: FlierLook): boolean {
  switch (look) {
    case "darter":
    case "chaser":
      return true;
    case "pale-moth":
    case "brown-moth":
      return false;
  }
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
    uniforms: { map: { value: texture } },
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
  const inField = (at: Point) =>
    Math.abs(at.y) <= FIELD.height / 2 + margin && Math.abs(at.x) <= FIELD.width / 2 + margin;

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
    update(time, travel) {
      const poses = fliers.fliers.map((flier) => {
        const pose = flierAt(flier, time, fliers.light);
        return { pose, field: flierInField(pose, travel, fliers) };
      });
      let count = 0;
      // The shadows first: the fliers are over them.
      for (const { pose, field } of poses) {
        if (!inField(field.shadow)) continue;
        const dragonfly = isDragonfly(pose.look);
        const size = (dragonfly ? DRAGONFLY_SIZE : MOTH_SIZE) * (1 + 0.25 * pose.height);
        put(
          count,
          field.shadow,
          pose.angle,
          size,
          dragonfly ? CELLS["dragonfly-shadow"] : CELLS["moth-shadow"],
          {
            opacity: SHADOW_OPACITY * (1 - 0.4 * pose.height),
            flap: pose.flap,
          },
        );
        count += 1;
      }
      for (const { pose, field } of poses) {
        if (!inField(field.body)) continue;
        const dragonfly = isDragonfly(pose.look);
        put(
          count,
          field.body,
          pose.angle,
          dragonfly ? DRAGONFLY_SIZE : MOTH_SIZE,
          CELLS[pose.look],
          {
            opacity: dragonfly ? BODY_OPACITY.dragonfly : BODY_OPACITY.moth,
            flap: pose.flap,
          },
        );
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
