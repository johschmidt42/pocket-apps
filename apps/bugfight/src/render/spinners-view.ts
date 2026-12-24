import { Group, PlaneGeometry, type Texture } from "three";
import { SPITTER, WHIP_SPIDER } from "../content/spinners.ts";
import { smooth } from "../sim/curves.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import { domeOf, drynessOf, isAimFixed, piecesOf, ropeY } from "../sim/spitters.ts";
import type { GameState, Spitter, WhipSpider } from "../sim/state.ts";
import { arcOf, bowOf, crackPart, type WhipBow } from "../sim/whipspiders.ts";
import { between } from "./between.ts";
import { textureOf } from "./canvas-of.ts";
import { createInstances, MARK_VERTEX } from "./mark-instances.ts";
import { ringStrip } from "./ring-strip.ts";
import {
  paintSlates,
  SLATE_FRAME_COUNT,
  SLATE_FRAMES,
  SLATE_HALF,
  SLATE_KINDS,
} from "./slate-painter.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * What the two spiders of the cave have besides their figures (`content/spinners.ts`):
 * - under the enemies: the arc of the next crack on the floor, the silk of the slabs, the ropes, the painted slabs, and the
 *   long thin legs that feel;
 * - over the enemies: the whip that cracks, the line of the next ribbon, and the sticky ribbons.
 * All that hurts is pink. The silk is a dull grey-green: the stones of Seven are cream. Each group is one draw call, and a
 * group with nothing in it is not drawn.
 */
export type SpinnersView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  reset: () => void;
  dispose: () => void;
};

const MOST = { marks: 40, silk: 60, legs: 40, glue: 240 };

/** `look.x` of a mark on the floor. */
const SHADE = 0;
const ARC = 1;
const LANE = 2;
/** `look.z` of a bow. */
const SILK = 0;
const ROPE = 1;
const FEELER = 2;
const WHIP = 3;

const MARK_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  vec3 paint(vec3 color) { return pow(color, vec3(2.2)); }
  void main() {
    vec2 at = (vUv - 0.5) * 2.0;
    float strength = vLook.w;
    if (vLook.x < 0.5) {
      gl_FragColor = vec4(0.03, 0.035, 0.035, strength * smoothstep(1.0, 0.1, length(at)));
      return;
    }
    vec3 pink = vec3(0.93, 0.36, 0.53);
    if (vLook.x > 1.5) {
      // The lane of the next ribbon: two fine dashed edges, and small drops that run along it.
      float way = vUv.x * vSize.x;
      float edge = smoothstep(0.13, 0.03, abs(abs(at.y) - 0.86));
      float dash = smoothstep(0.2, 0.32, abs(fract(way / 34.0) - 0.5));
      float run = fract(way / 62.0 - time * 2.6);
      float drop = smoothstep(0.2, 0.06, length(vec2((run - 0.5) * 1.6, at.y * 0.75)));
      float ends = smoothstep(0.0, 40.0, way) * smoothstep(0.0, 70.0, vSize.x - way);
      gl_FragColor = vec4(paint(pink), (edge * dash * 0.6 + drop * 0.7) * ends * strength);
      return;
    }
    // The arc of a crack: +x is its middle. The danger runs from the side of the drawn leg (look.z) to the other side.
    float far = length(at);
    float angle = atan(at.y, at.x) * vLook.z;
    float spread = ${WHIP_SPIDER.crack.spread.toFixed(3)};
    float part = 0.5 - angle / spread * 0.5;
    float inside = smoothstep(-0.03, 0.03, part) * smoothstep(1.03, 0.97, part);
    float warn = vLook.y;
    float swept = smoothstep(warn * 1.1, warn * 1.1 - 0.16, part);
    float rim = smoothstep(0.022, 0.006, abs(far - 0.965)) * inside;
    float dash = smoothstep(0.12, 0.3, abs(fract(part * 13.0) - 0.5));
    float body = smoothstep(0.98, 0.93, far) * smoothstep(0.08, 0.3, far) * inside;
    float side = smoothstep(0.025, 0.0, min(abs(part), abs(part - 1.0))) * smoothstep(0.98, 0.9, far) * step(0.1, far);
    float grain = 0.93 + 0.07 * sin(far * 60.0 - time * 7.0);
    float alpha = body * (0.035 + 0.1 * swept) * grain + rim * mix(dash, 1.0, swept) * 0.75 + side * 0.22;
    gl_FragColor = vec4(paint(pink), alpha * strength);
  }
