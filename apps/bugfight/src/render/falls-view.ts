import {
  CanvasTexture,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from "three";
import { CLOD } from "../content/enemies.ts";
import { ease } from "../models/pose.ts";
import type { GameState } from "../sim/state.ts";
import { context2d } from "./paint-canvas.ts";
import { LAYER } from "./stage.ts";

/**
 * The cave-in (`sim/cavein.ts`) in the picture: the shadows on the floor, and the crumbs and roots that fall from the
 * roof. The camera looks down: a fall comes from near the camera and lands on the floor, away from it. Thus a crumb is
 * big at the start of its fall and gets smaller until it lands. Its shadow grows and gets sharper under it: the player
 * sees where it lands. The big clods are figures (`models/clod.ts`): this view draws only their shadows.
 */
export type FallsView = {
  object: Group;
  update: (state: GameState) => void;
  dispose: () => void;
};

/** The picture shows at most this many shadows, crumbs and roots at the same time. */
const MOST = { shadows: 220, crumbs: 180, roots: 24 };

/** The shadows lie on the floor: over the ground and the shade of the weather, under the gas and the enemies. */
const SHADOW_DEPTH = -120;
/** The falling crumbs and roots are near the camera: in front of the enemies and the shots, behind Seven. */
const FALL_DEPTH = LAYER.player - 20;

/** The ring of sand of the shadow texture is at 54 of its 64 pixels: the full shadow puts it on the hurt radius. */
const RING = 64 / 54;

/** A fall near the roof is this far up and to the left of its shadow, as the light falls from the top left. */
const LIFT = { x: -110, y: 110 };

/** A crumb near the roof is this many times as big as on the floor. */
const ROOF_SIZE = 1.8;

/** A canvas texture of `width` × `height` pixels, painted by `paint`. */
function texture(
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(context2d(canvas));
  const result = new CanvasTexture(canvas);
  result.colorSpace = SRGBColorSpace;
  return result;
}

/**
 * A round shadow: dark in its middle, and at its edge a ring of pale grains of sand that trickle from the roof. The ring
 * shows where the fall hurts: on the dark floor of the nest, a shadow alone was hard to see.
 */
function shadowTexture(): CanvasTexture {
  return texture(128, 128, (context) => {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 60);
    gradient.addColorStop(0, "rgba(8, 4, 2, 0.85)");
    gradient.addColorStop(0.75, "rgba(8, 4, 2, 0.7)");
    gradient.addColorStop(1, "rgba(8, 4, 2, 0.15)");
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(64, 64, 60, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "rgba(214, 186, 140, 0.75)";
    for (let grain = 0; grain < 70; grain++) {
      const angle = (grain / 70) * Math.PI * 2 + (grain % 3) * 0.05;
      const reach = 54 + ((grain * 7) % 5) - 2;
      context.beginPath();
      context.arc(
        64 + Math.cos(angle) * reach,
        64 + Math.sin(angle) * reach,
        1.6 + (grain % 3) * 0.5,
        0,
        Math.PI * 2,
      );
      context.fill();
    }
  });
}

/** A crumb of packed loam: a round lump, light at its top left, dark at its bottom right, with grains on it. */
function crumbTexture(): CanvasTexture {
  return texture(64, 64, (context) => {
    const gradient = context.createRadialGradient(24, 22, 2, 32, 32, 30);
    gradient.addColorStop(0, "#a07c5a");
    gradient.addColorStop(0.55, "#6e5038");
    gradient.addColorStop(1, "#3e2a1c");
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(32, 4);
    context.bezierCurveTo(50, 4, 60, 18, 58, 34);
    context.bezierCurveTo(56, 52, 42, 60, 30, 59);
    context.bezierCurveTo(14, 58, 4, 46, 6, 30);
    context.bezierCurveTo(8, 14, 18, 4, 32, 4);
    context.fill();
    context.fillStyle = "rgba(200, 180, 150, 0.55)";
    for (const [x, y, size] of [
      [22, 20, 2.4],
      [38, 16, 1.8],
      [30, 34, 2],
      [44, 40, 1.6],
      [18, 42, 1.8],
    ] as const) {
      context.beginPath();
      context.arc(x, y, size, 0, Math.PI * 2);
      context.fill();
    }
  });
}

/** A root: a long, dark brown bar, thicker at one end, with a light line along its top and some thin rootlets. */
function rootTexture(): CanvasTexture {
  return texture(256, 32, (context) => {
    context.lineCap = "round";
    context.strokeStyle = "#3a2618";
    context.lineWidth = 2;
    for (const [x, side] of [
      [60, -1],
      [120, 1],
      [180, -1],
    ] as const) {
      context.beginPath();
      context.moveTo(x, 16);
      context.lineTo(x + 18, 16 + side * 13);
      context.stroke();
    }
    context.strokeStyle = "#4a3020";
    for (const [from, to, width] of [
      [8, 90, 14],
      [90, 170, 11],
      [170, 248, 8],
    ] as const) {
      context.lineWidth = width;
      context.beginPath();
      context.moveTo(from, 16);
      context.lineTo(to, 16);
      context.stroke();
    }
    context.strokeStyle = "rgba(170, 130, 90, 0.7)";
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(10, 11);
    context.lineTo(246, 13);
    context.stroke();
  });
}

/** An instanced mesh of quads with a texture, for up to `most` things. */
function quads(map: CanvasTexture, most: number, geometry: PlaneGeometry) {
  const material = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const mesh = new InstancedMesh(geometry, material, most);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  return { mesh, material };
}

export function createFallsView(): FallsView {
  const object = new Group();
  object.name = "falls";
  const geometry = new PlaneGeometry(2, 2);
  const textures = { shadow: shadowTexture(), crumb: crumbTexture(), root: rootTexture() };
  const shadows = quads(textures.shadow, MOST.shadows, geometry);
  const crumbs = quads(textures.crumb, MOST.crumbs, geometry);
  const roots = quads(textures.root, MOST.roots, geometry);
  shadows.mesh.position.z = SHADOW_DEPTH;
  crumbs.mesh.position.z = FALL_DEPTH;
  roots.mesh.position.z = FALL_DEPTH;
  object.add(shadows.mesh, crumbs.mesh, roots.mesh);

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const zAxis = new Vector3(0, 0, 1);
  const place = new Vector3();
  const size = new Vector3();
  /** Puts one quad of a mesh at a place, with a turn and a size (half its width and half its height). */
  const put = (
    mesh: InstancedMesh,
    index: number,
    x: number,
    y: number,
    angle: number,
    wide: number,
    high: number,
  ) => {
    turn.setFromAxisAngle(zAxis, angle);
    place.set(x, y, 0);
    size.set(wide, high, 1);
    matrix.compose(place, turn, size);
    mesh.setMatrixAt(index, matrix);
  };

  return {
    object,
    update(state) {
      let shadowCount = 0;
      let crumbCount = 0;
      let rootCount = 0;
      for (const fall of state.falls) {
        if (fall.ticks >= fall.fallTicks) continue;
        const part = fall.ticks / fall.fallTicks;
        // The shadow grows from a faint spot to its full size.
        const shadow = 0.55 + 0.45 * part;
        // The fall gets smaller, faster at the end.
        const near = ROOF_SIZE + (1 - ROOF_SIZE) * ease(part);
        // High up, the fall is up and to the left of its shadow (the light falls from the top left), and it comes
        // down onto it. Straight over its shadow, it would hide the shadow, the warning, until it lands.
        const high = 1 - ease(part);
        const fallX = fall.x + LIFT.x * high;
        const fallY = fall.y + LIFT.y * high;
        if (fall.kind === "crumb") {
          if (shadowCount < MOST.shadows) {
            put(
              shadows.mesh,
              shadowCount,
              fall.x,
              fall.y,
              0,
              fall.radius * RING * shadow,
              fall.radius * RING * shadow,
            );
            shadowCount += 1;
          }
          if (crumbCount < MOST.crumbs) {
            const angle = fall.look * Math.PI * 2 + part * 2.5;
            put(
              crumbs.mesh,
              crumbCount,
              fallX,
              fallY,
              angle,
              fall.radius * 0.8 * near,
              fall.radius * 0.8 * near,
            );
            crumbCount += 1;
          }
        } else {
          if (shadowCount < MOST.shadows) {
            const long = (fall.length / 2) * (0.8 + 0.2 * part) * 1.1;
            put(
              shadows.mesh,
              shadowCount,
              fall.x,
              fall.y,
              fall.angle,
              long,
              fall.radius * 1.6 * shadow,
            );
            shadowCount += 1;
          }
          if (rootCount < MOST.roots) {
            put(
              roots.mesh,
              rootCount,
              fallX,
              fallY,
              fall.angle,
              (fall.length / 2) * near,
              fall.radius * near,
            );
            rootCount += 1;
          }
        }
      }
      // The shadows of the big clods: as wide as the place where they hurt.
      for (const enemy of state.enemies) {
        if (enemy.kind !== "clod" || enemy.state !== "falling" || shadowCount >= MOST.shadows)
          continue;
        const part = Math.min(enemy.stateTicks / enemy.fallTicks, 1);
        const radius = CLOD.impactRadius * RING * (0.55 + 0.45 * part);
        put(shadows.mesh, shadowCount, enemy.x, enemy.y, 0, radius, radius);
        shadowCount += 1;
      }
      for (const [mesh, count] of [
        [shadows.mesh, shadowCount],
        [crumbs.mesh, crumbCount],
        [roots.mesh, rootCount],
      ] as const) {
        mesh.count = count;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      geometry.dispose();
      for (const map of Object.values(textures)) map.dispose();
      for (const one of [shadows, crumbs, roots]) one.material.dispose();
    },
  };
}
