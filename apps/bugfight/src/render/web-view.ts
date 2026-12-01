import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import type { MeshToonMaterial } from "three";
import { SEED_SHOOTER } from "../content/weapons.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Enemy, GameState, Web, WebCell } from "../sim/state.ts";
import { isWebSpider, webOf } from "../sim/weavers.ts";
import {
  ANCHOR_TOP,
  cellAt,
  RADIALS,
  radialAngle,
  radialTimes,
  rimOf,
  SPIN,
  spiralPoints,
  webPoint,
  webSpanAt,
} from "../sim/webs.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { lookOf } from "./enemy-looks.ts";
import { GLOW, LAYER } from "./stage.ts";
import { toonMaterial } from "./toon.ts";
import { between } from "./between.ts";

/**
 * The picture of the webs of the orb weavers: all threads of all webs as one mesh of thin strips, the thread on which a
 * weaver hangs, and the stones that stick in a web. A thread appears when the weaver passed it. A hit makes the web
 * shake. A torn cell loses its threads, and a mended cell gets them back. When a weaver dies, its web falls.
 */
export type WebView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number, events: SimEvent[]) => void;
  /** Removes all webs. For a new game. */
  reset: () => void;
  dispose: () => void;
};

/** One short piece of a thread. A long thread has many pieces: each piece belongs to one cell of the web. */
type Piece = {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  /** The part of the spinning at which the piece appears. */
  order: number;
  /** The cell of the web, or -1 for an anchor thread out of the web. */
  cell: number;
  /** A number from 0 to 1: a torn cell keeps the pieces with a low number. */
  chance: number;
  width: number;
};

/** The picture shows at most this many pieces of thread. */
const MOST = 3200;
/** A thread is cut into pieces of at most this length. */
const PIECE = 16;
/** The widths of the threads, in field units. */
const WIDTH = {
  bridge: 1.9,
  radial: 1.5,
  frame: 1.7,
  spiral: 1.1,
  anchor: 1.3,
  drag: 1.3,
  band: 3.4,
};
/** The silk is partly transparent: the garden shows through it. */
const OPACITY = 0.62;
/** A new piece glows for this part of the spinning: the fresh silk behind the weaver. */
const FRESH = 0.05;
/** A shake of a web after a hit lasts this long (seconds). */
const SHAKE_SECONDS = 0.7;
/** A web falls this long after its weaver died (seconds). */
const FALL_SECONDS = 0.9;
/** The zigzag of the band of a wasp spider: one step up is this long, and it goes this far to each side. */
const BAND_STEP = 9;
const BAND_ZIG = 14;
/** The band appears in this part of the spinning. */
const BAND_ORDER: [number, number] = [0.85, 0.9];
/** A web keeps at most this many stones. A new stone pushes out the oldest one. */
const MOST_STONES = 40;

/** Cuts a thread into short pieces. The order goes from `fromOrder` at its start to `toOrder` at its end. */
function cut(
  pieces: Piece[],
  web: Web,
  from: Point,
  to: Point,
  orders: [number, number],
  width: number,
  random: () => number,
  inWeb = true,
): void {
  const count = Math.max(Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / PIECE), 1);
  for (let index = 0; index < count; index++) {
    const start = index / count;
    const end = (index + 1) / count;
    const ax = from.x + (to.x - from.x) * start;
    const ay = from.y + (to.y - from.y) * start;
    const bx = from.x + (to.x - from.x) * end;
    const by = from.y + (to.y - from.y) * end;
    pieces.push({
      ax,
      ay,
      bx,
      by,
      // A piece is there when the weaver reached its far end.
      order: orders[0] + (orders[1] - orders[0]) * Math.max(start, end),
      cell: inWeb ? cellAt(web, (ax + bx) / 2) : -1,
      chance: random(),
      width,
    });
  }
}

/**
 * All pieces of a web: the anchor threads up to over the top edge, the bridge, the radial threads, the frame at the
 * edge, the spiral and the small hub. The orders follow the way of the weaver in `spinPlaceOf()`.
 */
