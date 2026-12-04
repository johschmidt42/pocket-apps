import {
  type BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type Material,
} from "three";
import { VISIT } from "../sim/lesson.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { context2d } from "./paint-canvas.ts";
import { LAYER } from "./stage.ts";

/**
 * The tall tree of the shop of the mechanic (the user's choice of the prototype of 2026-12-04: a 3D tree with a
 * perspective). The camera looks down on the garden. A tall thing is nearer to the camera at its top: it looks larger
 * there and leans away from the middle of the view, more and more as we fly to it (as the houses of GTA 2). A shader
 * gives each point of the tree this view (`withPerspective()`): a camera that looks straight down from the height
 * `CAMERA_HEIGHT`. At the height 0 it is the flat view of the painted lawn, so the foot of the tree lies exactly on it.
 * - The trunk: a body of revolution with a wide foot and painted bark. Its top leaves the field.
 * - Branches with clumps of painted leaves, high up: they leave the field at the top right.
 * - The ground: its roots, its soft shadow to the bottom right, and the entrance of the shop between two roots at the
 *   edge of its foot: a dark hole under the trunk. The mechanic stands in it.
 */
export type ShopTree = {
  object: Group;
  /** Puts the tree with the entrance of the shop at this place of the ground (field units). */
  place: (x: number, y: number) => void;
  dispose: () => void;
};

/** The height of the camera over the ground, in field units: a lower camera gives a stronger perspective. */
export const CAMERA_HEIGHT = 2600;

/** The depth of the ground of the tree: on the lawn, under the plants. Its higher parts are nearer. */
const GROUND_Z = LAYER.treeRoots;

/** The trunk: its radius at its foot (without the flare), at its top, its height, and the flare at its foot. */
const TRUNK = { foot: 150, top: 92, height: 1200, flare: 1.5, flareHeight: 150 };

/** The entrance of the shop, from the middle of the trunk: at the edge of its foot, to the front left. */
const ENTRANCE = { x: -228, y: -78 };

/** The branches: their height, their direction (radians, 0 is to the right), their rise and their length. */
const BRANCHES: [number, number, number, number][] = [
  [560, Math.PI * 0.62, 0.35, 520],
  [720, Math.PI * 0.08, 0.4, 480],
  [860, Math.PI * -0.3, 0.4, 420],
  [980, Math.PI * 0.9, 0.5, 380],
];

/** The leaves in each clump at the tip of a branch, and their length (field units). */
const LEAVES_PER_CLUMP = 70;
const LEAF_LENGTH = 52;

/** The size of the painted ground of the tree (field units). */
const GROUND_SIZE = 1400;

/** The seed of the pictures of the tree: it looks the same each time. */
const SEED = 71;

/** Makes a material draw with the perspective: the height of a point is its z over the ground of the tree. */
function withPerspective<M extends Material>(material: M): M {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uHeight = { value: CAMERA_HEIGHT };
    shader.uniforms.uGround = { value: GROUND_Z };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uHeight;\nuniform float uGround;",
      )
      .replace(
        "#include <project_vertex>",
        `vec4 localPoint = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          localPoint = instanceMatrix * localPoint;
        #endif
        vec4 worldPoint = modelMatrix * localPoint;
        float lift = worldPoint.z - uGround;
        float k = uHeight / max( uHeight - lift, 1.0 );
        worldPoint.xy *= k;
        // Higher parts are nearer, but the whole tree stays behind the figures.
        worldPoint.z = uGround + lift * 0.4;
        vec4 mvPosition = viewMatrix * worldPoint;
        gl_Position = projectionMatrix * mvPosition;`,
      );
  };
  material.customProgramCacheKey = () => "bugfight-shop-tree";
  return material;
}

