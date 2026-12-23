import {
  CircleGeometry,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  type CanvasTexture,
} from "three";
import { BIKER_BEE, BLACK_BIKER } from "../content/blackbiker.ts";
import { ramAimSeconds, ramEnd } from "../sim/blackbiker-attacks.ts";
import { bikerHeight, bikerPhase, bikerTail, blackBikerOf } from "../sim/blackbiker-body.ts";
import { bikerBeesOf } from "../sim/blackbiker-gang.ts";
import { onRoad, ROAD_STEP, roadLength } from "../sim/blackbiker-roads.ts";
import { shadowPass } from "../sim/blackbiker.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { BlackBiker, GameState, RoadPoint } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { context2d } from "./paint-canvas.ts";
import { LAYER } from "./stage.ts";

/**
 * The marks of the Black Biker (`sim/blackbiker.ts`) on the ground, under the enemies:
 * - its shadow: it races over the ground alone in the entrance, and lies under the biker in the fight (far away from it in
 *   a jump);
 * - its road before a race: a line of dust that grows along the road, with pink dots that run along it. The road after it
 *   (phase 3) is dimmer;
 * - the dust behind it and the dark skid marks of its drifts, which fade;
 * - the burning sparks of its exhaust in phase 3;
 * - the line of its ram, with a ring at Seven, and the lines of the darts of its gang.
 *
 * All marks of one kind are one draw: instances of a soft disc that is painted one time.
 */
export type BikerMarksView = {
  object: Group;
  update: (state: GameState, seconds: number) => void;
  /** A new game: the ground is clean. */
  reset: () => void;
  dispose: () => void;
};

/** The color of all enemy danger (see `drops-view.ts`). */
const HOT_PINK = "#ff2e88";
const MOST_DUST = 460;
const MOST_DOTS = 130;
const MOST_PUFFS = 130;
const MOST_SKIDS = 200;
const MOST_EMBERS = 60;

/** The dust of a road lies this far apart, and the pink dots. */
const DUST_GAP = 2;
const DOT_GAP = 5;

/** The way between two puffs of dust, and between two pieces of a skid mark. A longer way than `FAR` is a jump. */
const PUFF_GAP = 26;
const SKID_GAP = 24;
const FAR = 400;

/** A puff of dust, and a piece of a skid mark, that lies on the ground for a time. */
type Mark = { x: number; y: number; angle: number; age: number; seconds: number; size: number };

/** A soft white disc: full in its middle, clear at its edge. */
function softDisc(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = context2d(canvas);
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.45, "rgba(255, 255, 255, 0.72)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return textureOf(canvas);
}