export function webPieces(web: Web): Piece[] {
  const random = cosmeticRandom(Math.round(Math.abs(web.x) * 13 + web.id * 101));
  const pieces: Piece[] = [];
  const hub = { x: web.x, y: web.y };
  const rim = (radial: number) => webPoint(web, radialAngle(radial), rimOf(radial));
  const times = Array.from({ length: RADIALS }, (_, radial) => radialTimes(web, radial));
  // The anchor threads go up from the two ends of the long side, a little out, to a twig over the field.
  for (const end of [0, RADIALS / 2]) {
    const point = rim(end);
    const out = point.x < web.x ? -1 : 1;
    const top = { x: point.x + out * 60, y: ANCHOR_TOP };
    cut(pieces, web, point, top, [times[end]?.rim ?? 0, 0], WIDTH.anchor, random, false);
  }
  for (let radial = 0; radial < RADIALS; radial++) {
    const time = times[radial] ?? { hub: 0, rim: 0 };
    const bridge = radial % (RADIALS / 2) === 0;
    cut(
      pieces,
      web,
      hub,
      rim(radial),
      [time.hub, time.rim],
      bridge ? WIDTH.bridge : WIDTH.radial,
      random,
    );
    // The frame: from this radial thread to the next one, when both are there.
    const next = (radial + 1) % RADIALS;
    const frame = Math.max(time.rim, times[next]?.rim ?? 0);
    cut(pieces, web, rim(radial), rim(next), [frame, frame], WIDTH.frame, random);
  }
  const spiral = spiralPoints(web);
  const steps = spiral.length - 1;
  for (let index = 0; index < steps; index++) {
    const from = spiral[index];
    const to = spiral[index + 1];
    if (from === undefined || to === undefined) continue;
    const span = SPIN.spiral - SPIN.toSpiral;
    const orders: [number, number] = [
      SPIN.toSpiral + (span * index) / steps,
      SPIN.toSpiral + (span * (index + 1)) / steps,
    ];
    cut(pieces, web, from, to, orders, WIDTH.spiral, random);
  }
  // The band of a wasp spider: a thick white zigzag from the top to the bottom of the web, through the hub. It comes
  // with the inner part of the spiral, not at the end: else it would shine as fresh silk for good.
  const span = web.cells.some((cell) => cell.band) ? webSpanAt(web, web.x) : null;
  if (span !== null) {
    const steps = Math.round((span.top - span.bottom) / BAND_STEP);
    for (let step = 0; step < steps; step++) {
      const zig = (step % 2 === 0 ? -1 : 1) * BAND_ZIG;
      const from = { x: web.x + zig, y: span.bottom + step * BAND_STEP };
      const to = { x: web.x - zig, y: span.bottom + (step + 1) * BAND_STEP };
      cut(pieces, web, from, to, BAND_ORDER, WIDTH.band, random);
    }
  }
  // The hub: a small, dense ring of silk where the weaver sits.
  for (let radial = 0; radial < RADIALS; radial++) {
    for (const part of [0.07, 0.12]) {
      cut(
        pieces,
        web,
        webPoint(web, radialAngle(radial), part),
        webPoint(web, radialAngle(radial + 1), part),
        [SPIN.spiral, 1],
        WIDTH.spiral,
        random,
      );
    }
  }
  return pieces;
}

/** True if a piece of a cell shows: a torn cell keeps fewer threads, and a cell that the weaver mends gets them back. */
function shows(piece: Piece, cells: WebCell[]): boolean {
  const cell = cells[piece.cell];
  if (cell === undefined) return true;
  if (cell.open) return piece.chance < cell.strength * 0.9;
  return piece.chance <= cell.strength * 1.15 - 0.05;
}