/** A canvas, `width` x `height` pixels, and its texture. */
function canvasTexture(
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(context2d(canvas));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The bark: long, wavy furrows on brown wood, lighter ridges between them, and some gray green lichen. */
function barkTexture(random: () => number): CanvasTexture {
  const texture = canvasTexture(256, 512, (context) => {
    context.fillStyle = "#5a4535";
    context.fillRect(0, 0, 256, 512);
    for (let furrow = 0; furrow < 22; furrow++) {
      const x = (furrow / 22) * 256 + random() * 6;
      context.strokeStyle = furrow % 2 === 0 ? "#2f2219" : "#3a2b20";
      context.lineWidth = 3 + random() * 4;
      context.beginPath();
      for (let y = 0; y <= 512; y += 32) {
        const wave = Math.sin(y / 60 + furrow) * 4;
        if (y === 0) context.moveTo(x + wave, y);
        else context.lineTo(x + wave, y);
      }
      context.stroke();
      context.strokeStyle = "rgba(150, 120, 90, 0.35)";
      context.lineWidth = 2;
      context.beginPath();
      for (let y = 0; y <= 512; y += 32) {
        const wave = Math.sin(y / 60 + furrow) * 4;
        if (y === 0) context.moveTo(x + 6 + wave, y);
        else context.lineTo(x + 6 + wave, y);
      }
      context.stroke();
    }
    for (let spot = 0; spot < 30; spot++) {
      context.fillStyle = `rgba(${String(120 + random() * 30)}, 140, 100, 0.35)`;
      context.beginPath();
      context.ellipse(
        random() * 256,
        random() * 512,
        4 + random() * 10,
        3 + random() * 6,
        0,
        0,
        Math.PI * 2,
      );
      context.fill();
    }
  });
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(3, 4);
  return texture;
}

/** One leaf: pointed, dark green, a lighter half, a light middle vein. Clear around it. */
function leafTexture(): CanvasTexture {
  return canvasTexture(64, 128, (context) => {
    const leafPath = () => {
      context.beginPath();
      context.moveTo(32, 124);
      context.bezierCurveTo(2, 90, 6, 30, 32, 4);
      context.bezierCurveTo(58, 30, 62, 90, 32, 124);
    };
    context.fillStyle = "#2c6a2f";
    leafPath();
    context.fill();
    context.save();
    leafPath();
    context.clip();
    context.fillStyle = "#3f8a3b";
    context.fillRect(0, 0, 32, 128);
    context.restore();
    context.strokeStyle = "rgba(190, 230, 150, 0.6)";
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(32, 120);
    context.lineTo(32, 10);
    context.stroke();
  });
}

/** A root on the lawn, seen from above: a wide band that gets thin, with a light ridge to the top left (y goes down). */
function paintRoot(
  context: CanvasRenderingContext2D,
  from: { x: number; y: number },
  angle: number,
  length: number,
  width: number,
): void {
  const steps = 14;
  const layers: [string, number, number][] = [
    ["rgba(8, 20, 10, 0.4)", 1.3, 0.25],
    ["#33261c", 1, 0],
    ["#56412f", 0.64, -0.1],
    ["#7a624a", 0.22, -0.28],
  ];
  context.lineCap = "round";
  for (const [color, scale, shift] of layers) {
    context.strokeStyle = color;
    for (let step = 0; step < steps; step++) {
      const at = (part: number) => {
        const bend = Math.sin(part * 3 + angle) * 0.14;
        const across = width * (1 - 0.8 * part) * shift;
        return {
          x: from.x + Math.cos(angle + bend) * length * part - Math.sin(angle) * across,
          y: from.y + Math.sin(angle + bend) * length * part + Math.cos(angle) * across,
        };
      };
      const start = at(step / steps);
      const end = at((step + 1) / steps);
      context.lineWidth = width * (1 - (0.8 * step) / steps) * scale;
      context.beginPath();
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
      context.stroke();
    }
  }
}

/**
 * The ground of the tree, seen from above (`GROUND_SIZE` field units, the middle of the trunk in the middle, y down):
 * the soft shadow of the trunk and the crown to the bottom right, the roots, and the entrance of the shop.
 */
function groundTexture(random: () => number): CanvasTexture {
  const pixels = 1024;
  const scale = pixels / GROUND_SIZE;
  return canvasTexture(pixels, pixels, (context) => {
    context.setTransform(scale, 0, 0, scale, pixels / 2, pixels / 2);
    const shade = context.createRadialGradient(80, 90, 60, 80, 90, 560);
    shade.addColorStop(0, "rgba(6, 16, 8, 0.55)");
    shade.addColorStop(1, "rgba(6, 16, 8, 0)");
    context.fillStyle = shade;
    context.beginPath();
    context.ellipse(80, 90, 560, 420, 0.5, 0, Math.PI * 2);
    context.fill();
    const flare = TRUNK.foot * TRUNK.flare;
    // The roots start under the flare of the trunk. The entrance lies between the two roots at the front left.
    const angles = [2.2, 2.95, 3.5, 4.3, 5.1, 0.25, 1.1, 1.65];
    for (const angle of angles) {
      const from = { x: Math.cos(angle) * flare * 0.75, y: Math.sin(angle) * flare * 0.75 };
      paintRoot(context, from, angle, 240 + random() * 160, 80 + random() * 20);
    }
    // The entrance: a dark hole under the foot of the trunk (y down: the front is +y).
    const entrance = { x: ENTRANCE.x, y: -ENTRANCE.y };
    const hole = context.createRadialGradient(
      entrance.x + 20,
      entrance.y - 10,
      6,
      entrance.x,
      entrance.y,
      90,
    );
    hole.addColorStop(0, "#030201");
    hole.addColorStop(0.6, "#0f0905");
    hole.addColorStop(1, "rgba(15, 9, 5, 0)");
    context.fillStyle = hole;
    context.beginPath();
    context.ellipse(entrance.x, entrance.y, 92, 70, -0.35, 0, Math.PI * 2);
    context.fill();
    // Its lip of earth and bark at the front, lit from the top left.
    context.strokeStyle = "#7d6146";
    context.lineWidth = 8;
    context.beginPath();
    context.ellipse(entrance.x, entrance.y, 80, 60, -0.35, Math.PI * 0.15, Math.PI * 0.95);
    context.stroke();
  });
}

/** The trunk: a body of revolution around the up axis, with its flare at the foot. */
function trunkGeometry(): LatheGeometry {
  const profile: Vector2[] = [];
  const steps = 24;
  for (let step = 0; step <= steps; step++) {
    const h = (step / steps) * TRUNK.height;
    const flare = Math.max(1 - h / TRUNK.flareHeight, 0) ** 2 * (TRUNK.flare - 1) * TRUNK.foot;
    const radius = TRUNK.foot + (TRUNK.top - TRUNK.foot) * (h / TRUNK.height) + flare;
    profile.push(new Vector2(radius, h));
  }
  const geometry = new LatheGeometry(profile, 40);
  // The lathe turns around y: the tree stands along z, the axis to the camera.
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

/** The leaves of the clumps at the tips of the branches: one instanced mesh of painted leaves. */
function leavesMesh(
  random: () => number,
  tips: Vector3[],
  material: MeshLambertMaterial,
): InstancedMesh {
  const geometry = new PlaneGeometry(LEAF_LENGTH * 0.5, LEAF_LENGTH);
  const mesh = new InstancedMesh(geometry, material, tips.length * LEAVES_PER_CLUMP);
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const up = new Vector3(0, 0, 1);
  let index = 0;
  for (const tip of tips) {
    for (let leaf = 0; leaf < LEAVES_PER_CLUMP; leaf++) {
      const radius = 30 + Math.sqrt(random()) * 120;
      const around = random() * Math.PI * 2;
      const place = new Vector3(
        tip.x + Math.cos(around) * radius,
        tip.y + Math.sin(around) * radius,
        tip.z + (random() - 0.5) * 70,
      );
      // Most leaves face the sky, a little tilted; each points away from the middle of its clump.
      const tilt = new Vector3(Math.cos(around), Math.sin(around), 0)
        .multiplyScalar(0.5)
        .add(up)
        .normalize();
      turn.setFromUnitVectors(up, tilt);
      turn.multiply(new Quaternion().setFromAxisAngle(up, around - Math.PI / 2 + (random() - 0.5)));
      const size = 0.7 + random() * 0.6;
      matrix.compose(place, turn, new Vector3(size, size, size));
      mesh.setMatrixAt(index, matrix);
      index += 1;
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

export function createShopTree(): ShopTree {
  const random = cosmeticRandom(SEED);
  const object = new Group();
  object.name = "shop-tree";
  const bark = barkTexture(random);
  const barkMaterial = withPerspective(new MeshLambertMaterial({ map: bark }));
  const leaf = leafTexture();
  const leafMaterial = withPerspective(
    new MeshLambertMaterial({ map: leaf, alphaTest: 0.5, side: DoubleSide }),
  );
  const ground = groundTexture(random);
  const groundMaterial = new MeshBasicMaterial({
    map: ground,
    transparent: true,
    depthWrite: false,
  });
  const groundMesh = new Mesh(new PlaneGeometry(GROUND_SIZE, GROUND_SIZE), groundMaterial);
  object.add(groundMesh);
  const trunk = new Mesh(trunkGeometry(), barkMaterial);
  object.add(trunk);
  const tips: Vector3[] = [];
  const geometries: BufferGeometry[] = [trunk.geometry, groundMesh.geometry];
  for (const [height, angle, rise, length] of BRANCHES) {
    const geometry = new CylinderGeometry(20, 54, length, 14);
    geometries.push(geometry);
    const branch = new Mesh(geometry, barkMaterial);
    const direction = new Vector3(Math.cos(angle), Math.sin(angle), rise).normalize();
    branch.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), direction);
    branch.position.set(
      direction.x * length * 0.5,
      direction.y * length * 0.5,
      height + direction.z * length * 0.5,
    );
    object.add(branch);
    tips.push(
      new Vector3(direction.x * length, direction.y * length, height + direction.z * length),
    );
  }
  const leaves = leavesMesh(random, tips, leafMaterial);
  geometries.push(leaves.geometry);
  object.add(leaves);
  return {
    object,
    place(x, y) {
      object.position.set(x - ENTRANCE.x, y - ENTRANCE.y, GROUND_Z);
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const material of [barkMaterial, leafMaterial, groundMaterial]) material.dispose();
      for (const texture of [bark, leaf, ground]) texture.dispose();
      leaves.dispose();
    },
  };
}

function smoother(part: number): number {
  const t = Math.min(Math.max(part, 0), 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** The way of the ground to the shop that is still to come at this time of the scene, in field units. */
export function approachLeft(seconds: number): number {
  const { distance, seconds: length } = VISIT.approach;
  return distance * (1 - smoother(seconds / length));
}

/**
 * The pace of the flight at this time of the scene, as a part of the full speed of the ground: the flight starts, gets
 * fast and brakes until the shop is at its place. All layers move with it: nothing flies in by itself.
 */
export function approachPace(seconds: number, groundSpeed: number): number {
  const { distance, seconds: length } = VISIT.approach;
  const x = seconds / length;
  if (x <= 0 || x >= 1) return 0;
  const slope = 30 * x ** 4 - 60 * x ** 3 + 30 * x ** 2;
  return (distance * slope) / length / groundSpeed;
}
