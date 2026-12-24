import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from "three";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { THE_COUNT as BOSS } from "../content/count.ts";
import { clamp, ease } from "../models/pose.ts";
import { countAimSeconds, countCurve, countLungeEnd } from "../sim/count-attacks.ts";
import { countOf, countPhase } from "../sim/count-body.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import type { Count, GameState } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import {
  COUNT_BRIDGE,
  COUNT_PILLAR,
  COUNT_SHADE,
  paintCountBridge,
  paintCountPillars,
  paintCountShade,
} from "./count-cave-painter.ts";
import {
  COUNT_RING_FRAGMENT,
  COUNT_SHADE_FRAGMENT,
  COUNT_SIGN_FRAGMENT,
  COUNT_STONE_FRAGMENT,
  COUNT_WAY_FRAGMENT,
} from "./count-shaders.ts";
import { DIVA_RING_VERTEX, LANE_VERTEX } from "./diva-shaders.ts";
import { createInstances, MARK_VERTEX, type Instances } from "./mark-instances.ts";
import { ringStrip } from "./ring-strip.ts";
import { LAYER } from "./stage.ts";

/**
 * The stage of the Count (`sim/count.ts`) and the signs of his attacks:
 * - the bridge of stone and the pillars of dripstone. They come with the ground and stay after his death. A pillar shakes and
 *   cracks when he flies into it;
 * - his shadow on the floor. In a swoop, only his shadow shows, then he comes on the same way. Before he falls from the roof,
 *   it grows on the mark;
 * - the rings of his cries, with a gap behind each moth, and the place from which an echo came;
 * - the dust of the moths, the lanes of the colony, and the line of a lunge;
 * - his death: he bursts into a cloud of small bats, and they fly away.
 * Each group is one draw call, and it draws only while it is there.
 */
export type CountMarksView = {
  object: Group;
  /** `arrival`: the way of the ground that is still to come, in field units. */
  update: (state: GameState, arrival: number, seconds: number) => void;
  /** A new game: the pillars are whole. */
  reset: () => void;
  dispose: () => void;
};

/** The way of a swoop or of a lunge has this many parts along it. */
const WAY_PARTS = 36;
/** The bats of his death, and the seconds until the last one is gone. */
const FLOCK = 46;
const FLOCK_SECONDS = 2.6;
/** The bats of his death fly over all. */
const FLOCK_LAYER = 170;
/** The middle of the bridge of stone. */
const BRIDGE_Y = 330;

/** The strip of a way: its points move with each new way. */
function wayStrip(): BufferGeometry {
  const geometry = new BufferGeometry();
  const positions = new BufferAttribute(new Float32Array((WAY_PARTS + 1) * 6), 3);
  positions.setUsage(DynamicDrawUsage);
  const uvs: number[] = [];
  const index: number[] = [];
  for (let part = 0; part <= WAY_PARTS; part++) {
    uvs.push(part / WAY_PARTS, 0, part / WAY_PARTS, 1);
    if (part === WAY_PARTS) continue;
    const at = part * 2;
    index.push(at, at + 2, at + 1, at + 1, at + 2, at + 3);
  }
  geometry.setAttribute("position", positions);
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  return geometry;
}

