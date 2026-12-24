import {
  AdditiveBlending,
  BufferGeometry,
  CircleGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  type CanvasTexture,
} from "three";
import { WATCH_CRYSTAL, WATCHMAN } from "../content/watchman.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { GameState, WatchCrystal, Watchman } from "../sim/state.ts";
import { isInShade, nextPulse, watchCrystalsOf } from "../sim/watch-crystals.ts";
import { chargeEnd, isWatchmanLocked } from "../sim/watchman-attacks.ts";
import {
  isBurstUp,
  onWatchman,
  watchmanFeeler,
  watchmanHead,
  watchmanOf,
  watchmanPhase,
} from "../sim/watchman-body.ts";
import { crystalRing } from "../sim/watchman.ts";
import { textureOf } from "./canvas-of.ts";
import { context2d } from "./paint-canvas.ts";
import { LAYER } from "./stage.ts";

/**
 * The marks of the Blind Watchman (`sim/watchman.ts`) on the floor, under the enemies. They show what he hears:
 * - arcs of sound run from the thing that he hears to his feelers: amber from Seven, pale teal from a crystal. A thin ring
 *   around Seven grows with his own noise;
 * - a crystal that rings glows, and rings run from it;
 * - the lane of his charge and the lines of his stones: dust with pink dots;
 * - the rings of his echo: a pale wave with a gap behind each crystal. There, he does not find Seven;
 * - where a ring found Seven: a pink mark, then rose crystals stand out of the floor;
 * - a pink light under his feelers while they hurt.
 *
 * All marks of one kind are one draw: instances of one shape.
 */
export type WatchmanMarksView = {
  object: Group;
  update: (state: GameState) => void;
  dispose: () => void;
};

/** The color of all enemy danger (see `drops-view.ts`). */
const HOT_PINK = "#ff2e88";
const AMBER_SOUND = "#e9b98a";
const TEAL_SOUND = "#a9dcca";

/** The most instances of each kind. */
const MOST = {
  lane: 60,
  dots: 90,
  waves: 330,
  arcs: 14,
  circles: 40,
  glows: 8,
  danger: 60,
  spikes: 240,
};

/** One ring of his echo has this many pieces. */
const WAVE_PIECES = 76;

/** A soft white disc: full in its middle, clear at its edge. */
function softDisc(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = context2d(canvas);
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.4, "rgba(255, 255, 255, 0.66)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return textureOf(canvas);
}

/** A spike of crystal from its foot (0, 0) to its tip (1, 0): one half in the light, the other half in the shade. */
function spikeShape(): BufferGeometry {
  const shape = new BufferGeometry();
  const wide = 0.2;
  shape.setAttribute(
    "position",
    new Float32BufferAttribute(
      [
        ...[0, 0, 0, 0.62, 0, 0, 0, wide * 0.8, 0],
        ...[0.62, 0, 0, 0.62, wide, 0, 0, wide * 0.8, 0],
        ...[0.62, 0, 0, 1, 0, 0, 0.62, wide, 0],
        ...[0, 0, 0, 0, -wide * 0.8, 0, 0.62, -wide, 0],
        ...[0, 0, 0, 0.62, -wide, 0, 0.62, 0, 0],
        ...[0.62, 0, 0, 0.62, -wide, 0, 1, 0, 0],
      ],
      3,
    ),
  );
  const light = [1, 0.62, 0.8];
  const shade = [0.72, 0.1, 0.36];
  shape.setAttribute(
    "color",
    new Float32BufferAttribute(
      Array.from({ length: 18 }, (_, corner) => (corner < 9 ? light : shade)).flat(),
      3,
    ),
  );
  return shape;
}

