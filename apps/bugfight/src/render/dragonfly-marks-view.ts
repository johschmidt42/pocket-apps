import {
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  ShaderMaterial,
  type CanvasTexture,
} from "three";
import { DRAGONFLY } from "../content/dragonfly.ts";
import { dragonSkin } from "../models/dragonfly-larva.ts";
import { ARM_START, alongBody, dragonflyOf, isLarva } from "../sim/dragonfly-body.ts";
import { huntMark, windAt, type HuntMark } from "../sim/dragonfly-hunt.ts";
import {
  jetAngles,
  JET_LOCK_SECONDS,
  maskAimSeconds,
  suckSeconds,
} from "../sim/dragonfly-larva.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import type { Dragonfly, GameState } from "../sim/state.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { PAD_PART, PAD_PICTURE, paintLilyPad } from "./lily-pad-painter.ts";
import { GLOW, LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The arena and the marks of the Emperor Dragonfly (`sim/dragonfly.ts`) on the water, under the enemies:
 * - its three lily pads: the one in the middle is the place of the hatching, on all of them it cools down;
 * - the lane of its mask: a dark band with the joints of the arm, and a ring for the two hooks at its end;
 * - the fan of its jet: rows of dots that run out of its tail;
 * - the place where it bursts out of the water: a ring as wide as the burst;
 * - the mark of its hunt: seven hexagons, the facets of its eye. They run ahead of Seven, come together, and one after
 *   the other lights up. When all are lit, the mark is fixed, and the lane of the flight shows;
 * - its wind: long light strokes over the water;
 * - its empty skin.
 */
export type DragonflyMarksView = {
  object: Group;
  /** `arrival`: the way of the ground that is still to come, in field units. */
  update: (state: GameState, arrival: number, seconds: number) => void;
  /** A new game. */
  reset: () => void;
  dispose: () => void;
};

/** The color of all enemy danger (see `drops-view.ts`). */
const HOT_PINK = "#ff2e88";
const MOST_DOTS = 130;
const STROKES = 26;
const FACETS = 6;
/** The size of a hexagon of the mark, and the distance of the outer ones from the middle when it is closed. */
const FACET = 30;
const FACET_GAP = 54;
/** The shade of the larva is under the lily pads. */
const PAD_LAYER = LAYER.mark - 6;

const PLANE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * A lane on the water: `vUv.x` runs along it. `joints` 1: the lane of the arm, with a bar at each joint. `joints` 0: the
 * lane of the flight, with arrows that run along it. Its edges wobble a little, as a brush paints them.
 */
const LANE_FRAGMENT = /* glsl */ `
  uniform vec2 size;
  uniform float part;
  uniform float locked;
  uniform float joints;
  uniform float time;
  varying vec2 vUv;
  void main() {
    float along = vUv.x * size.x;
    float side = (vUv.y - 0.5) * size.y;
    float across = abs(side) + 1.6 * sin(along * 0.045 + time * 3.0);
    float half_ = size.y * 0.5 - 8.0;
    float reach = size.x * min(part * 2.4 + 0.04, 1.0);
    float on = 1.0 - smoothstep(reach - 14.0, reach, along);
    vec3 hot = vec3(1.0, 0.03, 0.25);
    float inside = 1.0 - smoothstep(half_ - 2.0, half_, across);
    float edge = 1.0 - smoothstep(1.5, 4.5, abs(across - half_ + 2.5));
    float bars = 1.0 - smoothstep(2.0, 4.0, abs(fract(along / 118.0) - 0.5) * 118.0);
    float arrow = fract((along + abs(side) * 0.9) / 92.0 - time * (1.8 + 2.4 * locked));
    float arrows = smoothstep(0.62, 0.7, arrow) * (1.0 - smoothstep(0.9, 0.98, arrow));
    float inner = mix(arrows * (1.0 - smoothstep(half_ * 0.5, half_ * 0.62, across)), bars, joints);
    float pulse = 0.5 + 0.5 * sin(time * 34.0);
    vec3 body = mix(vec3(0.1, 0.0, 0.05), hot * (0.55 + 0.3 * pulse), 0.1 + 0.5 * locked);
    vec4 color = vec4(body, inside * (0.36 + 0.16 * part + 0.16 * locked));
    color = mix(color, vec4(hot * (1.0 + 0.35 * locked), 1.0), inner * inside * (0.4 + 0.4 * part));
    color = mix(color, vec4(hot * (1.0 + 0.45 * locked), 1.0), edge * (0.55 + 0.45 * part));
    color.a *= on * smoothstep(0.0, 70.0, along);
    if (color.a < 0.01) discard;
    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

function createLane(square: PlaneGeometry, joints: number) {
  const uniforms = {
    size: { value: { x: 1, y: 1 } },
    part: { value: 0 },
    locked: { value: 0 },
    joints: { value: joints },
    time: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: PLANE_VERTEX,
    fragmentShader: LANE_FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(square, material);
  mesh.position.z = LAYER.mark + 2;
  mesh.visible = false;
  return { mesh, material, uniforms };
}
type Lane = ReturnType<typeof createLane>;

function putLane(
  { mesh, uniforms }: Lane,
  from: Point,
  to: Point,
  half: number,
  part: number,
  locked: boolean,
  time: number,
): void {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const wide = half * 2 + 16;
  mesh.visible = true;
  mesh.position.x = (from.x + to.x) / 2;
  mesh.position.y = (from.y + to.y) / 2;
  mesh.rotation.z = Math.atan2(dy, dx);
  mesh.scale.set(length, wide, 1);
  uniforms.size.value = { x: length, y: wide };
  uniforms.part.value = part;
  uniforms.locked.value = locked ? 1 : 0;
  uniforms.time.value = time;
}

/** A pink mark: a clear material of its own, so that its light can change alone. */
const clear = (color: string | Color) =>
  new MeshBasicMaterial({ color, transparent: true, depthWrite: false });

function create() {
  const square = new PlaneGeometry(1, 1);
  const disc = new CircleGeometry(1, 40);
  const ringShape = new RingGeometry(0.92, 1, 56);
  const hexRing = new RingGeometry(0.74, 1, 6);
  const hexDisc = new CircleGeometry(0.82, 6);

  const arm = createLane(square, 1);
  const flight = createLane(square, 0);

  const hooks = new Mesh(ringShape, clear(new Color(HOT_PINK).multiplyScalar(1.3)));
  hooks.position.z = LAYER.mark + 3;

  const boil = new Group();
  boil.position.z = LAYER.mark + 2;
  const boilShade = new Mesh(disc, clear("#1c0410"));
  const boilEdge = new Mesh(ringShape, clear(HOT_PINK));
  const boilRing = new Mesh(ringShape, clear(HOT_PINK));
  boilEdge.position.z = 1;
  boilRing.position.z = 1;
  boil.add(boilShade, boilEdge, boilRing);

  const dots = new InstancedMesh(
    disc,
    clear(new Color(HOT_PINK).multiplyScalar(GLOW * 0.6)),
    MOST_DOTS,
  );
  dots.position.z = LAYER.mark + 3;
  dots.frustumCulled = false;

  // The mark of the hunt: a dark rim under each hexagon, then its line in pink, and its light when it is lit.
  const facets = Array.from({ length: FACETS + 1 }, () => {
    const cell = new Group();
    const shade = new Mesh(hexDisc, clear("#1c0410"));
    shade.scale.setScalar(1.36);
    const line = new Mesh(hexRing, clear(HOT_PINK));
    line.position.z = 1;
    const light = new Mesh(hexDisc, clear(new Color(HOT_PINK).multiplyScalar(1.25)));
    light.position.z = 0.5;
    cell.add(shade, line, light);
    return { cell, shade, line, light };
  });
  const hunt = new Group();
  hunt.position.z = LAYER.mark + 6;
  hunt.add(...facets.map(({ cell }) => cell));

  const strokes = new InstancedMesh(square, clear("#d9f3ee"), STROKES);
  strokes.position.z = LAYER.mark + 1;
  strokes.frustumCulled = false;

  return {
    square,
    arm,
    flight,
    hooks,
    boil,
    boilShade,
    boilEdge,
    boilRing,
    dots,
    facets,
    hunt,
    strokes,
    shapes: [square, disc, ringShape, hexRing, hexDisc],
  };
}
type Parts = ReturnType<typeof create>;

const place = new Object3D();

/** The lane of the mask, and the ring for its hooks. */
function showArm({ arm, hooks }: Parts, boss: Dragonfly, time: number): void {
  const aims = boss.state === "masking";
  const shows = aims || boss.state === "shooting";
  arm.mesh.visible = false;
  hooks.visible = shows;
  if (!shows) return;
  const { lockSeconds, half, clawRadius } = DRAGONFLY.mask;
  const left = maskAimSeconds(boss) - boss.stateTicks * TICK_SECONDS;
  const part = aims ? 1 - Math.max(left, 0) / maskAimSeconds(boss) : 1;
  const locked = !aims || left <= lockSeconds;
  const end = alongBody(boss, ARM_START + boss.armReach);
  putLane(arm, alongBody(boss, ARM_START * 0.4), end, half, part, locked, time);
  hooks.position.x = end.x;
  hooks.position.y = end.y;
  hooks.scale.setScalar(clawRadius * (1.9 - 0.9 * part));
  hooks.material.opacity = locked ? 0.7 + 0.3 * Math.sin(time * 40) : 0.3 + 0.5 * part;
}

/** The fan of the jet: a row of dots for each drop that comes. */
function showFan({ dots }: Parts, boss: Dragonfly, time: number): void {
  dots.visible = boss.state === "sucking";
  if (!dots.visible) return;
  const whole = suckSeconds(boss);
  const left = whole - boss.stateTicks * TICK_SECONDS;
  const part = 1 - Math.max(left, 0) / whole;
  const tail = alongBody(boss, -DRAGONFLY.jet.tail);
  let count = 0;
  for (const angle of jetAngles(boss)) {
    for (let step = 0; step < 11 && count < MOST_DOTS; step++) {
      const far = (step + ((time * 3.4) % 1)) * 42;
      if (far > 460 * Math.min(part * 1.8, 1)) continue;
      place.position.set(tail.x + Math.cos(angle) * far, tail.y + Math.sin(angle) * far, 0);
      place.scale.setScalar(7.5 - far * 0.008);
      place.updateMatrix();
      dots.setMatrixAt(count, place.matrix);
      count += 1;
    }
  }
  dots.count = count;
  dots.instanceMatrix.needsUpdate = true;
  dots.material.opacity = left < JET_LOCK_SECONDS ? 0.95 : 0.35 + 0.35 * part;
}

/** The boiling water: the ring closes to the edge of the burst. */
function showBoil(parts: Parts, boss: Dragonfly, time: number): void {
  const { boil, boilShade, boilEdge, boilRing } = parts;
  boil.visible = boss.state === "boiling";
  if (!boil.visible) return;
  const { boilSeconds, reach } = DRAGONFLY.surge;
  const part = Math.min((boss.stateTicks * TICK_SECONDS) / boilSeconds, 1);
  boil.position.x = boss.markX;
  boil.position.y = boss.markY;
  boilShade.scale.setScalar(reach * (0.5 + 0.5 * part));
  boilShade.material.opacity = 0.16 + 0.26 * part;
  boilEdge.scale.setScalar(reach * (1 + 0.02 * Math.sin(time * 30)));
  boilEdge.material.opacity = 0.55 + 0.4 * part;
  boilRing.scale.setScalar(reach * (1.9 - 0.9 * part));
  boilRing.material.opacity = 0.25 + 0.7 * part;
}

/** The mark of the hunt: the hexagons come together and light up one after the other. */
function showHunt(parts: Parts, mark: HuntMark | null, time: number): void {
  const { hunt, facets, flight } = parts;
  hunt.visible = mark !== null;
  flight.mesh.visible = false;
  if (mark === null) return;
  const { part, locked } = mark;
  hunt.position.x = mark.x;
  hunt.position.y = mark.y;
  hunt.rotation.z = locked ? 0 : (1 - part) * 1.4;
  const open = (1 - part) ** 1.5;
  const beat = locked ? 0.5 + 0.5 * Math.sin(time * 44) : 0;
  facets.forEach(({ cell, shade, line, light }, index) => {
    // The one in the middle is the last one.
    const middle = index === FACETS;
    const angle = ((index + 0.5) / FACETS) * Math.PI * 2;
    const far = middle ? 0 : FACET_GAP * (1 + 1.5 * open);
    cell.position.set(Math.cos(angle) * far, Math.sin(angle) * far, 0);
    // A hexagon with a corner up fits between its neighbors.
    cell.rotation.z = Math.PI / 6 + (middle ? 0 : open * 1.2);
    const lit = locked || part * (FACETS + 1) > index + 0.8;
    cell.scale.setScalar(FACET * (lit ? 1 : 0.8) * (middle ? 1 + 0.12 * beat : 1));
    shade.material.opacity = 0.46 + 0.1 * part;
    line.material.opacity = lit ? 1 : 0.85;
    light.material.opacity = lit ? (locked ? 0.55 + 0.4 * beat : 0.5) : 0.04;
  });
  if (locked) putLane(flight, mark.from, mark.to, DRAGONFLY.hunt.half, 1, true, time);
}

/** The strokes of the wind: they run to the side to which the petals fly. */
function showWind({ strokes }: Parts, state: GameState, boss: Dragonfly): void {
  strokes.visible = boss.wind > 0.02;
  if (!strokes.visible) return;
  const time = state.tick * TICK_SECONDS;
  const wide = FIELD.width + 500;
  for (let index = 0; index < STROKES; index++) {
    const row = ((index * 0.618) % 1) * FIELD.height - FIELD.height / 2;
    const y = row + 16 * Math.sin(time * 1.3 + index);
    const speed = windAt(state.tick, y);
    // The way of a stroke is the sum of the wind: its wave to and fro, and a slow drift of its own.
    const { strength, swingSeconds } = DRAGONFLY.wind;
    const turn = (2 * Math.PI * time) / swingSeconds + y / 260;
    const way = (-strength * swingSeconds * 1.6 * Math.cos(turn)) / (2 * Math.PI);
    const start = ((index * 0.382 * 7) % 1) * wide + way;
    const x = (((start % wide) + wide) % wide) - wide / 2;
    const power = Math.abs(speed) / strength;
    place.position.set(x, y, 0);
    place.rotation.z = 0.05 * Math.sin(time * 2 + index);
    place.scale.set(60 + 190 * power, (2 + (index % 3)) * (0.4 + power), 1);
    place.updateMatrix();
    strokes.setMatrixAt(index, place.matrix);
  }
  place.rotation.z = 0;
  strokes.instanceMatrix.needsUpdate = true;
  strokes.material.opacity = 0.34 * boss.wind;
}

/** The lily pads: one picture for each. They come with the ground, rock on the water, and sink a little under a load. */
function createPads(square: PlaneGeometry) {
  return DRAGONFLY.pads.map((pad, index) => {
    const texture: CanvasTexture = canvasTexture(PAD_PICTURE, PAD_PICTURE, (context) => {
      paintLilyPad(context, 41 + index * 7, index !== 1);
    });
    const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
    const mesh = new Mesh(square, material);
    mesh.position.set(pad.x, pad.y, PAD_LAYER);
    return { pad, texture, material, mesh, load: 0, push: { x: 0, y: 0 } };
  });
}
type Pads = ReturnType<typeof createPads>;

/** The larva on the water pushes a lily pad away when its middle is nearer than this to the edge of the pad. */
const PUSH = 74;

/** How far the larva pushes a lily pad away now. The pad of the hatching comes back when it climbs on it. */
function pushOf(pad: Point & { radius: number }, boss: Dragonfly | undefined): Point {
  if (boss === undefined || !isLarva(boss) || boss.deep > 0.5) return { x: 0, y: 0 };
  if (boss.state === "climbing" || boss.state === "cracking") return { x: 0, y: 0 };
  const dx = pad.x - boss.x;
  // Mostly up: there the pads are out of the way of the fight.
  const dy = Math.max(pad.y - boss.y, 0) + 60;
  const near = Math.hypot(pad.x - boss.x, pad.y - boss.y);
  const most = pad.radius + PUSH;
  if (near >= most) return { x: 0, y: 0 };
  const far = Math.hypot(dx, dy);
  return { x: boss.x + (dx / far) * most - pad.x, y: boss.y + (dy / far) * most - pad.y };
}

const ON_PAD: ReadonlySet<Dragonfly["state"]> = new Set([
  "cracking",
  "hatching",
  "unfolding",
  "basking",
]);

function showPads(
  pads: Pads,
  boss: Dragonfly | undefined,
  arrival: number,
  time: number,
  seconds: number,
): void {
  pads.forEach((each, index) => {
    const { pad, mesh } = each;
    const sits =
      boss !== undefined &&
      ON_PAD.has(boss.state) &&
      Math.hypot(boss.x - pad.x, boss.y - pad.y) < pad.radius;
    each.load += ((sits ? 1 : 0) - each.load) * Math.min(seconds * 7, 1);
    const push = pushOf(pad, boss);
    const follow = Math.min(seconds * 4.5, 1);
    each.push.x += (push.x - each.push.x) * follow;
    each.push.y += (push.y - each.push.y) * follow;
    const rock = Math.sin(time * 0.9 + index * 2.1);
    mesh.position.x = pad.x + each.push.x + 4 * Math.sin(time * 0.6 + index * 1.4);
    mesh.position.y = pad.y + each.push.y + 3 * rock + arrival;
    mesh.rotation.z = 0.03 * rock - each.push.x * 0.0016 + 0.05 * each.load * Math.sin(time * 3);
    mesh.scale.setScalar(((pad.radius * 2) / PAD_PART) * (1 - 0.06 * each.load + 0.008 * rock));
  });
}

/** Far out of the picture: there, each mark is drawn one time before the fight. */
const FAR_AWAY = 9000;

/**
 * Draws each mark one time, far out of the picture: then the graphics card has all shaders before the fight. Else the
 * game stutters at the first lane and at the hatching. Returns the way back: call it in the next picture.
 */
function warmUp(object: Group, parts: Parts): () => void {
  const { dots, strokes } = parts;
  dots.count = 1;
  const hidden = object.children.filter((mesh) => !mesh.visible);
  for (const mesh of [...hidden, dots, strokes]) {
    mesh.visible = true;
    // Without this, three.js does not draw what is out of the picture, and the shaders are not ready.
    mesh.traverse((part) => {
      part.frustumCulled = false;
    });
    mesh.position.x += FAR_AWAY;
  }
  return () => {
    for (const mesh of [...hidden, dots, strokes]) mesh.position.x -= FAR_AWAY;
  };
}

export function createDragonflyMarksView(): DragonflyMarksView {
  const object = new Group();
  object.name = "dragonfly-marks";
  object.visible = false;
  const parts = create();
  const { arm, flight, hooks, boil, dots, hunt, strokes } = parts;
  object.add(arm.mesh, flight.mesh, hooks, boil, dots, hunt, strokes);
  let made: { pads: Pads; skin: FigureView } | null = null;
  let cool: (() => void) | null = null;
  let caught = 0;
  /** The time of the pads: it goes on after the fight. */
  let time = 0;

  const make = () => {
    const pads = createPads(parts.square);
    const skin = createFigureView(dragonSkin);
    skin.object.visible = false;
    object.add(...pads.map(({ mesh }) => mesh), skin.object);
    return { pads, skin };
  };

  const showSkin = (skin: FigureView, boss: Dragonfly | undefined, seconds: number) => {
    const now = boss?.skin ?? null;
    skin.object.visible = now !== null;
    if (now === null) {
      caught = 0;
      return;
    }
    if (now.caught > caught) skin.play("hit");
    caught = now.caught;
    skin.update(seconds, { lean: [0, 0], look: [0, 0], spots: 0 });
    skin.object.position.set(now.x, now.y, LAYER.mark + 90);
    skin.object.rotation.z = now.turn;
  };

  return {
    object,
    update(state, arrival, seconds) {
      const boss = dragonflyOf(state);
      object.visible = state.wave.dragonfly !== undefined && boss?.state !== "waiting";
      if (!object.visible) return;
      cool?.();
      cool = null;
      time += seconds;
      const fresh = made === null;
      made ??= make();
      showPads(made.pads, boss, arrival, time, seconds);
      showSkin(made.skin, boss, seconds);
      if (boss === undefined) {
        for (const mark of [arm.mesh, flight.mesh, hooks, boil, dots, hunt, strokes])
          mark.visible = false;
        return;
      }
      showArm(parts, boss, time);
      showFan(parts, boss, time);
      showBoil(parts, boss, time);
      showHunt(parts, huntMark(boss), time);
      showWind(parts, state, boss);
      if (fresh) cool = warmUp(object, parts);
    },
    reset() {
      caught = 0;
    },
    dispose() {
      for (const shape of parts.shapes) shape.dispose();
      for (const lane of [arm, flight]) lane.material.dispose();
      for (const mesh of [hooks, parts.boilShade, parts.boilEdge, parts.boilRing])
        mesh.material.dispose();
      for (const { shade, line, light } of parts.facets)
        for (const mesh of [shade, line, light]) mesh.material.dispose();
      for (const mesh of [dots, strokes]) {
        mesh.material.dispose();
        mesh.dispose();
      }
      if (made === null) return;
      for (const { texture, material } of made.pads) {
        texture.dispose();
        material.dispose();
      }
      made.skin.dispose();
    },
  };
}
