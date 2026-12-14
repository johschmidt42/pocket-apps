import {
  AdditiveBlending,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type CanvasTexture,
} from "three";
import { COMB, WASP_GUARD, WASP_QUEEN } from "../content/waspqueen.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import { entranceTimes } from "../sim/floor-entrance.ts";
import type { BurstingCell, GameState, WaspGuard, WaspQueen } from "../sim/state.ts";
import { waspLane } from "../sim/waspqueen.ts";
import { createCombCellsMesh } from "./comb-cells-mesh.ts";
import { paintOpenCell, paintQueenCap, QUEEN_CAP_PICTURE } from "./comb-floor-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The marks of the wasp queen (`sim/waspqueen.ts`) on the floor of her hall, under the enemies:
 * - the cells of her board (`comb-cells-mesh.ts`);
 * - the lane of her lunge: the shadow of a long blade that grows out of her sting. When it is fixed, it burns hot. A feint
 *   shows only a dashed thread: it does not hurt;
 * - the narrow lanes of her phalanx;
 * - her parry: two crossed strokes of cold white light before her. It is not pink: it does not hurt, but it throws each
 *   shot back;
 * - her cell in her entrance: the cap bulges, a bright cut runs round it, and it flies off;
 * - the last phase: the light of the autumn falls through the broken nest, and scraps of paper blow through the hall.
 */
export type WaspQueenMarksView = {
  object: Group;
  /**
   * `arrival`: the way of the ground that is still to come. `left`: the way that the ground went on after the fight, or
   * null in another place than the hall. After her death, the holes of the floor and the day stay in the hall.
   */
  update: (state: GameState, arrival: number, left: number | null) => void;
  /** A new game: the floor is whole again. */
  reset: () => void;
  dispose: () => void;
};

const PLANE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** A lane as a long blade: `vUv.x` runs along it, `vUv.y` across. `size` is its length and its width. */
const LANE_FRAGMENT = /* glsl */ `
  uniform vec2 size;
  uniform float part;
  uniform float locked;
  uniform float feint;
  uniform float lunging;
  uniform float time;
  varying vec2 vUv;
  void main() {
    float along = vUv.x * size.x;
    float across = abs(vUv.y - 0.5) * size.y;
    float half_ = size.y * 0.5 - 8.0;
    float reach = size.x * min(part * 2.2 + 0.05, 1.0);
    // The blade gets narrow to its tip.
    float tip = clamp((reach - along) / (half_ * 1.7), 0.0, 1.0);
    float wide = half_ * tip;
    vec3 hot = vec3(1.0, 0.07, 0.3);
    vec4 color = vec4(0.0);
    if (feint > 0.5) {
      // Only a dashed thread.
      float dash = step(0.5, fract(along / 46.0 - time * 2.0));
      float thread = 1.0 - smoothstep(2.5, 4.5, across);
      color = vec4(vec3(0.9, 0.88, 0.95), thread * dash * step(along, reach) * 0.85);
    } else {
      float inside = 1.0 - smoothstep(wide - 1.5, wide + 1.5, across);
      float edge = (1.0 - smoothstep(0.0, 5.0, abs(across - wide + 3.0))) * step(0.02, tip);
      float middle = 1.0 - smoothstep(1.5, 4.0, across);
      // Fine strokes run along the blade to its tip.
      float run = smoothstep(0.6, 1.0, fract(along / 170.0 - time * (1.6 + 2.0 * locked)));
      float pulse = 0.5 + 0.5 * sin(time * 30.0);
      vec3 body = mix(vec3(0.12, 0.01, 0.04), hot * (0.6 + 0.25 * pulse), 0.12 + 0.5 * locked);
      color = vec4(body, inside * (0.34 + 0.2 * part + 0.18 * locked));
      color = mix(color, vec4(hot * (1.0 + 0.4 * locked), 1.0), edge * (0.6 + 0.4 * part));
      color = mix(color, vec4(mix(hot * 1.2, vec3(1.2, 1.0, 1.1), locked), 1.0), middle * step(along, reach - 30.0) * (0.45 + 0.55 * run));
      color.a *= mix(1.0, 0.75, lunging);
    }
    // It starts in front of her.
    color.a *= smoothstep(40.0, 110.0, along);
    if (color.a < 0.01) discard;
    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

/** Her parry: two crossed strokes and a thin ring of cold light. `flash` is the time since the last hit that came back. */
const PARRY_FRAGMENT = /* glsl */ `
  uniform float set;
  uniform float flash;
  uniform float time;
  varying vec2 vUv;
  float line(vec2 p, vec2 way, float length_, float thick) {
    float along = dot(p, way);
    float across = abs(dot(p, vec2(-way.y, way.x)));
    float width = thick * max(1.0 - abs(along) / length_, 0.0);
    return 1.0 - smoothstep(width * 0.4, width + 0.012, across);
  }
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float far = length(p);
    float cross_ = max(line(p, normalize(vec2(0.8, 0.6)), 0.95 * set, 0.07), line(p, normalize(vec2(-0.8, 0.6)), 0.95 * set, 0.07));
    float ring = (1.0 - smoothstep(0.0, 0.03, abs(far - 0.82))) * (0.55 + 0.45 * sin(atan(p.y, p.x) * 6.0 + time * 7.0));
    float disc = (1.0 - smoothstep(0.2, 0.85, far)) * 0.08;
    float halo = (1.0 - smoothstep(0.0, 0.25, abs(far - 0.82))) * 0.28;
    float shine = cross_ + ring * 0.8 + disc + halo + flash * (0.5 * cross_ + 0.7 * ring + (1.0 - smoothstep(0.0, 0.5, far)) * 0.15);
    vec3 cold = mix(vec3(0.5, 0.75, 1.0), vec3(1.0), clamp(cross_ + flash, 0.0, 1.0));
    // She stays visible behind it: the hits that come back must not become a white ball.
    gl_FragColor = vec4(cold * min(shine, 1.3) * set * 0.85, 1.0);
    #include <colorspace_fragment>
  }
