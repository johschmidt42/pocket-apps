import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Mesh,
  ShaderMaterial,
  type Object3D,
} from "three";
import { GREAT_WEAVER as BOSS } from "../content/greatweaver.ts";
import { clamp, smooth } from "../sim/curves.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { weaverRise, weaverSunk } from "../sim/greatweaver-body.ts";
import { meetsIn, strikesIn, waveOf } from "../sim/greatweaver-strings.ts";
import { greatWeaverOf, reachOf, spokeAngle, spokeOf, webPlace } from "../sim/greatweaver-web.ts";
import type { GameState, GreatWeaver } from "../sim/state.ts";
import { LAYER } from "./stage.ts";

/**
 * The web of the Great Weaver (`sim/greatweaver.ts`): the arena of her fight. It is alive: each step of hers, each hit and each
 * landing sends a ripple through it, it bows under her weight, a wave runs along a thread that she plucked, and a panel that
 * the player cut hangs in rags. After her death it tears spoke by spoke.
 *
 * The whole web is one mesh and one draw call: a ribbon for each piece of a thread. The view moves its corners in each frame
 * (about 4000 of them), and the shader draws the thread, its drops of dew and its pink light.
 */
export type GreatWeaverWebView = {
  object: Object3D;
  update: (state: GameState, events: SimEvent[], seconds: number) => void;
  /** Takes the web away: a new game. */
  reset: () => void;
  dispose: () => void;
};

const { web: WEB, panels: PANELS } = BOSS;

/** The places of the nodes along a spoke, as parts of the way to the edge: the hub, the rings, and the anchor. */
const STEPS = [0.035, 0.085, 0.13, ...WEB.rings, 1.12, 1.4] as const;
/** The first ring of the sticky threads in `STEPS`, and the last one. */
const FIRST_RING = 3;
const LAST_RING = FIRST_RING + WEB.rings.length - 1;
/** A thread between two spokes has this many pieces. */
const PIECES = 3;
/** The half width of a ribbon: it has room for the light. */
const HALF = 9;

/** The number of ribbons: the pieces of the spokes, and the pieces of the rings. */
const SPOKE_RIBBONS = WEB.spokes * (STEPS.length - 1);
const RING_RIBBONS = WEB.spokes * (LAST_RING + 1) * PIECES;
const RIBBONS = SPOKE_RIBBONS + RING_RIBBONS;

/** The number of a node. */
const nodeOf = (spoke: number, step: number) => spokeOf(spoke) * STEPS.length + step;

const VERTEX = /* glsl */ `
  attribute vec4 thread;
  attribute vec3 look;
  varying vec4 vThread;
  varying vec3 vLook;
  void main() {
    vThread = thread;
    vLook = look;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * `vThread`: across the ribbon (-1 to 1), along the thread in field units, half the width of the thread, and its drops of dew.
 * `vLook`: how clear it is, its pink light, and its glint.
 */
const FRAGMENT = /* glsl */ `
  varying vec4 vThread;
  varying vec3 vLook;
  const vec3 PINK = vec3(1.0, 0.07, 0.33);
  const vec3 SILK = vec3(0.33, 0.39, 0.36);
  const vec3 DEW = vec3(0.60, 0.68, 0.63);
  void main() {
    float far = abs(vThread.x) * ${HALF.toFixed(1)};
    float pink = clamp(vLook.y, 0.0, 1.0);
    float wide = vThread.z * (1.0 + 1.1 * pink);
    float line = 1.0 - smoothstep(wide - 0.7, wide + 0.7, far);
    // Drops of dew: they sit on the thread, each one a little different.
    float place = vThread.y / 17.0;
    float drop = (fract(place) - 0.5) * 17.0;
    float size = vThread.w * (0.65 + 0.6 * fract(sin(floor(place) * 12.99) * 43758.5));
    float bead = size > 0.0 ? 1.0 - smoothstep(size - 0.7, size + 0.7, length(vec2(drop, far))) : 0.0;
    // Its shade on the depth: thus the gray thread shows on each floor.
    float shade = (1.0 - smoothstep(wide, wide + 3.4, far)) * 0.42;
    float halo = pow(max(1.0 - far / ${HALF.toFixed(1)}, 0.0), 2.0) * pink;
    vec3 silk = mix(SILK, DEW, clamp(vLook.z + bead * 0.75, 0.0, 1.0));
    float solid = max(line, bead);
    vec3 color = mix(vec3(0.006, 0.01, 0.01), mix(silk, PINK, pink), max(solid, halo));
    color = mix(color, vec3(1.0, 0.7, 0.82), line * smoothstep(0.75, 1.0, pink) * 0.65);
    float alpha = max(max(solid * (0.8 + 0.2 * pink), shade), halo * 0.75);
    gl_FragColor = vec4(color, alpha * vLook.x);
    #include <colorspace_fragment>
  }
