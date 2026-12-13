import {
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  type CanvasTexture,
} from "three";
import { CENTIPEDE } from "../content/centipede.ts";
import { bodyLength, burstMark, HOLE_SECONDS, ringClosed } from "../sim/centipede.ts";
import { placeOn, ringRadius } from "../sim/centipede-ways.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { Centipede, GameState } from "../sim/state.ts";
import {
  HEAP_PICTURE,
  LOOSE_LEAVES,
  LOOSE_PICTURE,
  paintBulge,
  paintBurstMark,
  paintHeap,
  paintHole,
  paintLooseLeaf,
  paintWayOut,
  ROUND_PICTURE,
  WAY_OUT_PICTURE,
} from "./centipede-painter.ts";
import { GLOW, LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The marks of the giant centipede (`sim/centipede.ts`) on the floor under the enemies:
 * - its heap of dead leaves, which comes with the ground, and some loose leaves over its curled body: they slide off when
 *   it runs out;
 * - the footprints of its next way: rows of pink feet run ahead of it. Before its run they show its whole way;
 * - the ring of its coil, with pale arrows at the gap: the way out;
 * - the bulges of the leaves over its body when it crawls under them, the mark of its burst, and the holes that it
 *   leaves. They fade.
 */
export type CentipedeMarksView = {
  object: Group;
  /** `arrival`: the way of the ground that is still to come. */
  update: (state: GameState, arrival: number) => void;
  /** Forgets the marks of the last fight. For a new game. */
  reset: () => void;
  dispose: () => void;
};

/** The heap is this wide in the field. */
const HEAP_WIDTH = 640;
/** The loose leaves lie over its curled body, but under the shots. */
const LOOSE_Z = 96;
const LOOSE_WIDTH = 118;
/** Each loose leaf: its place from the middle of the heap, its turn, and its picture. */
const LOOSE = [
  { x: 96, y: 62, turn: 0.5, picture: 0 },
  { x: 22, y: 104, turn: 2.5, picture: 1 },
  { x: 72, y: -58, turn: -0.9, picture: 2 },
  { x: -20, y: -100, turn: 0.2, picture: 1 },
  { x: -48, y: 84, turn: -2.3, picture: 2 },
  { x: 18, y: 8, turn: 1.2, picture: 0 },
];
/** The loose leaves slide off in this time, this far. */
const SLIDE_SECONDS = 0.7;
const SLIDE = 210;

/** The bulges of the leaves over its body: one in each `BULGE_GAP` units of it. */
const BULGE_GAP = 46;
const MOST_BULGES = 12;
const BULGE_WIDTH = 128;
/** The holes at the same time: two bursts in a bow make up to four. */
const MOST_HOLES = 5;
const HOLE_WIDTH = 250;

/** The footprints are this wide to each side: as its legs. */
const HALF_WIDTH = 64;
/** The most points of a way of footprints. */
const MOST_POINTS = 720;
/** The footprints of a normal way run ahead with this speed. Before its run, they show the whole way in `SHOW_SECONDS`. */
const AHEAD_SPEED = 3200;
const SHOW_SECONDS = 0.5;

const WAY_VERTEX = /* glsl */ `
  attribute vec2 place;
  varying vec2 vPlace;
  void main() {
    vPlace = place;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// `vPlace` is the way along the track in field units, and the place across it from -1 to 1.
const WAY_FRAGMENT = /* glsl */ `
  uniform float from;
  uniform float to;
  uniform float strength;
  uniform float time;
  uniform vec3 hot;
  varying vec2 vPlace;

  void main() {
    float along = vPlace.x;
    float side = abs(vPlace.y);
    // It starts in front of its head, and its front end is soft.
    float shown = smoothstep(from, from + 70.0, along) * (1.0 - smoothstep(to - 110.0, to, along));
    if (shown * strength < 0.01) discard;
    // The feet: slanted strokes, thick at the body and thin at the claw. The left and the right ones take turns.
    float foot = along - side * 24.0 + (vPlace.y > 0.0 ? 18.5 : 0.0);
    float off = abs(fract(foot / 37.0) - 0.5) * 37.0;
    float thick = 6.4 - 4.2 * side;
    float feet = (1.0 - smoothstep(thick - 1.6, thick, off))
      * smoothstep(0.2, 0.3, side) * (1.0 - smoothstep(0.86, 0.94, side));
    float light = (1.0 - smoothstep(thick, thick + 8.0, off))
      * smoothstep(0.1, 0.3, side) * (1.0 - smoothstep(0.8, 1.0, side));
    // Bright waves run along the way: they show its direction.
    float wave = 0.5 + 0.5 * sin((along - time * 1100.0) / 62.0);
    float shade = (1.0 - smoothstep(0.35, 1.0, side)) * 0.3;
    vec3 color = mix(vec3(0.16, 0.015, 0.06), hot * 0.45, light * 0.7);
    color = mix(color, hot * (0.55 + 0.75 * wave), feet);
    float alpha = max(max(shade, light * 0.4), feet) * shown * strength;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/** A way of footprints: a ribbon along its points. */
type Footprints = {
  mesh: Mesh<BufferGeometry, ShaderMaterial>;
  /** Puts the ribbon on these points. `at` is the way to each point. */
  lay: (points: readonly { x: number; y: number; at: number }[]) => void;
  /** Shows the part between `from` and `to`. */
  show: (from: number, to: number, strength: number, time: number) => void;
};

function createFootprints(): Footprints {
  const places = new Float32BufferAttribute(new Float32Array(MOST_POINTS * 2 * 3), 3);
  const along = new Float32BufferAttribute(new Float32Array(MOST_POINTS * 2 * 2), 2);
  places.setUsage(DynamicDrawUsage);
  along.setUsage(DynamicDrawUsage);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", places);
  geometry.setAttribute("place", along);
  geometry.setIndex(
    Array.from({ length: MOST_POINTS - 1 }, (_, index) => {
      const left = index * 2;
      return [left, left + 1, left + 2, left + 1, left + 3, left + 2];
    }).flat(),
  );
  const uniforms = {
    from: { value: 0 },
    to: { value: 0 },
    strength: { value: 0 },
    time: { value: 0 },
    hot: { value: new Color("#ff2e88").multiplyScalar(GLOW * 0.6) },
  };
  const material = new ShaderMaterial({
    vertexShader: WAY_VERTEX,
    fragmentShader: WAY_FRAGMENT,
    uniforms,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  // Its points change: the old bounds do not count.
  mesh.frustumCulled = false;
  mesh.visible = false;
  return {
    mesh,
    lay(points) {
      const count = Math.min(points.length, MOST_POINTS);
      for (let index = 0; index < count; index++) {
        const here = points[index];
        const before = points[Math.max(index - 1, 0)];
        const after = points[Math.min(index + 1, count - 1)];
        if (here === undefined || before === undefined || after === undefined) continue;
        const dx = after.x - before.x;
        const dy = after.y - before.y;
        const length = Math.max(Math.hypot(dx, dy), 1e-6);
        const normal = { x: (-dy / length) * HALF_WIDTH, y: (dx / length) * HALF_WIDTH };
        places.setXYZ(index * 2, here.x + normal.x, here.y + normal.y, 0);
        places.setXYZ(index * 2 + 1, here.x - normal.x, here.y - normal.y, 0);
        along.setXY(index * 2, here.at, 1);
        along.setXY(index * 2 + 1, here.at, -1);
      }
      geometry.setDrawRange(0, Math.max(count - 1, 0) * 6);
      places.needsUpdate = true;
      along.needsUpdate = true;
    },
    show(from, to, strength, time) {
      mesh.visible = strength > 0.01;
      uniforms.from.value = from;
      uniforms.to.value = to;
      uniforms.strength.value = strength;
      uniforms.time.value = time;
    },
  };
}

/** How strong the footprints of its way are in its state now: strong before and in an attack, faint on a normal way. */
function wayStrength(boss: Centipede): number {
  return WAY_STRENGTH[boss.state] ?? 0;
}

const WAY_STRENGTH: Partial<Record<Centipede["state"], number>> = {
  tensing: 1,
  running: 1,
  circling: 1,
  bursting: 0.8,
  crawling: 0.45,
};

/** The footprints are shown up to this way on the track. */
function shownTo(boss: Centipede, end: number): number {
  const seconds = boss.stateTicks * TICK_SECONDS;
  if (boss.state === "running") return end + 200;
  if (boss.state === "tensing")
    return boss.crawled + (end + 200 - boss.crawled) * Math.min(seconds / SHOW_SECONDS, 1);
  return Math.min(boss.crawled + 120 + AHEAD_SPEED * seconds, end + 200);
}

/** The arc of its body on the ring, from its tail to its head, as points for the footprints. */
function ringPoints(boss: Centipede): { x: number; y: number; at: number }[] {
  if (boss.ring === null) return [];
  const { angle, turn } = boss.ring;
  const length = bodyLength(boss.segments) + 60;
  const radius = ringRadius(bodyLength(boss.segments));
  const covered = Math.min(length / radius, 2 * Math.PI - 0.5);
  const steps = 60;
  return Array.from({ length: steps + 1 }, (_, index) => {
    const part = index / steps;
    const here = angle - turn * covered * (1 - part);
    return {
      x: boss.markX + Math.cos(here) * radius,
      y: boss.markY + Math.sin(here) * radius,
      at: covered * radius * part,
    };
  });
}

/** A hole that the view shows: it fades also after the death of the centipede. */
type Hole = { x: number; y: number; ticks: number };

/** How clear a hole is: it opens fast and fades slowly. */
function holeOpacity(ticks: number): number {
  const seconds = ticks * TICK_SECONDS;
  return Math.max(Math.min(seconds / 0.08, 1, (HOLE_SECONDS - seconds) / 1.2), 0);
}

export function createCentipedeMarksView(): CentipedeMarksView {
  const object = new Group();
  object.name = "centipede-marks";
  object.visible = false;
  /** The pictures are painted when it shows the first time: painting them costs time, and most games have none. */
  let parts: ReturnType<typeof create> | null = null;
  let strength = 0;
  let ringStrength = 0;
  let lastTick = 0;
  let laid = "";
  let holes: Hole[] = [];

  const create = () => {
    const plane = new PlaneGeometry(1, 1);
    const textures: CanvasTexture[] = [];
    const materials: MeshBasicMaterial[] = [];
    const picture = (
      size: { width: number; height: number },
      paint: (context: CanvasRenderingContext2D) => void,
    ): CanvasTexture => {
      const texture = canvasTexture(size.width, size.height, paint);
      textures.push(texture);
      return texture;
    };
    /** A picture with its own material: each one fades alone. */
    const card = (map: CanvasTexture, wide: number, high: number, z: number) => {
      const material = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
      materials.push(material);
      const mesh = new Mesh(plane, material);
      mesh.scale.set(wide, high, 1);
      mesh.position.z = z;
      object.add(mesh);
      return mesh;
    };
    const heap = card(
      picture(HEAP_PICTURE, paintHeap),
      HEAP_WIDTH,
      (HEAP_WIDTH * HEAP_PICTURE.height) / HEAP_PICTURE.width,
      LAYER.mark - 8,
    );
    const hole = picture(ROUND_PICTURE, paintHole);
    const holeCards = Array.from({ length: MOST_HOLES }, (_, index) =>
      card(hole, HOLE_WIDTH, HOLE_WIDTH, LAYER.mark - 6 + index * 0.2),
    );
    const bulge = picture(ROUND_PICTURE, paintBulge);
    const bulges = Array.from({ length: MOST_BULGES }, (_, index) =>
      card(bulge, BULGE_WIDTH, BULGE_WIDTH, LAYER.mark - 3 - index * 0.1),
    );
    const way = createFootprints();
    way.mesh.position.z = LAYER.mark;
    const ring = createFootprints();
    ring.mesh.position.z = LAYER.mark + 1;
    object.add(way.mesh, ring.mesh);
    const wayOut = card(picture(WAY_OUT_PICTURE, paintWayOut), 92, 69, LAYER.mark + 2);
    const burst = card(
      picture(ROUND_PICTURE, paintBurstMark),
      2 * CENTIPEDE.dive.reach,
      2 * CENTIPEDE.dive.reach,
      LAYER.mark + 3,
    );
    const pictures = Array.from({ length: LOOSE_LEAVES }, (_, index) =>
      picture(LOOSE_PICTURE, (context) => {
        paintLooseLeaf(context, index);
      }),
    );
    const high = (LOOSE_WIDTH * LOOSE_PICTURE.height) / LOOSE_PICTURE.width;
    const loose = LOOSE.flatMap((leaf, index) => {
      const map = pictures[leaf.picture];
      return map === undefined
        ? []
        : [{ leaf, mesh: card(map, LOOSE_WIDTH, high, LOOSE_Z + index * 0.2) }];
    });
    return {
      plane,
      textures,
      materials,
      heap,
      holeCards,
      bulges,
      way,
      ring,
      wayOut,
      burst,
      loose,
    };
  };

  type Parts = ReturnType<typeof create>;

  /** The heap comes with the ground and stays. The loose leaves slide off when it runs out. */
  const showHeap = (now: Parts, boss: Centipede | undefined, arrival: number, time: number) => {
    const { heapY } = CENTIPEDE.entrance;
    now.heap.position.y = heapY + arrival;
    const inside =
      boss?.state === "entering" || boss?.state === "noticing" || boss?.state === "rising";
    const off = boss?.state === "rising" ? (boss.stateTicks * TICK_SECONDS) / SLIDE_SECONDS : 0;
    const shake = boss?.state === "noticing" ? 2.4 : 0.5;
    now.loose.forEach(({ leaf, mesh }, index) => {
      mesh.visible = inside && off < 1;
      if (!mesh.visible) return;
      const far = Math.hypot(leaf.x, leaf.y);
      const slide = (1 - (1 - off) ** 2) * SLIDE;
      const tremble = Math.sin(time * (shake > 1 ? 46 : 5) + index * 2.1) * shake;
      mesh.position.x = leaf.x + (leaf.x / far) * slide + tremble;
      mesh.position.y = heapY + arrival + leaf.y + (leaf.y / far) * slide;
      mesh.rotation.z = leaf.turn + tremble * 0.02 + off * (index % 2 === 0 ? 1.8 : -1.8);
      mesh.material.opacity = 1 - off ** 2;
    });
  };

  const showWay = ({ way }: Parts, boss: Centipede | undefined, time: number) => {
    if (boss !== undefined && wayStrength(boss) > 0) {
      const { track } = boss;
      const last = track.at(-1);
      const key = `${String(track[0]?.at)} ${String(track.length)} ${String(last?.x)} ${String(last?.y)}`;
      if (key !== laid) way.lay(track.filter((_, index) => index % 2 === 0 || track.length < 80));
      laid = key;
      way.show(boss.crawled + 34, shownTo(boss, last?.at ?? 0), strength, time);
    } else way.mesh.visible = false;
  };

  const showRing = ({ ring, wayOut }: Parts, boss: Centipede | undefined, time: number) => {
    const points = boss === undefined ? [] : ringPoints(boss);
    const closed = boss === undefined ? 1 : ringClosed(boss);
    ring.mesh.visible = points.length > 0 && ringStrength > 0.01;
    if (ring.mesh.visible) {
      ring.lay(points);
      ring.show(-200, (points.at(-1)?.at ?? 0) + 120, ringStrength, time);
    }
    // The way out shows until the gap closes.
    wayOut.visible = boss?.ring != null && closed < 0.8;
    if (boss?.ring == null || !wayOut.visible) return;
    const { gap, radius } = boss.ring;
    const run = (time * 1.6) % 1;
    const far = radius - 30 + 70 * run;
    wayOut.position.x = boss.markX + Math.cos(gap) * far;
    wayOut.position.y = boss.markY + Math.sin(gap) * far;
    wayOut.rotation.z = gap;
    const seconds = boss.state === "eyeing" ? boss.stateTicks * TICK_SECONDS : 1;
    wayOut.material.opacity =
      Math.sin(Math.PI * run) * Math.min(seconds / 0.2, 1) * (1 - closed / 0.8);
  };

  /** The bulges over the parts of its body that are under the leaves, and its holes. */
  const showUnder = (now: Parts, boss: Centipede | undefined, time: number) => {
    const started = boss !== undefined && boss.state !== "entering" && boss.state !== "noticing";
    now.bulges.forEach((mesh, index) => {
      const at = started ? placeOn(boss.track, boss.crawled - index * BULGE_GAP) : null;
      const under = at === null ? 0 : Math.min(Math.max((0.75 - at.up) / 0.6, 0), 1);
      // Its front makes the highest bulge. Behind its tail, there is none.
      const tail = boss === undefined ? 0 : bodyLength(boss.segments) - index * BULGE_GAP;
      const clear = under * Math.min(Math.max(tail / BULGE_GAP, 0), 1) * (index === 0 ? 1 : 0.85);
      mesh.visible = at !== null && clear > 0.01;
      if (at === null || !mesh.visible) return;
      const quick = time * 38 + index * 1.7;
      mesh.position.x = at.x + Math.sin(quick) * 2.2;
      mesh.position.y = at.y + Math.cos(quick * 1.3) * 2.2;
      // Each bulge has another turn: the same picture does not show.
      mesh.rotation.z = index * 2.4 + 0.09 * Math.sin(quick * 0.6);
      mesh.scale.setScalar(
        BULGE_WIDTH * (index === 0 ? 1.18 : 1 - index * 0.03) * (0.8 + 0.2 * under) +
          4 * Math.sin(quick * 0.8),
      );
      mesh.material.opacity = clear;
    });
    now.holeCards.forEach((mesh, index) => {
      const hole = holes[index];
      mesh.visible = hole !== undefined;
      if (hole === undefined) return;
      mesh.position.x = hole.x;
      mesh.position.y = hole.y;
      mesh.rotation.z = hole.x * 0.7;
      mesh.material.opacity = holeOpacity(hole.ticks);
      mesh.scale.setScalar(HOLE_WIDTH * (0.75 + 0.25 * Math.min(hole.ticks / 12, 1)));
    });
  };

  const showBurst = ({ burst }: Parts, boss: Centipede | undefined, time: number) => {
    const mark = boss === undefined ? null : burstMark(boss);
    burst.visible = mark !== null;
    if (mark === null) return;
    const { part } = mark;
    burst.position.x = mark.x + Math.sin(time * 71) * (1 + 3 * part);
    burst.position.y = mark.y + Math.cos(time * 63) * (1 + 3 * part);
    const grown = 1 - (1 - Math.min(part * 3, 1)) ** 3;
    const pulse = 0.5 + 0.5 * Math.sin(time * (12 + 16 * part));
    burst.scale.setScalar(2 * CENTIPEDE.dive.reach * (0.55 + 0.45 * grown) * (1 + 0.03 * pulse));
    burst.material.opacity = Math.min(part * 8, 1);
    burst.material.color.setScalar(0.9 + (0.25 + 0.5 * part) * pulse);
  };

  /** The holes of the centipede. After its death, the last ones get old here. */
  const ageHoles = (boss: Centipede | undefined, ticks: number) => {
    if (boss !== undefined) {
      holes = boss.holes.slice(-MOST_HOLES).map((hole) => ({ ...hole }));
      return;
    }
    for (const hole of holes) hole.ticks += ticks;
    holes = holes.filter((hole) => holeOpacity(hole.ticks) > 0);
  };

  const reset = () => {
    strength = 0;
    ringStrength = 0;
    lastTick = 0;
    laid = "";
    holes = [];
  };

  return {
    object,
    update(state, arrival) {
      const boss = state.enemies.find((enemy): enemy is Centipede => enemy.kind === "centipede");
      object.visible = state.wave.centipede !== undefined && boss?.state !== "waiting";
      if (!object.visible) return;
      parts ??= create();
      const time = state.tick * TICK_SECONDS;
      const ticks = Math.max(state.tick - lastTick, 0);
      lastTick = state.tick;
      // The marks come and go softly.
      const step = (ticks * TICK_SECONDS) / 0.16;
      const toward = (now: number, wanted: number) =>
        now + Math.min(Math.max(wanted - now, -step), step);
      strength = toward(strength, boss === undefined ? 0 : wayStrength(boss));
      ringStrength = toward(ringStrength, boss?.state === "eyeing" ? 1 : 0);
      ageHoles(boss, ticks);
      showHeap(parts, boss, arrival, time);
      showWay(parts, boss, time);
      showRing(parts, boss, time);
      showUnder(parts, boss, time);
      showBurst(parts, boss, time);
    },
    reset,
    dispose() {
      if (parts === null) return;
      parts.plane.dispose();
      for (const texture of parts.textures) texture.dispose();
      for (const material of parts.materials) material.dispose();
      for (const { mesh } of [parts.way, parts.ring]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
