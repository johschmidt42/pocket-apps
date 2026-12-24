import { FIELD } from "../sim/field.ts";
import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  MeshBasicMaterial,
  NoColorSpace,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  Quaternion,
} from "three";
import { TO_LINEAR } from "./glsl.ts";
import { context2d } from "./paint-canvas.ts";
import { FULL } from "./paint-shapes.ts";
import type { Drifters, Fish, Marks } from "./scene-art.ts";
import { LAYER, ONE_PASS } from "./stage.ts";
import { drifterAt, fishAt, makeDrifters, makeMarks, makeSchools, markAt } from "./water-things.ts";
import { waterRing } from "./water-view.ts";

/**
 * The small moving things of a scene with water (`water-things.ts`): marks on the surface, fish under it, and leaves that
 * drift on it. Each kind is one mesh (one draw call), behind all figures.
 */
export type ThingsView = {
  object: InstancedMesh;
  /** `time` in seconds, `way`: how far the surface went, in field units. `size`: the size of the field. */
  update: (time: number, way: number, size?: { width: number; height: number }) => void;
  dispose: () => void;
};

const UP = new Vector3(0, 0, 1);

/** A bubble from above: a thin broken rim, and the light of the sky at its top left. */
function bubbleShape(): number[] {
  const points = waterRing(1.3);
  for (let step = 0; step < 8; step++) {
    const corner = (nth: number) => {
      const angle = (nth / 8) * FULL;
      return [-0.34 + Math.cos(angle) * 0.2, 0.36 + Math.sin(angle) * 0.15, 0];
    };
    points.push(-0.34, 0.36, 0, ...corner(step), ...corner(step + 1));
  }
  return points;
}

/** The rings of the rain, or the bubbles of the swamp. */
export function createMarksView(random: () => number, look: Marks): ThingsView {
  const marks = makeMarks(random, look.count);
  const geometry = new BufferGeometry();
  const points = look.kind === "rain" ? waterRing(0.7) : bubbleShape();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  const material = new MeshBasicMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
    ...ONE_PASS,
  });
  const object = new InstancedMesh(geometry, material, look.count);
  object.name = "water-marks";
  object.position.z = LAYER.plants + 14;
  object.frustumCulled = false;
  object.instanceMatrix.setUsage(DynamicDrawUsage);
  const full = new Color(look.color);
  const color = new Color();
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const update = (time: number, way: number) => {
    marks.forEach((mark, index) => {
      const { x, y, size, bright } = markAt(mark, look, time, way);
      // A bubble keeps its light at the top left. A ring is turned: no two rings look the same.
      turn.setFromAxisAngle(UP, look.kind === "rain" ? mark.turn : 0);
      matrix.compose(new Vector3(x, y, 0), turn, new Vector3(size, size, 1));
      object.setMatrixAt(index, matrix);
      object.setColorAt(index, color.copy(full).multiplyScalar(bright * look.strength));
    });
    object.instanceMatrix.needsUpdate = true;
    if (object.instanceColor !== null) object.instanceColor.needsUpdate = true;
  };
  update(0, 0);
  return {
    object,
    update,
    dispose() {
      geometry.dispose();
      material.dispose();
      object.dispose();
    },
  };
}

