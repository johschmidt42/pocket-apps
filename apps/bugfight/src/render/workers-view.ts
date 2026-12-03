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
import { SPIDER_SHINE, SPIDER_TONE } from "./cave-shapes.ts";
import { context2d, fill, glow, stroke, traceOval } from "./paint-canvas.ts";
import { hsl, toneColor, type Point } from "./paint-shapes.ts";
import { LAYER } from "./stage.ts";
import {
  floorToField,
  LOAD_TONES,
  WORKER_SHINE,
  WORKER_TONE,
  workerAt,
  type Load,
  type WorkerPose,
  type Workers,
} from "./workers.ts";

/**
 * The small walkers on the floor of a scene, all in one mesh (one draw call): the worker ants that walk in thin lines
 * (the ant nest, the picnic), and the small spiders that run alone (the cave). They are
 * in front of the floor and of the things on it, and behind the walls, the haze and all figures and shots. They move
 * with the floor: they stay on their trails.
 */
export type WorkersView = {
  object: InstancedMesh;
  /**
   * Puts the workers at their places. `time` is the time of the background in seconds: the workers walk on their
   * trails for this time. `travel` is the way of the floor, as seconds at its full speed: in a boss fight the floor
   * stops, and the workers walk on.
   */
  update: (time: number, travel: number) => void;
  dispose: () => void;
};

/** The side of the square of one worker, in field units. Its body (head to the end of the gaster) is half of it. */
export const WORKER_SIZE = 16;
/** The side of the square of one small spider, in field units: its legs reach to the edges, its body is a third of it. */
export const SPIDER_SIZE = 30;

/** The number of pixels of one picture of a worker: square. */
const CELL = 64;
/**
 * The pictures of the walkers: two steps of the legs of a worker, each with no load, a grain and brood, and then two
 * steps of the legs of a small spider. The sheet is a power of two wide: 8 pictures.
 */
const SHEET_CELLS = 8;
/** The first picture of the spider in the sheet. */
const SPIDER_CELL = 6;

/** The order of the loads in the sheet: no load first. */
const LOADS: (Load | null)[] = [null, "grain", "brood"];

