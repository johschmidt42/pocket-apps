import { Group, PlaneGeometry } from "three";
import { CRAB_SPIDER } from "../content/hunters.ts";
import { clamp, ease } from "../models/pose.ts";
import { stalkShift, STALK_ROOT_Y, swellOf } from "../sim/cicadas.ts";
import { curlOf } from "../sim/crabspiders.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { aimOf } from "../sim/robberflies.ts";
import { gapRingStrength } from "../sim/song-rings.ts";
import type { GameState } from "../sim/state.ts";
import type { CicadaStalk, CrabPetal, RobberFly } from "../sim/state-hunters.ts";
import { between } from "./between.ts";
import { ringStrip } from "./ring-strip.ts";
import { createInstances } from "./mark-instances.ts";
import { LAYER } from "./stage.ts";

/**
 * What the three hunters of the sunflower field have besides their figures (`content/hunters.ts`), in three draw calls:
 * - under the enemies: the soft shades, the petals of the crab spiders, and the stalks of the cicadas with a leaf;
 * - over the enemies: the aim lines of the robber flies, and the shiver around a cicada before its song;
 * - over the enemies: the rings of the songs. Each ring is a strip with a gap. Its ends are round.
 * All that hurts is pink.
 */
export type HuntersView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

const MOST = { low: 120, high: 60, rings: 40 };

/** `look.x` of a mark under the enemies. */
const SHADE = 0;
const PETAL = 1;
const STALK = 2;
const LEAF = 3;
/** `look.x` of a mark over the enemies. */
const LINE = 0;
const GOAL = 1;
const SHIVER = 2;

/** As `MARK_VERTEX`, but the shader also knows the turn of its mark: the light comes from the top left of the screen. */
const TURNED_VERTEX = /* glsl */ `
  attribute vec4 place;
  attribute float turn;
  attribute vec4 look;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  varying vec2 vLight;
  void main() {
    vUv = uv;
    vLook = look;
    vSize = place.zw;
    float c = cos(turn);
    float s = sin(turn);
    vec2 light = normalize(vec2(-0.6, 0.8));
    vLight = vec2(light.x * c + light.y * s, -light.x * s + light.y * c);
    vec2 flat_ = position.xy * place.zw;
    vec2 turned = vec2(flat_.x * c - flat_.y * s, flat_.x * s + flat_.y * c);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(turned + place.xy, 0.0, 1.0);
  }
`;

/**
 * The marks under the enemies. `look`: its kind; for a petal its tint (0 to 2) plus its own number (0 to 0.99); how far it
 * is curled; how strong a hit shows. For a shade, a stalk and a leaf: a free number, nothing, the strength.
 */