const VERTEX = `
  attribute vec4 silk;
  varying vec4 vSilk;
  void main() {
    vSilk = silk;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// The silk is a pale silver. Glints of sun run over the web. New silk shines, and a burning thread glows orange.
const FRAGMENT = `
  uniform float time;
  uniform vec3 base;
  uniform vec3 shine;
  uniform vec3 hot;
  varying vec4 vSilk;
  void main() {
    float glint = pow(max(sin(vSilk.w * 0.03 - time * 1.4), 0.0), 28.0);
    vec3 color = base * (1.0 + 0.5 * glint) + shine * (vSilk.y + 0.25 * glint);
    color = mix(color, hot, vSilk.z);
    gl_FragColor = vec4(color, vSilk.x * (0.8 + 0.2 * glint));
    #include <colorspace_fragment>
  }
`;

type Shake = { x: number; y: number; age: number };
type Stone = { x: number; y: number; turn: number };
type Falling = { x: number; y: number; speedX: number; speedY: number; turn: number; age: number };
type Shown = { pieces: Piece[]; built: number; cells: WebCell[]; shakes: Shake[]; stones: Stone[] };
type Fallen = { pieces: Piece[]; drift: number[]; age: number };

export function createWebView(): WebView {
  const object = new Group();
  object.name = "webs";
  object.position.z = LAYER.gas + 70;

  const positions = new Float32Array(MOST * 4 * 3);
  const silk = new Float32Array(MOST * 4 * 4);
  const index = new Uint16Array(MOST * 6);
  for (let piece = 0; piece < MOST; piece++) {
    index.set(
      [0, 1, 2, 2, 1, 3].map((corner) => piece * 4 + corner),
      piece * 6,
    );
  }
  const geometry = new BufferGeometry();
  const positionAttribute = new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage);
  const silkAttribute = new BufferAttribute(silk, 4).setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", positionAttribute);
  geometry.setAttribute("silk", silkAttribute);
  geometry.setIndex(new BufferAttribute(index, 1));
  const uniforms = { time: { value: 0 } };
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...uniforms,
      base: { value: new Color("#c9d3da") },
      shine: { value: new Color("#f4f8ff").multiplyScalar(GLOW * 0.6) },
      hot: { value: new Color("#ff9a3a").multiplyScalar(GLOW) },
    },
  });
  const threads = new Mesh(geometry, material);
  threads.name = "threads";
  threads.frustumCulled = false;
  object.add(threads);

  // The cherry stones that stick in the webs, and the stones that fall out of a torn cell.
  const ball = new SphereGeometry(1, 10, 8);
  const stoneMaterial: MeshToonMaterial = toonMaterial("#e7c48a");
  const stones = new InstancedMesh(ball, stoneMaterial, MOST_STONES * 4);
  stones.name = "stuck-stones";
  stones.instanceMatrix.setUsage(DynamicDrawUsage);
  stones.frustumCulled = false;
  stones.position.z = 4;
  stones.count = 0;
  object.add(stones);

  const shown = new Map<number, Shown>();
  let fallen: Fallen[] = [];
  let falling: Falling[] = [];
  const random = cosmeticRandom(23);
  let time = 0;

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const zAxis = new Vector3(0, 0, 1);
  const place = new Vector3();
  const size = new Vector3();

  /** Lets the stones of a cell fall out of the web. A cell of -1 lets all stones fall. */
  const dropStones = (entry: Shown, web: Web | null, cell: number) => {
    entry.stones = entry.stones.filter((stone) => {
      if (web !== null && cellAt(web, stone.x) !== cell) return true;
      falling.push({
        ...stone,
        speedX: (random() - 0.5) * 80,
        speedY: 40 + random() * 60,
        age: 0,
      });
      return false;
    });
  };

  return {
    object,
    update(state, alpha, seconds, events) {
      time += seconds;
      uniforms.time.value = time;
      for (const event of events) {
        if (event.type !== "web-hit" && event.type !== "web-torn") continue;
        const entry = shown.get(event.id);
        if (entry === undefined) continue;
        if (event.type === "web-hit") {
          entry.shakes.push({ x: event.x, y: event.y, age: 0 });
          entry.stones.push({ x: event.x, y: event.y, turn: (random() - 0.5) * 1.2 });
          if (entry.stones.length > MOST_STONES) entry.stones.shift();
        } else {
          const web = webOf(state, event) ?? null;
          dropStones(entry, web, event.cell);
          entry.shakes.push({ x: event.x, y: event.y, age: 0 });
        }
      }

      // A web that is gone falls: its weaver died.
      for (const [id, entry] of shown) {
        if (state.webs.some((web) => web.id === id)) continue;
        const pieces = entry.pieces.filter(
          (piece) => piece.order <= entry.built && shows(piece, entry.cells),
        );
        fallen.push({ pieces, drift: pieces.map(() => (random() - 0.5) * 2), age: 0 });
        dropStones(entry, null, -1);
        shown.delete(id);
      }
      for (const web of state.webs) {
        let entry = shown.get(web.id);
        if (entry === undefined) {
          entry = { pieces: webPieces(web), built: 0, cells: [], shakes: [], stones: [] };
          shown.set(web.id, entry);
        }
        entry.built = web.built;
        entry.cells = web.cells.map((cell) => ({ ...cell }));
        for (const shake of entry.shakes) shake.age += seconds;
        entry.shakes = entry.shakes.filter((shake) => shake.age < SHAKE_SECONDS);
      }
      fallen = fallen.filter((web) => {
        web.age += seconds;
        return web.age < FALL_SECONDS;
      });

      let count = 0;
      const write = (
        ax: number,
        ay: number,
        bx: number,
        by: number,
        width: number,
        look: [number, number, number],
      ) => {
        if (count >= MOST) return;
        const dx = bx - ax;
        const dy = by - ay;
        const length = Math.hypot(dx, dy) || 1;
        const nx = (-dy / length) * (width / 2);
        const ny = (dx / length) * (width / 2);
        positions.set(
          [ax + nx, ay + ny, 0, ax - nx, ay - ny, 0, bx + nx, by + ny, 0, bx - nx, by - ny, 0],
          count * 12,
        );
        const [opacity, fresh, heat] = look;
        for (let corner = 0; corner < 4; corner++) {
          const x = corner < 2 ? ax : bx;
          const y = corner < 2 ? ay : by;
          silk.set([opacity, fresh, heat, x * 0.7 + y], (count * 4 + corner) * 4);
        }
        count += 1;
      };

      const beam = state.beam;
      for (const web of state.webs) {
        const entry = shown.get(web.id);
        if (entry === undefined) continue;
        /** The move of a point of the web: a soft breeze, and the shake of each hit. */
        const sway = (x: number, y: number): number => {
          let move = 1.1 * Math.sin(time * 1.3 + x * 0.015 + web.id);
          for (const shake of entry.shakes) {
            const distance = Math.hypot(x - shake.x, y - shake.y);
            move +=
              5 *
              Math.exp(-shake.age * 5) *
              Math.exp(-distance / 150) *
              Math.sin(shake.age * 38 - distance * 0.05);
          }
          return move;
        };
        const burning = beam?.webCell?.web === web.id ? beam : null;
        for (const piece of entry.pieces) {
          if (piece.order > web.built || !shows(piece, web.cells)) continue;
          const fresh = Math.max(1 - (web.built - piece.order) / FRESH, 0);
          // A cell that the weaver mends has new silk: it shines a little.
          const mending = web.cells[piece.cell]?.open === true ? 0.35 : 0;
          const heat =
            burning === null
              ? 0
              : Math.max(
                  1 -
                    Math.hypot(
                      (piece.ax + piece.bx) / 2 - burning.x,
                      (piece.ay + piece.by) / 2 - burning.toY,
                    ) /
                      34,
                  0,
                );
          const anchor = piece.cell < 0 ? 0.6 : 1;
          write(
            piece.ax,
            piece.ay + sway(piece.ax, piece.ay) * anchor,
            piece.bx,
            piece.by + sway(piece.bx, piece.by) * anchor,
            piece.width,
            [OPACITY, Math.max(fresh, mending), heat],
          );
        }
      }
      // The thread on which a weaver hangs: from the top edge while it lowers itself, from its hub while it bites.
      for (const enemy of state.enemies) {
        const thread = dragline(state, enemy, alpha);
        if (thread !== null) {
          write(thread.from.x, thread.from.y, thread.to.x, thread.to.y, WIDTH.drag, [0.7, 0.1, 0]);
        }
      }
      // A fallen web drops and fades. Its pieces drift apart a little.
      for (const web of fallen) {
        const part = web.age / FALL_SECONDS;
        const drop = 320 * web.age * web.age;
        web.pieces.forEach((piece, number) => {
          const drift = (web.drift[number] ?? 0) * 60 * web.age;
          write(
            piece.ax + drift,
            piece.ay - drop,
            piece.bx + drift,
            piece.by - drop - Math.abs(drift) * 0.5,
            piece.width,
            [OPACITY * (1 - part), 0, 0],
          );
        });
      }
      geometry.setDrawRange(0, count * 6);
      positionAttribute.clearUpdateRanges();
      positionAttribute.addUpdateRange(0, count * 12);
      positionAttribute.needsUpdate = true;
      silkAttribute.clearUpdateRanges();
      silkAttribute.addUpdateRange(0, count * 16);
      silkAttribute.needsUpdate = true;

      // The stones: in the webs they shake with the web, out of a torn web they fall and tumble.
      let stoneCount = 0;
      const stone = (x: number, y: number, angle: number, scale: number) => {
        if (stoneCount >= MOST_STONES * 4) return;
        const { radius } = SEED_SHOOTER;
        place.set(x, y, 0);
        turn.setFromAxisAngle(zAxis, angle);
        size.set(radius * 0.8 * scale, radius * 1.4 * scale, radius * 0.8 * scale);
        stones.setMatrixAt(stoneCount, matrix.compose(place, turn, size));
        stoneCount += 1;
      };
      for (const entry of shown.values()) {
        for (const one of entry.stones) stone(one.x, one.y, one.turn, 1);
      }
      falling = falling.filter((one) => {
        one.age += seconds;
        one.speedY -= 900 * seconds;
        one.x += one.speedX * seconds;
        one.y += one.speedY * seconds;
        one.turn += seconds * 9;
        if (one.age > 0.8) return false;
        stone(one.x, one.y, one.turn, 1 - one.age / 0.8);
        return true;
      });
      stones.count = Math.min(stoneCount, MOST_STONES * 4);
      stones.instanceMatrix.needsUpdate = true;
    },
    reset() {
      shown.clear();
      fallen = [];
      falling = [];
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      ball.dispose();
      stoneMaterial.dispose();
      stones.dispose();
    },
  };
}

/**
 * The thread on which a weaver hangs, or `null` if it hangs on none: from the top edge to the weaver while it lowers
 * itself, from its hub to the weaver while it drops, bites and climbs. A kind with a thread as its carrier hangs on
 * it all the time.
 */
function dragline(
  state: GameState,
  enemy: Enemy,
  alpha: number,
): { from: Point; to: Point } | null {
  // A kind with a thread as its carrier, for example a spider mother (`carrier` in `enemy-looks.ts`).
  const carrier = lookOf(enemy.kind).carrier?.(enemy);
  if (carrier?.kind === "thread") return { from: carrier.from, to: between(enemy, alpha) };
  if (!isWebSpider(enemy)) return null;
  const to = between(enemy, alpha);
  if (enemy.state === "lowering") return { from: { x: to.x, y: ANCHOR_TOP }, to };
  const hanging =
    enemy.state === "dropping" || enemy.state === "biting" || enemy.state === "climbing";
  const web = webOf(state, enemy);
  if (!hanging || web === undefined) return null;
  return { from: { x: web.x, y: web.y }, to };
}
