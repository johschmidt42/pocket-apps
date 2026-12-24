import {
  AdditiveBlending,
  type BufferGeometry,
  type Material,
  CanvasTexture,
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Matrix4,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  RepeatWrapping,
  Sphere,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { context2d } from "./paint-canvas.ts";
import {
  edgeOf,
  GLOWS,
  lumpOf,
  MOUND,
  MOUND_SCALE,
  MOUND_SIGNS,
  type MoundKind,
  PUPA,
  paintFoot,
  paintSlope,
  paintTop,
  TOP_REACH,
} from "./mound-painter.ts";
import { paintFlowerPetals, PETALS_REACH } from "./flower-stand-painter.ts";
import { paintRaftUnderside } from "./raft-stand-painter.ts";
import { SIGN_BOARD_SIZE, signGeometries, signTexture } from "./shop-sign.ts";
import { drawnInFront, GROUND_Z, withPerspective } from "./tree-perspective.ts";
import { ONE_PASS } from "./stage.ts";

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

/**
 * The parts of the foot that are clearer than this are not drawn (`withPerspective`). The bark of a stump has a clear edge
 * to the floor; the earth of a mound goes softly into the earth of the floor.
 */
const FOOT_CUT: Record<MoundKind, number> = {
  tunnels: 0,
  brood: 0,
  stump: 0.5,
  basket: 0.5,
  raft: 0.1,
  barrel: 0,
  pot: 0.5,
  flower: 0.02,
  geode: 0.5,
  pumpkin: 0.5,
};

/** The light of the lantern: its radius, how bright it is, and how much and how fast it flickers. */
const LIGHT = { radius: 80, strength: 0.2, flicker: 0.05, speed: [7.3, 11.9] as const };

/** The light of the sun on the clay pot: larger and calmer than a lantern. It changes only slowly, as thin clouds go by. */
const SUN = { radius: 130, strength: 0.14, flicker: 0.02, speed: [0.31, 0.53] as const };

/** The light of the fungi on the geode: it breathes slowly. And the light from inside the pumpkin: a calm fire. */
const FUNGI = { radius: 120, strength: 0.15, flicker: 0.035, speed: [0.9, 1.4] as const };
const EMBER = { radius: 150, strength: 0.17, flicker: 0.035, speed: [3.1, 5.3] as const };

/** The light of the top of each kind: a lantern, or its own light. */
function lightOf(
  kind: MoundKind,
): Omit<typeof LIGHT, "speed"> & { speed: readonly [number, number] } {
  if (kind === "pot" || kind === "flower") return SUN;
  if (kind === "geode") return FUNGI;
  return kind === "pumpkin" ? EMBER : LIGHT;
}

/** The pictures of the ground around these two are larger: broken shards and the lid of the pumpkin lie farther out. */
const WIDE_FEET: Partial<Record<MoundKind, number>> = { geode: 900, pumpkin: 960 };

/** The parts around the edge of the shape: more for the pumpkin, as each of its ribs needs the same number of them. */
const SHAPE_PARTS = { slope: 64, top: 72, pumpkin: 144 };

/**
 * The way from the foot to the top of each kind: the radius at each part of the height. The mound of the tunnels is
 * steep and gets round at the top. The mound of the brood chambers has a wide foot and a round belly.
 */
const PROFILES: Record<Exclude<MoundKind, "raft" | "flower">, [number, number][]> = {
  tunnels: [
    [1, 0],
    [0.97, 0.08],
    [0.9, 0.3],
    [0.84, 0.6],
    [0.8, 0.82],
    [0.77, 0.94],
    [0.72, 0.99],
    [MOUND.radius / MOUND.foot, 1],
  ],
  brood: [
    [1.06, 0],
    [0.96, 0.05],
    [0.9, 0.16],
    [0.9, 0.34],
    [0.87, 0.55],
    [0.81, 0.76],
    [0.77, 0.9],
    [0.73, 0.98],
    [MOUND.radius / MOUND.foot, 1],
  ],
  // A trunk: steep sides, wide only at the foot, where the roots begin, and a sharp cut edge.
  stump: [
    [0.98, 0],
    [0.88, 0.06],
    [0.82, 0.14],
    [0.78, 0.26],
    [0.755, 0.42],
    [0.74, 0.6],
    [0.73, 0.8],
    [0.725, 0.97],
    [MOUND.radius / MOUND.foot, 1],
  ],
  // Woven sides with a little belly, and the thick braid of the rim.
  basket: [
    [0.82, 0],
    [0.84, 0.05],
    [0.85, 0.25],
    [0.83, 0.5],
    [0.79, 0.75],
    [0.745, 0.9],
    [0.755, 0.94],
    [0.74, 0.985],
    [MOUND.radius / MOUND.foot, 1],
  ],
  // The belly of a barrel: thick in its middle, with upright ends.
  barrel: [
    [0.76, 0],
    [0.82, 0.14],
    [0.865, 0.32],
    [0.875, 0.5],
    [0.85, 0.68],
    [0.79, 0.84],
    [0.735, 0.95],
    [MOUND.radius / MOUND.foot, 1],
  ],
  // A clay pot: narrower at its foot, with a thick rim that stands out at its top. Each point has its row of the
  // picture of the sides (`paintPotSide`): the last four are the rim.
  pot: [
    [0.56, 0],
    [0.578, 0.12],
    [0.596, 0.25],
    [0.616, 0.38],
    [0.636, 0.52],
    [0.66, 0.68],
    [0.7, 0.7],
    [0.712, 0.79],
    [0.712, 0.92],
    [MOUND.radius / MOUND.foot, 1],
  ],
  // A round stone: its belly is wider than its open top.
  geode: [
    [0.72, 0],
    [0.84, 0.1],
    [0.91, 0.24],
    [0.935, 0.4],
    [0.915, 0.57],
    [0.86, 0.74],
    [0.79, 0.88],
    [0.735, 0.97],
    [MOUND.radius / MOUND.foot, 1],
  ],
  // A pumpkin: a broad round belly, and round shoulders to the cut at its top.
  pumpkin: [
    [0.66, 0],
    [0.84, 0.07],
    [0.96, 0.19],
    [1.02, 0.34],
    [1.03, 0.5],
    [0.99, 0.66],
    [0.91, 0.81],
    [0.82, 0.92],
    [0.745, 0.985],
    [MOUND.radius / MOUND.foot, 1],
  ],
};

/**
 * The raft has no slopes: under its top are two dark pictures of its lower side (`sides`, their depth under the top), and
 * the lily pads that carry it (`pads`). Their size is in field units.
 */
const RAFT = { sides: [8, 16], pads: 25, padsSize: 720 };

/**
 * The giant sunflower has no slopes: under its disc are two rings of petals from one picture (their depth under the disc,
 * their size and their turn), and its leaves.
 */
const FLOWER = {
  rings: [
    { under: 6, size: 1, turn: 0 },
    { under: 22, size: 1.05, turn: 0.13 },
  ],
  leaves: 90,
  leavesSize: 900,
};

/**
 * The raft rocks on the water: how far it goes (field units), turns and leans (radians), and how fast each of them is
 * (radians per second). It is little: Seven and the mechanic stand on it, and he stays at his place. The pads under it
 * go the other way, and farther.
 */
const ROCK = {
  reach: { x: 1.9, y: 1.5 },
  turn: 0.014,
  lean: 0.045,
  speeds: [0.83, 1.07, 0.61] as const,
  pads: { reach: 3.4, turn: 0.022 },
};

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

/**
 * Moves each point of a shape away from the middle of the mound by its uneven edge (`edgeOf`), and on the slopes by
 * their lumps (`lumpOf`).
 */
function uneven(geometry: BufferGeometry, kind: MoundKind): void {
  const position = geometry.getAttribute("position");
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const y = position.getY(index);
    const angle = Math.atan2(y, x);
    const factor = edgeOf(angle, kind) + lumpOf(angle, position.getZ(index) / MOUND.lift, kind);
    position.setXY(index, x * factor, y * factor);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
}

/** The slopes of the mound: a shape turned around its upright axis, from the floor to the edge of its top. */
function slopeGeometry(kind: MoundKind): BufferGeometry {
  if (kind === "raft") {
    const sides = RAFT.sides.map((under) =>
      new PlaneGeometry(2 * TOP_REACH, 2 * TOP_REACH).translate(0, 0, MOUND.lift - under),
    );
    return mergeGeometries(sides.toReversed());
  }
  if (kind === "flower") {
    const rings = FLOWER.rings.map(({ under, size, turn }) =>
      new PlaneGeometry(2 * PETALS_REACH * size, 2 * PETALS_REACH * size)
        .rotateZ(turn)
        .translate(0, 0, MOUND.lift - under),
    );
    return mergeGeometries(rings.toReversed());
  }
  const points = PROFILES[kind].map(
    ([radius, height]) => new Vector2(radius * MOUND.foot, height * MOUND.lift),
  );
  const geometry = new LatheGeometry(
    points,
    kind === "pumpkin" ? SHAPE_PARTS.pumpkin : SHAPE_PARTS.slope,
  );
  // The lathe turns around its y axis: the height goes to z, to the camera.
  geometry.rotateX(Math.PI / 2);
  uneven(geometry, kind);
  return geometry;
}

/** The flat top of the mound, with the picture of the top on it. */
function topGeometry(kind: MoundKind): BufferGeometry {
  if (kind === "raft") {
    // The whole square: the picture itself ends at the uneven ends of the sticks.
    return new PlaneGeometry(2 * TOP_REACH, 2 * TOP_REACH).translate(0, 0, MOUND.lift);
  }
  const geometry = new CircleGeometry(
    MOUND.radius,
    kind === "pumpkin" ? SHAPE_PARTS.pumpkin : SHAPE_PARTS.top,
  );
  // At its height first: the edge is uneven by its height too (a stump is wider at its foot).
  geometry.translate(0, 0, MOUND.lift);
  uneven(geometry, kind);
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
function createStuckSign(haze: Color, kind: MoundKind): { object: Group; dispose: () => void } {
  const object = new Group();
  object.name = "mound-sign";
  const { radius } = SIGN_BOARD_SIZE;
  const ground = new Vector3(MOUND_SIGNS[kind].x, MOUND_SIGNS[kind].y, MOUND.lift);
  // The heap of earth under its lumps: a low half ball.
  const heapGeometry = new SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2)
    .rotateX(Math.PI / 2)
    .scale(STUCK.heap.wide, STUCK.heap.deep, STUCK.heap.high)
    .translate(ground.x, ground.y, ground.z);
  const heapMaterial = withPerspective(
    new MeshLambertMaterial({ color: STUCK.heap.colors[kind] ?? STUCK.heap.color }),
    haze,
  );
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
    new MeshLambertMaterial({
      map: pictureTexture,
      transparent: true,
      side: DoubleSide,
      ...ONE_PASS,
    }),
    haze,
  );
  pictureMaterial.polygonOffset = true;
  pictureMaterial.polygonOffsetFactor = -2;
  pictureMaterial.polygonOffsetUnits = -2;
  const pictureMesh = new Mesh(picture, pictureMaterial);
  pictureMesh.name = "mound-sign-picture";
  pictureMesh.renderOrder = 1;
  object.add(boardMesh, pictureMesh, heap);
  // The heap is a pile of lumps of earth and stones, in the colors of the top: higher at the board, lower to its
  // edge, and loose rubble past its edge. (A smooth half ball stood out too much, 2026-12-09.)
  const rubbleGeometry = new IcosahedronGeometry(1, 0);
  const rubbleMaterials = STUCK.rubble.colors[kind].map((color) =>
    withPerspective(new MeshLambertMaterial({ color, flatShading: true }), haze),
  );
  const random = cosmeticRandom(STUCK.rubble.seed);
  const lump = (reach: number, angle: number, size: number, lift: number, material: Material) => {
    const mesh = new Mesh(rubbleGeometry, material);
    mesh.position.set(
      ground.x + Math.cos(angle) * STUCK.heap.wide * reach,
      ground.y + Math.sin(angle) * STUCK.heap.deep * reach,
      ground.z + lift,
    );
    mesh.scale.set(size, size * (0.7 + random() * 0.5), size * 0.6);
    mesh.rotation.set(random() * 3, random() * 3, random() * 3);
    object.add(mesh);
  };
  for (const material of rubbleMaterials) {
    for (let index = 0; index < STUCK.rubble.inHeap; index++) {
      const reach = Math.sqrt(random()) * 0.95;
      const size = between(random, STUCK.rubble.size);
      lump(
        reach,
        random() * Math.PI * 2,
        size,
        STUCK.heap.high * (1 - reach * reach) + size * 0.2,
        material,
      );
    }
    for (let index = 0; index < STUCK.rubble.loose; index++) {
      const size = between(random, STUCK.rubble.size) * 0.7;
      lump(1 + random() * STUCK.rubble.reach, random() * Math.PI * 2, size, size * 0.3, material);
    }
  }
  return {
    object,
    dispose() {
      for (const geometry of [heapGeometry, board, picture, rubbleGeometry]) geometry.dispose();
      for (const material of [heapMaterial, woodMaterial, pictureMaterial, ...rubbleMaterials]) {
        material.dispose();
      }
      pictureTexture.dispose();
    },
  };
}