const LOW_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  varying vec2 vLight;
  vec3 paint(vec3 color) { return pow(color, vec3(2.2)); }
  float hash(float n) { return fract(sin(n * 91.7 + 3.1) * 43758.5453); }
  void main() {
    vec2 at = (vUv - 0.5) * 2.0;
    float kind = vLook.x;
    if (kind < 0.5) {
      gl_FragColor = vec4(0.05, 0.04, 0.05, vLook.w * smoothstep(1.0, 0.15, length(at)));
      return;
    }
    if (kind > 1.5 && kind < 2.5) {
      // A stalk: a round, hairy stem that bends a little. It gets thinner to its end.
      float bend = 0.3 * sin(vUv.x * 3.1416);
      float thick = mix(0.6, 0.42, vUv.x);
      float across = (at.y - bend) / thick;
      float hair = 0.12 * hash(floor(vUv.x * vSize.x / 5.0) + 7.0 * step(0.0, across));
      float body = smoothstep(1.0 + hair, 0.82 + hair, abs(across));
      float lit = 0.5 + 0.5 * across * sign(vLight.y) * 0.9;
      vec3 color = mix(vec3(0.22, 0.27, 0.12), vec3(0.52, 0.56, 0.29), smoothstep(0.1, 1.0, lit));
      color *= 0.94 + 0.06 * sin(across * 9.0);
      gl_FragColor = vec4(paint(color), body * vLook.w * smoothstep(1.0, 0.985, vUv.x));
      return;
    }
    float seed = fract(vLook.y);
    float tint = floor(vLook.y + 0.001);
    float curl = vLook.z;
    float leaf = step(2.5, kind);
    // The form of a ray petal: narrow at its base, widest past its middle, with a soft point. It bends a little.
    float along = at.x;
    float bend = (0.13 * sin(seed * 6.3) + 0.03 * sin(time * 1.1 + seed * 9.0)) * (1.0 - along * along);
    float side = mix(
      0.96 * pow(max(1.0 - along, 0.0), 0.62) * pow(max(1.0 + along, 0.0), 0.5) / 1.02,
      0.98 * pow(max(1.0 - along, 0.0), 0.95) * pow(max(1.0 + along, 0.0), 0.36) / 1.25,
      leaf);
    side *= 1.0 + 0.022 * sin(along * 7.0 + seed * 20.0) + 0.01 * sin(along * 23.0 + seed * 9.0);
    // It curls: its two sides roll in to its middle.
    side *= 1.0 - 0.72 * curl;
    float across = (at.y - bend) / max(side, 0.001);
    float soft = 3.2 / max(side * vSize.y * 0.5, 1.0);
    float body = smoothstep(1.0, 1.0 - soft, abs(across));
    if (body <= 0.0) discard;
    // The soft bow of the petal: the side to the light is bright, the other one is in the shade. A fold runs along it.
    vec2 slope = vec2(along * 0.45, across * 0.8);
    float fold = across * exp(-abs(across) * 5.0) * 2.4;
    float lit = 0.56 + 0.44 * dot(vLight, slope) - 0.42 * fold * vLight.y;
    float veins = 0.5 + 0.5 * cos(across * 15.0 + sin(along * 4.0) * 0.5);
    if (leaf > 0.5) veins = 0.5 + 0.5 * cos((abs(across) * 2.3 - along * 3.4) * 4.6);
    lit -= 0.07 * veins * smoothstep(1.0, 0.5, abs(across));
    vec3 bright = vec3(0.82, 0.68, 0.36);
    vec3 dark = vec3(0.52, 0.36, 0.14);
    vec3 heart = vec3(0.60, 0.32, 0.10);
    if (tint > 0.5) { bright = vec3(0.84, 0.79, 0.64); dark = vec3(0.60, 0.51, 0.35); heart = vec3(0.60, 0.48, 0.22); }
    if (tint > 1.5) { bright = vec3(0.76, 0.55, 0.51); dark = vec3(0.44, 0.27, 0.28); heart = vec3(0.38, 0.20, 0.22); }
    if (leaf > 0.5) { bright = vec3(0.47, 0.54, 0.29); dark = vec3(0.17, 0.24, 0.12); heart = vec3(0.30, 0.34, 0.16); }
    vec3 color = mix(dark, bright, smoothstep(0.08, 0.98, lit));
    color = mix(color, heart, 0.75 * smoothstep(-0.25, -0.95, along));
    // Small dry spots, and a dry edge.
    float dry = smoothstep(0.62, 1.0, abs(across)) * (0.35 + 0.65 * curl) + 0.55 * curl;
    color = mix(color, dark * 0.86, clamp(dry * 0.6, 0.0, 0.8));
    color = mix(color, vec3(0.96, 0.92, 0.82), vLook.w * 0.55 * (1.0 - leaf));
    float strength = leaf > 0.5 ? vLook.w : 1.0 - smoothstep(0.55, 1.0, curl);
    gl_FragColor = vec4(paint(color), body * strength);
  }