const VERTEX = `
  attribute float cell;
  attribute float opacity;
  varying vec2 vUv;
  varying float vOpacity;
  void main() {
    vUv = vec2((cell + uv.x) / ${SHEET_CELLS.toFixed(1)}, uv.y);
    vOpacity = opacity;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

// The same color conversion as the painted layers: the picture has its colors multiplied by its alpha.
const FRAGMENT = `
  uniform sampler2D map;
  varying vec2 vUv;
  varying float vOpacity;
  vec3 toLinear(vec3 color) {
    vec3 low = color / 12.92;
    vec3 high = pow((color + 0.055) / 1.055, vec3(2.4));
    return mix(low, high, step(0.04045, color));
  }
  void main() {
    vec4 paint = texture2D(map, vUv);
    vec3 color = toLinear(paint.rgb / max(paint.a, 0.001));
    float alpha = paint.a * vOpacity;
    gl_FragColor = vec4(color * alpha, alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * The legs of one side of a worker, as lines from the thorax through the knee to the foot, in pixels of a picture.
 * The head points up. `step` moves the legs of a tripod forward and the other legs back: the front and the hind leg
 * of one side go with the middle leg of the other side.
 */
function legs(side: number, step: number): Point[][] {
  const swing = (forward: boolean) => (forward ? -2.5 : 2.5) * (step === 0 ? 1 : -1);
  const tripod = side < 0;
  return [
    // The front leg reaches forward, the middle leg out, the hind leg back.
    [
      { x: 32, y: 25 },
      { x: 32 + side * 6, y: 21 + swing(tripod) },
      { x: 32 + side * 9, y: 14 + swing(tripod) },
    ],
    [
      { x: 32, y: 27 },
      { x: 32 + side * 7, y: 27 + swing(!tripod) },
      { x: 32 + side * 11, y: 29 + swing(!tripod) },
    ],
    [
      { x: 32, y: 29 },
      { x: 32 + side * 6, y: 33 + swing(tripod) },
      { x: 32 + side * 9, y: 43 + swing(tripod) },
    ],
  ];
}

/** Paints one worker into its picture, with its head up: its legs, its three parts, its antennas and its load. */
function paintWorker(
  context: CanvasRenderingContext2D,
  left: number,
  step: number,
  load: Load | null,
): void {
  context.save();
  context.translate(left, 0);
  const body = toneColor(WORKER_TONE, 0);
  const trace = (paths: Point[][]) => {
    for (const path of paths) {
      path.forEach((point, index) => {
        if (index === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      });
    }
  };
  // A short, soft shade under the worker that touches it: it walks on the floor.
  context.filter = "blur(2px)";
  fill(context, hsl(24, 40, 3, 0.45), () => {
    traceOval(context, { x: 33, y: 33 }, 9, 15, 0, 0);
  });
  context.filter = "none";
  stroke(context, body, 1.8, () => {
    trace([...legs(1, step), ...legs(-1, step)]);
    // The antennas, bent at their middle.
    trace([
      [
        { x: 30, y: 17 },
        { x: 27, y: 11 },
        { x: 24, y: 8 },
      ],
      [
        { x: 34, y: 17 },
        { x: 37, y: 11 },
        { x: 40, y: 8 },
      ],
    ]);
  });
  if (load !== null) {
    const tone = LOAD_TONES[load];
    fill(context, toneColor(tone, -14), () => {
      traceOval(
        context,
        { x: 32, y: 10 },
        load === "grain" ? 4 : 5,
        load === "grain" ? 6 : 4.5,
        0,
        0,
      );
    });
    fill(context, toneColor(tone, 0), () => {
      traceOval(
        context,
        { x: 31, y: 9 },
        load === "grain" ? 3 : 4,
        load === "grain" ? 4.8 : 3.5,
        0,
        0,
      );
    });
  }
  // The three parts: the head, the thorax and the gaster, each with a dull light at its top left.
  const parts = [
    { center: { x: 32, y: 19 }, radiusX: 4.5, radiusY: 4 },
    { center: { x: 32, y: 27 }, radiusX: 3, radiusY: 4.5 },
    { center: { x: 32, y: 40 }, radiusX: 6.5, radiusY: 8.5 },
  ];
  fill(context, body, () => {
    for (const part of parts) traceOval(context, part.center, part.radiusX, part.radiusY, 0, 0);
  });
  fill(context, toneColor(WORKER_SHINE, 0, 0.8), () => {
    for (const part of parts) {
      const shine = {
        x: part.center.x - part.radiusX * 0.35,
        y: part.center.y - part.radiusY * 0.35,
      };
      traceOval(context, shine, part.radiusX * 0.35, part.radiusY * 0.3, 0, 0);
    }
  });
  context.restore();
}

/**
 * The legs of one side of a small spider, as lines from its front body through the knee to the foot, in pixels of a
 * picture. The head points up. The first two legs reach forward, the last two back. `step` moves one group of four
 * legs forward and the other group back: the first and the third leg of one side go with the second and the fourth
 * leg of the other side.
 */
function spiderLegs(side: number, step: number): { root: Point; knee: Point; foot: Point }[] {
  const group = (leg: number) => (leg % 2 === 0) === side < 0;
  const swing = (leg: number) => (group(leg) ? -3 : 3) * (step === 0 ? 1 : -1);
  const legs = [
    { root: { x: 3, y: 22 }, knee: { x: 12, y: 15 }, foot: { x: 15, y: 6.5 } },
    { root: { x: 3.5, y: 24 }, knee: { x: 15, y: 19 }, foot: { x: 25, y: 12 } },
    { root: { x: 3.5, y: 27 }, knee: { x: 15, y: 31 }, foot: { x: 25, y: 39 } },
    { root: { x: 3, y: 29 }, knee: { x: 12, y: 38 }, foot: { x: 16, y: 53 } },
  ];
  return legs.map(({ root, knee, foot }, leg) => ({
    root: { x: 32 + side * root.x, y: root.y },
    knee: { x: 32 + side * knee.x, y: knee.y + swing(leg) * 0.6 },
    foot: { x: 32 + side * foot.x, y: foot.y + swing(leg) },
  }));
}

/**
 * Paints one small spider into its picture, with its head up. It has volume: a soft shade under it, legs with a thick
 * upper part and a thin lower part, a light line on each upper part and a light knee, a front body and a round back
 * body that are lit at their top left and dark at their bottom right, a pale pattern on the back body, and small
 * shining eyes.
 */
function paintSpider(context: CanvasRenderingContext2D, left: number, step: number): void {
  context.save();
  context.translate(left, 0);
  const body = toneColor(SPIDER_TONE, 0);
  context.filter = "blur(2px)";
  fill(context, hsl(190, 30, 3, 0.5), () => {
    traceOval(context, { x: 34, y: 35 }, 8, 13, 0, 0);
  });
  context.filter = "none";
  const legs = [...spiderLegs(1, step), ...spiderLegs(-1, step)];
  stroke(context, body, 3.4, () => {
    for (const { root, knee } of legs) {
      context.moveTo(root.x, root.y);
      context.lineTo(knee.x, knee.y);
    }
  });
  stroke(context, body, 2.4, () => {
    for (const { knee, foot } of legs) {
      context.moveTo(knee.x, knee.y);
      context.lineTo(foot.x, foot.y);
    }
  });
  stroke(context, toneColor(SPIDER_SHINE, 0, 0.55), 0.8, () => {
    for (const { root, knee } of legs) {
      context.moveTo(root.x - 0.5, root.y - 0.7);
      context.lineTo(knee.x - 0.5, knee.y - 0.7);
    }
  });
  fill(context, toneColor(SPIDER_SHINE, -4, 0.8), () => {
    for (const { knee } of legs) traceOval(context, knee, 1.3, 1.3, 0, 0);
  });
  // The palps at the front.
  stroke(context, body, 1.4, () => {
    context.moveTo(30.5, 20);
    context.lineTo(29.5, 16);
    context.moveTo(33.5, 20);
    context.lineTo(34.5, 16);
  });
  const lit = (center: Point, radiusX: number, radiusY: number) =>
    glow(context, { x: center.x - radiusX * 0.4, y: center.y - radiusY * 0.45 }, 0, radiusY * 1.9, [
      toneColor(SPIDER_SHINE, 0),
      toneColor(SPIDER_TONE, 2),
      toneColor(SPIDER_TONE, -8),
    ]);
  const front = { x: 32, y: 25 };
  fill(context, lit(front, 5.2, 6), () => {
    traceOval(context, front, 5.2, 6, 0, 0);
  });
  const back = { x: 32, y: 40.5 };
  fill(context, lit(back, 7.5, 9.5), () => {
    traceOval(context, back, 7.5, 9.5, 0, 0);
  });
  // The pale pattern on the back body: a band of small arrows along its middle.
  stroke(context, toneColor(SPIDER_SHINE, 4, 0.45), 1.1, () => {
    for (const y of [37, 41, 45]) {
      context.moveTo(28.5 + (y - 37) * 0.35, y - 2);
      context.lineTo(32, y);
      context.lineTo(35.5 - (y - 37) * 0.35, y - 2);
    }
  });
  fill(context, hsl(30, 20, 80, 0.5), () => {
    traceOval(context, { x: 29.5, y: 36 }, 1.8, 1.3, -0.6, 0);
  });
  fill(context, hsl(200, 20, 82, 0.85), () => {
    traceOval(context, { x: 30.6, y: 20.5 }, 0.9, 0.9, 0, 0);
    traceOval(context, { x: 33.4, y: 20.5 }, 0.9, 0.9, 0, 0);
  });
  context.restore();
}

/** Paints the sheet of all pictures of a worker. */
function workerSheet(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CELL * SHEET_CELLS;
  canvas.height = CELL;
  const context = context2d(canvas);
  LOADS.forEach((load, loadIndex) => {
    for (const step of [0, 1]) paintWorker(context, (loadIndex * 2 + step) * CELL, step, load);
  });
  for (const step of [0, 1]) paintSpider(context, (SPIDER_CELL + step) * CELL, step);
  return canvas;
}

/** The picture of a walker in the sheet. */
function cellOf(pose: WorkerPose): number {
  switch (pose.walker) {
    case "ant":
      return LOADS.indexOf(pose.load) * 2 + pose.step;
    case "spider":
      return SPIDER_CELL + pose.step;
  }
}

/** Makes the mesh of the workers. `speed` is the speed of the floor, in field units per second. */
export function createWorkersView(workers: Workers, speed: number): WorkersView {
  const texture = new CanvasTexture(workerSheet());
  texture.colorSpace = NoColorSpace;
  texture.premultiplyAlpha = true;
  // A worker is much smaller on the screen than its picture: it needs the smaller copies (mipmaps), else it flickers.
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  const geometry = new PlaneGeometry(1, 1);
  const most = workers.workers.length;
  const cells = new InstancedBufferAttribute(new Float32Array(most), 1);
  const opacities = new InstancedBufferAttribute(new Float32Array(most), 1);
  cells.setUsage(DynamicDrawUsage);
  opacities.setUsage(DynamicDrawUsage);
  geometry.setAttribute("cell", cells);
  geometry.setAttribute("opacity", opacities);
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    uniforms: { map: { value: texture } },
  });
  const mesh = new InstancedMesh(geometry, material, most);
  mesh.name = "workers";
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.position.z = LAYER.workers;
  mesh.count = 0;

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const zAxis = new Vector3(0, 0, 1);
  const place = new Vector3();
  const scale = new Vector3();
  /** Walkers out of the field by more than this are not drawn. */
  const margin = Math.max(WORKER_SIZE, SPIDER_SIZE);

  return {
    object: mesh,
    update(time, travel) {
      let count = 0;
      for (const worker of workers.workers) {
        const trail = workers.trails[worker.trail];
        if (trail === undefined) continue;
        const pose = workerAt(trail, worker, time);
        const at = floorToField(pose.at, travel, speed, workers.tile);
        if (pose.size <= 0 || Math.abs(at.y) > FIELD.height / 2 + margin) continue;
        place.set(at.x, at.y, 0);
        // The floor has its y down and the field has its y up. The head of the picture points up in the field.
        turn.setFromAxisAngle(zAxis, -pose.angle - Math.PI / 2);
        const size = (pose.walker === "spider" ? SPIDER_SIZE : WORKER_SIZE) * pose.size;
        scale.set(size, size, 1);
        matrix.compose(place, turn, scale);
        mesh.setMatrixAt(count, matrix);
        cells.setX(count, cellOf(pose));
        opacities.setX(count, pose.opacity);
        count += 1;
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      cells.needsUpdate = true;
      opacities.needsUpdate = true;
    },
    dispose() {
      texture.dispose();
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
