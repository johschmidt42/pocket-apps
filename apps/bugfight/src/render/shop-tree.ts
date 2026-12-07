import {
  type BufferGeometry,
  type CanvasTexture,
  CatmullRomCurve3,
  Color,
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
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { VISIT } from "../sim/lesson.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { createShopFront, DECK, spiderOnDeck } from "./shop-front.ts";
import {
  canvasTexture,
  drawnInFront,
  GROUND_Z,
  liftScale,
  withPerspective,
} from "./tree-perspective.ts";

/**
 * The tall tree of the shop of the mechanic, in 3D with the perspective of `tree-perspective.ts`:
 * - The trunk: a body of revolution with a wide foot and painted bark. Its top leaves the field.
 * - Roots: they grow out of the foot of the trunk and go down into the ground, where their painted part goes on.
 * - Branches with clumps of painted leaves, high up: they leave the field at the top right.
 * - The front of the shop on the trunk (`shop-front.ts`): an entrance, a deck and a sign.
 * - The ground: the painted roots and the soft shadow to the bottom right.
 */
export type ShopTree = {
  object: Group;
  /**
   * Puts the tree so that the mechanic stands at `shop` (in the view) at the end of the flight. `left` is the way of
   * the ground that is still to come: the tree comes with the ground. Returns the place of the mechanic in the view
   * now, and how many times larger she looks there than on the ground.
   */
  place: (shop: { x: number; y: number }, left: number) => { x: number; y: number; scale: number };
  /** Lets the lights of the shop live. `time` is the time of the scene in seconds. */
  update: (time: number) => void;
  /** The color of the haze of the scene. Set it: the lower part of the tree gets the haze of the ground. */
  haze: Color;
  dispose: () => void;
};

/** The foot of the trunk and the ends of the roots get clear to the ground over this height: they have no hard edge. */
const FOOT_FADE = 40;

/** The trunk: its radius at its foot (without the flare), at its top, its height, and the flare at its foot. */
const TRUNK = { foot: 140, top: 100, height: 1500, flare: 1.22, flareHeight: 240 };

/**
 * The roots: their directions (radians, 0 is to the right). Each grows out of the flare of the trunk and goes down into
 * the ground, where its painted part goes on. None goes out under the deck of the shop.
 */
const ROOTS = [0.35, 1.15, 1.95, 2.55, -2.3, -1.55, -0.85, -0.2];

/** The branches: their height, their direction (radians, 0 is to the right), their rise and their length. */
const BRANCHES: [number, number, number, number][] = [
  [560, Math.PI * 0.66, 0.35, 520],
  [760, Math.PI * 0.06, 0.4, 480],
  [920, Math.PI * -0.34, 0.4, 420],
];

/** The leaves in each clump at the tip of a branch, and their length (field units). */
const LEAVES_PER_CLUMP = 45;
const LEAF_LENGTH = 52;

/** The size of the painted ground of the tree (field units). */
const GROUND_SIZE = 1400;

/** The seed of the pictures of the tree: it looks the same each time. */
const SEED = 71;

/** The bark: long, wavy furrows on brown wood, lighter ridges between them, and some gray green lichen. */
function barkTexture(random: () => number): CanvasTexture {
  const width = 256;
  const height = 512;
  const texture = canvasTexture(width, height, (context) => {
    context.fillStyle = "#5a4535";
    context.fillRect(0, 0, width, height);
    // The picture repeats without a seam: each line also shows at the other edge, and the waves repeat in its height.
    const wavy = (x: number, color: string, lineWidth: number, phase: number) => {
      context.strokeStyle = color;
      context.lineWidth = lineWidth;
      for (const shift of [-width, 0, width]) {
        context.beginPath();
        for (let y = 0; y <= height; y += 16) {
          const wave = Math.sin((y / height) * Math.PI * 4 + phase) * 4;
          if (y === 0) context.moveTo(x + shift + wave, y);
          else context.lineTo(x + shift + wave, y);
        }
        context.stroke();
      }
    };
    for (let furrow = 0; furrow < 22; furrow++) {
      const x = (furrow / 22) * width + random() * 6;
      wavy(x, furrow % 2 === 0 ? "#2f2219" : "#3a2b20", 2 + random() * 2.5, furrow);
      wavy(x + 6, "rgba(150, 120, 90, 0.2)", 2, furrow);
    }
    for (let spot = 0; spot < 30; spot++) {
      const x = random() * width;
      const y = random() * height;
      const size = { x: 4 + random() * 10, y: 3 + random() * 6 };
      context.fillStyle = `rgba(${String(120 + random() * 30)}, 140, 100, 0.35)`;
      for (const dx of [-width, 0, width]) {
        for (const dy of [-height, 0, height]) {
          context.beginPath();
          context.ellipse(x + dx, y + dy, size.x, size.y, 0, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
  });
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(5, 3);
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
 * the soft shadow of the trunk and the crown to the bottom right, and the roots.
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
    // The painted roots go on where the roots of the trunk go into the ground (y down: the angles turn the other way).
    for (const root of ROOTS) {
      const angle = -root;
      const from = { x: Math.cos(angle) * flare * 0.9, y: Math.sin(angle) * flare * 0.9 };
      paintRoot(context, from, angle, 260 + random() * 160, 64 + random() * 14);
    }
  });
}

/** The trunk: a body of revolution around the up axis, with its flare at the foot. */
function trunkGeometry(): LatheGeometry {
  const profile: Vector2[] = [];
  const steps = 24;
  for (let step = 0; step <= steps; step++) {
    const h = (step / steps) * TRUNK.height;
    profile.push(new Vector2(trunkRadius(h), h));
  }
  const geometry = new LatheGeometry(profile, 40);
  // The lathe turns around y: the tree stands along z, the axis to the camera.
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

/**
 * A branch: a bent tube that starts deep in the trunk, grows out and up, and gets thin to its tip (no flat cut end:
 * the tip is nearly a point, in the leaves). Near the trunk it is thicker, a collar where it grows out. Returns its
 * geometry and the places of its clumps of leaves.
 */
function branchGeometry(
  height: number,
  angle: number,
  rise: number,
  length: number,
): { geometry: TubeGeometry; clumps: Vector3[] } {
  const out = new Vector3(Math.cos(angle), Math.sin(angle), 0);
  const point = (part: number, lift: number) =>
    new Vector3(out.x * length * part, out.y * length * part, height + lift);
  const tip = point(1, rise * length);
  // It bends: first nearly level out of the trunk, then up to its tip, with a little swing to the side.
  const side = new Vector3(-out.y, out.x, 0).multiplyScalar(length * 0.08);
  const curve = new CatmullRomCurve3([
    point(-0.05, -20),
    point(0.25, rise * length * 0.12).add(side),
    point(0.6, rise * length * 0.5).sub(side),
    tip,
  ]);
  const geometry = taperedTube(curve, (part) => {
    const collar = Math.max(1 - part / 0.12, 0) ** 2 * 26;
    return 56 * (1 - 0.88 * part) + collar;
  });
  // Leaves grow at its tip and along its outer half.
  return { geometry, clumps: [curve.getPointAt(0.55), curve.getPointAt(0.8), tip] };
}

/** A tube along `curve` with its own radius at each part of its length (0 to 1). */
function taperedTube(curve: CatmullRomCurve3, radiusAt: (part: number) => number): TubeGeometry {
  const along = 28;
  const around = 12;
  const geometry = new TubeGeometry(curve, along, 1, around, false);
  // The tube has the radius 1: each ring gets its own radius.
  const positions = geometry.getAttribute("position");
  const center = new Vector3();
  const vertex = new Vector3();
  for (let ring = 0; ring <= along; ring++) {
    const part = ring / along;
    curve.getPointAt(part, center);
    const radius = radiusAt(part);
    for (let index = 0; index <= around; index++) {
      const at = ring * (around + 1) + index;
      vertex.fromBufferAttribute(positions, at).sub(center).multiplyScalar(radius).add(center);
      positions.setXYZ(at, vertex.x, vertex.y, vertex.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * A root: it starts high in the flare of the trunk, bends out and down, and goes into the ground just after the
 * flare, where its painted part goes on. It is thick at the trunk and thin at its end.
 */
function rootGeometry(angle: number, random: () => number): TubeGeometry {
  const flare = TRUNK.foot * TRUNK.flare;
  const out = new Vector3(Math.cos(angle), Math.sin(angle), 0);
  const side = new Vector3(-out.y, out.x, 0).multiplyScalar((random() - 0.5) * 40);
  const point = (distance: number, lift: number) => out.clone().multiplyScalar(distance).setZ(lift);
  const curve = new CatmullRomCurve3([
    point(flare * 0.45, 170),
    point(flare * 0.95, 85),
    point(flare + 70, 32).add(side),
    point(flare + 150, -12),
  ]);
  const thick = 44 + random() * 10;
  return taperedTube(curve, (part) => thick * (1 - 0.65 * part));
}

/** The radius of the trunk at this height, with its flare at the foot. */
function trunkRadius(lift: number): number {
  const flare = Math.max(1 - lift / TRUNK.flareHeight, 0) ** 2 * (TRUNK.flare - 1) * TRUNK.foot;
  return TRUNK.foot + (TRUNK.top - TRUNK.foot) * (lift / TRUNK.height) + flare;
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
  const haze = new Color();
  // The trunk is clear at its foot. Thus it is drawn after the haze and the dust of the scene, over them (see `trunk`).
  const barkMaterial = withPerspective(
    new MeshLambertMaterial({ map: bark, transparent: true }),
    haze,
    FOOT_FADE,
  );
  // On a branch, the furrows run along it: the bark turned by a quarter.
  const branchBark = bark.clone();
  branchBark.rotation = Math.PI / 2;
  branchBark.center.set(0.5, 0.5);
  branchBark.repeat.set(4, 1);
  branchBark.needsUpdate = true;
  const branchMaterial = withPerspective(new MeshLambertMaterial({ map: branchBark }), haze);
  const leaf = leafTexture();
  const leafMaterial = withPerspective(
    new MeshLambertMaterial({ map: leaf, alphaTest: 0.5, side: DoubleSide }),
    haze,
  );
  const ground = groundTexture(random);
  const groundMaterial = new MeshBasicMaterial({
    map: ground,
    transparent: true,
    depthWrite: false,
  });
  const groundMesh = new Mesh(new PlaneGeometry(GROUND_SIZE, GROUND_SIZE), groundMaterial);
  object.add(groundMesh);
  const trunk = drawnInFront(new Mesh(trunkGeometry(), barkMaterial));
  object.add(trunk);
  const geometries: BufferGeometry[] = [trunk.geometry, groundMesh.geometry];
  // The roots get clear at their ends, as the foot of the trunk.
  const rootMaterial = withPerspective(
    new MeshLambertMaterial({ map: branchBark, transparent: true }),
    haze,
    FOOT_FADE,
  );
  for (const angle of ROOTS) {
    const root = drawnInFront(new Mesh(rootGeometry(angle, random), rootMaterial));
    geometries.push(root.geometry);
    object.add(root);
  }
  const front = createShopFront(trunkRadius, haze);
  object.add(front.object);
  const tips: Vector3[] = [];
  for (const [height, angle, rise, length] of BRANCHES) {
    const { geometry, clumps } = branchGeometry(height, angle, rise, length);
    geometries.push(geometry);
    object.add(new Mesh(geometry, branchMaterial));
    tips.push(...clumps);
  }
  const leaves = leavesMesh(random, tips, leafMaterial);
  geometries.push(leaves.geometry);
  object.add(leaves);
  return {
    object,
    haze,
    update(time) {
      front.update(time);
    },
    place(shop, left) {
      // The tree stands on the ground. The mechanic stands on the deck, higher: she looks larger and further out.
      const scale = liftScale(DECK.lift);
      const spider = spiderOnDeck(trunkRadius(DECK.lift));
      const x = shop.x / scale - spider.x;
      const y = shop.y / scale - spider.y + left;
      object.position.set(x, y, GROUND_Z);
      return { x: (x + spider.x) * scale, y: (y + spider.y) * scale, scale };
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      front.dispose();
      for (const material of [
        barkMaterial,
        branchMaterial,
        rootMaterial,
        leafMaterial,
        groundMaterial,
      ]) {
        material.dispose();
      }
      for (const texture of [bark, branchBark, leaf, ground]) texture.dispose();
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

/**
 * The way of the ground since Seven left the shop in the journey (`VISIT.depart`), in field units: the flight gets
 * faster in its ramp, then it keeps its speed. The tree goes down with the ground.
 */
export function departGone(seconds: number): number {
  const { ramp, speed } = VISIT.depart;
  return seconds < ramp ? (speed * seconds * seconds) / (2 * ramp) : speed * (seconds - ramp / 2);
}

/** The pace of the flight since Seven left the shop, as a part of the full speed of the ground. */
export function departPace(seconds: number, groundSpeed: number): number {
  const { ramp, speed } = VISIT.depart;
  return (speed * Math.min(seconds / ramp, 1)) / groundSpeed;
}
