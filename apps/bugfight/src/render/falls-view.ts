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

/**
 * A root that broke out of the roof: a gnarled, curved root, thick at one end and thin at the other, with bark, knots,
 * side roots with fine hairs, and clumps of loam that cling to it. It is lit at its top, in shade below. The picture is
 * 4 times as wide as high (`ROOT_ASPECT`). (The first root was a straight bar on a thin picture: on the floor it looked
 * as a stray line.)
 */
function rootTexture(): CanvasTexture {
  return texture(512, 128, (context) => {
    const random = cosmeticRandom(6203);
    // The middle line of the root: a soft S from the left to the right.
    const steps = 24;
    const line = Array.from({ length: steps + 1 }, (_, step) => {
      const part = step / steps;
      return {
        x: 24 + part * 464,
        y: 64 + Math.sin(part * Math.PI * 2 + 0.6) * 12 + Math.sin(part * 17) * 2,
      };
    });
    const widthAt = (part: number) => 22 * (1 - part) + 5 * part;
    // Side roots with fine hairs, behind the main root.
    context.lineCap = "round";
    for (let side = 0; side < 7; side++) {
      const step = 3 + Math.floor(random() * (steps - 6));
      const from = line[step] ?? { x: 256, y: 64 };
      const down = random() < 0.5 ? -1 : 1;
      const reach = 30 + random() * 34;
      const to = { x: from.x + (random() * 30 + 14), y: from.y + down * reach };
      context.strokeStyle = "#3a2516";
      context.lineWidth = 3.5 * (1 - step / steps) + 1.5;
      context.beginPath();
      context.moveTo(from.x, from.y);
      context.quadraticCurveTo(from.x + 4, from.y + down * reach * 0.6, to.x, to.y);
      context.stroke();
      context.lineWidth = 0.8;
      context.strokeStyle = "rgba(90, 64, 40, 0.8)";
      for (let hair = 0; hair < 5; hair++) {
        const along = 0.3 + hair * 0.15;
        const at = { x: from.x + (to.x - from.x) * along, y: from.y + (to.y - from.y) * along };
        context.beginPath();
        context.moveTo(at.x, at.y);
        context.lineTo(at.x + (random() - 0.5) * 10, at.y + down * (4 + random() * 6));
        context.stroke();
      }
    }
    // The body: a band around the middle line, dark below, its color, lit at its top.
    for (const [color, grow, shift] of [
      ["#24160c", 1.15, 2],
      ["#5a3a22", 1, 0],
      ["#8a6240", 0.45, -0.35],
    ] as const) {
      context.fillStyle = color;
      context.beginPath();
      line.forEach((point, index) => {
        const width = widthAt(index / steps) * grow;
        const y = point.y - width / 2 + shift * widthAt(index / steps);
        if (index === 0) context.moveTo(point.x, y);
        else context.lineTo(point.x, y);
      });
      for (let index = steps; index >= 0; index--) {
        const point = line[index] ?? { x: 0, y: 64 };
        const width = widthAt(index / steps) * grow;
        context.lineTo(point.x, point.y + width / 2 + shift * widthAt(index / steps));
      }
      context.closePath();
      context.fill();
    }
    // Bark: short dark lines along the root, and some knots.
    context.strokeStyle = "rgba(30, 18, 10, 0.6)";
    context.lineWidth = 1.2;
    for (let mark = 0; mark < 40; mark++) {
      const step = Math.floor(random() * steps);
      const point = line[step] ?? { x: 0, y: 64 };
      const width = widthAt(step / steps);
      const y = point.y + (random() - 0.5) * width * 0.8;
      context.beginPath();
      context.moveTo(point.x, y);
      context.lineTo(point.x + 6 + random() * 12, y + (random() - 0.5) * 2);
      context.stroke();
    }
    for (let knot = 0; knot < 3; knot++) {
      const point = line[4 + knot * 6] ?? { x: 0, y: 64 };
      context.fillStyle = "#3a2516";
      context.beginPath();
      context.ellipse(point.x, point.y, 5, 3.5, 0.3, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "rgba(170, 130, 90, 0.5)";
      context.beginPath();
      context.ellipse(point.x - 1.5, point.y - 1.5, 2.5, 1.5, 0.3, 0, Math.PI * 2);
      context.fill();
    }
    // Clumps of loam that cling to the root: small lumps, lit at their top left.
    for (let clump = 0; clump < 4; clump++) {
      const point = line[2 + Math.floor(random() * (steps - 4))] ?? { x: 0, y: 64 };
      for (let bit = 0; bit < 5; bit++) {
        const x = point.x + (random() - 0.5) * 18;
        const y = point.y + (random() - 0.5) * 14;
        const size = 3 + random() * 4;
        const lump = context.createLinearGradient(x - size, y - size, x + size, y + size);
        lump.addColorStop(0, "#b08a62");
        lump.addColorStop(1, "#4a3220");
        context.fillStyle = lump;
        context.beginPath();
        context.ellipse(x, y, size, size * 0.8, random(), 0, Math.PI * 2);
        context.fill();
      }
    }
  });
}

/** The root picture is this many times as wide as high. */
const ROOT_ASPECT = 4;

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
          const rootLong = (fall.length / 2) * near;
          put(roots.mesh, fallX, fallY, fall.angle, rootLong, rootLong / ROOT_ASPECT);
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