/** Paints pictures in a row, each in a square of `size` pixels. `paint` works from -0.5 to 0.5. */
function pictureRow(
  size: number,
  high: number,
  paints: ((context: CanvasRenderingContext2D) => void)[],
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size * paints.length;
  canvas.height = high;
  const context = context2d(canvas);
  paints.forEach((paint, index) => {
    context.save();
    context.translate((index + 0.5) * size, high / 2);
    context.scale(size, size);
    paint(context);
    context.restore();
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.premultiplyAlpha = true;
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  return texture;
}

/** How a painted thing moves in itself: not at all, as a fish, or with wings that beat. */
type ThingMotion = "still" | "swims" | "flaps";

const MOTIONS: Record<ThingMotion, string> = {
  still: "",
  // A wave runs along the body of a fish, larger to its tail.
  swims: `float back = 0.5 - position.x;
    at.y += sin(back * 5.2 - time * 5.0 + cell) * 0.2 * back * back;`,
  // From above, a wing that goes up or down is shorter. It goes back a little at the end of a beat.
  flaps: `float beat = 0.5 + 0.5 * sin(time * 11.0 + cell);
    at.y *= 0.5 + 0.5 * beat;
    at.x -= (1.0 - beat) * 0.3 * abs(position.y);`,
};

/** The shader of a painted thing. */
const thingVertex = (motion: ThingMotion) => `
  attribute float cell;
  uniform float cells;
  ${motion === "still" ? "" : "uniform float time;"}
  varying vec2 vUv;
  void main() {
    vUv = vec2((uv.x + ${motion === "still" ? "cell" : "0.0"}) / cells, uv.y);
    vec3 at = position;
    ${MOTIONS[motion]}
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(at, 1.0);
  }
`;
const THING_FRAGMENT = `
  uniform sampler2D map;
  uniform float opacity;
  varying vec2 vUv;
  ${TO_LINEAR}
  void main() {
    vec4 paint = texture2D(map, vUv);
    if (paint.a < 0.004) discard;
    float alpha = paint.a * opacity;
    gl_FragColor = vec4(toLinear(paint.rgb / paint.a) * alpha, alpha);
    #include <colorspace_fragment>
  }
`;

type Painted = { object: InstancedMesh; time: { value: number }; dispose: () => void };

function paintedThings(
  texture: CanvasTexture,
  geometry: PlaneGeometry,
  look: { cells: number[]; kinds: number; motion: ThingMotion; opacity: number; z: number },
): Painted {
  geometry.setAttribute("cell", new InstancedBufferAttribute(new Float32Array(look.cells), 1));
  const time = { value: 0 };
  const material = new ShaderMaterial({
    vertexShader: thingVertex(look.motion),
    fragmentShader: THING_FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    uniforms: {
      map: { value: texture },
      opacity: { value: look.opacity },
      cells: { value: look.kinds },
      time,
    },
  });
  const object = new InstancedMesh(geometry, material, look.cells.length);
  object.position.z = look.z;
  object.frustumCulled = false;
  object.instanceMatrix.setUsage(DynamicDrawUsage);
  return {
    object,
    time,
    dispose() {
      texture.dispose();
      geometry.dispose();
      material.dispose();
      object.dispose();
    },
  };
}

/** The fish under the water: over the ground, under the light on the water and all that floats. */
export function createFishView(random: () => number, look: Fish): ThingsView {
  const schools = makeSchools(random, look);
  const size = 192;
  const texture = pictureRow(size, Math.round(size * look.slim), [look.paint]);
  const wings = look.wings ?? false;
  const geometry = new PlaneGeometry(1, look.slim, 14, wings ? 8 : 1);
  const painted = paintedThings(texture, geometry, {
    cells: schools.flatMap(({ fish }) => fish.map(({ beat }) => beat)),
    ...{ kinds: 1, motion: wings ? "flaps" : "swims", opacity: look.opacity },
    z: wings ? LAYER.plants + 12 : LAYER.background + 6,
  });
  const { object } = painted;
  object.name = "water-fish";
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const update = (time: number) => {
    let index = 0;
    for (const school of schools) {
      school.fish.forEach((_, nth) => {
        const { x, y, angle } = fishAt(school, nth, look, time);
        turn.setFromAxisAngle(UP, angle);
        matrix.compose(new Vector3(x, y, 0), turn, new Vector3(look.length, look.length, 1));
        object.setMatrixAt(index, matrix);
        index += 1;
      });
    }
    painted.time.value = time;
    object.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { object, update, dispose: painted.dispose };
}

/** The leaves and sticks on the water. */
export function createDriftersView(random: () => number, look: Drifters): ThingsView {
  const drifters = makeDrifters(random, look);
  const texture = pictureRow(
    128,
    128,
    look.paints.map((paint) => (context) => {
      paint(context, random);
    }),
  );
  const painted = paintedThings(texture, new PlaneGeometry(1, 1), {
    cells: drifters.map((_, index) => index % look.paints.length),
    ...{ kinds: look.paints.length, motion: "still", opacity: 1, z: LAYER.plants + 16 },
  });
  const { object } = painted;
  object.name = "water-drifters";
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const update = (time: number, way: number, size = FIELD) => {
    drifters.forEach((one, index) => {
      const { x, y, angle } = drifterAt(one, look, time, way, size);
      turn.setFromAxisAngle(UP, angle);
      matrix.compose(new Vector3(x, y, 0), turn, new Vector3(one.size, one.size, 1));
      object.setMatrixAt(index, matrix);
    });
    object.instanceMatrix.needsUpdate = true;
  };
  update(0, 0);
  return { object, update, dispose: painted.dispose };
}