/** The heaps that are not of earth: broken crystals, and straw with seeds. */
const HEAP_COLORS: Partial<Record<MoundKind, string>> = { geode: "#3b3545", pumpkin: "#6b4a2c" };

/**
 * The sign in its heap: how far the board leans back from upright (radians: it is turned to the camera), the part of
 * its height in the heap, and the size and the color of the heap.
 */
const STUCK = {
  lean: 0.95,
  buried: 0.2,
  /** The heap under the lumps: low, in a dark color of the earth, so that no gap shows between them. */
  heap: { wide: 36, deep: 26, high: 12, color: "#4f3d2c", colors: HEAP_COLORS },
  /**
   * The lumps of the heap, for each color: how many lie in the heap and how many loose past its edge, how far out the
   * loose ones lie (a part of the size of the heap), and their sizes.
   */
  rubble: {
    inHeap: 9,
    loose: 4,
    reach: 0.7,
    size: [3, 7] as const,
    colors: {
      tunnels: ["#5a4634", "#4c3a2a", "#6b5440", "#5d5750"],
      brood: ["#5e3c2c", "#4e2e22", "#704634", "#5d4a46"],
      // Chips of wood and moss.
      stump: ["#6e5539", "#54402c", "#4d5a2b", "#826748"],
      // Crumbs of bread and of sugar.
      basket: ["#8a6b4c", "#6d4f36", "#a08d78", "#99a0a8"],
      // Chips of bark and moss.
      raft: ["#6b5540", "#52402f", "#56632f", "#8b7f6e"],
      // Sawdust, chips of cork and of oak.
      barrel: ["#7a5c3e", "#5a4430", "#927250", "#6a5a4c"],
      // Potting soil, a grain of perlite and a chip of clay.
      pot: ["#3e2c20", "#2e2119", "#a8a296", "#84503a"],
      // Loose seeds and husks.
      flower: ["#3a2a1c", "#2c2018", "#b09a72", "#6b5030"],
      // Broken crystals and chips of the shell.
      geode: ["#6d6580", "#4c4658", "#5e564c", "#8a8696"],
      // Seeds, straw and bits of the dry skin.
      pumpkin: ["#6e4424", "#8c7a58", "#4e3220", "#9a5a30"],
    },
    seed: 4417,
  },
};

