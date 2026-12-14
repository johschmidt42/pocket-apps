import {
  AdditiveBlending,
  BufferGeometry,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  NormalBlending,
  PlaneGeometry,
  ShaderMaterial,
} from "three";
import { GIANT_MOSQUITO as BOSS, WATER_MOON } from "../content/giantmosquito.ts";
import { clamp } from "../models/pose.ts";
import { ticksOf, type Point } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { isSlapping, legLanes, openNeedles, openTime } from "../sim/giantmosquito.ts";
import { isStriking, ticksLeft } from "../sim/mosquito-stabs.ts";
import type { GameState, GiantMosquito, SongRing } from "../sim/state.ts";
import { LAYER } from "./stage.ts";

/**
 * The marks of the attacks of the giant mosquito (`sim/giantmosquito.ts`), on the water under the enemies. All that hurts
 * is pink and hot:
 * - the spots where her needle strikes: a ring that closes around the point. When it stands still, it burns;
 * - the threads: the silver thread of her seams behind her needle, and the fine lines of her six needles;
 * - the lanes of her six legs;
 * - the rings of her whine: three fine lines that tremble. A high tone is pink, a low one violet. Bright dots show the ends
 *   of the gap;
 * - the red light in her belly, and the light that runs up her needle while she drinks.
 * Each group is one draw call with instances: her seams have more than 60 marks.
 */
export type MosquitoMarksView = {
  object: Group;
  update: (state: GameState, events: readonly SimEvent[], seconds: number) => void;
  reset: () => void;
  dispose: () => void;
};

/** The place of one mark: its middle, its size, its turn, and four values for its shader. */
const MARK_VERTEX = /* glsl */ `
  attribute vec4 place;
  attribute float turn;
  attribute vec4 look;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  void main() {
    vUv = uv;
    vLook = look;
    vSize = place.zw;
    vec2 flat_ = position.xy * place.zw;
    vec2 turned = vec2(flat_.x * cos(turn) - flat_.y * sin(turn), flat_.x * sin(turn) + flat_.y * cos(turn));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(turned + place.xy, 0.0, 1.0);
  }
`;

/** The spot of a stab. `vLook`: the part of the warning, 1 when it stands still, the strike (1 to 0), 1 for a small one. */
const SPOT_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float far = length(p) * 2.6;
    float angle = atan(p.y, p.x);
    float part = vLook.x;
    float locked = vLook.y;
    float strike = vLook.z;
    float small = vLook.w;
    vec3 hot = vec3(1.0, 0.1, 0.34);
    float pulse = 0.5 + 0.5 * sin(time * 26.0);
    // The place that her needle hurts: the radius 1.
    float disc = 1.0 - smoothstep(0.94, 1.0, far);
    float rim = 1.0 - smoothstep(0.03, 0.1, abs(far - 0.97));
    // A ring closes around it. It is painted: thick and thin.
    // The ring of a stitch is small: the lanes between the rows stay free.
    float ringAt = 1.0 + 1.5 * (1.0 - part) * (1.0 - 0.8 * small);
    float ring = 1.0 - smoothstep(0.02, 0.07 + 0.02 * sin(angle * 3.0 + 1.0), abs(far - ringAt));
    // The point of the needle in its middle, as a thin shadow that gets longer.
    float point_ = 1.0 - smoothstep(0.1, 0.17, far);
    vec4 color = vec4(0.05, 0.0, 0.03, disc * (0.2 + 0.25 * part));
    color = mix(color, vec4(hot * (0.55 + 0.3 * pulse), 0.7), disc * locked * 0.55);
    color = mix(color, vec4(hot * (1.1 + 0.5 * locked), 1.0), rim * (0.5 + 0.5 * part));
    color = mix(color, vec4(mix(hot * 1.5, vec3(1.7, 1.4, 1.5), locked), 1.0), ring * (1.0 - small * 0.35) * smoothstep(0.0, 0.15, part));
    color = mix(color, vec4(1.6, 1.25, 1.35, 1.0), point_ * (0.35 + 0.65 * locked));
    // The strike: a white flash that runs out as a star of drops.
    float star = (1.0 - smoothstep(0.0, 0.3 + 0.25 * abs(sin(angle * 5.0)), abs(far - (2.2 - 2.0 * strike)) )) * strike;
    color = mix(color, vec4(vec3(1.9, 1.7, 1.8), 1.0), star * 0.9);
    color = mix(color, vec4(vec3(2.4, 1.8, 2.0), 1.0), (1.0 - smoothstep(0.2, 0.75, far)) * strike);
    if (strike > 0.0 || part >= 1.0) color.a *= strike;
    if (color.a < 0.01) discard;
    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

