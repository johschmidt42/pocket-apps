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
import { IRON_WOODLOUSE } from "../content/ironwoodlouse.ts";
import { ironBossOf } from "../sim/iron-parts.ts";
import { BRICK_PICTURE, paintBrickRubble, paintVaultBrick } from "./iron-marks-painter.ts";
import { clodRadius } from "../sim/cavein.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { ease } from "../models/pose.ts";
import { FIELD } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { context2d } from "./paint-canvas.ts";
import { LAYER } from "./stage.ts";

/**
 * What falls from a roof. The rocks of the crumbling roof (`sim/cavein.ts`) are figures (`models/clod.ts`): this view draws
 * the warning at the top edge (a dark spot that fills with light, and sand that trickles down) and the sand behind
 * them. The bricks of the vault of the Iron Woodlouse fall from near the camera to the floor: they get smaller, and
 * their shadow and its fill of time show where and when they land.
 */
export type FallsView = {
  object: Group;
  update: (state: GameState) => void;
  dispose: () => void;
};

/** The picture shows at most this many shadows and grains of sand at the same time. */
const MOST = { shadows: 80, sand: 600 };

/** The shadows lie on the floor: over the ground and the shade of the weather, under the gas and the enemies. */
const SHADOW_DEPTH = -120;
/** The falling bricks are near the camera: in front of the enemies and the shots, behind Seven. */
const FALL_DEPTH = LAYER.player - 20;

/** The ring of sand of the shadow texture is at 54 of its 64 pixels: the full shadow puts it on the hurt radius. */
const RING = 64 / 54;

/** A fall near the roof is this far up and to the left of its shadow, as the light falls from the top left. */
const LIFT = { x: -110, y: 110 };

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

/**
 * The fill of time: a warm disc that grows in the shadow from its middle and fills it when the fall lands. The falls
 * have different times; the fill shows when each one lands (the user found it hard to tell, 2026-12-08). It stays in its
 * shadow, as the fills of the zones of many games (Guild Wars 2, Final Fantasy XIV). (First a ring closed on the
 * shadow from outside: when many crumbs fell at once in the cave-in, a hundred rings crossed each other, and the user
 * lost the overview.)
 * Its edge is at 108 of its 128 pixels (54 of 64), as the ring of sand of the shadow, and a little brighter: the
 * player sees how far it has grown.
 */
