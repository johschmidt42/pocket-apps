import { PlaneGeometry } from "three";
import type { Spout } from "../sim/state.ts";
import { createInstances, MARK_VERTEX, type Instances } from "./mark-instances.ts";

/**
 * The water where two rings of the water striders cross: first it boils, then it shoots up. The pictures are painted as the
 * rest of the pond: soft edges of a brush, the colors of the water, and no dark outline (the user, 2026-12-14: the first
 * ones, hard blue stars and pink heaps of bubbles, did not fit the look of the game).
 */

/** A soft noise, and the same noise around a circle without a seam. */
const NOISE = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  const vec3 DEEP = vec3(0.012, 0.085, 0.095);
  const vec3 WATER = vec3(0.07, 0.31, 0.32);
  const vec3 LIGHT = vec3(0.36, 0.7, 0.68);
  const vec3 FOAM = vec3(0.86, 0.96, 0.92);
  const vec3 PINK = vec3(1.0, 0.1, 0.3);
`;

/**
 * The water before a spout: it bulges, and rings of a brush run together to its middle, faster and faster. In the last part
 * of its time a pink edge comes: now it hurts soon. `vLook`: the part of the time, the danger from 0 to 1, a number of its
 * own.
 */
const BOIL_FRAGMENT = /* glsl */ `
  ${NOISE}
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float part = vLook.x;
    float danger = vLook.y;
    float seed = vLook.z;
    float far = length(p);
    vec2 side = p / max(far, 0.001);
    float at = far * (1.0 + 0.34 * (noise(side * 1.5 + seed) - 0.5) + 0.1 * (noise(side * 4.0 - seed + time * 0.8) - 0.5));
    // A soft bulge of water: light at the top left, dark under it.
    float edge = 0.34 + 0.4 * part;
    float bulge = 1.0 - smoothstep(edge * 0.45, edge, at);
    float lit = smoothstep(-0.75, 0.75, dot(p, vec2(-0.55, 0.75)) / edge + 0.5 * (noise(p * 4.0 + seed) - 0.5));
    vec3 color = mix(WATER, LIGHT, lit * 0.8);
    float alpha = bulge * (0.25 + 0.4 * part);
    float shade = smoothstep(edge * 0.6, edge, at) * (1.0 - smoothstep(edge, edge * 1.35, at)) * 0.4;
    color = mix(color, DEEP, shade * (1.0 - bulge));
    alpha = max(alpha, shade * part);
    // Soft rings of a brush that run to the middle.
    float way = at * 2.6 + time * (0.7 + part) + seed;
    float run = fract(way);
    float stroke = smoothstep(0.0, 0.3, run) * (1.0 - smoothstep(0.3, 0.62, run));
    stroke *= 0.25 + 0.75 * smoothstep(0.3, 0.75, noise(side * 1.6 + floor(way) * 3.7));
    stroke *= smoothstep(0.06, 0.2, at) * (1.0 - smoothstep(edge * 0.75, edge * 1.1, at)) * (0.3 + 0.5 * part);
    color = mix(color, FOAM, stroke);
    alpha = max(alpha, stroke * 0.8);
    // The pink edge.
    float rim = 1.0 - smoothstep(0.0, 0.055, abs(at - edge * 1.06));
    rim *= 0.3 + 0.7 * noise(side * 3.0 + seed * 2.0);
    float glow = (1.0 - smoothstep(0.0, 0.26, abs(at - edge * 1.06))) * 0.28;
    float pink = danger * max(rim, glow);
    color = mix(color, mix(PINK, vec3(1.0, 0.55, 0.65), rim * 0.5), clamp(pink / max(alpha, 0.2), 0.0, 1.0));
    alpha = max(alpha, pink);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * The spout from above: a ring of foam with round tongues opens, with a column of water in it, and drops fly off. Then the
 * foam gets holes and is gone. `vLook`: the part of its time, nothing, a number of its own.
 */