/** A long strip. `vLook`: its kind (0 thread, 1 needle line, 2 lane of a leg, 3 the light that she drinks), part, hot, alpha. */
const STRIP_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  void main() {
    float along = vUv.x * vSize.x;
    float across = abs(vUv.y - 0.5) * vSize.y;
    float half_ = vSize.y * 0.5;
    float part = vLook.y;
    float hot_ = vLook.z;
    vec3 hot = vec3(1.0, 0.1, 0.34);
    vec4 color;
    if (vLook.x < 0.5) {
      // Her thread: silver, twisted.
      float twist = 0.7 + 0.3 * sin(along * 0.5);
      color = vec4(vec3(0.95, 1.0, 1.15) * twist, 1.0 - smoothstep(half_ * 0.35, half_ * 0.6, across));
    } else if (vLook.x < 1.5) {
      float reach = vSize.x * min(part * 1.6, 1.0);
      float line = 1.0 - smoothstep(0.8, 2.4 + hot_, across);
      float run = smoothstep(0.55, 1.0, fract(along / 120.0 - time * 2.2));
      float glow_ = (1.0 - smoothstep(0.0, half_, across)) * 0.28;
      color = vec4(mix(hot * 1.2, vec3(1.7, 1.2, 1.4), run * (0.4 + 0.6 * hot_)), (line * (0.5 + 0.5 * run) + glow_ * (0.4 + hot_)) * step(along, reach));
      color.a *= 1.0 - 0.75 * vUv.x;
    } else if (vLook.x < 2.5) {
      float reach = vSize.x * min(part * 2.0, 1.0);
      float tip = clamp((reach - along) / 60.0, 0.0, 1.0);
      float wide = (half_ - 7.0) * (0.72 + 0.28 * sin(min(along / 190.0, 1.57))) * tip;
      float inside = 1.0 - smoothstep(wide - 1.5, wide + 1.5, across);
      float edge = (1.0 - smoothstep(0.0, 4.5, abs(across - wide + 3.0))) * step(0.02, tip);
      // The bands of her legs run through the lane.
      float bands = smoothstep(0.82, 0.9, fract(along / 130.0 + 0.2)) * inside;
      float pulse = 0.5 + 0.5 * sin(time * 26.0);
      vec3 body = mix(vec3(0.1, 0.01, 0.05), hot * (0.55 + 0.25 * pulse), 0.1 + 0.55 * hot_);
      color = vec4(body, inside * (0.28 + 0.25 * part));
      color = mix(color, vec4(vec3(1.2, 0.7, 0.85), 1.0), bands * (0.15 + 0.35 * part));
      color = mix(color, vec4(hot * (1.0 + 0.6 * hot_), 1.0), edge * (0.5 + 0.5 * part));
      // The slap: the whole lane is a white whip.
      float whip = max(hot_ - 1.0, 0.0);
      color = mix(color, vec4(vec3(2.2, 1.9, 2.0), 1.0), whip * inside * (0.55 + 0.45 * sin(along * 0.12 + time * 60.0)));
      color.a *= smoothstep(0.0, 40.0, along);
    } else {
      // The light of the moon runs up to her head, and turns red on its way.
      float flow = smoothstep(0.3, 1.0, fract(along / 46.0 - time * 3.4));
      float line = 1.0 - smoothstep(half_ * 0.2, half_ * (0.5 + 0.4 * flow), across);
      color = vec4(mix(vec3(1.3, 1.5, 1.9), vec3(2.0, 0.25, 0.3), vUv.x), line * (0.35 + 0.65 * flow));
    }
    color.a *= vLook.w;
    if (color.a < 0.01) discard;
    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

/**
 * A ring of her whine. The strip runs round once: `position.x` is the part of the turn, `position.y` goes from the inner
 * to the outer edge. `place`: the middle, the radius and half of its width. `look`: the gap, half of its angle, 1 for a high
 * tone, 1 for the voice of her mirror image.
 */
const RING_VERTEX = /* glsl */ `
  attribute vec4 place;
  attribute vec4 look;
  uniform float time;
  varying vec2 vAt;
  varying vec4 vLook;
  varying float vRadius;
  void main() {
    // The strip starts and ends in the middle of the gap.
    float turn = look.x + position.x * 6.2831853;
    float wide = place.w;
    float tremble = sin(position.x * 380.0 + time * 70.0) * mix(1.2, 2.4, look.z);
    float far = place.z + position.y * wide + tremble;
    vAt = vec2(position.x, position.y);
    vLook = look;
    vRadius = place.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place.xy + far * vec2(cos(turn), sin(turn)), 0.0, 1.0);
  }
`;

const RING_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying vec4 vLook;
  varying float vRadius;
  void main() {
    float off = min(vAt.x, 1.0 - vAt.x) * 6.2831853;
    // The way along the ring from the end of the gap.
    float way = (off - vLook.y) * vRadius;
    if (way < -14.0) discard;
    float lines = 0.0;
    float spread = 0.3;
    lines += 1.0 - smoothstep(0.1, 0.2, abs(vAt.y));
    lines += 0.75 * (1.0 - smoothstep(0.06, 0.14, abs(vAt.y - spread)));
    lines += 0.75 * (1.0 - smoothstep(0.06, 0.14, abs(vAt.y + spread)));
    lines *= step(0.0, way);
    float glow_ = (1.0 - smoothstep(0.0, 1.0, abs(vAt.y))) * 0.4 * step(0.0, way);
    vec3 high = vec3(1.0, 0.16, 0.45);
    vec3 low = vec3(0.72, 0.2, 1.0);
    vec3 tone = mix(low, high, vLook.z);
    vec3 color = mix(tone * 1.25, vec3(1.6, 1.35, 1.6), clamp(lines - 0.8, 0.0, 0.6));
    // Her mirror image sings colder.
    color = mix(color, color * vec3(0.8, 0.95, 1.25), vLook.w);
    float dot_ = 1.0 - smoothstep(6.0, 11.0, length(vec2(way, vAt.y * 18.0)));
    color = mix(color, vec3(2.0, 1.7, 1.9), dot_);
    float alpha = max(clamp(lines + glow_, 0.0, 1.0) * 0.95, dot_);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/** The red light of her belly on the water: it beats as a heart. */
const HALO_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec4 vLook;
  void main() {
    float far = length(vUv - 0.5) * 2.0;
    float light = pow(1.0 - smoothstep(0.0, 1.0, far), 1.7);
    gl_FragColor = vec4(vec3(1.0, 0.1, 0.12) * light * vLook.x, 1.0);
    #include <colorspace_fragment>
  }
`;

/** The places of a group of marks: each draws with one call. */
const MOST = { spots: 96, strips: 64, rings: 24, halos: 2 };

type Instances = {
  mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  /** Starts a new list for this picture. */
  clear: () => void;
  add: (
    place: readonly [number, number, number, number],
    turn: number,
    look: readonly [number, number, number, number],
  ) => void;
  /** The list is complete: it goes to the graphics card. */
  done: () => void;
  dispose: () => void;
};

/** A group of equal marks. `base` is the shape of one of them. */
function createInstances(
  base: BufferGeometry,
  most: number,
  vertexShader: string,
  fragmentShader: string,
  time: { value: number },
  additive = false,
): Instances {
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(base.index);
  for (const name of ["position", "uv"]) {
    const attribute = base.getAttribute(name);
    if (base.hasAttribute(name)) geometry.setAttribute(name, attribute);
  }
  const attribute = (size: number) => {
    const made = new InstancedBufferAttribute(new Float32Array(most * size), size);
    made.setUsage(DynamicDrawUsage);
    return made;
  };
  const place = attribute(4);
  const turn = attribute(1);
  const look = attribute(4);
  geometry.setAttribute("place", place);
  geometry.setAttribute("turn", turn);
  geometry.setAttribute("look", look);
  geometry.instanceCount = 0;
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: additive ? AdditiveBlending : NormalBlending,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  let count = 0;
  return {
    mesh,
    clear() {
      count = 0;
    },
    add(at, angle, values) {
      if (count >= most) return;
      place.setXYZW(count, ...at);
      turn.setX(count, angle);
      look.setXYZW(count, ...values);
      count += 1;
    },
    done() {
      geometry.instanceCount = count;
      for (const each of [place, turn, look]) each.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** The strip of a ring: `steps` parts around, from the inner edge (-1) to the outer one (1). */
function ringStrip(steps: number): BufferGeometry {
  const geometry = new BufferGeometry();
  const points: number[] = [];
  const index: number[] = [];
  for (let step = 0; step <= steps; step++) {
    points.push(step / steps, -1, 0, step / steps, 1, 0);
    if (step === steps) continue;
    const at = step * 2;
    index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
  }
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setIndex(index);
  return geometry;
}

/** The kinds of the strips in their shader. */
const STRIP = { thread: 0, needle: 1, leg: 2, sip: 3 };

/** The thread of a seam stays this long on the water. */
const THREAD_SECONDS = 1.1;

function create(object: Group) {
  const time = { value: 0 };
  const plane = new PlaneGeometry(1, 1);
  const round = ringStrip(256);
  const spots = createInstances(plane, MOST.spots, MARK_VERTEX, SPOT_FRAGMENT, time);
  const strips = createInstances(plane, MOST.strips, MARK_VERTEX, STRIP_FRAGMENT, time);
  const rings = createInstances(round, MOST.rings, RING_VERTEX, RING_FRAGMENT, time);
  const halos = createInstances(plane, MOST.halos, MARK_VERTEX, HALO_FRAGMENT, time, true);
  // Over the shade of the night (`LAYER.weather`): the marks stay bright in each phase.
  strips.mesh.position.z = LAYER.weather + 20;
  spots.mesh.position.z = LAYER.weather + 24;
  rings.mesh.position.z = LAYER.weather + 28;
  halos.mesh.position.z = LAYER.weather + 30;
  const all = [strips, spots, rings, halos];
  object.add(...all.map(({ mesh }) => mesh));
  return { time, plane, round, spots, strips, rings, halos, all };
}

type Parts = ReturnType<typeof create>;

/** A strip from a point to another one. */
function addStrip(
  strips: Instances,
  from: Point,
  to: Point,
  width: number,
  look: readonly [number, number, number, number],
): void {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  strips.add(
    [(from.x + to.x) / 2, (from.y + to.y) / 2, Math.max(Math.hypot(dx, dy), 1), width],
    Math.atan2(dy, dx),
    look,
  );
}

/** The spots of her needle. The shader draws the ring that closes up to 2.6 times the radius of the spot. */
function showSpots({ spots }: Parts, boss: GiantMosquito): void {
  const { radius, lockSeconds, strikeSeconds } = BOSS.stab;
  for (const mark of boss.marks) {
    const left = ticksLeft(mark);
    const struck = clamp(1 + left / (ticksOf(strikeSeconds) * 1.9), 0, 1);
    const stitch = mark.kind === "stitch";
    // A stitch of a seam that comes late shows from the start, but it closes only in its last moment.
    const part = stitch ? clamp(1 - left / ticksOf(0.9), 0.12, 1) : mark.ticks / mark.at;
    const size = radius * 2 * 2.6;
    spots.add([mark.x, mark.y, size, size], 0, [
      left <= 0 ? 1 : Math.min(part, 0.999),
      left <= ticksOf(lockSeconds) || mark.kind === "dance" ? 1 : 0,
      left <= 0 ? (isStriking(mark) ? 1 : struck) : 0,
      stitch ? 1 : 0,
    ]);
  }
}

/** The fine lines of her six needles, from each one through the place of Seven. */
function showNeedles({ strips }: Parts, boss: GiantMosquito): void {
  if (boss.state !== "opening") return;
  const { from, to } = openNeedles(boss);
  const seconds = openTime(boss);
  const part = clamp((boss.stateTicks * TICK_SECONDS) / seconds, 0, 1);
  const locked = boss.stateTicks >= ticksOf(seconds - BOSS.needles.lockSeconds) ? 1 : 0;
  for (const start of from) {
    const far = Math.max(Math.hypot(to.x - start.x, to.y - start.y), 1);
    const past = (far + 420) / far;
    const end = { x: start.x + (to.x - start.x) * past, y: start.y + (to.y - start.y) * past };
    addStrip(strips, start, end, 16, [STRIP.needle, part, locked, 1]);
  }
}

/** The lanes of her legs. A leg that slaps is a white whip for a moment. */
function showLegs({ strips }: Parts, boss: GiantMosquito): void {
  if (boss.state !== "raising" && boss.state !== "slapping") return;
  const { raiseSeconds, nextSeconds, half } = BOSS.legs;
  const seconds = boss.fired === 0 ? raiseSeconds : nextSeconds;
  const raising = boss.state === "raising";
  const part = raising ? clamp((boss.stateTicks * TICK_SECONDS) / seconds, 0, 1) : 1;
  for (const lane of legLanes(boss)) {
    const since = boss.stateTicks - lane.after - ticksOf(BOSS.legs.slapSeconds);
    const gone = raising ? 0 : clamp(since / ticksOf(0.2), 0, 1);
    if (gone >= 1) continue;
    const hot = isSlapping(boss, lane) ? 2 : part > 0.7 ? 1 : 0;
    addStrip(strips, lane.from, lane.to, half * 2 + 14, [STRIP.leg, part, hot, 1 - gone]);
  }
}

/** Half of the width of a ring: after it passed Seven, it is thin, so that the next ones show. */
function ringWidth({ x, y, radius }: SongRing, player: Point): number {
  const past = radius - Math.hypot(player.x - x, player.y - y);
  return 17 - 9 * clamp((past - 60) / 90, 0, 1);
}

/** The rings of her whine. */
function showRings({ rings }: Parts, boss: GiantMosquito, player: Point): void {
  for (const ring of boss.rings) {
    const { x, y, radius, pitch, gap, echo } = ring;
    rings.add([x, y, radius, ringWidth(ring, player)], 0, [
      gap,
      BOSS.whine.gap[pitch],
      pitch === "high" ? 1 : 0,
      echo ? 1 : 0,
    ]);
  }
}

/** Her belly is this far behind her middle. */
const BELLY_BACK = 88;

/** The light in her belly, and the light that runs up her needle. */
function showBelly({ halos, strips }: Parts, boss: GiantMosquito, seconds: number): void {
  if (boss.belly > 0.02) {
    const beat = 0.8 + 0.2 * Math.sin(seconds * 10);
    const size = 190 + 260 * boss.belly;
    halos.add([boss.x - boss.aimX * BELLY_BACK, boss.y - boss.aimY * BELLY_BACK, size, size], 0, [
      boss.belly * beat * 0.75,
      0,
      0,
      0,
    ]);
  }
  if (boss.state !== "drinking") return;
  const pool = 150 + 60 * Math.sin(seconds * 10);
  halos.add([WATER_MOON.x, WATER_MOON.y, pool, pool], 0, [0.5, 0, 0, 0]);
  addStrip(strips, WATER_MOON, { x: boss.x, y: boss.y - 48 }, 22, [STRIP.sip, 1, 0, 1]);
}

const FAR_AWAY = 9000;

/** Draws one mark of each group far out of the picture: the graphics card gets its shaders before the fight. */
function warmUp({ spots, strips, rings, halos }: Parts): void {
  const away = [FAR_AWAY, FAR_AWAY, 10, 10] as const;
  for (const group of [spots, strips, rings, halos]) group.add(away, 0, [1, 1, 1, 1]);
}

export function createMosquitoMarksView(): MosquitoMarksView {
  const object = new Group();
  object.name = "giant-mosquito-marks";
  object.visible = false;
  let parts: Parts | null = null;
  let warm = false;
  /** The thread of her seams: from stitch to stitch. */
  let threads: { from: Point; to: Point; seconds: number }[] = [];
  let last: Point | null = null;

  const sew = (events: readonly SimEvent[], seconds: number) => {
    for (const thread of threads) thread.seconds += seconds;
    threads = threads.filter((thread) => thread.seconds < THREAD_SECONDS);
    for (const event of events) {
      if (event.type === "giant-mosquito-thread") last = null;
      if (event.type !== "giant-mosquito-stab" || event.kind !== "stitch") continue;
      const at = { x: event.x, y: event.y };
      if (last !== null) threads.push({ from: last, to: at, seconds: 0 });
      last = at;
    }
  };

  return {
    object,
    update(state, events, seconds) {
      const boss = state.enemies.find(
        (enemy): enemy is GiantMosquito => enemy.kind === "giantmosquito",
      );
      object.visible = boss !== undefined && boss.state !== "waiting";
      if (boss === undefined || !object.visible) {
        threads = [];
        return;
      }
      parts ??= create(object);
      const time = state.tick * TICK_SECONDS;
      parts.time.value = time;
      sew(events, seconds);
      for (const group of parts.all) group.clear();
      if (!warm) warmUp(parts);
      warm = true;
      for (const { from, to, seconds: age } of threads)
        addStrip(parts.strips, from, to, 7, [STRIP.thread, 1, 0, 0.8 * (1 - age / THREAD_SECONDS)]);
      showNeedles(parts, boss);
      showLegs(parts, boss);
      showSpots(parts, boss);
      showRings(parts, boss, state.player);
      showBelly(parts, boss, time);
      for (const group of parts.all) group.done();
    },
    reset() {
      threads = [];
      last = null;
    },
    dispose() {
      if (parts === null) return;
      for (const group of parts.all) group.dispose();
      parts.plane.dispose();
      parts.round.dispose();
    },
  };
}