function timeFillTexture(): CanvasTexture {
  return texture(256, 256, (context) => {
    const fill = context.createRadialGradient(128, 128, 0, 128, 128, 108);
    fill.addColorStop(0, "rgba(255, 160, 50, 0.22)");
    fill.addColorStop(0.85, "rgba(255, 170, 60, 0.34)");
    fill.addColorStop(0.97, "rgba(255, 205, 120, 0.6)");
    fill.addColorStop(1, "rgba(255, 205, 120, 0)");
    context.fillStyle = fill;
    context.beginPath();
    context.arc(128, 128, 108, 0, Math.PI * 2);
    context.fill();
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

/** The painted bricks of the vault of the cellar, and the most of them in the picture. */
const BRICK_KINDS = 4;
const MOST_BRICKS = 40;

/** A picture of a painter that paints around (0, 0). */
function centered(
  size: { width: number; height: number },
  paint: (context: CanvasRenderingContext2D) => void,
): CanvasTexture {
  return texture(size.width, size.height, (context) => {
    context.translate(size.width / 2, size.height / 2);
    paint(context);
  });
}

/** The grains of sand that trickle behind one fall. */
const TRAIL = 5;
/** The grains of sand at the top edge that warn of a rock. */
const WARNING = 14;

export function createFallsView(): FallsView {
  const object = new Group();
  object.name = "falls";
  const geometry = new PlaneGeometry(2, 2);
  const textures = [shadowTexture(), sandTexture(), timeFillTexture()];
  const brickTextures = Array.from({ length: BRICK_KINDS }, (_, kind) =>
    centered(BRICK_PICTURE, (context) => {
      paintVaultBrick(context, kind);
    }),
  );
  const brickRubbleTexture = centered(BRICK_PICTURE, paintBrickRubble);
  const [shadowMap, sandMap, timeFillMap] = textures;
  if (shadowMap === undefined || sandMap === undefined || timeFillMap === undefined) {
    throw new Error("The textures of the falls are missing.");
  }
  const shadows = quads(shadowMap, MOST.shadows, geometry);
  const timeFills = quads(timeFillMap, MOST.shadows, geometry);
  const bricks = brickTextures.map((map) => quads(map, MOST_BRICKS, geometry));
  const brickRubble = quads(brickRubbleTexture, MOST_BRICKS, geometry);
  const sand = quads(sandMap, MOST.sand, geometry);
  shadows.mesh.position.z = SHADOW_DEPTH;
  timeFills.mesh.position.z = SHADOW_DEPTH + 8;
  brickRubble.mesh.position.z = SHADOW_DEPTH + 5;
  sand.mesh.position.z = FALL_DEPTH - 2;
  for (const one of bricks) one.mesh.position.z = FALL_DEPTH;
  object.add(shadows.mesh, sand.mesh, timeFills.mesh);
  const vault = new Group();
  vault.name = "bricks";
  vault.add(brickRubble.mesh, ...bricks.map((one) => one.mesh));
  object.add(vault);
  const all = [shadows, brickRubble, sand, timeFills, ...bricks];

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
  /**
   * The shadow of a fall: at its full size at once, so the player sees at once where it hurts; and the fill of time,
   * which grows in it until it fills it when the fall lands (`part` 1).
   */
  const shadowAndFill = (x: number, y: number, radius: number, part: number) => {
    const edge = radius * RING;
    put(shadows.mesh, x, y, 0, edge, edge);
    const fill = edge * part;
    put(timeFills.mesh, x, y, 0, fill, fill);
  };
  /** Grains of sand that trickle from the roof onto a fall: on the line from it up to the top left. */
  const trail = (x: number, y: number, high: number, look: number) => {
    for (let grain = 0; grain < TRAIL; grain++) {
      const along = (grain + 1) * (0.18 + 0.04 * Math.sin(look * 40 + grain)) * high;
      const side = Math.sin(look * 70 + grain * 2.3) * 8;
      put(sand.mesh, x + LIFT.x * along + side, y + LIFT.y * along - side, 0, 3.5, 3.5);
    }
  };

  return {
    object,
    update(state) {
      counts.clear();
      // The bricks of the vault: the Iron Woodlouse shakes them loose.
      for (const brick of ironBossOf(state)?.bricks ?? []) {
        // Its turn did not come yet.
        if (brick.ticks < 0) continue;
        const spin = brick.look * Math.PI * 2;
        if (brick.ticks >= brick.fallTicks) {
          const age = (brick.ticks - brick.fallTicks) / ticksOf(IRON_WOODLOUSE.brick.rubbleSeconds);
          const wide = brick.radius * 1.15 * Math.min((1 - age) * 3, 1);
          put(brickRubble.mesh, brick.x, brick.y, spin, wide, wide);
          continue;
        }
        const part = brick.ticks / brick.fallTicks;
        const high = 1 - ease(part);
        const x = brick.x + LIFT.x * high;
        const y = brick.y + LIFT.y * high;
        trail(x, y, 1, brick.look);
        shadowAndFill(brick.x, brick.y, brick.radius, part);
        const wide = brick.radius * (1 + 0.45 * high);
        const kind = bricks[Math.floor(brick.look * 97) % BRICK_KINDS];
        const turn = spin + 3.5 * high * (brick.look > 0.5 ? 1 : -1);
        if (kind !== undefined) put(kind.mesh, x, y, turn, wide, wide);
      }
      // The rocks of the crumbling roof: sand trickles down at the top edge before a rock comes, more and more, and then
      // behind it.
      for (const enemy of state.enemies) {
        if (enemy.kind !== "clod") continue;
        const reach = clodRadius(enemy);
        if (enemy.state === "loose") {
          const part = Math.min(enemy.stateTicks / ticksOf(CLOD.warnSeconds), 1);
          shadowAndFill(enemy.x, FIELD.height / 2, reach * 1.25, part);
          for (let grain = 0; grain < WARNING; grain++) {
            const down = (enemy.look * 7 + grain * 0.37 + part * 1.6) % 1;
            const side = Math.sin(enemy.look * 90 + grain * 2.3) * reach * 0.8;
            const size = 5 * part;
            put(sand.mesh, enemy.x + side, FIELD.height / 2 - down * 130 * part, 0, size, size);
          }
          continue;
        }
        for (let grain = 0; grain < TRAIL; grain++) {
          const side =
            Math.sin(enemy.look * 70 + grain * 2.3 + enemy.stateTicks * 0.05) * reach * 0.6;
          const up = reach * (0.9 + 0.35 * grain);
          const size = 6 - grain * 0.7;
          put(sand.mesh, enemy.x + side, enemy.y + up, 0, size, size);
        }
      }
      for (const one of all) {
        one.mesh.count = counts.get(one.mesh) ?? 0;
        one.mesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      geometry.dispose();
      for (const map of [...textures, ...brickTextures, brickRubbleTexture]) map.dispose();
      for (const one of all) one.material.dispose();
    },
  };
}
