import {
  AdditiveBlending,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type CanvasTexture,
} from "three";
import { IRON_WOODLOUSE } from "../content/ironwoodlouse.ts";
import { WELL_COVER } from "../content/scenes.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { ironBossOf } from "../sim/iron-parts.ts";
import { cratesOf } from "../sim/ironwoodlouse.ts";
import type { GameState, IronWoodlouse } from "../sim/state.ts";
import { between } from "./between.ts";
import { createFlameTexture } from "./flame-texture.ts";
import { createGlowTexture } from "./glow-texture.ts";
import {
  FLOOR_CRACK_PICTURE,
  HEAP_PICTURE,
  HOLE_PICTURE,
  paintCrateHeap,
  paintFloorCrack,
  paintPlanks,
  paintRipple,
  paintWellHole,
  RIPPLE_PICTURE,
} from "./iron-marks-painter.ts";
import { LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The floor under the Iron Woodlouse (`sim/ironwoodlouse.ts`):
 * - the heap of crates of its entrance, and the planks that its ball leaves of it;
 * - the cracks where its weight lands;
 * - the open well from phase 4 on: the hole, the ripples of its knocks and its drink, and the cold mist over the water. The
 *   well stays open after its death;
 * - its shadow: under it in a leap, and at the place where it lands;
 * - the light of its glowing ball, and the flames on the track of its wheel.
 * The bricks of the vault are in `falls-view.ts`, with the other things that fall.
 */
export type IronMarksView = {
  object: Group;
  /** `events`: what happened since the last frame. `alpha`: the part of a tick between the last two states. */
  update: (state: GameState, events: SimEvent[], seconds: number, alpha: number) => void;
  /** Closes the well and takes the cracks away: a new game. */
  reset: () => void;
  dispose: () => void;
};

const HEAP_WIDTH = 480;
/** The most cracks in the floor at the same time, their size, and the time in which one fades. */
const CRACKS = 7;
const CRACK_SECONDS = 7;
const MOST_FLAMES = 26;
const MISTS = 7;
/** The well is out of the picture after the ground went on for this way. */
const GONE = 1000;
const RIPPLES = 3;
/** The shadow of the ball in a leap is this far from it, when it is highest: the light comes from the top left. */
const SHADOW_OFF = { x: 46, y: -62 };

/** The colors of the flames: over white, they glow. At their foot is the pink of all danger. */
const FLAMES = {
  foot: new Color("#ff2e88"),
  outer: new Color("#ff4a14").multiplyScalar(1.5),
  core: new Color("#ffc24a").multiplyScalar(1.6),
};

type Picture = { texture: CanvasTexture; material: MeshBasicMaterial };

function picture(
  size: { width: number; height: number },
  paint: (context: CanvasRenderingContext2D) => void,
): Picture {
  const texture = canvasTexture(size.width, size.height, (context) => {
    context.translate(size.width / 2, size.height / 2);
    paint(context);
  });
  return {
    texture,
    material: new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  };
}

/** The pictures of this view. They are painted when the boss comes: most games have none. */
function createParts(object: Group) {
  const plane = new PlaneGeometry(1, 1);
  const glowTexture = createGlowTexture();
  const flameTexture = createFlameTexture();
  const { well } = IRON_WOODLOUSE;
  const heap = picture(HEAP_PICTURE, paintCrateHeap);
  const planks = picture(HEAP_PICTURE, paintPlanks);
  const hole = picture(HOLE_PICTURE, (context) => {
    paintWellHole(context, well.radius / WELL_COVER.radius);
  });
  const crack = picture(FLOOR_CRACK_PICTURE, paintFloorCrack);
  const ripple = picture(RIPPLE_PICTURE, paintRipple);
  const light = (map: CanvasTexture, color: Color, opacity: number) =>
    new MeshBasicMaterial({
      ...{ map, color, opacity, transparent: true, depthWrite: false },
      blending: AdditiveBlending,
    });
  const materials = {
    shadow: new MeshBasicMaterial({
      ...{ map: glowTexture, color: "#02030a", transparent: true, depthWrite: false },
    }),
    mist: light(glowTexture, new Color("#4fa3b4"), 0.1),
    ember: light(glowTexture, new Color("#ff5a1c").multiplyScalar(1.3), 0.8),
    foot: light(glowTexture, FLAMES.foot, 0.75),
    outer: light(flameTexture, FLAMES.outer, 0.85),
    core: light(flameTexture, FLAMES.core, 0.9),
  };
  const add = (material: MeshBasicMaterial, depth: number, wide = 1, high = wide) => {
    const mesh = new Mesh(plane, material);
    mesh.scale.set(wide, high, 1);
    mesh.position.z = LAYER.mark + depth;
    mesh.visible = false;
    object.add(mesh);
    return mesh;
  };
  /** Each one fades in its own time: it needs its own material. */
  const fading = (count: number, { material }: Picture, depth: number, wide: number) =>
    Array.from({ length: count }, () => {
      const own = material.clone();
      return { mesh: add(own, depth, wide), material: own, seconds: Infinity };
    });
  const heapHigh = (HEAP_WIDTH * HEAP_PICTURE.height) / HEAP_PICTURE.width;
  const holeWide = (HOLE_PICTURE.width / HOLE_PICTURE.unit) * WELL_COVER.radius;
  return {
    plane,
    textures: [
      glowTexture,
      flameTexture,
      ...[heap, planks, hole, crack, ripple].map((one) => one.texture),
    ],
    materials,
    pictures: [heap, planks, hole, crack, ripple],
    planksLook: planks.material,
    heap: add(heap.material, -2, HEAP_WIDTH, heapHigh),
    planks: add(planks.material, -3, HEAP_WIDTH, heapHigh),
    hole: add(hole.material, -8, holeWide),
    holeWide,
    cracks: fading(CRACKS, crack, -6, 270),
    ripples: fading(RIPPLES, ripple, -5, 1),
    mists: Array.from({ length: MISTS }, (_, index) => add(materials.mist, -1 + index * 0.1)),
    shadow: add(materials.shadow, 1),
    landing: add(materials.shadow, 0),
    ember: add(materials.ember, 6),
    flames: Array.from({ length: MOST_FLAMES }, () => ({
      foot: add(materials.foot, 3),
      outer: add(materials.outer, 4),
      core: add(materials.core, 5),
    })),
  };
}

type Parts = ReturnType<typeof createParts>;

export function createIronMarksView(): IronMarksView {
  const object = new Group();
  object.name = "iron-marks";
  object.visible = false;
  let parts: Parts | null = null;
  let time = 0;
  /** The time since the well is open, in seconds. Null: it is closed. */
  let open: number | null = null;
  /** The time since the crates broke, in seconds. Null: they did not break in this game. */
  let broken: number | null = null;
  let nextCrack = 0;
  let nextRipple = 0;
  /** The time to the next ripple on the water. */
  let calm = 0;

  /** A crack in the floor, where its weight landed. */
  const crackAt = ({ cracks }: Parts, x: number, y: number, size: number) => {
    const one = cracks[nextCrack % cracks.length];
    nextCrack += 1;
    if (one === undefined) return;
    one.seconds = 0;
    one.mesh.position.x = x;
    one.mesh.position.y = y;
    one.mesh.rotation.z = nextCrack * 2.4;
    one.mesh.scale.setScalar(270 * size);
  };

  const readEvents = (now: Parts, events: SimEvent[]) => {
    for (const event of events) {
      if (event.type === "iron-slam") crackAt(now, event.x, event.y, 1.25);
      if (event.type === "iron-bounce") crackAt(now, event.x, event.y, 0.8);
      if (event.type === "iron-crates") broken = 0;
      if (event.type === "iron-well") open = 0;
    }
  };

  const showCrates = (now: Parts, state: GameState, boss: IronWoodlouse | undefined) => {
    const crates = boss === undefined ? null : cratesOf(state, boss);
    now.heap.visible = crates !== null;
    if (crates !== null) {
      // It jumps and tilts as something in it knocks.
      const shake = crates.rattle * Math.max(Math.sin(time * 11), 0);
      now.heap.position.x = 7 * shake * Math.sin(time * 61);
      now.heap.position.y = crates.y + 9 * shake;
      now.heap.rotation.z = 0.03 * shake * Math.sin(time * 47);
    }
    now.planks.visible = broken !== null && broken < 9;
    now.planks.position.y = IRON_WOODLOUSE.crates.y;
    const since = broken ?? 0;
    now.planks.scale.x = HEAP_WIDTH * (0.7 + 0.3 * Math.min(since * 5, 1));
    now.planksLook.opacity = Math.min((9 - since) / 2, 1);
  };

  const showCracks = ({ cracks }: Parts, seconds: number) => {
    for (const one of cracks) {
      one.seconds += seconds;
      one.mesh.visible = one.seconds < CRACK_SECONDS;
      one.material.opacity = Math.min((CRACK_SECONDS - one.seconds) / 2, 1);
    }
  };

  const showWell = (now: Parts, boss: IronWoodlouse | undefined, seconds: number) => {
    const { x, y, radius } = IRON_WOODLOUSE.well;
    const isOpen = open !== null;
    now.hole.visible = isOpen;
    for (const mist of now.mists) mist.visible = isOpen;
    if (isOpen) {
      // It breaks open with a jerk.
      const part = Math.min((open ?? 0) / 0.16, 1);
      now.hole.position.x = x;
      now.hole.position.y = y;
      now.hole.scale.setScalar(now.holeWide * (0.75 + 0.25 * part));
    }
    now.mists.forEach((mist, index) => {
      const turn = time * 0.16 + (index / MISTS) * 2 * Math.PI;
      const far = radius * (0.95 + 0.25 * Math.sin(time * 0.4 + index * 1.9));
      mist.position.x = x + Math.cos(turn) * far;
      mist.position.y = y + Math.sin(turn) * far + 24;
      mist.scale.set(300 + 60 * Math.sin(time * 0.5 + index), 210, 1);
    });
    // The water is calm, or it waves: its knocks, its young, its drink.
    const busy = boss?.state === "knocking" || boss?.state === "drinking";
    calm -= seconds;
    if (isOpen && calm <= 0) {
      calm = busy ? 0.28 : 1.5;
      const one = now.ripples[nextRipple % RIPPLES];
      nextRipple += 1;
      if (one !== undefined) {
        one.seconds = 0;
        one.mesh.position.x = x;
        one.mesh.position.y = boss?.state === "drinking" ? y + radius * 0.4 : y + 4;
        one.mesh.rotation.z = nextRipple * 1.7;
      }
    }
    for (const one of now.ripples) {
      one.seconds += seconds;
      const age = one.seconds / 0.9;
      one.mesh.visible = isOpen && age < 1;
      const far = boss?.state === "drinking" ? 0.62 : 1;
      one.mesh.scale.setScalar(radius * (0.3 + 1.25 * Math.min(age, 1) * far));
      one.material.opacity = (busy ? 0.6 : 0.3) * Math.max(1 - age, 0);
    }
  };

  /** Its shadow in the air, and the place where it will land: the shadow there gets dark and as large as it is. */
  const showLeap = ({ shadow, landing }: Parts, boss: IronWoodlouse | undefined, alpha: number) => {
    const up = boss !== undefined && boss.air > 0.02;
    shadow.visible = up;
    landing.visible = boss?.state === "leaping";
    if (boss === undefined) return;
    const at = between(boss, alpha);
    const size = 2.9 * IRON_WOODLOUSE.radius * (1 + 0.15 * boss.air);
    shadow.position.x = at.x + SHADOW_OFF.x * boss.air;
    shadow.position.y = at.y + SHADOW_OFF.y * boss.air;
    shadow.scale.set(size, size * 0.86, 1);
    landing.position.x = boss.toX;
    landing.position.y = boss.toY;
    const seconds =
      boss.heat > 0 ? IRON_WOODLOUSE.wheel.leapSeconds : IRON_WOODLOUSE.well.leapSeconds;
    landing.scale.setScalar(size * 1.25 * Math.min((boss.stateTicks * TICK_SECONDS) / seconds, 1));
  };

  const showFire = (now: Parts, boss: IronWoodlouse | undefined, alpha: number) => {
    const heat = boss?.heat ?? 0;
    now.ember.visible = heat > 0.02;
    if (boss !== undefined) {
      const at = between(boss, alpha);
      now.ember.position.x = at.x;
      now.ember.position.y = at.y;
      now.ember.scale.setScalar(IRON_WOODLOUSE.radius * (4.4 + 0.4 * Math.sin(time * 13)) * heat);
    }
    const all = ticksOf(IRON_WOODLOUSE.wheel.trackSeconds);
    now.flames.forEach(({ foot, outer, core }, index) => {
      const flame = boss?.flames[index];
      for (const mesh of [foot, outer, core]) mesh.visible = flame !== undefined;
      if (flame === undefined) return;
      // It shoots up, burns, and gets small at its end: a small flame does not burn Seven any more.
      const left = flame.ticks / all;
      const size = Math.min((1 - left) * 9, 1) * Math.min(left * 2.6, 1);
      const beat = Math.sin(time * 12 + flame.x * 0.07 + flame.y * 0.05);
      const radius = IRON_WOODLOUSE.wheel.trackRadius;
      foot.position.x = flame.x;
      foot.position.y = flame.y;
      foot.scale.setScalar(radius * 4 * size);
      outer.position.x = flame.x + 3 * beat;
      outer.position.y = flame.y + radius * 0.8 * size;
      outer.rotation.z = 0.12 * beat;
      outer.scale.set(radius * 2.7 * size, radius * (4 + 0.6 * beat) * size, 1);
      core.position.x = flame.x - 2 * beat;
      core.position.y = flame.y + radius * 0.4 * size;
      core.rotation.z = -0.1 * beat;
      core.scale.set(radius * 1.1 * size, radius * (2 - 0.3 * beat) * size, 1);
    });
  };

  const reset = () => {
    open = null;
    broken = null;
    for (const one of parts?.cracks ?? []) one.seconds = Infinity;
  };

  return {
    object,
    update(state, events, seconds, alpha) {
      const boss = ironBossOf(state);
      if (boss?.well === true) open ??= 1;
      // After its death, the open well goes away with the ground: far under the field, nobody sees it.
      object.visible = boss !== undefined || (open !== null && object.position.y > -GONE);
      if (!object.visible) return;
      parts ??= createParts(object);
      time += seconds;
      readEvents(parts, events);
      if (open !== null) open += seconds;
      if (broken !== null) broken += seconds;
      showCrates(parts, state, boss);
      showCracks(parts, seconds);
      showWell(parts, boss, seconds);
      showLeap(parts, boss, alpha);
      showFire(parts, boss, alpha);
    },
    reset,
    dispose() {
      if (parts === null) return;
      parts.plane.dispose();
      for (const texture of parts.textures) texture.dispose();
      for (const { material } of [...parts.pictures, ...parts.cracks, ...parts.ripples])
        material.dispose();
      for (const material of Object.values(parts.materials)) material.dispose();
    },
  };
}