/** The soft shadow of a bee in flight, seen from above: its body along the x axis (the head at the right), its wings. */
function beeShadow(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  const context = context2d(canvas);
  const blot = (x: number, y: number, wide: number, high: number, turn: number, dark: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.scale(wide, high);
    const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${String(dark)})`);
    gradient.addColorStop(0.62, `rgba(255, 255, 255, ${String(dark * 0.9)})`);
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    context.fillStyle = gradient;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  };
  for (const side of [-1, 1]) {
    blot(68, 80 + side * 40, 40, 16, side * -1.15, 0.55);
    blot(50, 80 + side * 26, 28, 12, side * -0.8, 0.45);
  }
  blot(50, 80, 42, 33, 0, 1);
  blot(88, 80, 34, 31, 0, 1);
  blot(119, 80, 25, 23, 0, 1);
  return textureOf(canvas);
}

function create() {
  const soft = softDisc();
  const bee = beeShadow();
  const square = new PlaneGeometry(2, 2);
  const disc = new CircleGeometry(1, 24);
  const ringShape = new RingGeometry(0.88, 1, 48);
  const material = (color: string | Color, opacity: number, map?: CanvasTexture) =>
    new MeshBasicMaterial({
      color,
      transparent: true,
      depthWrite: false,
      opacity,
      ...(map === undefined ? {} : { map }),
    });
  const many = (
    shape: PlaneGeometry | CircleGeometry,
    look: MeshBasicMaterial,
    count: number,
    z: number,
  ) => {
    const mesh = new InstancedMesh(shape, look, count);
    mesh.frustumCulled = false;
    mesh.position.z = LAYER.mark + z;
    mesh.count = 0;
    return mesh;
  };
  const shadow = new Mesh(square, material("#0d0912", 0.4, bee));
  shadow.position.z = LAYER.mark + 4;
  const ring = new Mesh(ringShape, material(new Color(HOT_PINK).multiplyScalar(1.2), 0.8));
  ring.position.z = LAYER.mark + 6;
  const embers = many(square, material("#ffffff", 0.95, soft), MOST_EMBERS, 6);
  embers.instanceColor = new InstancedBufferAttribute(new Float32Array(MOST_EMBERS * 3), 3);
  return {
    shapes: [square, disc, ringShape],
    textures: [soft, bee],
    shadow,
    ring,
    skids: many(square, material("#1d1512", 0.5, soft), MOST_SKIDS, 1),
    dust: many(square, material("#e2cfa6", 0.24, soft), MOST_DUST, 2),
    puffs: many(square, material("#cdb68c", 0.3, soft), MOST_PUFFS, 5),
    dots: many(disc, material(HOT_PINK, 0.85), MOST_DOTS, 5),
    embers,
  };
}
type Parts = ReturnType<typeof create>;

/** The depth of the shadow over the post: between the post and the figures. */
const SHADOW_HIGH = -30;

const place = new Object3D();

/** Puts the next instance of `mesh`. At its limit, nothing more comes. */
function put(
  mesh: InstancedMesh,
  most: number,
  at: Point,
  wide: number,
  high = wide,
  angle = 0,
): void {
  if (mesh.count >= most || wide <= 0.01) return;
  place.position.set(at.x, at.y, 0);
  place.rotation.z = angle;
  place.scale.set(wide, high, 1);
  place.updateMatrix();
  mesh.setMatrixAt(mesh.count, place.matrix);
  mesh.count += 1;
}

/** How far the biker is in its state now, in seconds. */
const secondsIn = (boss: BlackBiker): number => boss.stateTicks * TICK_SECONDS;

/** A road: a line of dust and running pink dots, from `from` to `to` (in field units along it). */
function showRoad(
  { dust, dots }: Parts,
  road: readonly RoadPoint[],
  from: number,
  to: number,
  strong: number,
  time: number,
): void {
  const first = Math.max(Math.floor(from / ROAD_STEP), 0);
  const last = Math.min(Math.floor(to / ROAD_STEP), road.length - 1);
  for (let index = first; index <= last; index++) {
    const at = road[index];
    if (at === undefined || index % DUST_GAP !== 0) continue;
    // The dust is wider in the curves: there it will drift. It is uneven, as real dust: long wisps along the road.
    const { aimX, aimY, bend } = onRoad(road, index * ROAD_STEP);
    const uneven = 0.85 + 0.3 * Math.sin(index * 2.3);
    const grow = Math.min((to - index * ROAD_STEP) / 160, 1) * (0.55 + 0.45 * strong);
    const aside = 7 * Math.sin(index * 1.31);
    const wisp = { x: at.x - aimY * aside, y: at.y + aimX * aside };
    const high = (bend === 0 ? 24 : 36) * uneven * grow;
    put(dust, MOST_DUST, wisp, 44 * grow, high, Math.atan2(aimY, aimX));
  }
  // The dots run along the road: they show its direction.
  const run = (time * 7) % DOT_GAP;
  for (let step = first - (first % DOT_GAP) + run; step <= last; step += DOT_GAP) {
    if (step < first) continue;
    const at = onRoad(road, step * ROAD_STEP);
    put(dots, MOST_DOTS, at, (at.bend === 0 ? 5 : 6.5) * strong);
  }
}

/** The roads: they grow while the biker revs up. While it races, the rest of its road stays. */
function showRoads(parts: Parts, boss: BlackBiker, time: number): void {
  if (boss.road.length === 0) return;
  if (boss.state === "revving") {
    const grow = Math.min(secondsIn(boss) / (bikerPhase(boss).revSeconds * 0.6), 1);
    showRoad(parts, boss.road, 0, roadLength(boss.road) * grow, 1, time);
    if (boss.nextRoad.length > 0)
      showRoad(
        parts,
        boss.nextRoad,
        0,
        roadLength(boss.nextRoad) * Math.max(grow * 2 - 1, 0),
        0.55,
        time,
      );
  }
  if (boss.state === "racing") {
    showRoad(parts, boss.road, boss.along + 60, roadLength(boss.road), 0.9, time);
    if (boss.nextRoad.length > 0)
      showRoad(parts, boss.nextRoad, 0, roadLength(boss.nextRoad), 0.55, time);
  }
}

/** A line of running dots from one place to another one. */
function putLine(parts: Parts, from: Point, to: Point, size: number, time: number): void {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  for (let way = ((time * 260) % 44) + 10; way < far; way += 44) {
    const part = way / far;
    const at = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
    put(parts.dots, MOST_DOTS, at, size);
  }
}

/** The line of the ram, with a ring at its mark, and the lines of the darts of the gang. */
function showLines(parts: Parts, state: GameState, boss: BlackBiker, time: number): void {
  const { ring } = parts;
  ring.visible = boss.state === "aiming";
  if (ring.visible) {
    const seconds = ramAimSeconds(boss);
    const part = Math.min(secondsIn(boss) / (seconds - BLACK_BIKER.ram.lockSeconds), 1);
    const locked = part >= 1;
    ring.position.x = boss.markX;
    ring.position.y = boss.markY;
    ring.scale.setScalar(BLACK_BIKER.radius * (1.9 - 0.8 * part));
    ring.material.opacity = locked ? 0.7 + 0.3 * Math.sin(time * 40) : 0.25 + 0.5 * part;
    const end = ramEnd(boss);
    putLine(parts, boss, end, locked ? 8 : 5.5, time);
    // The dust shows how wide its way is.
    const far = Math.hypot(end.x - boss.x, end.y - boss.y);
    for (let way = 60; way < far * part; way += 26) {
      const at = {
        x: boss.x + ((end.x - boss.x) * way) / far,
        y: boss.y + ((end.y - boss.y) * way) / far,
      };
      put(parts.dust, MOST_DUST, at, 46);
    }
  }
  for (const bee of bikerBeesOf(state)) {
    if (bee.state !== "aiming") continue;
    const reach = 700 * Math.min((bee.stateTicks * TICK_SECONDS) / BIKER_BEE.aimSeconds + 0.3, 1);
    putLine(parts, bee, { x: bee.x + bee.aimX * reach, y: bee.y + bee.aimY * reach }, 5, time);
  }
}

/** Its shadow: alone on the ground in its entrance, under it in the fight. */
function showShadow({ shadow }: Parts, state: GameState, boss: BlackBiker): void {
  const pass = shadowPass(state, boss);
  const under = boss.state !== "entering" && boss.state !== "inside" && boss.state !== "looking";
  shadow.visible = pass !== null || under;
  if (pass !== null) {
    // High over the field: a large soft shadow. The second one is lower: smaller and darker. It also runs over the post.
    const size = pass.pass === 0 ? 215 : 175;
    shadow.position.set(pass.x, pass.y, SHADOW_HIGH);
    shadow.rotation.z = pass.side > 0 ? 0 : Math.PI;
    shadow.scale.set(size * 1.12, size, 1);
    shadow.material.opacity = pass.pass === 0 ? 0.62 : 0.78;
    return;
  }
  const up = boss.up;
  const size = bikerHeight(boss);
  shadow.position.set(
    boss.x + 18 + 46 * up,
    boss.y - 30 - 70 * up,
    up > 0 ? SHADOW_HIGH : LAYER.mark + 4,
  );
  shadow.rotation.z = Math.atan2(boss.aimY, boss.aimX);
  shadow.scale.setScalar(168 * size);
  shadow.material.opacity = boss.state === "crashed" ? 0.6 : 0.5 - 0.14 * up;
}

const HOT = { young: new Color("#ffa24a").multiplyScalar(1.6), old: new Color("#d8263a") };
const heat = new Color();

/** The sparks of its exhaust on the road: they glow and get small. */
function showEmbers({ embers }: Parts, boss: BlackBiker, time: number): void {
  const full = BLACK_BIKER.race.emberSeconds;
  boss.embers.forEach((ember, index) => {
    if (embers.count >= MOST_EMBERS) return;
    const left = (ember.ticks * TICK_SECONDS) / full;
    const flicker = 1 + 0.16 * Math.sin(time * 31 + index * 1.7);
    embers.setColorAt(embers.count, heat.copy(HOT.old).lerp(HOT.young, left));
    put(embers, MOST_EMBERS, ember, BLACK_BIKER.race.emberRadius * (0.7 + 0.75 * left) * flicker);
  });
}

/** The states in which it leaves dust behind, and those in which its feet leave dark marks. */
const DUSTY: ReadonlySet<BlackBiker["state"]> = new Set([
  "noticing",
  "revving",
  "racing",
  "ramming",
  "skidding",
  "burning",
]);

export function createBikerMarksView(): BikerMarksView {
  const object = new Group();
  object.name = "blackbiker-marks";
  object.visible = false;
  const parts = create();
  const layers = [parts.skids, parts.dust, parts.puffs, parts.dots, parts.embers];
  object.add(parts.shadow, parts.ring, ...layers);
  let puffs: Mark[] = [];
  let skids: Mark[] = [];
  let since = 0;
  /** The places of the last puff and of the last piece of a skid mark. */
  let lastPuff: Point | null = null;
  let lastSkid: Point | null = null;

  /** New dust behind it. A fast ride leaves more than one puff in a picture: the line of dust has no gaps. */
  const leavePuffs = (state: GameState, boss: BlackBiker, from: Point) => {
    const start = lastPuff ?? from;
    const way = Math.hypot(from.x - start.x, from.y - start.y);
    if (way < PUFF_GAP && since < 0.09) return;
    since = 0;
    lastPuff = { x: from.x, y: from.y };
    // It left one place and comes in at another one: no dust between them.
    if (way > FAR || !(DUSTY.has(boss.state) || boss.state === "entering")) return;
    const steps = Math.max(Math.round(way / PUFF_GAP), 1);
    for (let step = 1; step <= steps; step++) {
      const part = step / steps;
      const uneven = Math.sin(state.tick * 1.7 + step * 2.1) * 14;
      puffs.push({
        x: start.x + (from.x - start.x) * part + uneven * 0.6,
        y: start.y + (from.y - start.y) * part + uneven,
        ...{ angle: 0, age: 0, seconds: 0.85, size: 34 + uneven },
      });
    }
  };

  /** New skid marks in a drift, a skid or a brake: two lines, the wheels of a heavy motorbike. */
  const leaveSkids = (boss: BlackBiker, from: Point) => {
    const slides =
      boss.state === "skidding" ||
      boss.state === "noticing" ||
      (boss.state === "racing" && onRoad(boss.road, boss.along).bend !== 0);
    const start = lastSkid ?? from;
    const way = Math.hypot(from.x - start.x, from.y - start.y);
    if (slides && lastSkid !== null && way < SKID_GAP) return;
    lastSkid = slides ? { x: from.x, y: from.y } : null;
    if (!slides || way < 1 || way > FAR) return;
    const angle = Math.atan2(from.y - start.y, from.x - start.x);
    for (const side of [-1, 1])
      skids.push({
        x: (from.x + start.x) / 2 - Math.sin(angle) * side * 15,
        y: (from.y + start.y) / 2 + Math.cos(angle) * side * 15,
        ...{ angle, age: 0, seconds: 3, size: way * 0.75 + 5 },
      });
  };

  /** The marks of this picture. */
  const leave = (state: GameState, boss: BlackBiker, seconds: number) => {
    since += seconds;
    const pass = shadowPass(state, boss);
    if (pass !== null || boss.state !== "entering") {
      leavePuffs(state, boss, pass ?? bikerTail(boss));
      leaveSkids(boss, bikerTail(boss));
    }
    if (puffs.length > MOST_PUFFS) puffs = puffs.slice(-MOST_PUFFS);
    if (skids.length > MOST_SKIDS) skids = skids.slice(-MOST_SKIDS);
  };

  const age = (marks: Mark[], seconds: number): Mark[] => {
    for (const mark of marks) mark.age += seconds;
    return marks.filter((mark) => mark.age < mark.seconds);
  };

  return {
    object,
    update(state, seconds) {
      const boss = blackBikerOf(state);
      object.visible = boss !== undefined && boss.state !== "waiting";
      if (boss === undefined || !object.visible) return;
      const time = state.tick * TICK_SECONDS;
      for (const mesh of layers) mesh.count = 0;
      puffs = age(puffs, seconds);
      skids = age(skids, seconds);
      if (seconds > 0) leave(state, boss, seconds);
      showShadow(parts, state, boss);
      showRoads(parts, boss, time);
      showLines(parts, state, boss, time);
      showEmbers(parts, boss, time);
      for (const mark of puffs) {
        // A puff grows fast and gets thin at its end.
        const part = mark.age / mark.seconds;
        put(
          parts.puffs,
          MOST_PUFFS,
          mark,
          mark.size * (0.5 + 1.1 * part) * Math.min((1 - part) * 2, 1),
        );
      }
      for (const mark of skids) {
        const thin = Math.min(((1 - mark.age / mark.seconds) * 3) / 2, 1);
        put(parts.skids, MOST_SKIDS, mark, mark.size, 6.5 * thin, mark.angle);
      }
      for (const mesh of layers) {
        mesh.visible = mesh.count > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
      if (parts.embers.instanceColor !== null) parts.embers.instanceColor.needsUpdate = true;
    },
    reset() {
      puffs = [];
      skids = [];
      since = 0;
      lastPuff = null;
      lastSkid = null;
    },
    dispose() {
      for (const shape of parts.shapes) shape.dispose();
      for (const texture of parts.textures) texture.dispose();
      for (const mesh of [parts.shadow, parts.ring]) mesh.material.dispose();
      for (const mesh of layers) {
        mesh.material.dispose();
        mesh.dispose();
      }
    },
  };
}
