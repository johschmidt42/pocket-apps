import {
  AdditiveBlending,
  CanvasTexture,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from "three";
import { CAVEIN } from "../content/enemies.ts";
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
 * The cave-in (`sim/cavein.ts`) in the picture: the shadows on the floor, and the crumbs that fall from the roof. The
 * camera looks down: a fall comes from near the camera and lands on the floor, away from it. Thus a crumb is big at the
 * start of its fall and gets smaller until it lands. Its shadow shows where it lands, and a ring that closes on the edge
 * of the shadow shows when. The big clods are figures (`models/clod.ts`): this view draws only their shadows.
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
 * shadow from outside: when the whole field fell, a hundred rings crossed each other, and the user lost the overview.)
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

/**
 * The light through the gap of a whole field that falls (`state.fallGap`): a warm glow with a bright edge, as if day
 * fell through the hole in the roof. It lies over the falling crumbs: they covered the gap, and the player did not see
 * where to fly. Its edge is at 108 of its 128 pixels.
 */
function gapLightTexture(): CanvasTexture {
  return texture(256, 256, (context) => {
    const glow = context.createRadialGradient(128, 128, 0, 128, 128, 128);
    glow.addColorStop(0, "rgba(255, 236, 180, 0.75)");
    glow.addColorStop(0.7, "rgba(255, 210, 120, 0.35)");
    glow.addColorStop(1, "rgba(255, 190, 90, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, 256, 256);
    context.strokeStyle = "rgba(255, 240, 200, 0.9)";
    context.lineWidth = 4;
    context.beginPath();
    context.arc(128, 128, 108, 0, Math.PI * 2);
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

/** The kinds of earth of the crumbs: two painted crumbs of each. (Three crumbs of loam looked all the same.) */
const CRUMB_EARTHS = [EARTHS.loam, EARTHS.clay, EARTHS.humus, EARTHS.sand, EARTHS.stone];
/** The number of painted kinds of crumbs: each fall shows one of them (by its `look`). */
const CRUMB_KINDS = CRUMB_EARTHS.length * 2;
/**
 * A giant clod (`CAVEIN.patterns.giant`) comes from this many times farther up and to the left, and near the roof it is
 * only this many times as big: else it covered the whole screen and its own shadow, the warning.
 */
const GIANT_LIFT = 6;
const GIANT_ROOF_SIZE = 1.25;
/**
 * The crumbs of a whole field that falls are drawn this many times as big as the others: they cover the whole floor,
 * and at full size they hid the shadows and the fills of time.
 */
const FIELD_CRUMB_SIZE = 0.55;
/** The rubble of a giant clod is this many heaps. */
const GIANT_HEAPS = 14;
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
  const giantMap = new CanvasTexture(paintClodCanvas(9001, 512, EARTHS.loam));
  giantMap.colorSpace = SRGBColorSpace;
  const textures = [
    shadowTexture(),
    sandTexture(),
    rubbleTexture(),
    timeFillTexture(),
    giantMap,
    ...crumbTextures,
  ];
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
  const giants = quads(giantMap, 4, geometry);
  const sand = quads(sandMap, MOST.crumbs * TRAIL, geometry);
  shadows.mesh.position.z = SHADOW_DEPTH;
  rubble.mesh.position.z = SHADOW_DEPTH + 5;
  timeFills.mesh.position.z = SHADOW_DEPTH + 8;
  sand.mesh.position.z = FALL_DEPTH - 2;
  for (const one of crumbs) one.mesh.position.z = FALL_DEPTH;
  giants.mesh.position.z = FALL_DEPTH;
  object.add(
    shadows.mesh,
    rubble.mesh,
    sand.mesh,
    timeFills.mesh,
    giants.mesh,
    ...crumbs.map((one) => one.mesh),
  );
  const all = [shadows, rubble, sand, timeFills, giants, ...crumbs];
  const gapLightMap = gapLightTexture();
  textures.push(gapLightMap);
  const gapLightMaterial = new MeshBasicMaterial({
    map: gapLightMap,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const gapLight = new Mesh(geometry, gapLightMaterial);
  gapLight.name = "gap-light";
  gapLight.visible = false;
  object.add(gapLight);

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
        // A crumb of a pattern that waits: it does not show yet.
        if (fall.ticks < 0) continue;
        if (fall.ticks >= fall.fallTicks) {
          // Rubble: it lies flat, and in its last third it sinks into the floor.
          const age = (fall.ticks - fall.fallTicks) / rubbleTicks;
          const fade = Math.min((1 - age) * 3, 1);
          if (fall.radius >= CAVEIN.patterns.giant.radius) {
            // The rubble of a giant clod: many heaps over its shadow. (One heap of its size had lumps as big as Seven.)
            for (let heap = 0; heap < GIANT_HEAPS; heap++) {
              const angle = heap * 2.4 + fall.look * 6;
              const reach = fall.radius * 0.75 * Math.sqrt((heap + 0.5) / GIANT_HEAPS);
              const size = fall.radius * 0.32 * fade;
              const x = fall.x + Math.cos(angle) * reach;
              const y = fall.y + Math.sin(angle) * reach;
              put(rubble.mesh, x, y, angle, size, size);
            }
            continue;
          }
          const wide = fall.radius * 1.1 * fade;
          put(rubble.mesh, fall.x, fall.y, fall.look * Math.PI * 2, wide, wide);
          continue;
        }
        const part = fall.ticks / fall.fallTicks;
        const giant = fall.radius >= CAVEIN.patterns.giant.radius;
        // The fall gets smaller, faster at the end.
        const roof = giant ? GIANT_ROOF_SIZE : ROOF_SIZE;
        const near = roof + (1 - roof) * ease(part);
        // High up, the fall is up and to the left of its shadow (the light falls from the top left), and it comes
        // down onto it. Straight over its shadow, it would hide the shadow, the warning, until it lands.
        const high = (1 - ease(part)) * (giant ? GIANT_LIFT : 1);
        const fallX = fall.x + LIFT.x * high;
        const fallY = fall.y + LIFT.y * high;
        trail(fallX, fallY, 1, fall.look);
        shadowAndFill(fall.x, fall.y, fall.radius, part);
        if (giant) {
          const wide = fall.radius * 1.1 * near;
          put(
            giants.mesh,
            fallX,
            fallY,
            fallTurn(fall.look, fall.ticks * TICK_SECONDS),
            wide,
            wide,
          );
          continue;
        }
        const kind = crumbs[Math.floor(fall.look * CRUMB_KINDS) % CRUMB_KINDS] ?? crumbs[0];
        const small = state.fallGap !== null && fall.radius === CAVEIN.patterns.gap.radius;
        const wide = fall.radius * 1.1 * near * (small ? FIELD_CRUMB_SIZE : 1);
        if (kind !== undefined)
          put(kind.mesh, fallX, fallY, fallTurn(fall.look, fall.ticks * TICK_SECONDS), wide, wide);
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
      // The light through the gap: it breathes a little.
      const gap = state.fallGap;
      gapLight.visible = gap !== null;
      if (gap !== null) {
        const size = (CAVEIN.patterns.gap.gapRadius * 128) / 108;
        const breath = 1 + 0.06 * Math.sin(state.tick * TICK_SECONDS * 6);
        gapLight.position.set(gap.x, gap.y, FALL_DEPTH + 10);
        gapLight.scale.set(size * breath, size * breath, 1);
      }
    },
    dispose() {
      geometry.dispose();
      for (const map of textures) map.dispose();
      for (const one of all) one.material.dispose();
      gapLightMaterial.dispose();
    },
  };
}