`;

/** The cut around her cap: it runs round once, with a bright head. */
const CUT_FRAGMENT = /* glsl */ `
  uniform float part;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float turn = fract(atan(p.x, p.y) / 6.2831853 + 1.0);
    float line = 1.0 - smoothstep(0.012, 0.028, abs(length(p) - 0.8));
    float done = step(turn, part);
    float head = exp(-max(part - turn, 0.0) * 26.0) * done;
    float alpha = line * done;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(mix(vec3(0.03, 0.01, 0.01), vec3(3.0, 2.8, 2.4), head), alpha);
    #include <colorspace_fragment>
  }
`;

/** The light of the open nest: slanted shafts of a cool autumn day that move slowly. */
const DAY_FRAGMENT = /* glsl */ `
  uniform float strength;
  uniform float time;
  varying vec2 vUv;
  void main() {
    float slant = vUv.x * 1.78 + vUv.y * 0.62;
    float shafts = 0.0;
    shafts += smoothstep(0.35, 1.0, sin(slant * 5.1 + 0.7 + 0.12 * sin(time * 0.4)));
    shafts += 0.7 * smoothstep(0.5, 1.0, sin(slant * 9.7 + 2.1 - 0.1 * sin(time * 0.31)));
    float fade = 0.35 + 0.65 * smoothstep(0.0, 1.0, vUv.y);
    vec3 day = vec3(0.62, 0.72, 0.8) * shafts * fade * 0.13 + vec3(0.02, 0.024, 0.028);
    gl_FragColor = vec4(day * strength, 1.0);
    #include <colorspace_fragment>
  }