`;

/**
 * A soft bow through three points: a strip that the shader bends. `place`: its root and the point that bends it. `look`: its
 * tip, its kind, half its width at the root. `turn`: its strength.
 */
const BOW_VERTEX = /* glsl */ `
  attribute vec4 place;
  attribute float turn;
  attribute vec4 look;
  varying vec2 vAt;
  varying float vKind;
  varying float vWide;
  varying float vStrength;
  varying float vLong;
  varying float vLit;
  void main() {
    float part = position.x;
    float rest = 1.0 - part;
    vec2 root = place.xy;
    vec2 bend = place.zw;
    vec2 tip = look.xy;
    vec2 on = rest * rest * root + 2.0 * rest * part * bend + part * part * tip;
    vec2 way = 2.0 * rest * (bend - root) + 2.0 * part * (tip - bend);
    vec2 along = way / max(length(way), 0.001);
    // The strip turns to the front of the camera: its y goes to the right of its way.
    vec2 side = vec2(along.y, -along.x);
    vAt = position.xy;
    vKind = look.z;
    vWide = look.w;
    vStrength = turn;
    vLong = length(bend - root) + length(tip - bend);
    vLit = dot(side, normalize(vec2(-0.6, 0.8)));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(on + side * position.y * look.w, 0.0, 1.0);
  }
`;
const BOW_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vAt;
  varying float vKind;
  varying float vWide;
  varying float vStrength;
  varying float vLong;
  varying float vLit;
  vec3 paint(vec3 color) { return pow(color, vec3(2.2)); }
  void main() {
    float part = vAt.x;
    float across = abs(vAt.y);
    float way = part * vLong;
    if (vKind < 1.5) {
      // Silk: two or three threads that twist around each other, dull grey-green.
      float rope = step(0.5, vKind);
      float turnOf = way * mix(0.05, 0.09, rope);
      float body = 0.0;
      float lit = 0.0;
      for (int index = 0; index < 3; index++) {
        float own = turnOf + float(index) * 2.094;
        float middle = sin(own) * 0.46;
        float one = smoothstep(0.42, 0.12, abs(vAt.y - middle));
        float high = 0.5 + 0.5 * cos(own);
        lit = mix(lit, high, one);
        body = max(body, one * mix(0.5, 1.0, high));
      }
      vec3 color = mix(vec3(0.30, 0.33, 0.30), vec3(0.54, 0.58, 0.51), lit);
      // Small drops of dew hang on it.
      float bead = smoothstep(0.75, 0.3, length(vec2((fract(way / 47.0) - 0.5) * 47.0 / vWide, vAt.y)));
      color = mix(color, vec3(0.62, 0.71, 0.66), bead * 0.5);
      gl_FragColor = vec4(paint(color), max(body, bead) * vStrength);
      return;
    }
    float hot = step(2.5, vKind);
    // A leg: thick at its root, as thin as a hair at its tip, with rings.
    float thick = mix(0.62, 0.17, pow(part, 0.75)) * mix(1.0, 0.72, hot);
    float body = smoothstep(thick, thick * 0.62, across);
    float bow = vAt.y / thick;
    float lit = 0.55 + 0.45 * bow * sign(vLit);
    float ring = smoothstep(0.34, 0.46, abs(fract(way / mix(26.0, 19.0, part)) - 0.5));
    vec3 color = mix(vec3(0.30, 0.18, 0.15), vec3(0.72, 0.52, 0.40), clamp(lit, 0.0, 1.0));
    color = mix(color, vec3(0.84, 0.68, 0.53), ring * 0.55);
    float alpha = body;
    // The tip that feels is pale.
    color = mix(color, vec3(0.86, 0.76, 0.64), smoothstep(0.93, 1.0, part));
    if (hot > 0.5) {
      vec3 pink = vec3(0.95, 0.38, 0.55);
      float heat = smoothstep(0.02, 0.35, part);
      color = mix(color, mix(pink, vec3(1.0, 0.80, 0.85), smoothstep(0.6, 0.0, across / thick)), heat);
      float halo = smoothstep(1.0, 0.1, across) * heat * 0.42;
      color = mix(pink, color, body);
      alpha = max(body, halo);
    }
    alpha *= smoothstep(1.0, 0.985, part);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(paint(color), alpha * vStrength);
  }
`;