function create() {
  const soft = softDisc();
  const square = new PlaneGeometry(2, 2);
  const disc = new CircleGeometry(1, 20);
  const thinRing = new RingGeometry(0.955, 1, 56);
  const arc = new RingGeometry(0.88, 1, 18, 1, -0.62, 1.24);
  const spike = spikeShape();
  const material = (color: string, opacity: number, map?: CanvasTexture) =>
    new MeshBasicMaterial({
      color,
      transparent: true,
      depthWrite: false,
      opacity,
      ...(map === undefined ? {} : { map }),
    });
  const many = (
    shape: BufferGeometry,
    look: MeshBasicMaterial,
    count: number,
    z: number,
  ): InstancedMesh => {
    const mesh = new InstancedMesh(shape, look, count);
    mesh.frustumCulled = false;
    mesh.position.z = LAYER.mark + z;
    mesh.count = 0;
    return mesh;
  };
  const shining = (opacity: number, map?: CanvasTexture) => {
    const look = material("#ffffff", opacity, map);
    look.blending = AdditiveBlending;
    return look;
  };
  const spikes = material("#ffffff", 0.96);
  spikes.vertexColors = true;
  const shadow = new Mesh(square, material("#05090a", 0.55, soft));
  shadow.position.z = LAYER.mark + 1;
  return {
    shapes: [square, disc, thinRing, arc, spike],
    textures: [soft],
    shadow,
    lane: many(square, material("#c9b394", 0.2, soft), MOST.lane, 2),
    danger: many(square, material(HOT_PINK, 0.3, soft), MOST.danger, 3),
    waves: many(square, material(TEAL_SOUND, 0.5, soft), MOST.waves, 4),
    glows: many(square, shining(0.34, soft), MOST.glows, 5),
    circles: many(thinRing, shining(0.7), MOST.circles, 6),
    arcs: many(arc, shining(0.8), MOST.arcs, 7),
    dots: many(disc, material(HOT_PINK, 0.9), MOST.dots, 8),
    spikes: many(spike, spikes, MOST.spikes, 9),
  };
}
type Parts = ReturnType<typeof create>;

const place = new Object3D();

/** Puts the next instance of `mesh`. At its limit, nothing more comes. */
function put(
  mesh: InstancedMesh,
  at: Point,
  wide: number,
  high = wide,
  angle = 0,
  color?: Color,
): void {
  if (mesh.count >= mesh.instanceMatrix.count || wide <= 0.01) return;
  place.position.set(at.x, at.y, 0);
  place.rotation.z = angle;
  place.scale.set(wide, high, 1);
  place.updateMatrix();
  mesh.setMatrixAt(mesh.count, place.matrix);
  if (color !== undefined) mesh.setColorAt(mesh.count, color);
  mesh.count += 1;
}

const AMBER = new Color(AMBER_SOUND);
const TEAL = new Color(TEAL_SOUND);
const PINK = new Color(HOT_PINK);
const tone = new Color();

/** A color with this part of its strength: additive light has no opacity of its own for each instance. */
const dim = (color: Color, strength: number): Color => tone.copy(color).multiplyScalar(strength);

/** Pink dots that run from one place to another one. */
function runDots({ dots }: Parts, from: Point, to: Point, size: number, time: number): void {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  for (let way = ((time * 300) % 40) + 6; way < far; way += 40) {
    const part = way / far;
    put(
      dots,
      { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part },
      size * Math.min(1, (1 - part) * 6),
    );
  }
}

/** The lane of his charge: it grows while he listens. When his aim is fixed, its dots are large and quick. */
function showLane(parts: Parts, boss: Watchman, time: number): void {
  const running = boss.state === "charging";
  if (!running && (boss.state !== "listening" || boss.next !== "charge" || boss.heard === null))
    return;
  // A crystal is the end of its own lane. Else he runs past the noise.
  const past = running ? { x: boss.toX, y: boss.toY } : chargeEnd(boss);
  const end = (boss.heard?.crystal ?? null) === null ? past : (boss.heard ?? past);
  const from = watchmanHead(boss);
  const seconds = boss.stateTicks * TICK_SECONDS;
  const grow = running ? 1 : Math.min(seconds / (boss.listenSeconds * 0.55), 1);
  const far = Math.hypot(end.x - from.x, end.y - from.y) * grow;
  const angle = Math.atan2(end.y - from.y, end.x - from.x);
  const at = (way: number): Point => ({
    x: from.x + Math.cos(angle) * way,
    y: from.y + Math.sin(angle) * way,
  });
  for (let way = 10; way < far; way += 42) put(parts.lane, at(way), 62, 54, angle);
  const locked = running || isWatchmanLocked(boss);
  runDots(parts, from, at(far), locked ? 8.5 : 5, locked ? time * 1.7 : time);
}

