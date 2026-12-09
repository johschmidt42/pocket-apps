import {
  AdditiveBlending,
  type BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  LatheGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from "three";
import { context2d } from "./paint-canvas.ts";
import {
  edgeOf,
  LANTERN,
  MOUND,
  MOUND_SCALE,
  MOUND_SIGN,
  paintFoot,
  paintSlope,
  paintTop,
  TOP_REACH,
} from "./mound-painter.ts";
import { SIGN_BOARD_SIZE, signGeometries, signTexture } from "./shop-sign.ts";
import { drawnInFront, GROUND_Z, withPerspective } from "./tree-perspective.ts";

/**
 * The workshop of the ant nest in the picture (`mound-painter.ts`): a high mound of earth in 3D with the perspective
 * of the tall tree (`tree-perspective.ts`), the workshop on its flat top, its shade on the floor, and the flickering
 * light of the lantern. The sister of the mechanic stands on the top: `shop-view.ts` puts her there.
 */
export type MoundView = {
  object: Group;
  /**
   * Puts the mound so that the sister stands at `shop` (in the view) at the end of the flight. `left` is the way of the
   * ground that is still to come: the mound comes with the ground. Returns her place in the view now, and how many
   * times larger she looks there than on the floor.
   */
  place: (shop: { x: number; y: number }, left: number) => { x: number; y: number; scale: number };
  /** Moves the flicker of the lantern on. `time` is the time of the scene in seconds. */
  update: (time: number) => void;
  /** The color of the haze of the scene. Set it: the foot of the mound gets the haze of the floor. */
  haze: Color;
  dispose: () => void;
};

/** The pictures have this many pixels for each field unit. */
const PIXELS_PER_UNIT = 1.4;

/** The foot of the mound gets clear in this height: it has no edge to the floor. */
const FOOT_FADE = 30;

/** The light of the lantern: its radius, how bright it is, and how much and how fast it flickers. */
const LIGHT = { radius: 80, strength: 0.2, flicker: 0.05, speed: [7.3, 11.9] as const };

/** The way from the foot to the top: the radius at each part of the height. The slope is steep and gets round at the top. */
const PROFILE: [number, number][] = [
  [1, 0],
  [0.97, 0.08],
  [0.9, 0.3],
  [0.84, 0.6],
  [0.8, 0.82],
  [0.77, 0.94],
  [0.72, 0.99],
  [MOUND.radius / MOUND.foot, 1],
];

function texture(canvas: HTMLCanvasElement): CanvasTexture {
  const result = new CanvasTexture(canvas);
  result.colorSpace = SRGBColorSpace;
  result.minFilter = LinearMipmapLinearFilter;
  result.magFilter = LinearFilter;
  return result;
}

/** A canvas of `width` x `height` field units, painted by `paint` with its origin at `origin`. */
function painted(
  width: number,
  height: number,
  origin: { x: number; y: number },
  paint: (context: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * PIXELS_PER_UNIT);
  canvas.height = Math.round(height * PIXELS_PER_UNIT);
  const context = context2d(canvas);
  context.scale(PIXELS_PER_UNIT, PIXELS_PER_UNIT);
  context.translate(origin.x, origin.y);
  paint(context);
  return texture(canvas);
}

/** Moves each point of a shape away from the middle of the mound by its uneven edge (`edgeOf`). */
function uneven(geometry: BufferGeometry): void {
  const position = geometry.getAttribute("position");
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const y = position.getY(index);
    const factor = edgeOf(Math.atan2(y, x));
    position.setXY(index, x * factor, y * factor);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
}

/** The slopes of the mound: a shape turned around its upright axis, from the floor to the edge of its top. */
function slopeGeometry(): BufferGeometry {
  const points = PROFILE.map(
    ([radius, height]) => new Vector2(radius * MOUND.foot, height * MOUND.lift),
  );
  const geometry = new LatheGeometry(points, 64);
  // The lathe turns around its y axis: the height goes to z, to the camera.
  geometry.rotateX(Math.PI / 2);
  uneven(geometry);
  return geometry;
}

/** The flat top of the mound, with the picture of the top on it. */
function topGeometry(): BufferGeometry {
  const geometry = new CircleGeometry(MOUND.radius, 72);
  uneven(geometry);
  // The picture covers a square around the middle: each point gets its place in it.
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let index = 0; index < position.count; index++) {
    uv.setXY(
      index,
      0.5 + position.getX(index) / (2 * TOP_REACH),
      0.5 + position.getY(index) / (2 * TOP_REACH),
    );
  }
  uv.needsUpdate = true;
  geometry.translate(0, 0, MOUND.lift);
  return geometry;
}