`;

const PARRY_SIZE = 250;
/** Her parry is this far in front of her middle. */
const PARRY_AHEAD = 62;
/** The scraps of paper that blow through the open hall. */
const SCRAPS = 46;
/** The cap flies off in this time. */
const CAP_SECONDS = 0.7;

function shaderMaterial(
  fragmentShader: string,
  uniforms: Record<string, { value: unknown }>,
  additive = false,
) {
  return new ShaderMaterial({
    vertexShader: PLANE_VERTEX,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    ...(additive ? { blending: AdditiveBlending } : {}),
  });
}

/** One lane: its plane and what its shader must know. */
function createLane(plane: PlaneGeometry) {
  const uniforms = {
    size: { value: new Vector3() },
    part: { value: 0 },
    locked: { value: 0 },
    feint: { value: 0 },
    lunging: { value: 0 },
    time: { value: 0 },
  };
  const material = shaderMaterial(LANE_FRAGMENT, uniforms);
  const mesh = new Mesh(plane, material);
  return { mesh, uniforms, material };
}

type Lane = ReturnType<typeof createLane>;

/** Puts a lane from a point along an angle. */
function putLane(
  { mesh, uniforms }: Lane,
  from: { x: number; y: number },
  angle: number,
  length: number,
  width: number,
): void {
  mesh.visible = true;
  mesh.position.x = from.x + (Math.cos(angle) * length) / 2;
  mesh.position.y = from.y + (Math.sin(angle) * length) / 2;
  mesh.rotation.z = angle;
  mesh.scale.set(length, width, 1);
  uniforms.size.value.set(length, width, 0);
}

/** The picture with its own material. */
function picture(paint: (context: CanvasRenderingContext2D) => void): {
  texture: CanvasTexture;
  material: MeshBasicMaterial;
} {
  const { size } = QUEEN_CAP_PICTURE;
  const texture = canvasTexture(size, size, paint);
  const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  return { texture, material };
}

function create(object: Group) {
  const plane = new PlaneGeometry(1, 1);
  const cells = createCombCellsMesh();
  cells.mesh.position.z = LAYER.mark;

  const lane = createLane(plane);
  lane.mesh.position.z = LAYER.mark + 6;
  const thrusts = Array.from({ length: WASP_GUARD.count }, () => {
    const one = createLane(plane);
    one.mesh.position.z = LAYER.mark + 5;
    return one;
  });

  const parryLook = { set: { value: 0 }, flash: { value: 0 }, time: { value: 0 } };
  const parryMaterial = shaderMaterial(PARRY_FRAGMENT, parryLook, true);
  const parry = new Mesh(plane, parryMaterial);
  parry.scale.setScalar(PARRY_SIZE);
  // Over her: the player must see it at once.
  parry.position.z = 120;

  const open = picture(paintOpenCell);
  const cap = picture(paintQueenCap);
  const wide = (COMB.size * QUEEN_CAP_PICTURE.size) / QUEEN_CAP_PICTURE.unit;
  const openMesh = new Mesh(plane, open.material);
  openMesh.scale.setScalar(wide);
  openMesh.position.z = LAYER.mark + 2;
  const capMesh = new Mesh(plane, cap.material);
  const cutLook = { part: { value: 0 } };
  const cutMaterial = shaderMaterial(CUT_FRAGMENT, cutLook);
  const cut = new Mesh(plane, cutMaterial);
  cut.scale.setScalar((COMB.size * 0.7 * 2) / 0.8);
  cut.position.z = LAYER.mark + 4;

  const dayLook = { strength: { value: 0 }, time: { value: 0 } };
  const dayMaterial = shaderMaterial(DAY_FRAGMENT, dayLook, true);
  const day = new Mesh(plane, dayMaterial);
  day.scale.set(FIELD.width * 1.1, FIELD.height * 1.1, 1);
  // Over the shade of the clouds (`LAYER.weather`), under the enemies.
  day.position.z = LAYER.weather + 12;

  const scrapMaterial = new MeshBasicMaterial({
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  const scraps = new InstancedMesh(plane, scrapMaterial, SCRAPS);
  scraps.instanceMatrix.setUsage(DynamicDrawUsage);
  scraps.frustumCulled = false;
  scraps.position.z = LAYER.weather + 14;
  const random = cosmeticRandom(6007);
  const papers = ["#8d8478", "#a79c8b", "#6f665b", "#bcb2a2"].map((hex) => new Color(hex));
  const flights = Array.from({ length: SCRAPS }, (_, index) => {
    scraps.setColorAt(index, papers[index % papers.length] ?? new Color("#8d8478"));
    return {
      x: random() * 1900,
      y: random() * 1100,
      speed: 150 + random() * 260,
      size: 7 + random() * 15,
      turn: random() * 6,
      spin: (random() - 0.5) * 5,
    };
  });

  object.add(
    cells.mesh,
    lane.mesh,
    ...thrusts.map(({ mesh }) => mesh),
    parry,
    openMesh,
    capMesh,
    cut,
    day,
    scraps,
  );
  return {
    plane,
    cells,
    lane,
    thrusts,
    parry,
    parryLook,
    openMesh,
    capMesh,
    cut,
    cutLook,
    day,
    dayLook,
    scraps,
    flights,
    pictures: [open, cap],
    capMaterial: cap.material,
    wide,
    materials: [
      lane.material,
      ...thrusts.map(({ material }) => material),
      parryMaterial,
      cutMaterial,
      dayMaterial,
      scrapMaterial,
    ],
  };
}

type Parts = ReturnType<typeof create>;

/** A cell that bulges: one is enough to compile the shader of the cells. */
const ONE_CELL: BurstingCell = { q: 0, r: 0, ticks: 1, burstAt: 2, broken: false };
const FAR_AWAY = 9000;

/**
 * Draws each mark one time, far out of the picture: then the graphics card has all shaders before the fight. Else the
 * game stutters at the first lane, the first parry and the first cell. Returns the way back: call it in the next picture.
 */
function warmUp(object: Group, { cells }: Parts): () => void {
  cells.update([ONE_CELL], 0);
  const hidden = object.children.filter((mesh) => !mesh.visible || mesh === cells.mesh);
  for (const mesh of hidden) {
    mesh.visible = true;
    mesh.frustumCulled = false;
    mesh.position.x += FAR_AWAY;
  }
  return () => {
    for (const mesh of hidden) mesh.position.x -= FAR_AWAY;
  };
}

function showLane({ lane }: Parts, boss: WaspQueen, time: number): void {
  const now = waspLane(boss);
  lane.mesh.visible = false;
  if (now === null) return;
  const { half } = WASP_QUEEN.lunge;
  const { sting } = WASP_QUEEN.parts;
  const dx = now.to.x - now.from.x;
  const dy = now.to.y - now.from.y;
  // The blade reaches as far as her sting at the end of the lunge.
  putLane(lane, now.from, Math.atan2(dy, dx), Math.hypot(dx, dy) + sting + 40, 2 * half + 16);
  lane.uniforms.part.value = now.part;
  lane.uniforms.locked.value = now.locked && !now.feint ? 1 : 0;
  lane.uniforms.feint.value = now.feint ? 1 : 0;
  lane.uniforms.lunging.value = now.lunging ? 1 : 0;
  lane.uniforms.time.value = time;
}

function showThrusts({ thrusts }: Parts, state: GameState, time: number): void {
  const guards = state.enemies.filter(
    (enemy): enemy is WaspGuard =>
      enemy.kind === "waspguard" && (enemy.state === "aiming" || enemy.state === "thrusting"),
  );
  thrusts.forEach((one, index) => {
    const guard = guards[index];
    one.mesh.visible = guard !== undefined;
    if (guard === undefined) return;
    const thrusting = guard.state === "thrusting";
    const part = thrusting ? 1 : (guard.stateTicks * TICK_SECONDS) / WASP_GUARD.aimSeconds;
    const length = guard.y + FIELD.height / 2 + 60;
    putLane(one, guard, -Math.PI / 2, Math.max(length, 1), 2 * WASP_GUARD.radius + 30);
    one.uniforms.part.value = part;
    one.uniforms.locked.value = part > 0.7 ? 1 : 0;
    one.uniforms.lunging.value = thrusting ? 1 : 0;
    one.uniforms.time.value = time;
  });
}

function showParry({ parry, parryLook }: Parts, boss: WaspQueen, time: number): void {
  const raising = boss.state === "raising";
  parry.visible = raising || boss.state === "parrying";
  if (!parry.visible) return;
  const { raiseSeconds, riposteSeconds, holdSeconds } = WASP_QUEEN.parry;
  const seconds = boss.stateTicks * TICK_SECONDS;
  parry.position.x = boss.x + boss.aimX * PARRY_AHEAD;
  parry.position.y = boss.y + boss.aimY * PARRY_AHEAD;
  parry.rotation.z = Math.atan2(boss.aimX, -boss.aimY);
  parryLook.set.value = raising
    ? 0.65 * (seconds / raiseSeconds)
    : Math.min(1, (holdSeconds - seconds) / 0.15 + 0.2);
  parryLook.flash.value = (boss.riposteTicks * TICK_SECONDS) / riposteSeconds;
  parryLook.time.value = time;
}

/** Her cell in her entrance: the cap bulges as a heart beats, the cut runs round, the cap flies off. */
function showCell(now: Parts, state: GameState, boss: WaspQueen, arrival: number): void {
  const times = entranceTimes(state, WASP_QUEEN.entrance, WASP_QUEEN.entrySeconds);
  const seconds = boss.stateTicks * TICK_SECONDS;
  const { x } = boss;
  const y = WASP_QUEEN.entrance.floorY + arrival;
  const under = boss.state === "entering" || boss.state === "noticing";
  const flies = boss.state === "rising" && seconds < CAP_SECONDS;
  const closes = boss.phase === 1 && !under;
  now.openMesh.visible = closes;
  now.openMesh.position.x = x;
  now.openMesh.position.x = 0;
  now.openMesh.position.y = COMB.originY;
  now.capMesh.visible = under || flies;
  now.cut.visible = boss.state === "noticing";
  if (under) {
    // It bulges in double beats, as a heart, stronger and stronger.
    const strong =
      boss.state === "noticing" ? 1 : Math.min(seconds / (times.arrival + times.unaware), 1);
    const beat = (seconds * 1.5) % 1;
    const push =
      Math.exp(-(((beat - 0.15) / 0.07) ** 2)) + 0.7 * Math.exp(-(((beat - 0.38) / 0.08) ** 2));
    now.capMesh.scale.setScalar(now.wide * (1.02 + 0.13 * push * strong));
    now.capMesh.position.set(0, y, LAYER.mark + 3);
    now.capMesh.rotation.z = boss.state === "noticing" ? 0.03 * Math.sin(seconds * 40) : 0;
    now.capMaterial.opacity = 1;
    now.cut.position.x = 0;
    now.cut.position.y = y;
    now.cutLook.part.value = boss.state === "noticing" ? seconds / (times.notice * 0.92) : 0;
  } else if (flies) {
    const part = seconds / CAP_SECONDS;
    const far = 1 - (1 - part) ** 2;
    now.capMesh.scale.set(
      now.wide * (1.1 + 0.8 * far),
      now.wide * (1.1 + 0.8 * far) * Math.abs(Math.cos(part * 7)),
      1,
    );
    now.capMesh.position.set(330 * far, COMB.originY + 190 * Math.sin(part * 2.4), 130);
    now.capMesh.rotation.z = -4 * part;
    now.capMaterial.opacity = part > 0.7 ? (1 - part) / 0.3 : 1;
  }
}

const turned = new Quaternion();
const AXIS = new Vector3(0.35, 0.2, 1).normalize();
const matrix = new Matrix4();

/** How strong the day falls through the broken nest: it comes with her cry at the start of the last phase. */
function dayOf(boss: WaspQueen): number {
  if (boss.phase < 5) return 0;
  const seconds = boss.stateTicks * TICK_SECONDS;
  return boss.state === "raging" ? Math.min(seconds / WASP_QUEEN.rageSeconds, 1) : 1;
}

/** The day falls through the broken nest. */
function showDay({ day, dayLook, scraps, flights }: Parts, strength: number, time: number): void {
  day.visible = strength > 0;
  scraps.visible = strength > 0;
  if (strength === 0) return;
  dayLook.strength.value = strength;
  dayLook.time.value = time;
  flights.forEach(({ x, y, speed, size, turn, spin }, index) => {
    // The wind blows from the top left to the bottom right, in gusts.
    const way = time * speed + 60 * Math.sin(time * 0.9 + turn);
    const placeX = ((x + way) % 1900) - 950;
    const placeY = 550 - ((y + way * 0.45) % 1100);
    turned.setFromAxisAngle(AXIS, turn + time * spin);
    const flat = 0.35 + 0.65 * Math.abs(Math.sin(time * spin + turn));
    matrix.compose(
      new Vector3(placeX, placeY, 0),
      turned,
      new Vector3(size * strength, size * flat * strength, 1),
    );
    scraps.setMatrixAt(index, matrix);
  });
  scraps.instanceMatrix.needsUpdate = true;
}

export function createWaspQueenMarksView(): WaspQueenMarksView {
  const object = new Group();
  object.name = "wasp-queen-marks";
  object.visible = false;
  /** The pictures are painted when she shows the first time: most games do not have her. */
  let parts: Parts | null = null;
  /** The way back after `warmUp()`: only in the picture after it. */
  let cool: (() => void) | null = null;
  /** The hall as she left it at her death. */
  let after: { cells: readonly BurstingCell[]; tick: number; day: number } | null = null;

  /** She is dead: her marks are gone. The holes and the day stay, and they go away with the ground. */
  const showAfter = (state: GameState, left: number) => {
    object.visible = after !== null && parts !== null;
    if (after === null || parts === null) return;
    const since = state.tick - after.tick;
    object.position.y = -left;
    for (const mesh of [parts.lane.mesh, parts.parry, parts.openMesh, parts.capMesh, parts.cut])
      mesh.visible = false;
    for (const { mesh } of parts.thrusts) mesh.visible = false;
    parts.cells.update(
      after.cells.map((cell) => ({ ...cell, ticks: cell.ticks + since })),
      state.tick * TICK_SECONDS,
    );
    showDay(parts, after.day, state.tick * TICK_SECONDS);
  };

  return {
    object,
    update(state, arrival, left) {
      cool?.();
      cool = null;
      const boss = state.enemies.find((enemy): enemy is WaspQueen => enemy.kind === "waspqueen");
      if (boss === undefined) {
        if (left === null) after = null;
        showAfter(state, left ?? 0);
        return;
      }
      object.visible = boss.state !== "waiting";
      if (!object.visible) return;
      object.position.y = 0;
      const fresh = parts === null;
      parts ??= create(object);
      const time = state.tick * TICK_SECONDS;
      parts.cells.update(boss.cells, time);
      showLane(parts, boss, time);
      showThrusts(parts, state, time);
      showParry(parts, boss, time);
      showCell(parts, state, boss, arrival);
      showDay(parts, dayOf(boss), time);
      after = {
        cells: boss.cells.filter((cell) => cell.ticks >= cell.burstAt),
        tick: state.tick,
        day: dayOf(boss),
      };
      if (fresh) cool = warmUp(object, parts);
    },
    reset() {
      after = null;
    },
    dispose() {
      if (parts === null) return;
      parts.plane.dispose();
      parts.cells.dispose();
      parts.scraps.dispose();
      for (const { texture, material } of parts.pictures) {
        texture.dispose();
        material.dispose();
      }
      for (const material of parts.materials) material.dispose();
    },
  };
}