function create() {
  const time = { value: 0 };
  const square = new PlaneGeometry(1, 1);
  const strip = ringStrip(180);
  const maps = {
    bridge: textureOf(paintCountBridge()),
    pillars: textureOf(paintCountPillars()),
    shade: textureOf(paintCountShade()),
  };
  const group = (name: string, most: number, fragment: string, layer: number) => {
    const made = createInstances(square, most, MARK_VERTEX, fragment, time);
    made.mesh.name = name;
    made.mesh.position.z = layer;
    return made;
  };
  const picture = (instances: Instances, map: (typeof maps)[keyof typeof maps]) => {
    instances.mesh.material.uniforms.map = { value: map };
    return instances;
  };
  const pillars = picture(
    group("pillars", 4, COUNT_STONE_FRAGMENT(COUNT_PILLAR.states), LAYER.mark + 1),
    maps.pillars,
  );
  const shadows = picture(group("shadows", 2, COUNT_SHADE_FRAGMENT, LAYER.mark + 2), maps.shade);
  const bridge = picture(group("bridge", 1, COUNT_STONE_FRAGMENT(1), LAYER.mark + 3), maps.bridge);
  const signs = picture(group("signs", 16, COUNT_SIGN_FRAGMENT, LAYER.mark + 5), maps.shade);
  const rings = createInstances(strip, 6, DIVA_RING_VERTEX, COUNT_RING_FRAGMENT, time);
  rings.mesh.name = "rings";
  rings.mesh.position.z = LAYER.mark + 6;
  const flock = picture(group("flock", FLOCK, COUNT_SHADE_FRAGMENT, FLOCK_LAYER), maps.shade);
  const wayUniforms = { time, way: { value: new Vector3() } };
  const way = new Mesh(
    wayStrip(),
    new ShaderMaterial({
      vertexShader: LANE_VERTEX,
      fragmentShader: COUNT_WAY_FRAGMENT,
      uniforms: wayUniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  way.name = "way";
  way.position.z = LAYER.mark + 4;
  way.frustumCulled = false;
  const groups = [pillars, shadows, bridge, signs, rings, flock];
  return {
    ...{ time, square, strip, maps, groups },
    ...{ pillars, shadows, bridge, signs, rings, flock, way, wayUniforms },
  };
}
type Parts = ReturnType<typeof create>;

/** The bridge and the pillars. The pillar of his crash shakes. */
function showStage({ bridge, pillars }: Parts, boss: Count, arrival: number): void {
  const { width, height } = COUNT_BRIDGE;
  bridge.add([0, BRIDGE_Y + arrival, width, height], 0, [0, 0.8, 0, 1]);
  const seconds = boss.stateTicks * TICK_SECONDS;
  BOSS.pillars.forEach(({ x, y }, number) => {
    const hits = Math.min(boss.pillars[number] ?? 0, COUNT_PILLAR.states - 1);
    const shakes = boss.state === "stunned" && boss.pillar === number;
    const shake = shakes ? 9 * Math.exp(-seconds * 5) * Math.sin(seconds * 70) : 0;
    const { size } = COUNT_PILLAR;
    // Each pillar is turned and sized in its own way.
    pillars.add(
      [x + shake, y + arrival, size * (0.94 + 0.07 * (number % 3)), size],
      0.05 * (number - 1.5) + shake * 0.004,
      [hits, 0.88, 0, 1],
    );
  });
}

type Shade = { x: number; y: number; size: number; turn: number; closed: number; pink: number };

/** The turn of a shade for a direction: in the picture, the head is at the top. */
const turnOf = (aimX: number, aimY: number) => Math.atan2(aimY, aimX) - Math.PI / 2;

/** His shadow on the floor: lower and softer, the higher he is. Null while he hangs or lies on the stone. */
function shadeOf(boss: Count): (Shade & { alpha: number }) | null {
  const turn = turnOf(boss.aimX, boss.aimY);
  const base = { x: boss.x, y: boss.y, size: 1, turn, closed: 0, pink: 0 };
  const seconds = boss.stateTicks * TICK_SECONDS;
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
      return null;
    case "shadowing": {
      // His shadow glides over the floor on the way of the swoop.
      const part = clamp(seconds / BOSS.swoop.shadowSeconds, 0, 1);
      const at = countCurve(boss, part);
      return { ...base, ...at, size: 0.92, turn: turnOf(at.aimX, at.aimY), pink: 0.42, alpha: 0.8 };
    }
    case "climbing":
    case "hanging": {
      const high = boss.state === "climbing" ? clamp(seconds / BOSS.roof.climbSeconds, 0, 1) : 1;
      return { ...base, y: boss.y - 60 - 150 * high, size: 1 - 0.35 * high, closed: 1, alpha: 0.4 };
    }
    case "loosening":
    case "falling": {
      const { strikeSeconds } = countPhase(boss);
      const falls = boss.state === "falling";
      const part = falls ? 1 : clamp(seconds / strikeSeconds, 0, 1);
      return {
        ...{ x: boss.markX, y: Math.max(boss.markY, BOSS.roof.lowest), turn: Math.PI, closed: 1 },
        size: 0.5 + 0.5 * ease(part),
        pink: 0.42,
        alpha: 0.35 + 0.4 * part,
      };
    }
    case "wrapping":
    case "closed":
      return { ...base, x: boss.x + 16, y: boss.y - 44, closed: 1, alpha: 0.42 };
    case "kneeling":
    case "stunned":
      return { ...base, x: boss.x + 8, y: boss.y - 12, size: 0.98, alpha: 0.45 };
    case "rising":
    case "roaring":
    case "raging":
    case "hovering":
    case "inhaling":
    case "crying":
    case "pointing":
    case "striking":
    case "landing":
    case "puzzled":
    case "sweeping":
    case "bared":
    case "leaving":
    case "swooping":
    case "tracking":
    case "lunging":
    case "panting":
    case "calling":
    case "reeling":
    case "returning":
      return { ...base, x: boss.x + 26, y: boss.y - 66, size: 0.9, alpha: 0.34 };
  }
}

function showShadow({ shadows }: Parts, boss: Count): void {
  const shade = shadeOf(boss);
  if (shade === null) return;
  const { x, y, size, turn, closed, pink, alpha } = shade;
  shadows.add([x, y, COUNT_SHADE.width * size, COUNT_SHADE.height * size], turn, [
    closed,
    pink,
    0,
    alpha,
  ]);
}

/** The rings of his cries: they fade on their way. */
function showRings({ rings }: Parts, boss: Count): void {
  for (const ring of boss.rings) {
    const [first, second] = ring.gaps.slice(-2);
    const clear = clamp((BOSS.sound.reach - ring.radius) / 420, 0, 1) * 0.92;
    rings.add([ring.x, ring.y, ring.radius, 40], clear, [
      first?.angle ?? 0,
      first?.half ?? 0,
      second?.angle ?? 0,
      second?.half ?? 0,
    ]);
  }
}

/** The mark of an echo, the dust and the lanes. */
function showSigns({ signs }: Parts, boss: Count): void {
  const seconds = boss.stateTicks * TICK_SECONDS;
  for (const lane of boss.lanes) {
    const since = lane.ticks * TICK_SECONDS;
    const { warnSeconds, nextSeconds, half } = BOSS.colony;
    const alpha =
      clamp(since / 0.18, 0, 1) * clamp((warnSeconds + nextSeconds - since) / 0.35, 0, 1);
    const near = clamp(since / warnSeconds, 0, 1);
    const look = [1, near, 0, alpha] as const;
    if (lane.axis === "across")
      signs.add([0, lane.at, FIELD.width + 80, half * 2.2], lane.side > 0 ? Math.PI : 0, look);
    else signs.add([lane.at, 0, FIELD.height + 80, half * 2.2], -Math.PI / 2, look);
  }
  boss.dust.forEach((dust, index) => {
    const left = clamp((dust.ticks * TICK_SECONDS) / 1.2, 0, 1);
    const size = BOSS.dust.dustRadius * 2.7 * (0.85 + 0.15 * left);
    signs.add([dust.x, dust.y, size, size], 0, [2, index * 1.7 + dust.x * 0.01, 0, left]);
  });
  const { strikeSeconds } = countPhase(boss);
  const heard = boss.state === "pointing" || boss.state === "loosening";
  if (heard || boss.state === "striking" || boss.state === "falling") {
    const falls = boss.state === "loosening" || boss.state === "falling";
    const radius = falls ? BOSS.roof.slamRadius : BOSS.strike.radius;
    const part = heard ? clamp(seconds / strikeSeconds, 0, 1) : 1;
    // The rim of the mark is at 0.42 of its half size.
    const size = (radius / 0.42) * 2;
    const y = falls ? Math.max(boss.markY, BOSS.roof.lowest) : boss.markY;
    const alpha = heard ? clamp(seconds / 0.08, 0, 1) : clamp(1 - seconds / 0.3, 0, 1);
    signs.add([boss.markX, y, size, size], 0, [0, part, boss.fooled ? 1 : 0, alpha]);
  }
}

/** The way of his next swoop (behind his shadow), or the line of his next lunge. */
function showWay({ way, wayUniforms }: Parts, boss: Count): void {
  const seconds = boss.stateTicks * TICK_SECONDS;
  const swoops = boss.state === "shadowing" || boss.state === "swooping";
  way.visible = swoops || boss.state === "tracking";
  if (!way.visible) return;
  const values = wayUniforms.way.value;
  const half = swoops ? BOSS.swoop.radius : BOSS.hunt.radius * 0.9;
  if (boss.state === "shadowing")
    values.set(clamp(seconds / BOSS.swoop.shadowSeconds, 0, 1) * 1.1, 0.35, 1);
  else if (boss.state === "swooping") values.set(1.1, 1, clamp(1 - seconds / 0.7, 0, 1));
  else {
    const left = countAimSeconds(boss) - seconds;
    values.set(1.1, left < BOSS.hunt.lockSeconds ? 1 : 0, clamp(seconds / 0.12, 0, 1));
  }
  const end = swoops ? null : countLungeEnd(boss);
  const at = (part: number) =>
    end === null
      ? countCurve(boss, part)
      : { x: boss.x + (end.x - boss.x) * part, y: boss.y + (end.y - boss.y) * part };
  const positions = way.geometry.getAttribute("position");
  for (let part = 0; part <= WAY_PARTS; part++) {
    const here = at(part / WAY_PARTS);
    const before = at(Math.max(part / WAY_PARTS - 0.01, 0));
    const next = at(Math.min(part / WAY_PARTS + 0.01, 1));
    const length = Math.max(Math.hypot(next.x - before.x, next.y - before.y), 0.001);
    const sideX = (-(next.y - before.y) / length) * half;
    const sideY = ((next.x - before.x) / length) * half;
    positions.setXYZ(part * 2, here.x + sideX, here.y + sideY, 0);
    positions.setXYZ(part * 2 + 1, here.x - sideX, here.y - sideY, 0);
  }
  positions.needsUpdate = true;
}

/** The flight of the bats out of him: `t` seconds after his blast. First out to all sides, then up and away. */
function showFlock({ flock }: Parts, at: { x: number; y: number }, t: number): void {
  if (t <= 0 || t >= FLOCK_SECONDS) return;
  for (let index = 0; index < FLOCK; index++) {
    const own = (index * 0.618) % 1;
    const other = (index * 0.377 + 0.2) % 1;
    const since = t - own * 0.35;
    if (since <= 0) continue;
    const angle = index * 2.4 + 1.3 * since * (index % 2 === 0 ? 1 : -1);
    const out = 640 * (1 - Math.exp(-since * 1.7)) * (0.3 + 0.7 * other);
    const up = 90 * since * since * (0.7 + 0.8 * own);
    const x = at.x + Math.cos(angle) * out * 1.4 + (own - 0.5) * 260 * since;
    const y = at.y + Math.sin(angle) * out + up;
    const beat = 0.62 + 0.38 * Math.sin(since * 34 + index);
    // They come nearer to the camera on their way.
    const size = (0.055 + 0.06 * other) * (1 + 0.6 * since);
    const alpha = clamp(since / 0.1, 0, 1) * clamp((FLOCK_SECONDS - t) / 0.5, 0, 1);
    flock.add(
      [x, y, COUNT_SHADE.width * size * beat, COUNT_SHADE.height * size],
      0.7 * Math.cos(angle + index),
      [2, 0.8, 0.4 + 0.6 * own, alpha],
    );
  }
}

export function createCountMarksView(): CountMarksView {
  const object = new Group();
  object.name = "count-marks";
  object.visible = false;
  let parts: Parts | null = null;
  /** The stage stays after his death: his last state in the field shows it. */
  let last: Count | null = null;
  let sinceDeath = 0;
  return {
    object,
    update(state, arrival, seconds) {
      const boss = countOf(state);
      if (state.wave.theCount === undefined) last = null;
      else if (boss !== undefined) {
        last = boss;
        sinceDeath = 0;
      } else sinceDeath += seconds;
      object.visible = last !== null;
      if (last === null) return;
      if (parts === null) {
        // The pictures are painted only for his fight.
        parts = create();
        for (const each of parts.groups) object.add(each.mesh);
        object.add(parts.way);
      }
      parts.time.value = state.tick * TICK_SECONDS;
      for (const each of parts.groups) each.clear();
      showStage(parts, last, arrival);
      parts.way.visible = false;
      if (boss === undefined) showFlock(parts, last, sinceDeath - BOSS_DEATH.blastSeconds);
      else {
        showShadow(parts, boss);
        showRings(parts, boss);
        showSigns(parts, boss);
        showWay(parts, boss);
      }
      for (const each of parts.groups) {
        each.done();
        each.mesh.visible = each.mesh.geometry.instanceCount > 0;
      }
    },
    reset() {
      last = null;
      sinceDeath = 0;
    },
    dispose() {
      if (parts === null) return;
      for (const each of parts.groups) each.dispose();
      parts.way.geometry.dispose();
      parts.way.material.dispose();
      const { square, strip, maps } = parts;
      for (const thing of [square, strip, maps.bridge, maps.pillars, maps.shade]) thing.dispose();
    },
  };
}