/** A number between the two of `range`. */
function between(random: () => number, [low, high]: readonly [number, number]): number {
  return low + random() * (high - low);
}

/**
 * The empty pupa case of the workshop in the brood chambers (`PUPA`): a long cream case of silk with rings, lying on
 * the top, cut open at the end next to her. In its opening hangs a curtain of silk, parted in the middle, with the warm
 * light of her workshop behind it.
 */
function createPupa(haze: Color): { object: Group; dispose: () => void } {
  const object = new Group();
  object.name = "mound-pupa";
  // The case turned around its long axis: from the cut (`0`) to its round closed end. It is open at the cut.
  const points = Array.from({ length: 14 }, (_, step) => {
    const part = 0.12 + (0.88 * step) / 13;
    const round = Math.sin(Math.PI * part) ** 0.6;
    return new Vector2(Math.max(PUPA.radius * round, 0.5), PUPA.length * part);
  });
  const caseGeometry = new LatheGeometry(points, 32);
  const casePicture = pupaPicture();
  const caseMaterial = withPerspective(
    new MeshLambertMaterial({ map: casePicture, side: DoubleSide }),
    haze,
  );
  // Dark in the case: its far end is in shade.
  const insideGeometry = new CircleGeometry(PUPA.radius * 0.92, 32);
  const insideMaterial = withPerspective(new MeshBasicMaterial({ color: "#1c0d07" }), haze);
  const curtainPicture = curtainTexture();
  const curtainGeometry = new CircleGeometry(PUPA.radius * 0.95, 32);
  const curtainMaterial = withPerspective(
    new MeshLambertMaterial({
      map: curtainPicture,
      transparent: true,
      side: DoubleSide,
      ...ONE_PASS,
    }),
    haze,
  );
  // The case lies on the top, half its radius sunk in the earth, its long axis along `turn`.
  const along = new Vector3(Math.cos(PUPA.turn), Math.sin(PUPA.turn), 0);
  const side = new Vector3(-along.y, along.x, 0);
  const up = new Vector3(0, 0, 1);
  const open = new Vector3(PUPA.x, PUPA.y, MOUND.lift + PUPA.radius * 0.55);
  const lying = new Matrix4().makeBasis(side, along, up).setPosition(open);
  caseGeometry.applyMatrix4(
    new Matrix4().makeTranslation(0, -PUPA.length * 0.12, 0).premultiply(lying),
  );
  // The disc in the case and the curtain face the open end: their faces look back along the case.
  const facing = new Matrix4().makeBasis(side, up, along.clone().negate());
  insideGeometry.applyMatrix4(
    facing.clone().setPosition(open.clone().addScaledVector(along, PUPA.length * 0.35)),
  );
  curtainGeometry.applyMatrix4(facing.clone().setPosition(open.clone().addScaledVector(along, 2)));
  const caseMesh = new Mesh(caseGeometry, caseMaterial);
  caseMesh.name = "mound-pupa-case";
  const inside = new Mesh(insideGeometry, insideMaterial);
  const curtain = new Mesh(curtainGeometry, curtainMaterial);
  curtain.name = "mound-pupa-curtain";
  curtain.renderOrder = 1;
  object.add(inside, caseMesh, curtain);
  return {
    object,
    dispose() {
      for (const geometry of [caseGeometry, insideGeometry, curtainGeometry]) geometry.dispose();
      for (const material of [caseMaterial, insideMaterial, curtainMaterial]) material.dispose();
      casePicture.dispose();
      curtainPicture.dispose();
    },
  };
}