/**
 * A piece of a sticky ribbon. `look`: a free number, how dry it is, how fresh it is, how much of its hit points is left.
 * Two threads of glue lie side by side, and drops hang on them.
 */
const GLUE_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  vec3 paint(vec3 color) { return pow(color, vec3(2.2)); }
  float hash(float n) { return fract(sin(n * 91.7 + 3.1) * 43758.5453); }
  void main() {
    vec2 at = (vUv - 0.5) * vSize;
    float reach = vSize.x * 0.5 - 17.0;
    float seed = vLook.x;
    float dry = vLook.y;
    float over = max(abs(at.x) - reach, 0.0);
    // Drops hang along the thread: it is thick and thin in turns.
    float knots = 1.0 + 0.2 * sin(at.x * 0.13 + seed * 37.0) + 0.1 * sin(at.x * 0.29 - seed * 11.0 + time * 1.7);
    float wobble = 1.2 * sin(at.x * 0.06 + time * 2.4 + seed * 9.0);
    float half_ = (${SPITTER.ribbon.half.toFixed(1)} * knots) * (1.0 - 0.55 * dry);
    float far = length(vec2(over, at.y - wobble));
    float body = smoothstep(half_ + 1.2, half_ - 1.4, far);
    float halo = smoothstep(half_ + 9.0, half_ - 1.0, far) * 0.3 * (1.0 - dry);
    float round_ = clamp(far / half_, 0.0, 1.0);
    vec3 deep = vec3(0.62, 0.17, 0.33);
    vec3 pink = vec3(0.90, 0.42, 0.57);
    vec3 color = mix(pink, deep, smoothstep(0.45, 1.0, round_));
    // The gloss runs along its lit side.
    float shine = smoothstep(0.34, 0.1, abs((at.y - wobble) / half_ - 0.38)) * smoothstep(0.2, 0.7, knots - 0.5);
    color = mix(color, vec3(1.0, 0.84, 0.88), shine * (0.65 + 0.35 * vLook.z) * (1.0 - dry));
    color = mix(color, vec3(0.46, 0.41, 0.37), dry);
    // A hurt piece gets thin in its middle. A dry one crumbles.
    float torn = (1.0 - vLook.w) * smoothstep(16.0, 2.0, abs(at.x));
    float crumbs = step(dry * 1.15, 0.12 + hash(floor(at.x / 5.0) + seed * 50.0));
    float alpha = max(body * (1.0 - torn * 0.6), halo) * mix(1.0, crumbs * (1.0 - dry * 0.5), step(0.01, dry));
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(paint(mix(pink, color, body)), alpha * 0.96);
  }