`;

/** The marks over the enemies. `look`: its kind, how far its warning is, 1 while an aim is fixed, its strength. */
const HIGH_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  vec3 paint(vec3 color) { return pow(color, vec3(2.2)); }
  void main() {
    vec2 at = (vUv - 0.5) * 2.0;
    float far = vLook.y;
    float fixed_ = vLook.z;
    float strength = vLook.w;
    vec3 pink = vec3(1.0, 0.38, 0.58);
    vec3 hot = vec3(1.0, 0.74, 0.84);
    if (vLook.x < 0.5) {
      // The aim line: fine dashes that run to the goal. A fixed aim is one hot line.
      float way = vUv.x * vSize.x;
      float dash = smoothstep(0.1, 0.25, abs(fract(way / 30.0 - time * 3.2) - 0.5) * 1.3);
      float core = smoothstep(mix(0.24, 0.42, fixed_), 0.08, abs(at.y));
      float glow_ = smoothstep(1.0, 0.0, abs(at.y)) * mix(0.16, 0.42, fixed_);
      float ends = smoothstep(0.0, 34.0, way) * smoothstep(0.0, 20.0, vSize.x - way);
      float line = core * mix(dash * 0.75, 1.0, fixed_) + glow_;
      gl_FragColor = vec4(paint(mix(pink, hot, core * fixed_)), clamp(line, 0.0, 1.0) * ends * strength);
      return;
    }
    float edge = length(at);
    if (vLook.x < 1.5) {
      // The place where Seven will be: four short bows that close.
      float angle = atan(at.y, at.x) + time * 1.4 * (1.0 - fixed_);
      float radius = mix(0.86, 0.5, far);
      float bows = smoothstep(0.1, 0.4, abs(cos(angle * 2.0)));
      float ring = smoothstep(0.12, 0.02, abs(edge - radius)) * bows;
      float point = smoothstep(0.14, 0.03, edge);
      gl_FragColor = vec4(paint(mix(pink, hot, fixed_)), (ring + point) * strength);
      return;
    }
    // The shiver of the drums: soft waves around the cicada that come closer together.
    float waves = 0.5 + 0.5 * sin(edge * 20.0 - time * mix(9.0, 24.0, far));
    float near = smoothstep(1.0, 0.45, edge) * smoothstep(0.22, 0.5, edge);
    gl_FragColor = vec4(paint(pink), waves * near * strength * 0.6);
  }
`;

/**
 * A ring of a song: a strip around its middle. `place`: the middle, the radius, half the width of the picture of the line.
 * `look`: the direction of the gap, half its angle, a free number, the strength. The line shivers: it is a sound.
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
    float off = position.x * 6.2831853;
    float turn = look.x + off;
    float calm = smoothstep(0.0, 0.12, position.x) * smoothstep(1.0, 0.88, position.x);
    float shiver = (sin(off * 14.0 + time * 13.0 + look.z * 40.0) * 2.0 + sin(off * 5.0 - time * 5.0) * 2.6) * calm;
    float far = place.z + position.y * place.w + shiver;
    vAt = position.xy;
    vLook = look;
    vRadius = place.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place.xy + far * vec2(cos(turn), sin(turn)), 0.0, 1.0);
  }
`;
const RING_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying vec4 vLook;
  varying float vRadius;
  vec3 paint(vec3 color) { return pow(color, vec3(2.2)); }
  void main() {
    float off = min(vAt.x, 1.0 - vAt.x) * 6.2831853;
    // The way along the ring from the end of its gap, and the distance to the line with its round end.
    float way = (off - vLook.y) * vRadius;
    float side = vAt.y * 24.0;
    float far = way > 0.0 ? abs(side) : length(vec2(way, side));
    float core = smoothstep(5.2, 2.6, far);
    float band = smoothstep(9.5, 6.0, far);
    float glow_ = smoothstep(24.0, 4.0, far);
    // Softer behind the line: the sound rings out.
    float tail = way > 0.0 ? smoothstep(-24.0, 0.0, side) * step(side, 0.0) : 0.0;
    vec3 color = mix(vec3(0.80, 0.33, 0.48), vec3(0.94, 0.62, 0.71), core);
    // A bead at each end shows the gap.
    float bead = smoothstep(10.5, 7.5, length(vec2(way - 5.0, side)));
    color = mix(color, vec3(0.96, 0.80, 0.82), bead);
    float alpha = max(max(band * 0.9, bead), glow_ * 0.28 + tail * 0.2);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(paint(color), alpha * vLook.w);
  }
`;
/** Half the width of the picture of a ring: the line and its glow. The shader counts in these units. */
const RING_WIDE = 24;