/** The silk of the pupa case: cream, with darker rings around it and soft spots. */
function pupaPicture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const context = context2d(canvas);
  context.fillStyle = "#d9c39a";
  context.fillRect(0, 0, 128, 256);
  const random = cosmeticRandom(6121);
  for (let spot = 0; spot < 60; spot++) {
    context.fillStyle = `rgba(${String(150 + Math.round(random() * 60))}, 120, 80, 0.18)`;
    context.beginPath();
    context.ellipse(
      random() * 128,
      random() * 256,
      4 + random() * 10,
      3 + random() * 6,
      0,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  context.strokeStyle = "rgba(110, 78, 44, 0.45)";
  context.lineWidth = 3;
  for (let ring = 1; ring < 9; ring++) {
    const y = (256 * ring) / 9;
    context.beginPath();
    context.moveTo(0, y);
    context.bezierCurveTo(40, y + 4, 88, y - 4, 128, y);
    context.stroke();
  }
  return texture(canvas);
}

/** The curtain of silk: white strands that hang down, parted in the middle, with the warm light behind them. */
function curtainTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = context2d(canvas);
  const light = context.createRadialGradient(64, 76, 4, 64, 70, 64);
  light.addColorStop(0, "rgba(255, 170, 90, 0.95)");
  light.addColorStop(0.5, "rgba(170, 70, 30, 0.85)");
  light.addColorStop(1, "rgba(30, 12, 6, 0.95)");
  context.fillStyle = light;
  context.fillRect(0, 0, 128, 128);
  const random = cosmeticRandom(6122);
  for (let strand = 0; strand < 26; strand++) {
    const x = random() * 128;
    // The curtain is parted in the middle: the strands bend to the sides at their bottom.
    const bend = (x < 64 ? -1 : 1) * (10 + random() * 16) * (1 - Math.abs(x - 64) / 64);
    context.strokeStyle = `rgba(250, 244, 230, ${(0.45 + random() * 0.4).toFixed(2)})`;
    context.lineWidth = 1 + random() * 1.5;
    context.beginPath();
    context.moveTo(x, 0);
    context.quadraticCurveTo(x, 70, x + bend, 128);
    context.stroke();
  }
  return texture(canvas);
}