/** The lines of the stones of his next stomp. */
function showStomp(parts: Parts, boss: Watchman, time: number): void {
  const listens = boss.state === "listening" && boss.next === "stomp";
  if ((!listens && boss.state !== "stomping") || boss.heard === null) return;
  const { stones, stomps } = watchmanPhase(boss);
  const fired = listens ? 0 : boss.fired;
  if (fired >= stomps) return;
  const from = watchmanHead(boss);
  const { apart } = WATCHMAN.stomp;
  const turned = fired % 2 === 1 ? apart / 2 : 0;
  const middle = Math.atan2(boss.heard.y - from.y, boss.heard.x - from.x) + turned;
  for (let stone = 0; stone < stones; stone++) {
    const angle = middle + (stone - (stones - 1) / 2) * apart;
    const on = (way: number): Point => ({
      x: from.x + Math.cos(angle) * way,
      y: from.y + Math.sin(angle) * way,
    });
    runDots(parts, on(46), on(210), 4, time);
  }
}

/** The states in which he listens to all noise. */
const LISTENS: ReadonlySet<Watchman["state"]> = new Set([
  "noticing",
  "standing",
  "listening",
  "groping",
]);

/** The sound that he hears: arcs that run from its source to his feelers, and the noise around Seven. */
function showSound(parts: Parts, state: GameState, boss: Watchman, time: number): void {
  if (!LISTENS.has(boss.state)) return;
  const { player } = state;
  if (boss.noise > 0.06 && boss.state !== "noticing") {
    // Loud is a wide ring that trembles. Under `hears` it is dim: he does not hear it.
    const loud = boss.noise >= WATCHMAN.ears.hears ? 0.6 : 0.2;
    const size = 40 + 34 * boss.noise + 2.5 * boss.noise * Math.sin(time * 34);
    put(parts.circles, player, size, size, 0, dim(AMBER, loud));
  }
  const { heard } = boss;
  if (heard === null) return;
  const right = watchmanFeeler(boss, "right").at(-3) ?? boss;
  const left = watchmanFeeler(boss, "left").at(-3) ?? boss;
  const ear = { x: (right.x + left.x) / 2, y: (right.y + left.y) / 2 };
  const [dx, dy] = [ear.x - heard.x, ear.y - heard.y];
  const far = Math.hypot(dx, dy);
  if (far < 60) return;
  const angle = Math.atan2(dy, dx);
  const color = heard.crystal === null ? AMBER : TEAL;
  const count = Math.min(Math.ceil(far / 95), 7);
  for (let number = 0; number < count; number++) {
    const part = (number / count + time * 1.5 * (95 / far)) % 1;
    const strength = Math.sin(part * Math.PI) ** 0.6;
    const at = { x: heard.x + dx * part, y: heard.y + dy * part };
    put(parts.arcs, at, 30 + 16 * (1 - part), 30 + 16 * (1 - part), angle, dim(color, strength));
  }
}

/** This long before the next ring of splinters of a stump, its warning shows, in seconds. */
const PULSE_WARN = 0.7;

/** The light of a crystal: it glows more with each hit, and while it rings, rings run from it. */
function showCrystal(parts: Parts, crystal: WatchCrystal, time: number): void {
  const pulse = nextPulse(crystal);
  if (pulse !== null && pulse < PULSE_WARN) {
    // Its stump hums: a pink light grows, then the next ring of splinters flies.
    const part = 1 - pulse / PULSE_WARN;
    put(parts.danger, crystal, WATCH_CRYSTAL.radius * (0.6 + 1.1 * part));
    const size = WATCH_CRYSTAL.radius * (1.9 - 1.1 * part);
    put(parts.circles, crystal, size, size, 0, dim(PINK, part));
  }
  const ring = crystalRing(crystal);
  const { radius } = WATCH_CRYSTAL;
  const glow = Math.max(ring * (0.85 + 0.15 * Math.sin(time * 19)), crystal.load * 0.6);
  if (glow > 0.02) put(parts.glows, crystal, radius * 3, radius * 3, 0, dim(TEAL, glow));
  if (ring <= 0) return;
  for (const shift of [0, 0.33, 0.67]) {
    const part = (time * 1.1 + shift) % 1;
    const size = radius * (1.3 + 1.9 * part);
    put(parts.circles, crystal, size, size, 0, dim(TEAL, 0.75 * ring * (1 - part)));
  }
}