/** A soft round light: white in its middle, and nothing at its edge. */
function softLight(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = context2d(canvas);
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.45, "rgba(255, 255, 255, 0.45)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

/**
 * The sign of the workshop on the top of the mound (the user's wish, 2026-12-09): the round shop sign of the first
 * workshop, a fifth of it stuck in a heap of earth. The heap is a part of the model. The board leans back, turned to
 * the camera, as the sign of the first workshop: its picture stands upright in the view.
 */
function createStuckSign(haze: Color): { object: Group; dispose: () => void } {
  const object = new Group();
  object.name = "mound-sign";
  const { radius } = SIGN_BOARD_SIZE;
  const ground = new Vector3(MOUND_SIGN.x, MOUND_SIGN.y, MOUND.lift);
  // The heap of earth: a flat half ball on the top.
  const heapGeometry = new SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2)
    .rotateX(Math.PI / 2)
    .scale(STUCK.heap.wide, STUCK.heap.deep, STUCK.heap.high)
    .translate(ground.x, ground.y, ground.z);
  const heapMaterial = withPerspective(new MeshLambertMaterial({ color: STUCK.heap.color }), haze);
  const heap = new Mesh(heapGeometry, heapMaterial);
  heap.name = "mound-sign-heap";
  // The board: its face looks to the bottom of the view and up, to the camera.
  const face = new Vector3(0, -Math.cos(STUCK.lean), Math.sin(STUCK.lean));
  const up = new Vector3(0, Math.sin(STUCK.lean), Math.cos(STUCK.lean));
  const across = new Vector3().crossVectors(up, face);
  // A fifth of its height is in the heap: its lowest point is that far under the top of the heap.
  const heapTop = ground.clone().setZ(ground.z + STUCK.heap.high);
  const middle = heapTop.clone().addScaledVector(up, radius - STUCK.buried * 2 * radius);
  const { board, picture } = signGeometries(across, up, face, middle);
  const woodMaterial = withPerspective(new MeshLambertMaterial({ color: "#8a5e36" }), haze);
  const boardMesh = new Mesh(board, woodMaterial);
  const pictureTexture = signTexture();
  const pictureMaterial = withPerspective(
    new MeshLambertMaterial({ map: pictureTexture, transparent: true, side: DoubleSide }),
    haze,
  );
  pictureMaterial.polygonOffset = true;
  pictureMaterial.polygonOffsetFactor = -2;
  pictureMaterial.polygonOffsetUnits = -2;
  const pictureMesh = new Mesh(picture, pictureMaterial);
  pictureMesh.name = "mound-sign-picture";
  pictureMesh.renderOrder = 1;
  object.add(boardMesh, pictureMesh, heap);
  return {
    object,
    dispose() {
      for (const geometry of [heapGeometry, board, picture]) geometry.dispose();
      for (const material of [heapMaterial, woodMaterial, pictureMaterial]) material.dispose();
      pictureTexture.dispose();
    },
  };
}

/**
 * The sign in its heap: how far the board leans back from upright (radians: it is turned to the camera), the part of
 * its height in the heap, and the size and the color of the heap.
 */
const STUCK = {
  lean: 0.95,
  buried: 0.2,
  heap: { wide: 40, deep: 30, high: 18, color: "#9a7650" },
};

export function createMoundView(): MoundView {
  const object = new Group();
  object.name = "workshop-mound";
  const haze = new Color();
  // The mound: its middle is the middle of its top, under the sister and to her side.
  const mound = new Group();
  mound.position.set(MOUND.top.x, MOUND.top.y, 0);
  object.add(mound);

  const footSize = MOUND.foot * 3;
  const footPicture = painted(footSize, footSize, { x: footSize / 2, y: footSize / 2 }, paintFoot);
  const footMaterial = new MeshBasicMaterial({
    map: footPicture,
    transparent: true,
    depthWrite: false,
  });
  const foot = new Mesh(new PlaneGeometry(footSize, footSize), footMaterial);
  foot.name = "mound-foot";
  mound.add(foot);

  const slopePicture = painted(
    1024 / PIXELS_PER_UNIT,
    256 / PIXELS_PER_UNIT,
    { x: 0, y: 0 },
    (context) => {
      paintSlope(context, 1024 / PIXELS_PER_UNIT, 256 / PIXELS_PER_UNIT);
    },
  );
  slopePicture.wrapS = RepeatWrapping;
  slopePicture.repeat.set(3, 1);
  const slopeMaterial = withPerspective(
    new MeshLambertMaterial({ map: slopePicture, transparent: true }),
    haze,
    FOOT_FADE,
  );
  const slope = drawnInFront(new Mesh(slopeGeometry(), slopeMaterial));
  slope.name = "mound-slope";
  mound.add(slope);

  const topPicture = painted(
    2 * TOP_REACH,
    2 * TOP_REACH,
    { x: TOP_REACH, y: TOP_REACH },
    paintTop,
  );
  const topMaterial = withPerspective(new MeshLambertMaterial({ map: topPicture }), haze);
  const top = drawnInFront(new Mesh(topGeometry(), topMaterial));
  top.name = "mound-top";
  mound.add(top);

  const sign = createStuckSign(haze);
  object.add(sign.object);

  const lightPicture = softLight();
  const lightMaterial = withPerspective(
    new MeshBasicMaterial({
      map: lightPicture,
      color: "#ffd27a",
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      opacity: LIGHT.strength,
    }),
    haze,
  );
  const lightGeometry = new PlaneGeometry(2 * LIGHT.radius, 2 * LIGHT.radius);
  lightGeometry.translate(LANTERN.x, LANTERN.y, MOUND.lift + 2);
  const light = drawnInFront(new Mesh(lightGeometry, lightMaterial));
  light.name = "lantern-light";
  object.add(light);

  return {
    object,
    haze,
    place(shop, left) {
      // The mound stands on the floor. The sister stands on its top, higher: she looks larger and further out.
      const x = shop.x / MOUND_SCALE;
      const y = shop.y / MOUND_SCALE + left;
      object.position.set(x, y, GROUND_Z);
      return { x: x * MOUND_SCALE, y: y * MOUND_SCALE, scale: MOUND_SCALE };
    },
    update(time) {
      const [slow, fast] = LIGHT.speed;
      lightMaterial.opacity =
        LIGHT.strength +
        LIGHT.flicker * (Math.sin(time * slow) * 0.6 + Math.sin(time * fast) * 0.4);
    },
    dispose() {
      sign.dispose();
      for (const mesh of [foot, slope, top, light]) mesh.geometry.dispose();
      for (const material of [footMaterial, slopeMaterial, topMaterial, lightMaterial])
        material.dispose();
      for (const picture of [footPicture, slopePicture, topPicture, lightPicture])
        picture.dispose();
    },
  };
}