`;
/** The picture of a piece is this much longer than its line, and this wide: its round ends and its glow. */
const GLUE_MORE = 34;
const GLUE_WIDE = 44;

/** The shade of a slab lies this far to its bottom right. */
const DROP = { x: 24, y: -34 };
/** The silk starts at these places of a slab, and it goes up to these places over the top edge. */
const SLINGS = [
  { x: -46, y: 26, to: -120 },
  { x: -30, y: 42, to: -34 },
  { x: 32, y: 42, to: 38 },
  { x: 47, y: 24, to: 126 },
] as const;
const TOP = FIELD.height / 2 + 70;
const HALF = FIELD.width / 2;
/** A slab without its spider goes up in this time. */
const AWAY_SECONDS = 1.5;

type LostSlab = { x: number; y: number; slot: number; age: number };

export function createSpinnersView(): SpinnersView {
  const object = new Group();
  object.name = "spinners";
  const plane = new PlaneGeometry(1, 1);
  const strip = ringStrip(26);
  const time = { value: 0 };
  const marks = createInstances(plane, MOST.marks, MARK_VERTEX, MARK_FRAGMENT, time);
  const silk = createInstances(strip, MOST.silk, BOW_VERTEX, BOW_FRAGMENT, time);
  const legs = createInstances(strip, MOST.legs, BOW_VERTEX, BOW_FRAGMENT, time);
  const whips = createInstances(strip, MOST.legs, BOW_VERTEX, BOW_FRAGMENT, time);
  const glue = createInstances(plane, MOST.glue, MARK_VERTEX, GLUE_FRAGMENT, time);
  const groups = [marks, silk, legs, whips, glue];
  marks.mesh.position.z = -50;
  silk.mesh.position.z = -48;
  legs.mesh.position.z = -44;
  glue.mesh.position.z = LAYER.shots - 30;
  whips.mesh.position.z = LAYER.shots - 22;
  object.add(...groups.map(({ mesh }) => mesh));

  /** The slabs: painted when the first one shows. */
  let slabs: { batch: SpriteBatch; sheet: Texture } | null = null;
  const slabBatch = (): SpriteBatch => {
    if (slabs === null) {
      const sheet = textureOf(paintSlates());
      const batch = createSpriteBatch({
        ...{ name: "slates", sheet, frames: SLATE_FRAME_COUNT, most: 60 },
      });
      batch.object.position.z = -46;
      object.add(batch.object);
      slabs = { batch, sheet };
      batch.begin();
    }
    return slabs.batch;
  };
  /** The slabs of the last picture, by the ids of their spiders, and those that lost their spider. */
  let hung = new Map<number, LostSlab>();
  let lost: LostSlab[] = [];

  const addBow = (
    group: typeof silk,
    { root, bend, tip }: WhipBow,
    kind: number,
    wide: number,
    strength: number,
  ) => {
    group.add([root.x, root.y, bend.x, bend.y], strength, [tip.x, tip.y, kind, wide]);
  };

  /** A slab in its sling, with its silk up to the roof and its shade on the floor far under it. */
  const addSlab = ({ x, y, slot }: Omit<LostSlab, "age">) => {
    const batch = slabBatch();
    const turn = 0.05 * Math.sin(time.value * 0.8 + slot * 1.9);
    const mirror = slot % 2 === 0 ? 1 : -1;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    for (const sling of SLINGS) {
      const root = {
        x: x + sling.x * cos - sling.y * sin,
        y: y + sling.x * sin + sling.y * cos,
      };
      const tip = { x: x * 0.97 + sling.to, y: Math.max(TOP, y + 90) };
      const sway = 5 * Math.sin(time.value * 1.1 + sling.to);
      const bend = { x: (root.x + tip.x) / 2 + sway, y: (root.y + tip.y) / 2 };
      addBow(silk, { root, bend, tip }, SILK, 4.6, 0.72);
    }
    const size = { wide: SLATE_HALF, high: SLATE_HALF, turn };
    batch.add({
      ...{ ...size, x: x + DROP.x, y: y + DROP.y, wide: SLATE_HALF * 1.1, alpha: 0.8 },
      frame: SLATE_FRAMES.shadow,
    });
    batch.add({
      ...{ ...size, x, y, wide: SLATE_HALF * mirror },
      frame: SLATE_FRAMES.slab + (slot % SLATE_KINDS),
    });
  };

  const addWhipSpider = (spider: WhipSpider, alpha: number) => {
    const at = between(spider, alpha);
    const slab = { x: at.x, y: at.y, slot: spider.slot, age: 0 };
    addSlab(slab);
    hung.set(spider.id, slab);
    for (const side of [-1, 1] as const) {
      const bow = bowOf(spider, side, at);
      const hot = spider.state === "cracking" && spider.side === side;
      if (hot) addBow(whips, bow, WHIP, 24, 1);
      else addBow(legs, bow, FEELER, 9, 1);
    }
    const arc = arcOf(spider);
    if (arc === null) return;
    const { long } = WHIP_SPIDER.crack;
    const wide = (long / 0.965) * 2;
    // It fades in with the warning, and it goes with the end of the crack.
    const strength =
      spider.state === "cracking" ? 1 - smooth(crackPart(spider)) : smooth(arc.warn * 3);
    marks.add([arc.x, arc.y, wide, wide], arc.turn, [
      ARC,
      spider.state === "cracking" ? 1 : arc.warn * 0.9,
      spider.side,
      strength,
    ]);
  };

  const addSpitter = (spider: Spitter, alpha: number) => {
    const { x, y } = between(spider, alpha);
    marks.add([x + 20, y - 28, 92, 92], 0, [SHADE, 0, 0, 0.5]);
    if (!isAimFixed(spider)) return;
    const long = Math.hypot(spider.goalX - x, spider.goalY - y);
    marks.add(
      [(x + spider.goalX) / 2, (y + spider.goalY) / 2, long, SPITTER.ribbon.wide * 2.3],
      Math.atan2(spider.goalY - y, spider.goalX - x),
      [LANE, 0, 0, smooth((domeOf(spider) - SPITTER.swell.aimPart) * 4)],
    );
  };

  const addRopes = (state: GameState) => {
    for (const rope of state.attacks.spitter.ropes) {
      if (rope.strength <= 0) continue;
      // It hangs a little lower under each spider: here only its even sag. It falls when it is lost.
      const fall = (1 - smooth(rope.strength)) * 60;
      const root = { x: -HALF - 20, y: ropeY(rope, -HALF) - fall };
      const tip = { x: HALF + 20, y: ropeY(rope, HALF) - fall };
      const sway = 2.5 * Math.sin(time.value * 1.3 + rope.leftY);
      // The middle of a bow is half as far from its ends as the point that bends it.
      const middle = ropeY(rope, 0) - fall * 2 + sway;
      const bend = { x: 0, y: 2 * middle - (root.y + tip.y) / 2 };
      addBow(silk, { root, bend, tip }, ROPE, 6.5, 0.95 * smooth(rope.strength));
    }
  };

  const addRibbons = (state: GameState, alpha: number) => {
    for (const ribbon of state.attacks.spitter.ribbons) {
      const dry = drynessOf(ribbon);
      const fresh = Math.exp(-ribbon.ticks * TICK_SECONDS * 3);
      const lag = (ribbon.prevY - ribbon.y) * (1 - alpha);
      for (const { index, line } of piecesOf(ribbon)) {
        const dx = line.to.x - line.from.x;
        const dy = line.to.y - line.from.y;
        glue.add(
          [
            (line.from.x + line.to.x) / 2,
            (line.from.y + line.to.y) / 2 + lag,
            Math.hypot(dx, dy) + GLUE_MORE,
            GLUE_WIDE,
          ],
          Math.atan2(dy, dx),
          [
            ((ribbon.id * 7 + index * 3) % 19) / 19,
            dry,
            fresh,
            (ribbon.pieces[index] ?? 0) / SPITTER.ribbon.pieceHitPoints,
          ],
        );
      }
    }
  };

  return {
    object,
    update(state, alpha, seconds) {
      time.value += seconds;
      for (const group of groups) group.clear();
      slabs?.batch.begin();
      const before = hung;
      hung = new Map();
      for (const enemy of state.enemies) {
        if (enemy.state === "waiting") continue;
        if (enemy.kind === "whipspider") addWhipSpider(enemy, alpha);
        if (enemy.kind === "spitter") addSpitter(enemy, alpha);
      }
      for (const [id, slab] of before) if (!hung.has(id)) lost.push(slab);
      lost = lost.filter(({ age }) => age < AWAY_SECONDS);
      for (const slab of lost) {
        // First it jumps, because its spider fell off, then the silk pulls it up.
        slab.age += seconds;
        slab.y += (60 + slab.age * 1100) * seconds;
        addSlab(slab);
      }
      addRopes(state);
      addRibbons(state, alpha);
      slabs?.batch.end();
      for (const group of groups) {
        group.done();
        group.mesh.visible = group.mesh.geometry.instanceCount > 0;
      }
    },
    reset() {
      hung = new Map();
      lost = [];
    },
    dispose() {
      for (const group of groups) group.dispose();
      slabs?.batch.dispose();
      slabs?.sheet.dispose();
      plane.dispose();
      strip.dispose();
    },
  };
}
