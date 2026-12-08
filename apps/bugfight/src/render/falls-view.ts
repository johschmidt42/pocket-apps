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
import { CAVEIN, CLOD } from "../content/enemies.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { ease } from "../models/pose.ts";
import type { GameState } from "../sim/state.ts";
import { paintClodCanvas } from "./clod-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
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
const MOST = { shadows: 260, crumbs: 200, roots: 40 };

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

/** A grain of sand: a small, pale, soft dot. Grains trickle behind each fall, from the roof. */
function sandTexture(): CanvasTexture {
  return texture(16, 16, (context) => {
    const gradient = context.createRadialGradient(8, 8, 0, 8, 8, 8);
    gradient.addColorStop(0, "rgba(220, 196, 156, 0.95)");
    gradient.addColorStop(1, "rgba(220, 196, 156, 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 16, 16);
  });
}

/** Rubble on the floor after a landing: loose crumbs of loam around a flat heap, with short shades. */
function rubbleTexture(): CanvasTexture {
  return texture(128, 128, (context) => {
    const random = cosmeticRandom(9157);
    for (let bit = 0; bit < 34; bit++) {
      const angle = random() * Math.PI * 2;
      const reach = 46 * Math.sqrt(random());
      const x = 64 + Math.cos(angle) * reach;
      const y = 64 + Math.sin(angle) * reach;
      const size = 3 + random() * (bit < 6 ? 9 : 5);
      context.fillStyle = "rgba(15, 8, 3, 0.55)";
      context.beginPath();
      context.ellipse(x + size * 0.35, y + size * 0.45, size, size * 0.8, random(), 0, Math.PI * 2);
      context.fill();
      const lump = context.createLinearGradient(x - size, y - size, x + size, y + size);
      lump.addColorStop(0, "#a8825a");
      lump.addColorStop(1, "#4a3220");
      context.fillStyle = lump;
      context.beginPath();
      context.ellipse(x, y, size, size * 0.8, random(), 0, Math.PI * 2);
      context.fill();
    }
  });
}

/** The number of painted kinds of crumbs: each fall shows one of them (by its `look`). */
const CRUMB_KINDS = 3;
/** The grains of sand that trickle behind one fall. */
const TRAIL = 5;

export function createFallsView(): FallsView {
  const object = new Group();
  object.name = "falls";
  const geometry = new PlaneGeometry(2, 2);
  const crumbTextures = Array.from({ length: CRUMB_KINDS }, (_, kind) => {
    const map = new CanvasTexture(paintClodCanvas(1201 + kind * 97, 128));
    map.colorSpace = SRGBColorSpace;
    return map;
  });
  const textures = [
    shadowTexture(),
    rootTexture(),
    sandTexture(),
    rubbleTexture(),
    ...crumbTextures,
  ];
  const [shadowMap, rootMap, sandMap, rubbleMap] = textures;
  if (
    shadowMap === undefined ||
    rootMap === undefined ||
    sandMap === undefined ||
    rubbleMap === undefined
  ) {
    throw new Error("The textures of the falls are missing.");
  }
  const shadows = quads(shadowMap, MOST.shadows, geometry);
  const rubble = quads(rubbleMap, MOST.shadows, geometry);
  const crumbs = crumbTextures.map((map) => quads(map, MOST.crumbs, geometry));
  const roots = quads(rootMap, MOST.roots, geometry);
  const sand = quads(sandMap, MOST.crumbs * TRAIL, geometry);
  shadows.mesh.position.z = SHADOW_DEPTH;
  rubble.mesh.position.z = SHADOW_DEPTH + 5;
  roots.mesh.position.z = FALL_DEPTH;
  sand.mesh.position.z = FALL_DEPTH - 2;
  for (const one of crumbs) one.mesh.position.z = FALL_DEPTH;
  object.add(shadows.mesh, rubble.mesh, sand.mesh, roots.mesh, ...crumbs.map((one) => one.mesh));
  const all = [shadows, rubble, roots, sand, ...crumbs];

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const zAxis = new Vector3(0, 0, 1);
  const place = new Vector3();
  const size = new Vector3();
  /** The next free quad of each mesh in this picture. */
  const counts = new Map<InstancedMesh, number>();
  /** Puts the next quad of a mesh at a place, with a turn and a size (half its width and half its height). */
  const put = (
    mesh: InstancedMesh,
    x: number,
    y: number,
    angle: number,
    wide: number,
    high: number,
  ) => {
    const index = counts.get(mesh) ?? 0;
    if (index >= mesh.instanceMatrix.count) return;
    counts.set(mesh, index + 1);
    turn.setFromAxisAngle(zAxis, angle);
    place.set(x, y, 0);
    size.set(wide, high, 1);
    matrix.compose(place, turn, size);
    mesh.setMatrixAt(index, matrix);
  };
  /** Grains of sand that trickle from the roof onto a fall: on the line from it up to the top left. */
  const trail = (x: number, y: number, high: number, look: number) => {
    for (let grain = 0; grain < TRAIL; grain++) {
      const along = (grain + 1) * (0.18 + 0.04 * Math.sin(look * 40 + grain)) * high;
      const side = Math.sin(look * 70 + grain * 2.3) * 8;
      put(sand.mesh, x + LIFT.x * along + side, y + LIFT.y * along - side, 0, 3.5, 3.5);
    }
  };
  const rubbleTicks = ticksOf(CAVEIN.rubbleSeconds);

  return {
    object,
    update(state) {
      counts.clear();
      for (const fall of state.falls) {
        if (fall.ticks >= fall.fallTicks) {
          // Rubble: it lies flat, and in its last third it sinks into the floor.
          const age = (fall.ticks - fall.fallTicks) / rubbleTicks;
          const fade = Math.min((1 - age) * 3, 1);
          if (fall.kind === "crumb") {
            const wide = fall.radius * 1.1 * fade;
            put(rubble.mesh, fall.x, fall.y, fall.look * Math.PI * 2, wide, wide);
          } else {
            put(
              roots.mesh,
              fall.x,
              fall.y,
              fall.angle,
              (fall.length / 2) * fade,
              fall.radius * fade,
            );
          }
          continue;
        }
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
        trail(fallX, fallY, 1, fall.look);
        if (fall.kind === "crumb") {
          const ring = fall.radius * RING * shadow;
          put(shadows.mesh, fall.x, fall.y, 0, ring, ring);
          const kind = crumbs[Math.floor(fall.look * CRUMB_KINDS) % CRUMB_KINDS] ?? crumbs[0];
          const wide = fall.radius * 1.1 * near;
          if (kind !== undefined)
            put(kind.mesh, fallX, fallY, fall.look * Math.PI * 2 + part * 2.5, wide, wide);
        } else {
          const long = (fall.length / 2) * (0.8 + 0.2 * part) * 1.1;
          put(shadows.mesh, fall.x, fall.y, fall.angle, long, fall.radius * 1.6 * shadow);
          put(roots.mesh, fallX, fallY, fall.angle, (fall.length / 2) * near, fall.radius * near);
        }
      }
      // The shadows of the big clods: as wide as the place where they hurt. Sand trickles from the roof over them.
      for (const enemy of state.enemies) {
        if (enemy.kind !== "clod" || enemy.state !== "falling") continue;
        const part = Math.min(enemy.stateTicks / enemy.fallTicks, 1);
        const radius = CLOD.impactRadius * RING * (0.55 + 0.45 * part);
        put(shadows.mesh, enemy.x, enemy.y, 0, radius, radius);
        trail(enemy.x, enemy.y, 1.6, enemy.look);
      }
      for (const one of all) {
        one.mesh.count = counts.get(one.mesh) ?? 0;
        one.mesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      geometry.dispose();
      for (const map of textures) map.dispose();
      for (const one of all) one.material.dispose();
    },
  };
}