/** The rings of his echo: soft pieces around a circle, with a gap behind each crystal. */
function showWaves({ waves }: Parts, state: GameState, boss: Watchman): void {
  for (const ring of boss.rings) {
    const long = ((2 * Math.PI * ring.radius) / WAVE_PIECES) * 0.95;
    for (let piece = 0; piece < WAVE_PIECES; piece++) {
      const angle = (piece / WAVE_PIECES) * 2 * Math.PI;
      const at = {
        x: ring.x + Math.cos(angle) * ring.radius,
        y: ring.y + Math.sin(angle) * ring.radius,
      };
      if (isInShade(state, ring, at)) continue;
      put(waves, at, 13, long, angle);
    }
  }
}

/** A place where a ring found Seven: a mark that fills up, then the crystals stand for a moment. */
function showBursts(parts: Parts, boss: Watchman, time: number): void {
  const { burstSeconds, burstRadius, standSeconds } = WATCHMAN.echo;
  boss.bursts.forEach((burst, index) => {
    const left = burst.ticks * TICK_SECONDS;
    if (!isBurstUp(burst)) {
      const part = 1 - left / burstSeconds;
      put(parts.danger, burst, burstRadius * (0.5 + 0.8 * part));
      const pulse = 0.7 + 0.3 * Math.sin(time * 40 * part);
      put(parts.circles, burst, burstRadius, burstRadius, 0, dim(PINK, pulse));
      // The first tips look out of the floor.
      if (part > 0.6) putSpikes(parts, burst, index, burstRadius * 0.45 * ((part - 0.6) / 0.4));
      return;
    }
    const part = -left / standSeconds;
    const up = Math.min(part * 6, 1) * Math.min((1 - part) * 4, 1);
    put(parts.danger, burst, burstRadius * 1.5 * up);
    putSpikes(parts, burst, index, burstRadius * 1.2 * up);
  });
}

function putSpikes({ spikes }: Parts, at: Point, index: number, long: number): void {
  for (let spike = 0; spike < 11; spike++) {
    const angle = (spike / 11) * 2 * Math.PI + index * 0.7;
    const size = long * (spike % 2 === 0 ? 1 : 0.72);
    const from = { x: at.x + Math.cos(angle) * 5, y: at.y + Math.sin(angle) * 5 };
    put(spikes, from, size, size * 1.15, angle);
  }
}

/** A pink light under his feelers in a search: it comes before they hurt. */
function showFeelers({ danger }: Parts, boss: Watchman): void {
  if (boss.state !== "groping") return;
  const { hurtsFrom, radius } = WATCHMAN.feelers;
  const soon = Math.min((boss.stateTicks * TICK_SECONDS) / WATCHMAN.grope.readySeconds, 1);
  for (const side of ["right", "left"] as const)
    watchmanFeeler(boss, side).forEach((joint, index) => {
      if (index >= hurtsFrom) put(danger, joint, radius * 1.7 * soon);
    });
}

export function createWatchmanMarksView(): WatchmanMarksView {
  const object = new Group();
  object.name = "watchman-marks";
  object.visible = false;
  const parts = create();
  const { lane, danger, waves, glows, circles, arcs, dots, spikes, shadow } = parts;
  const layers = [lane, danger, waves, glows, circles, arcs, dots, spikes];
  object.add(shadow, ...layers);
  return {
    object,
    update(state) {
      const boss = watchmanOf(state);
      object.visible = boss !== undefined && boss.state !== "waiting";
      if (boss === undefined || !object.visible) return;
      const time = state.tick * TICK_SECONDS;
      for (const mesh of layers) mesh.count = 0;
      const under = onWatchman(boss, 26);
      shadow.position.x = under.x + 14;
      shadow.position.y = under.y - 20;
      shadow.rotation.z = Math.atan2(boss.aimY, boss.aimX);
      shadow.scale.set(205, 118, 1);
      showLane(parts, boss, time);
      showStomp(parts, boss, time);
      showSound(parts, state, boss, time);
      for (const crystal of watchCrystalsOf(state)) showCrystal(parts, crystal, time);
      showWaves(parts, state, boss);
      showBursts(parts, boss, time);
      showFeelers(parts, boss);
      for (const mesh of layers) {
        mesh.visible = mesh.count > 0;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      for (const shape of parts.shapes) shape.dispose();
      for (const texture of parts.textures) texture.dispose();
      shadow.material.dispose();
      for (const mesh of layers) {
        const { material } = mesh;
        for (const look of Array.isArray(material) ? material : [material]) look.dispose();
        mesh.dispose();
      }
    },
  };
}