/** A petal shakes for this long after a hit. */
const SHAKE_SECONDS = 0.28;
/** The shade of a thing in the air lies this far to its bottom right. */
const DROP = { x: 15, y: -22 };
/** The stalk ends this far under the place of its cicada, and the leaf on it is this large. */
const STALK_PAST = 74;
const STALK_WIDE = 34;
const LEAF_SIZE = { long: 190, wide: 128 };

export function createHuntersView(): HuntersView {
  const object = new Group();
  object.name = "hunters";
  const plane = new PlaneGeometry(1, 1);
  const strip = ringStrip(220);
  const time = { value: 0 };
  const low = createInstances(plane, MOST.low, TURNED_VERTEX, LOW_FRAGMENT, time);
  const high = createInstances(plane, MOST.high, TURNED_VERTEX, HIGH_FRAGMENT, time);
  const rings = createInstances(strip, MOST.rings, RING_VERTEX, RING_FRAGMENT, time);
  low.mesh.position.z = -45;
  rings.mesh.position.z = LAYER.shots - 25;
  high.mesh.position.z = LAYER.shots - 20;
  object.add(low.mesh, rings.mesh, high.mesh);

  const addPetal = (petal: CrabPetal, alpha: number) => {
    const { x, y } = between(petal, alpha);
    const curl = curlOf(petal);
    const hit = clamp(1 - (petal.hitTicks * TICK_SECONDS) / SHAKE_SECONDS, 0, 1);
    const seconds = petal.ticks * TICK_SECONDS;
    const turn =
      petal.turn +
      0.09 * Math.sin(seconds * 1.1 + petal.phase * 6.3) +
      0.07 * hit * Math.sin(time.value * 62) +
      curl * curl * 1.5;
    const long = CRAB_SPIDER.petal.long * 2 * (1 - 0.3 * curl);
    const wide = CRAB_SPIDER.petal.wide * 2.12;
    low.add([x + DROP.x, y + DROP.y, long, wide * (1 - 0.6 * curl)], turn, [
      SHADE,
      0,
      0,
      0.34 * (1 - curl),
    ]);
    low.add([x, y, long, wide], turn, [PETAL, petal.tint + petal.phase * 0.98, curl, hit]);
  };

  const addStalk = (stalk: CicadaStalk) => {
    const shift = stalkShift(stalk.out);
    const from = { x: stalk.rootX, y: STALK_ROOT_Y + shift };
    const down = Math.atan2(stalk.y - STALK_ROOT_Y, stalk.x - stalk.rootX);
    const long = Math.hypot(stalk.x - stalk.rootX, stalk.y - STALK_ROOT_Y) + STALK_PAST;
    const middle = {
      x: from.x + (Math.cos(down) * long) / 2,
      y: from.y + (Math.sin(down) * long) / 2,
    };
    const y = stalk.y + shift;
    const side = stalk.id % 2 === 0 ? 1 : -1;
    const sway = 0.05 * Math.sin(time.value * 0.9 + stalk.id * 2.1);
    low.add([stalk.x + DROP.x, y + DROP.y - 6, LEAF_SIZE.long, LEAF_SIZE.wide], down + side * 0.5, [
      SHADE,
      0,
      0,
      0.4,
    ]);
    low.add([middle.x, middle.y, long, STALK_WIDE], down, [STALK, 0, 0, 1]);
    // The leaf grows from the stalk over its cicada, and lies under it.
    const turn = down + side * 0.5 + sway;
    const base = { x: stalk.x - Math.cos(down) * 46, y: y - Math.sin(down) * 46 };
    low.add(
      [
        base.x + (Math.cos(turn) * LEAF_SIZE.long) / 2,
        base.y + (Math.sin(turn) * LEAF_SIZE.long) / 2,
        LEAF_SIZE.long,
        LEAF_SIZE.wide,
      ],
      turn,
      [LEAF, 0.31 + (stalk.id % 5) * 0.11, 0, 1],
    );
  };

  /** The aim line of a robber fly, from its beard to the place where Seven will be. Fixed, it shows its whole way. */
  const addAim = (fly: RobberFly, x: number, y: number) => {
    const aim = aimOf(fly);
    if (aim === 0) return;
    const fixed = fly.state === "locked" ? 1 : 0;
    const goal = fixed === 1 ? { x: fly.endX, y: fly.endY } : { x: fly.leadX, y: fly.leadY };
    const start = { x: x + fly.aimX * 34, y: y + fly.aimY * 34 };
    const long = Math.hypot(goal.x - start.x, goal.y - start.y);
    high.add(
      [(start.x + goal.x) / 2, (start.y + goal.y) / 2, long, 18],
      Math.atan2(goal.y - start.y, goal.x - start.x),
      [LINE, aim, fixed, 0.35 + 0.65 * ease(aim)],
    );
    // The strike ends at the edge of the field: the mark lies never past it.
    const lead = { x: fly.leadX, y: fly.leadY };
    const past = Math.hypot(lead.x - start.x, lead.y - start.y) > long;
    const spot = past ? goal : lead;
    high.add([spot.x, spot.y, 84, 84], 0, [GOAL, aim, fixed, 0.3 + 0.7 * ease(aim)]);
  };

  return {
    object,
    update(state, alpha, seconds) {
      time.value += seconds;
      for (const marks of [low, high, rings]) marks.clear();
      for (const stalk of state.attacks.cicada.stalks) addStalk(stalk);
      for (const petal of state.attacks.crabspider.petals) addPetal(petal, alpha);
      for (const enemy of state.enemies) {
        if (enemy.state === "waiting") continue;
        const { x, y } = between(enemy, alpha);
        if (enemy.kind === "robberfly") {
          low.add([x + 20, y - 30, 62, 62], 0, [SHADE, 0, 0, 0.42]);
          addAim(enemy, x, y);
        }
        if (enemy.kind === "crabspider")
          low.add([x + 7, y - 10, 74, 70], 0, [SHADE, 0, 0, 0.5 * (1 - 0.5 * enemy.pale)]);
        if (enemy.kind === "cicada") {
          const high_ = enemy.state === "fleeing" ? 2.6 : 1;
          low.add([x + 9 * high_, y - 13 * high_, 108, 116], 0, [SHADE, 0, 0, 0.55 / high_]);
          const swell = swellOf(enemy);
          if (enemy.state === "swelling")
            high.add([x, y, 190, 190], 0, [SHIVER, swell, 0, ease(swell)]);
        }
      }
      for (const ring of state.attacks.cicada.rings) {
        // It grows between two ticks too, and it comes softly out of the drums.
        const radius = ring.radius + ring.speed * TICK_SECONDS * (alpha - 1);
        const born = clamp((radius - 40) / 40, 0, 1);
        const loose = ring.brokenTicks === null ? 0 : ring.brokenTicks * TICK_SECONDS * 26;
        rings.add([ring.x, ring.y, radius, RING_WIDE + loose], 0, [
          ring.gap,
          ring.gapHalf,
          (ring.id % 7) / 7,
          gapRingStrength(ring) * born,
        ]);
      }
      for (const marks of [low, high, rings]) {
        marks.done();
        marks.mesh.visible = marks.mesh.geometry.instanceCount > 0;
      }
    },
    dispose() {
      for (const marks of [low, high, rings]) marks.dispose();
      plane.dispose();
      strip.dispose();
    },
  };
}