`;

/** A ripple that runs through the web from a place. */
type Ripple = { x: number; y: number; age: number; strong: number };
const RIPPLE = { speed: 900, seconds: 1.3, long: 150, most: 14 } as const;

/** How strong the ripples of her events are, in field units. */
const RIPPLES: ReadonlyMap<SimEvent["type"], number> = new Map([
  ["greatweaver-land", 26],
  ["greatweaver-break", 20],
  ["greatweaver-tear", 15],
  ["greatweaver-star", 10],
  ["greatweaver-climb", 10],
  ["greatweaver-knot", 6],
  ["greatweaver-net", 6],
  ["greatweaver-rush", 6],
]);

/** Her death: the spokes tear one after the other, from `from` on. The last piece is gone after `all` seconds. */
const TEARING = { from: 0.12, each: 0.085, seconds: 0.55, all: 2.4 } as const;

/** What the view keeps of the web of a dead boss. */
type Dying = { boss: GreatWeaver; age: number };

/** A number of its own for each piece of the web, from 0 to 1. */
const own = (number: number) => {
  const value = Math.sin(number * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

type Parts = {
  mesh: Mesh<BufferGeometry, ShaderMaterial>;
  position: Float32Array;
  look: Float32Array;
};

function createParts(): Parts {
  const position = new Float32Array(RIBBONS * 4 * 3);
  const thread = new Float32Array(RIBBONS * 4 * 4);
  const look = new Float32Array(RIBBONS * 4 * 3);
  const index = new Uint16Array(RIBBONS * 6);
  for (let ribbon = 0; ribbon < RIBBONS; ribbon++) {
    const corner = ribbon * 4;
    index.set([corner, corner + 2, corner + 1, corner + 1, corner + 2, corner + 3], ribbon * 6);
    const isSpoke = ribbon < SPOKE_RIBBONS;
    const spoke = Math.floor(ribbon / (STEPS.length - 1));
    const strong = isSpoke && spoke % 2 === 0;
    const wide = isSpoke ? (strong ? 1.9 : 1.05) : 0.75 + 0.35 * own(ribbon);
    const dew = isSpoke ? 0 : own(ribbon * 3.3) < 0.62 ? 2.3 : 0;
    // The thread goes on over its pieces: the drops do not jump.
    const long = isSpoke ? 60 : 55;
    for (let end = 0; end < 2; end++)
      for (let side = 0; side < 2; side++)
        thread.set(
          [side === 0 ? -1 : 1, (ribbon + end) * long, wide, dew],
          (corner + end * 2 + side) * 4,
        );
  }
  const geometry = new BufferGeometry();
  const attribute = (array: Float32Array, size: number) => {
    const made = new BufferAttribute(array, size);
    made.setUsage(DynamicDrawUsage);
    return made;
  };
  geometry.setAttribute("position", attribute(position, 3));
  geometry.setAttribute("thread", new BufferAttribute(thread, 4));
  geometry.setAttribute("look", attribute(look, 3));
  geometry.setIndex(new BufferAttribute(index, 1));
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.name = "greatweaver-web";
  mesh.frustumCulled = false;
  mesh.position.z = LAYER.mark - 20;
  return { mesh, position, look };
}

/** What the threads need to know in one frame. */
type Frame = {
  boss: GreatWeaver;
  time: number;
  trembles: number;
  ripples: readonly Ripple[];
  /** For each panel: how far it is torn, from 0 (whole) to 1. */
  torn: readonly number[];
  /** For each spoke: how far it is loose, from 0 to 1. Only after her death. */
  loose: readonly number[];
};

/** The nodes of the web in this frame: their places, how clear they are, and their pink light. */
const nodeX = new Float32Array(WEB.spokes * STEPS.length);
const nodeY = new Float32Array(WEB.spokes * STEPS.length);
const nodePink = new Float32Array(WEB.spokes * STEPS.length);

/** The pink light and the swing of a plucked spoke at a part of its way. */
function playOf(frame: Frame, spoke: number, part: number): { pink: number; swing: number } {
  const { boss, time } = frame;
  let pink = 0;
  let swing = 0;
  for (const string of boss.strings) {
    if (string.spoke !== spoke || part > reachOf(boss, spoke) + 0.05) continue;
    const left = strikesIn(string);
    if (left > 0) {
      const wave = waveOf(string) * 1.12;
      const off = part - wave;
      const crest = Math.exp(-((off / 0.075) ** 2));
      // Behind the wave, the thread is hot. Shortly before the strike it is hot everywhere.
      const behind = off < 0 ? 0.42 + 0.3 * waveOf(string) : 0;
      pink = Math.max(pink, crest, behind);
      swing +=
        13 * crest * Math.sin(off * 60) + (off < 0 ? 2.5 * Math.sin(time * 90 + part * 30) : 0);
    } else {
      pink = 1;
      const fade = 1 + left / BOSS.harp.strikeSeconds;
      swing += 17 * fade * Math.sin(time * 130) * Math.sin(Math.PI * clamp(part, 0, 1));
    }
  }
  return { pink, swing };
}

/** Puts all nodes at their places. */
function placeNodes(frame: Frame): void {
  const { boss, time, trembles, ripples, loose } = frame;
  const { hub } = boss;
  const rises = boss.state === "waiting" || boss.state === "entering";
  // Under her weight the web goes down: the threads near her come nearer to her.
  const weight = rises ? 0 : (1 - boss.air) * (15 + 26 * weaverSunk(boss));
  for (let spoke = 0; spoke < WEB.spokes; spoke++) {
    const angle = spokeAngle(spoke);
    const slack = loose[spoke] ?? 0;
    for (let step = 0; step < STEPS.length; step++) {
      const node = nodeOf(spoke, step);
      const rest = STEPS[step] ?? 0;
      const uneven = step >= FIRST_RING && step <= LAST_RING ? 0.013 * (own(node) - 0.5) : 0;
      // A loose spoke snaps back to its anchor.
      const part = rest + uneven + (1.25 - rest) * slack * 0.8;
      const at = webPlace(hub, angle, part);
      let { x, y } = at;
      const { pink, swing } = playOf(frame, spoke, rest);
      x -= Math.sin(angle) * swing;
      y += Math.cos(angle) * swing;
      if (trembles > 0) {
        const shake = 7 * trembles * trembles * (1.2 - 0.6 * rest);
        x += shake * Math.sin(time * 71 + node * 1.7);
        y += shake * Math.sin(time * 83 + node * 2.3);
      }
      // It never hangs quite still: a draft comes up from the shaft.
      x += 1.6 * Math.sin(time * 0.9 + spoke * 1.3 + rest * 5);
      y += 1.6 * Math.sin(time * 0.7 + spoke * 2.1 + rest * 4);
      for (const ripple of ripples) {
        const dx = at.x - ripple.x;
        const dy = at.y - ripple.y;
        const far = Math.hypot(dx, dy) + 1;
        const off = far - ripple.age * RIPPLE.speed;
        if (Math.abs(off) > RIPPLE.long * 1.6) continue;
        const push =
          (ripple.strong *
            Math.sin((off / RIPPLE.long) * Math.PI * 1.6) *
            Math.exp(-((off / RIPPLE.long) ** 2)) *
            (1 - ripple.age / RIPPLE.seconds)) /
          far;
        x += dx * push;
        y += dy * push;
      }
      if (weight > 0) {
        const dx = boss.x - at.x;
        const dy = boss.y - at.y;
        const near = Math.exp(-(dx * dx + dy * dy) / 52000);
        const far = Math.hypot(dx, dy) + 30;
        x += (dx / far) * weight * near;
        y += (dy / far) * weight * near;
      }
      nodeX[node] = x;
      nodeY[node] = y;
      nodePink[node] = pink;
    }
  }
}

/** The number of the panel between two spokes, at a step: the ring `step` lies in its band. */
function panelOfStep(spoke: number, step: number): number {
  const band = (STEPS[step] ?? 0) < PANELS.middle ? 0 : PANELS.sectors;
  return Math.floor(spokeOf(spoke) / 2) + band;
}

/** Writes one ribbon from one place to another. */
function writeRibbon(
  { position, look }: Parts,
  ribbon: number,
  from: { x: number; y: number },
  to: { x: number; y: number },
  values: { clear: number; pinkFrom: number; pinkTo: number; glint: number },
): void {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const far = Math.hypot(dx, dy) || 1;
  const sideX = (-dy / far) * HALF;
  const sideY = (dx / far) * HALF;
  const { clear, pinkFrom, pinkTo, glint } = values;
  const corner = ribbon * 4;
  position.set(
    [
      ...[from.x - sideX, from.y - sideY, 0, from.x + sideX, from.y + sideY, 0],
      ...[to.x - sideX, to.y - sideY, 0, to.x + sideX, to.y + sideY, 0],
    ],
    corner * 3,
  );
  look.set(
    [
      ...[clear, pinkFrom, glint, clear, pinkFrom, glint],
      ...[clear, pinkTo, glint, clear, pinkTo, glint],
    ],
    corner * 3,
  );
}

/** The spokes: the strong ones are thick. A torn panel takes the thin spoke in its middle. */
function writeSpokes(parts: Parts, frame: Frame): void {
  for (let spoke = 0; spoke < WEB.spokes; spoke++) {
    const slack = frame.loose[spoke] ?? 0;
    for (let step = 0; step < STEPS.length - 1; step++) {
      const from = nodeOf(spoke, step);
      const to = nodeOf(spoke, step + 1);
      const inWeb = step >= FIRST_RING - 1 && step < LAST_RING;
      const torn = spoke % 2 === 1 && inWeb ? (frame.torn[panelOfStep(spoke, step + 1)] ?? 0) : 0;
      // The loose end of a cut spoke pulls together, to the part that still holds.
      const short = 1 - torn;
      const start = { x: nodeX[from] ?? 0, y: nodeY[from] ?? 0 };
      const end = { x: nodeX[to] ?? 0, y: nodeY[to] ?? 0 };
      writeRibbon(
        parts,
        spoke * (STEPS.length - 1) + step,
        start,
        {
          x: start.x + (end.x - start.x) * short,
          y: start.y + (end.y - start.y) * short,
        },
        {
          clear: (spoke % 2 === 0 ? 1 : 0.8) * (1 - slack ** 2) * (torn > 0.98 ? 0 : 1),
          pinkFrom: nodePink[from] ?? 0,
          pinkTo: nodePink[to] ?? 0,
          glint: spoke % 2 === 0 ? 0.42 : 0.2,
        },
      );
    }
  }
}

/** The pink light of a ring at an angle: the two pulses, and the hot thread behind them. */
function ringLight(boss: GreatWeaver, step: number, angle: number): number {
  let light = 0;
  for (const ring of boss.rings) {
    if (Math.abs(ring.part - (STEPS[step] ?? 0)) > 0.004) continue;
    const left = clamp(meetsIn(ring) / BOSS.ring.seconds, 0, 1) * Math.PI;
    const turn = angle - ring.angle;
    const off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) - left;
    light = Math.max(light, Math.exp(-((off / 0.16) ** 2)), off > 0 ? 0.34 : 0.1);
  }
  return light;
}

/** The rings: each thread hangs a little to the hub. In a torn panel, only rags are left at the strong spokes. */
function writeRings(parts: Parts, frame: Frame): void {
  const { boss, time } = frame;
  for (let step = 0; step <= LAST_RING; step++)
    for (let spoke = 0; spoke < WEB.spokes; spoke++) {
      const number = step * WEB.spokes + spoke;
      const from = nodeOf(spoke, step);
      const to = nodeOf(spoke + 1, step);
      const torn = step >= FIRST_RING ? (frame.torn[panelOfStep(spoke, step)] ?? 0) : 0;
      const slack = Math.max(frame.loose[spoke] ?? 0, frame.loose[spokeOf(spoke + 1)] ?? 0);
      const rag = 0.14 + 0.34 * own(number * 1.7);
      // From the strong spoke to the thin one, as far as the thread still goes.
      const reach = 1 - (1 - rag) * torn;
      const strongFirst = spoke % 2 === 0;
      const fromX = nodeX[strongFirst ? from : to] ?? 0;
      const fromY = nodeY[strongFirst ? from : to] ?? 0;
      const toX = nodeX[strongFirst ? to : from] ?? 0;
      const toY = nodeY[strongFirst ? to : from] ?? 0;
      const hubX = -(fromX + toX) / 2;
      const hubY = boss.hub - (fromY + toY) / 2;
      const hubFar = Math.hypot(hubX, hubY) || 1;
      const sag = 0.075 * Math.hypot(toX - fromX, toY - fromY) + 40 * slack;
      // A rag curls and swings in the draft.
      const curl = torn * (12 + 16 * own(number)) * Math.sin(time * 1.3 + number);
      const place = (part: number) => {
        const way = part * reach;
        const bow = 4 * way * (1 - way) * sag + curl * part * part;
        return {
          x: fromX + (toX - fromX) * way + (hubX / hubFar) * bow,
          y: fromY + (toY - fromY) * way + (hubY / hubFar) * bow,
        };
      };
      const angleAt = (part: number) => {
        const way = strongFirst ? part : 1 - part;
        return spokeAngle(spoke) + way * ((2 * Math.PI) / WEB.spokes);
      };
      const lit = boss.rings.length > 0;
      for (let piece = 0; piece < PIECES; piece++)
        writeRibbon(
          parts,
          SPOKE_RIBBONS + number * PIECES + piece,
          place(piece / PIECES),
          place((piece + 1) / PIECES),
          {
            clear: (step < FIRST_RING ? 0.85 : 0.56 + 0.26 * own(number * 2.9)) * (1 - slack),
            pinkFrom: lit ? ringLight(boss, step, angleAt(piece / PIECES)) : 0,
            pinkTo: lit ? ringLight(boss, step, angleAt((piece + 1) / PIECES)) : 0,
            glint: 0.3 * own(number * 5.1),
          },
        );
    }
}

/** The order in which the spokes tear after her death: across, and then the ones between. */
const TEAR_ORDER = [4, 11, 1, 8, 14, 6, 3, 12, 9, 0, 5, 15, 2, 10, 7, 13];

export function createGreatWeaverWebView(): GreatWeaverWebView {
  const parts = createParts();
  const { mesh } = parts;
  mesh.visible = false;
  let time = 0;
  let ripples: Ripple[] = [];
  let torn: number[] = [];
  let lifts: number[] = [];
  let last: GreatWeaver | null = null;
  let dying: Dying | null = null;

  const addRipple = (x: number, y: number, strong: number) => {
    if (ripples.length >= RIPPLE.most) ripples.shift();
    ripples.push({ x, y, age: 0, strong });
  };

  /** Each foot that comes down sends a small ripple. */
  const watchFeet = (boss: GreatWeaver) => {
    boss.feet.forEach((foot, number) => {
      if (foot.lift === 0 && (lifts[number] ?? 0) > 0.05 && boss.up >= 1)
        addRipple(foot.x, foot.y, 5);
    });
    lifts = boss.feet.map(({ lift }) => lift);
  };

  const clear = () => {
    ripples = [];
    torn = [];
    lifts = [];
    last = null;
    dying = null;
    mesh.visible = false;
  };

  return {
    object: mesh,
    update(state, events, seconds) {
      const found = greatWeaverOf(state);
      // Behind the menus the fight waits: her web comes with its first tick.
      const alive = found?.state === "waiting" ? undefined : found;
      if (alive !== undefined) {
        dying = null;
        last = alive;
      } else if (last !== null && dying === null)
        // Her weight is off the threads, and her harp is silent.
        dying = { boss: { ...last, air: 1, strings: [], rings: [] }, age: 0 };
      if (dying !== null) {
        dying.age += seconds;
        if (dying.age > TEARING.all) clear();
      }
      const boss = alive ?? dying?.boss;
      mesh.visible = boss !== undefined;
      if (boss === undefined) return;
      time += seconds;
      for (const event of events) {
        const strong = RIPPLES.get(event.type) ?? 0;
        if (strong > 0 && "x" in event) addRipple(event.x, event.y, strong);
      }
      for (const ripple of ripples) ripple.age += seconds;
      ripples = ripples.filter(({ age }) => age < RIPPLE.seconds);
      if (alive !== undefined) watchFeet(alive);
      torn = boss.panels.map((panel, number) => {
        const goal = panel.state === "whole" ? 0 : 1;
        const before = torn[number] ?? goal;
        // A panel tears fast, and she mends it slowly.
        const most = seconds / (goal === 1 ? 0.22 : 0.7);
        return before + clamp(goal - before, -most, most);
      });
      const age = dying?.age ?? -1;
      const loose = Array.from({ length: WEB.spokes }, (_, spoke) =>
        dying === null
          ? 0
          : smooth(
              (age - TEARING.from - TEAR_ORDER.indexOf(spoke) * TEARING.each) / TEARING.seconds,
            ),
      );
      const shaken = boss.panels.some(({ shakeTicks }) => shakeTicks > 0) ? 0.12 : 0;
      const trembles = Math.max(
        weaverRise(state, boss).trembles * (1 - 0.55 * weaverRise(state, boss).risen),
        boss.state === "roaring" || boss.state === "raging" ? 0.5 : 0,
        boss.state === "bracing" ? 0.3 * smooth((boss.stateTicks * TICK_SECONDS) / 0.4) : 0,
        dying === null ? 0 : 0.8,
        shaken,
      );
      const frame: Frame = { boss, time, trembles, ripples, torn, loose };
      placeNodes(frame);
      writeSpokes(parts, frame);
      writeRings(parts, frame);
      for (const name of ["position", "look"]) mesh.geometry.getAttribute(name).needsUpdate = true;
    },
    reset: clear,
    dispose() {
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