const SPLASH_FRAGMENT = /* glsl */ `
  ${NOISE}
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float part = vLook.x;
    float seed = vLook.z;
    float far = length(p);
    vec2 side = p / max(far, 0.001);
    float open = 1.0 - pow(1.0 - part, 3.0);
    float tongues = noise(side * 2.6 + seed) * 0.6 + noise(side * 5.5 - seed) * 0.4;
    float rim = mix(0.3, 0.68, open) * (0.76 + 0.5 * tongues);
    // The water in the ring: strokes that run out from the column.
    float inside = 1.0 - smoothstep(rim - 0.08, rim + 0.02, far);
    float runs = noise(vec2(far * 3.2 - part * 3.0, 0.0) + side * 4.5 + seed);
    float lit = smoothstep(-0.6, 0.7, dot(p, vec2(-0.55, 0.75)));
    vec3 color = mix(WATER, LIGHT, smoothstep(0.3, 0.75, runs) * 0.75 + lit * 0.25);
    float alpha = inside * (0.9 - 0.45 * part);
    // The foam on the ring. It gets holes.
    float wide = mix(0.26, 0.15, open);
    float band = smoothstep(rim - wide, rim - wide * 0.45, far) * (1.0 - smoothstep(rim - 0.015, rim + 0.035, far));
    float holes = noise(p * 8.0 + seed * 3.0) * 0.65 + noise(p * 17.0 - seed) * 0.35;
    float foam = band * smoothstep(part * 0.85 - 0.12, part * 0.85 + 0.1, holes + 0.12);
    color = mix(color, mix(FOAM, LIGHT, (1.0 - lit) * 0.45), foam);
    alpha = max(alpha, foam);
    // The column in the middle: bright, with a shade at the bottom right. It falls back.
    float column = mix(0.4, 0.12, smoothstep(0.1, 0.9, part)) * (0.8 + 0.4 * noise(side * 2.0 - seed + time * 3.0));
    float top = 1.0 - smoothstep(column * 0.75, column, far);
    vec3 crest = mix(LIGHT, FOAM, smoothstep(-0.25, 0.1, dot(p, vec2(-0.55, 0.75)) / column * 0.3 + 0.05));
    color = mix(color, crest, top);
    alpha = max(alpha, top * (1.0 - smoothstep(0.6, 1.0, part)));
    // Round drops fly off.
    for (int index = 0; index < 9; index++) {
      float own = hash(vec2(float(index), seed));
      float angle = (float(index) + 0.7 * own) * 0.698 + seed;
      float away = mix(0.35, 0.78 + 0.18 * own, open);
      vec2 to = p - away * vec2(cos(angle), sin(angle));
      float size = (0.032 + 0.034 * hash(vec2(seed, float(index)))) * (1.0 - 0.6 * part);
      float drop = 1.0 - smoothstep(size * 0.8, size, length(to));
      color = mix(color, mix(LIGHT, FOAM, smoothstep(-size, size * 0.4, dot(to, vec2(-0.55, 0.75)))), drop);
      alpha = max(alpha, drop);
    }
    // A thin pink light around it: it hurts.
    float halo = smoothstep(rim - 0.04, rim + 0.02, far) * (1.0 - smoothstep(rim, rim + 0.22, far)) * (1.0 - alpha) * 0.3;
    color = mix(color, PINK, halo / max(halo + alpha, 0.001));
    alpha = max(alpha, halo) * (1.0 - smoothstep(0.66, 1.0, part));
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/** More spouts than this never show at the same time. */
const MOST = 120;
/** The pictures are this many times as large as the circle that hurts: the drops and the light need room. */
const SIZE = { boil: 1.5, splash: 1.5 };

export type StriderSpouts = {
  boil: Instances;
  splash: Instances;
  /** The water boils at the place of a spout that comes. `part`: the part of the warning. */
  addBoil: (spout: Spout, radius: number, part: number, danger: number) => void;
  /** The water shoots up. `part`: the part of its time. */
  addSplash: (spout: Spout, radius: number, part: number) => void;
  /** The seconds since the start: the water moves. */
  time: { value: number };
  dispose: () => void;
};

export function createStriderSpouts(): StriderSpouts {
  const plane = new PlaneGeometry(1, 1);
  const time = { value: 0 };
  const boil = createInstances(plane, MOST, MARK_VERTEX, BOIL_FRAGMENT, time);
  const splash = createInstances(plane, MOST, MARK_VERTEX, SPLASH_FRAGMENT, time);
  boil.mesh.name = "strider-foam";
  splash.mesh.name = "strider-crowns";
  /** A number of its own for each spout: no two of them look the same. */
  const seedOf = ({ x, y }: Spout) => Math.abs(x * 0.137 + y * 0.291) % 17;
  return {
    boil,
    splash,
    time,
    addBoil(spout, radius, part, danger) {
      const size = 2 * radius * SIZE.boil;
      boil.add([spout.x, spout.y, size, size], 0, [part, danger, seedOf(spout), 0]);
    },
    addSplash(spout, radius, part) {
      const size = 2 * radius * SIZE.splash;
      splash.add([spout.x, spout.y, size, size], 0, [part, 0, seedOf(spout), 0]);
    },
    dispose() {
      boil.dispose();
      splash.dispose();
      plane.dispose();
    },
  };
}