export function createMoundView(kind: MoundKind): MoundView {
  const object = new Group();
  object.name = "workshop-mound";
  const haze = new Color();
  // The mound: its middle is the middle of its top, under the sister and to her side.
  const mound = new Group();
  mound.position.set(MOUND.top.x, MOUND.top.y, 0);
  object.add(mound);

  const raft = kind === "raft";
  const flower = kind === "flower";
  // The raft floats and the flower sways: they have no slopes, and their pictures end at an uneven, see-through edge.
  const loose = raft || flower;
  const footSize = raft
    ? RAFT.padsSize
    : flower
      ? FLOWER.leavesSize
      : (WIDE_FEET[kind] ?? MOUND.foot * 3);
  const footPicture = painted(
    footSize,
    footSize,
    { x: footSize / 2, y: footSize / 2 },
    (context) => {
      paintFoot(context, kind);
    },
  );
  const footMaterial = new MeshBasicMaterial({
    map: footPicture,
    transparent: true,
    depthWrite: false,
  });
  const footGeometry = new PlaneGeometry(footSize, footSize);
  // The foot lies flat on the floor. The pads of the raft lie on the water, just under its top, and the leaves of the
  // flower are on its stem.
  // The lid of the pumpkin and the shards of the geode are large: they lie over the plants of the ground.
  const inFront = loose || WIDE_FEET[kind] !== undefined;
  if (inFront) {
    const high = raft ? MOUND.lift - RAFT.pads : flower ? MOUND.lift - FLOWER.leaves : 1;
    footGeometry.translate(0, 0, high);
    withPerspective(footMaterial, haze);
  }
  const foot = new Mesh(footGeometry, footMaterial);
  if (inFront) drawnInFront(foot);
  // three.js sorts the clear shapes by the middle of their sphere, and `drawnInFront` moved the shape far under its mesh.
  // With this sphere, the lid and the shards are drawn after the plants that they cover.
  if (WIDE_FEET[kind] !== undefined) footGeometry.boundingSphere = new Sphere(undefined, footSize);
  foot.name = "mound-foot";
  mound.add(foot);

  const slopePicture = raft
    ? painted(2 * TOP_REACH, 2 * TOP_REACH, { x: TOP_REACH, y: TOP_REACH }, paintRaftUnderside)
    : flower
      ? painted(
          2 * PETALS_REACH,
          2 * PETALS_REACH,
          { x: PETALS_REACH, y: PETALS_REACH },
          (context) => {
            paintFlowerPetals(context, MOUND.radius);
          },
        )
      : painted(1024 / PIXELS_PER_UNIT, 256 / PIXELS_PER_UNIT, { x: 0, y: 0 }, (context) => {
          paintSlope(context, 1024 / PIXELS_PER_UNIT, 256 / PIXELS_PER_UNIT, kind);
        });
  if (!loose) {
    slopePicture.wrapS = RepeatWrapping;
    slopePicture.repeat.set(3, 1);
  }
  const slopeMaterial = withPerspective(
    new MeshLambertMaterial({ map: slopePicture, transparent: true }),
    haze,
    FOOT_FADE,
    FOOT_CUT[kind],
  );
  const slope = drawnInFront(new Mesh(slopeGeometry(kind), slopeMaterial));
  slope.name = "mound-slope";
  mound.add(slope);

  const topPicture = painted(
    2 * TOP_REACH,
    2 * TOP_REACH,
    { x: TOP_REACH, y: TOP_REACH },
    (context) => {
      paintTop(context, kind);
    },
  );
  const topMaterial = withPerspective(
    new MeshLambertMaterial({ map: topPicture, transparent: raft }),
    haze,
    0,
    raft ? FOOT_CUT.raft : 0,
  );
  const top = drawnInFront(new Mesh(topGeometry(kind), topMaterial));
  top.name = "mound-top";
  mound.add(top);

  const sign = createStuckSign(haze, kind);
  object.add(sign.object);
  const pupa = kind === "brood" ? createPupa(haze) : null;
  if (pupa !== null) object.add(pupa.object);

  // The light of the top: the lantern, the sun on the pot and on the flower, the fungi, or the fire in the pumpkin.
  const glowing = lightOf(kind);
  const lightPicture = softLight();
  const lightMaterial = withPerspective(
    new MeshBasicMaterial({
      map: lightPicture,
      color: GLOWS[kind].color,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      opacity: glowing.strength,
    }),
    haze,
  );
  const lightGeometry = new PlaneGeometry(2 * glowing.radius, 2 * glowing.radius);
  lightGeometry.translate(GLOWS[kind].x, GLOWS[kind].y, MOUND.lift + 2);
  const light = drawnInFront(new Mesh(lightGeometry, lightMaterial));
  light.name = "lantern-light";
  object.add(light);
  // All that rocks: the raft with the things on it, but not the pads under it, or the flower on its stem.
  const deck = new Group();
  deck.name = "mound-deck";
  if (loose) {
    const floating = new Group();
    floating.position.copy(mound.position);
    floating.add(slope, top);
    deck.add(floating, sign.object, light);
    object.add(deck);
  }
  /** How far the raft is from its place now. The mechanic on it goes with it. */
  const sway = { x: 0, y: 0 };
  const rock = (time: number) => {
    const [across, along, around] = ROCK.speeds;
    sway.x = ROCK.reach.x * Math.sin(time * across);
    sway.y = ROCK.reach.y * Math.sin(time * along + 1);
    const lean = {
      x: ROCK.lean * Math.sin(time * along + 2.2),
      y: ROCK.lean * Math.sin(time * across + 1.3),
    };
    // It leans around its own height, not around the floor far under it.
    deck.rotation.set(lean.x, lean.y, ROCK.turn * Math.sin(time * around));
    deck.position.set(
      sway.x - MOUND.lift * Math.sin(lean.y),
      sway.y + MOUND.lift * Math.sin(lean.x),
      0,
    );
    const { reach, turn } = ROCK.pads;
    foot.position.x = -reach * Math.sin(time * across - 0.6);
    foot.position.y = -reach * Math.sin(time * along + 0.4);
    foot.rotation.z = turn * Math.sin(time * around + 2);
  };

  return {
    object,
    haze,
    place(shop, left) {
      // The mound stands on the floor. The sister stands on its top, higher: she looks larger and further out.
      const x = shop.x / MOUND_SCALE;
      const y = shop.y / MOUND_SCALE + left;
      object.position.set(x, y, GROUND_Z);
      return {
        x: (x + sway.x) * MOUND_SCALE,
        y: (y + sway.y) * MOUND_SCALE,
        scale: MOUND_SCALE,
      };
    },
    update(time) {
      if (loose) rock(time);
      const [slow, fast] = glowing.speed;
      lightMaterial.opacity =
        glowing.strength +
        glowing.flicker * (Math.sin(time * slow) * 0.6 + Math.sin(time * fast) * 0.4);
    },
    dispose() {
      sign.dispose();
      pupa?.dispose();
      for (const mesh of [foot, slope, top, light]) mesh.geometry.dispose();
      for (const material of [footMaterial, slopeMaterial, topMaterial, lightMaterial])
        material.dispose();
      for (const picture of [footPicture, slopePicture, topPicture, lightPicture])
        picture.dispose();
    },
  };
}
