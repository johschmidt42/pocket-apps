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
import { CAVEIN } from "../content/enemies.ts";
import { IRON_WOODLOUSE } from "../content/ironwoodlouse.ts";
import { ironBossOf } from "../sim/iron-parts.ts";
import { BRICK_PICTURE, paintBrickRubble, paintVaultBrick } from "./iron-marks-painter.ts";
import { clodImpactRadius } from "../sim/cavein.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { fallTurn } from "../models/clod.ts";
import { ease } from "../models/pose.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { EARTHS, paintClodCanvas } from "./clod-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { context2d } from "./paint-canvas.ts";
import { LAYER } from "./stage.ts";

/**
 * The crumbling roof (`sim/cavein.ts`) in the picture: the shadows on the floor, and the crumbs that fall from the
 * roof. The camera looks down: a fall comes from near the camera and lands on the floor, away from it. Thus a crumb
 * is big at the start of its fall and gets smaller until it lands. Its shadow shows where it lands, and a fill of time
 * that grows in the shadow shows when. The big clods are figures (`models/clod.ts`): this view draws only their shadows.
 */
export type FallsView = {
  object: Group;
  update: (state: GameState) => void;
  dispose: () => void;
};

/** The picture shows at most this many shadows and crumbs at the same time. */
const MOST = { shadows: 260, crumbs: 200 };

/** The shadows lie on the floor: over the ground and the shade of the weather, under the gas and the enemies. */
const SHADOW_DEPTH = -120;
/** The falling crumbs are near the camera: in front of the enemies and the shots, behind Seven. */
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

/** The kinds of earth of the crumbs: two painted crumbs of each. (Three crumbs of loam looked all the same.) */
const CRUMB_EARTHS = [EARTHS.loam, EARTHS.clay, EARTHS.humus, EARTHS.sand, EARTHS.stone];
/** The number of painted kinds of crumbs: each fall shows one of them (by its `look`). */
const CRUMB_KINDS = CRUMB_EARTHS.length * 2;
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

export function createFallsView(): FallsView {
  const object = new Group();
  object.name = "falls";
  const geometry = new PlaneGeometry(2, 2);
  const crumbTextures = Array.from({ length: CRUMB_KINDS }, (_, kind) => {
    const earth = CRUMB_EARTHS[kind % CRUMB_EARTHS.length] ?? EARTHS.loam;
    const map = new CanvasTexture(paintClodCanvas(1201 + kind * 97, 128, earth));
    map.colorSpace = SRGBColorSpace;
    return map;
  });
  const textures = [
    shadowTexture(),
    sandTexture(),
    rubbleTexture(),
    timeFillTexture(),
    ...crumbTextures,
  ];
  const brickTextures = Array.from({ length: BRICK_KINDS }, (_, kind) =>
    centered(BRICK_PICTURE, (context) => {
      paintVaultBrick(context, kind);
    }),
  );
  const brickRubbleTexture = centered(BRICK_PICTURE, paintBrickRubble);
  const [shadowMap, sandMap, rubbleMap, timeFillMap] = textures;
  if (
    shadowMap === undefined ||
    sandMap === undefined ||
    rubbleMap === undefined ||
    timeFillMap === undefined
  ) {
    throw new Error("The textures of the falls are missing.");
  }
  const shadows = quads(shadowMap, MOST.shadows, geometry);
  const rubble = quads(rubbleMap, MOST.shadows, geometry);
  const timeFills = quads(timeFillMap, MOST.shadows, geometry);
  const crumbs = crumbTextures.map((map) => quads(map, MOST.crumbs, geometry));
  const bricks = brickTextures.map((map) => quads(map, MOST_BRICKS, geometry));
  const brickRubble = quads(brickRubbleTexture, MOST_BRICKS, geometry);
  const sand = quads(sandMap, MOST.crumbs * TRAIL, geometry);
  shadows.mesh.position.z = SHADOW_DEPTH;
  rubble.mesh.position.z = SHADOW_DEPTH + 5;
  timeFills.mesh.position.z = SHADOW_DEPTH + 8;
  brickRubble.mesh.position.z = SHADOW_DEPTH + 5;
  sand.mesh.position.z = FALL_DEPTH - 2;
  for (const one of [...crumbs, ...bricks]) one.mesh.position.z = FALL_DEPTH;
  object.add(
    shadows.mesh,
    rubble.mesh,
    sand.mesh,
    timeFills.mesh,
    ...crumbs.map((one) => one.mesh),
  );
  const vault = new Group();
  vault.name = "bricks";
  vault.add(brickRubble.mesh, ...bricks.map((one) => one.mesh));
  object.add(vault);
  const all = [shadows, rubble, brickRubble, sand, timeFills, ...crumbs, ...bricks];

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
          const wide = fall.radius * 1.1 * fade;
          put(rubble.mesh, fall.x, fall.y, fall.look * Math.PI * 2, wide, wide);
          continue;
        }
        const part = fall.ticks / fall.fallTicks;
        // The fall gets smaller, faster at the end.
        const near = ROOF_SIZE + (1 - ROOF_SIZE) * ease(part);
        // High up, the fall is up and to the left of its shadow (the light falls from the top left), and it comes
        // down onto it. Straight over its shadow, it would hide the shadow, the warning, until it lands.
        const high = 1 - ease(part);
        const fallX = fall.x + LIFT.x * high;
        const fallY = fall.y + LIFT.y * high;
        trail(fallX, fallY, 1, fall.look);
        shadowAndFill(fall.x, fall.y, fall.radius, part);
        const kind = crumbs[Math.floor(fall.look * CRUMB_KINDS) % CRUMB_KINDS] ?? crumbs[0];
        const wide = fall.radius * 1.1 * near;
        if (kind !== undefined)
          put(kind.mesh, fallX, fallY, fallTurn(fall.look, fall.ticks * TICK_SECONDS), wide, wide);
      }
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
      // The shadows and the fills of time of the big clods: as wide as the place where they hurt (each clod has its own
      // size). Sand trickles from the roof over them.
      for (const enemy of state.enemies) {
        if (enemy.kind !== "clod" || enemy.state !== "falling") continue;
        const part = Math.min(enemy.stateTicks / enemy.fallTicks, 1);
        shadowAndFill(enemy.x, enemy.y, clodImpactRadius(enemy), part);
        trail(enemy.x, enemy.y, 1.6 * enemy.size, enemy.look);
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
