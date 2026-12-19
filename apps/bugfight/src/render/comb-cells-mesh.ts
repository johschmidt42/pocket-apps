import {
  CircleGeometry,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
} from "three";
import { COMB } from "../content/waspqueen.ts";
import { cellCenter } from "../sim/comb-cells.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { BurstingCell } from "../sim/state.ts";

/**
 * The cells of the board of the wasp queen that bulge, burst or stand open, over the painted floor. One shader draws all
 * of them in one call:
 * - a cap that bulges: it swells as bread in an oven, and a hot pink light shines out from under its edge, brighter and
 *   brighter. In its last moment it flickers;
 * - the burst: a white and pink jet fills the cell, with rays;
 * - the open cell: a dark hole with torn paper at its rim. Then a new cap grows from the rim;
 * - in the last phase the holes stay open, and the meadow in autumn shows far below.
 */
export type CombCellsMesh = {
  mesh: Mesh;
  /** `time`: the seconds of the game, for the flicker. */
  update: (cells: readonly BurstingCell[], time: number) => void;
  dispose: () => void;
};

/** How a cell looks now: the part of its warning that is over (0: none), and the seconds since its burst (-1: none). */
export type CellLook = { x: number; y: number; warn: number; since: number; broken: boolean };

/** The looks of all cells: a cell can be open and bulge again at the same time. */
export function cellLooks(cells: readonly BurstingCell[]): CellLook[] {
  const looks = new Map<string, CellLook>();
  for (const cell of cells) {
    if (cell.ticks < 0) continue;
    const key = `${String(cell.q)} ${String(cell.r)}`;
    const look = looks.get(key) ?? { ...cellCenter(cell), warn: 0, since: -1, broken: false };
    if (cell.ticks < cell.burstAt) look.warn = Math.max(look.warn, cell.ticks / cell.burstAt);
    else {
      const since = (cell.ticks - cell.burstAt) * TICK_SECONDS;
      look.since = look.since < 0 ? since : Math.min(look.since, since);
    }
    look.broken ||= cell.broken;
    looks.set(key, look);
  }
  return [...looks.values()];
}

/** More than the cells of the board: each one shows once. */
const MOST = 140;

/**
 * The corners of the plane of a cell, from its middle: a burst reaches to 1.2 in the shader (`hex()`), and 1.3 is the scale
 * of its plane.
 */
const REACH = (1.2 / 1.3) * 1.002;

const VERTEX = /* glsl */ `
  attribute vec3 place;
  attribute vec3 look;
  varying vec2 vAt;
  varying vec3 vLook;
  varying float vSeed;
  varying vec2 vPlace;
  void main() {
    vAt = position.xy;
    vPlace = position.xy * ${(COMB.size * 1.3).toFixed(1)} + place.xy;
    vLook = look;
    vSeed = fract(sin(place.x * 0.371 + place.y * 0.913) * 4375.5453);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * ${(COMB.size * 1.3).toFixed(1)} + place.xy, place.z, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vAt;
  varying vec3 vLook;
  varying float vSeed;
  varying vec2 vPlace;

  float spot(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5453); }

  float soft(vec2 p) {
    vec2 cell = floor(p);
    vec2 in_ = fract(p);
    in_ = in_ * in_ * (3.0 - 2.0 * in_);
    return mix(
      mix(spot(cell), spot(cell + vec2(1.0, 0.0)), in_.x),
      mix(spot(cell + vec2(0.0, 1.0)), spot(cell + vec2(1.0, 1.0)), in_.x),
      in_.y
    );
  }

  /** The meadow in autumn, far below the broken nest: bushes in olive and rust, and mist that drifts. */
  vec3 meadow(vec2 at) {
    vec2 p = at / 120.0 + vec2(time * 0.05, -time * 0.03);
    float bush = 0.65 * soft(p) + 0.35 * soft(p * 2.3 + 7.0);
    vec3 land = mix(vec3(0.022, 0.034, 0.018), vec3(0.075, 0.07, 0.03), smoothstep(0.3, 0.62, bush));
    land = mix(land, vec3(0.16, 0.07, 0.025), smoothstep(0.62, 0.78, bush) * 0.8);
    float mist = smoothstep(0.35, 0.85, soft(p * 0.6 + vec2(time * 0.12, 3.0)));
    return mix(land, vec3(0.17, 0.21, 0.22), 0.16 + 0.44 * mist);
  }

  float hash(float n) { return fract(sin(n * 127.1 + vSeed * 31.0) * 43758.5453); }

  /** The distance to the edge of the cell: 0 in the middle, 1 at the middle of a side. */
  float hex(vec2 p) {
    p = abs(p);
    return max(p.x, p.x * 0.5 + p.y * 0.8660254) / 0.8660254;
  }

  void main() {
    vec2 p = vAt * 1.3;
    float warn = vLook.x;
    float since = vLook.y;
    float broken = vLook.z;
    float angle = atan(p.y, p.x);
    float far = hex(p);
    vec3 hot = vec3(1.0, 0.07, 0.3);
    vec4 color = vec4(0.0);

    // The open cell.
    if (since >= 0.0) {
      float teeth = 0.07 * abs(fract(angle * 3.2 + vSeed) - 0.5) + 0.05 * hash(floor(angle * 5.1));
      float close = broken > 0.5 ? 0.0 : smoothstep(${(COMB.closeSeconds * 0.5).toFixed(2)}, ${(COMB.closeSeconds + COMB.burstSeconds).toFixed(2)}, since);
      float rim = 0.9 - teeth - close * 0.95;
      float hole = 1.0 - smoothstep(rim - 0.02, rim + 0.02, far);
      // The walls go down into the dark: the light falls on the lower right one.
      float wall = smoothstep(0.35, 0.9, hex(p + vec2(0.07, -0.1)));
      vec3 deep = mix(vec3(0.012, 0.008, 0.008), vec3(0.16, 0.11, 0.08), wall * (0.45 + 0.55 * smoothstep(0.2, -0.9, p.y - p.x * 0.4)));
      // The floor is broken: the meadow shows, far below. The rim of the hole throws a shade on the view.
      float day = 1.0 - smoothstep(0.35, 0.95, hex(p + vec2(0.1, -0.14)));
      // Its clouds take much math: only a broken cell needs them.
      if (broken > 0.5) deep = mix(deep, meadow(vPlace) * (0.45 + 0.75 * day), smoothstep(0.3, 1.0, since));
      color = vec4(deep, hole);
      // The torn edge of the paper is light, with a dark line.
      float torn = (1.0 - smoothstep(0.0, 0.05, abs(far - rim - 0.035))) * step(far, 0.97) * (1.0 - close);
      color = mix(color, vec4(0.62, 0.55, 0.47, 1.0), torn);
    }

    // The cap bulges.
    if (warn > 0.0) {
      float grow = smoothstep(0.0, 0.25, warn);
      float flicker = warn > 0.78 ? 0.5 + 0.5 * sin(time * 62.0 + vSeed * 6.0) : 0.0;
      float swell = 0.74 + 0.16 * warn + 0.025 * sin(time * (9.0 + 14.0 * warn) + vSeed * 6.0);
      float cap = 1.0 - smoothstep(swell - 0.015, swell + 0.015, far);
      // The dome: light at the top left, shade at the bottom right, with the bands of the paper.
      float light = dot(p, normalize(vec2(-0.6, 0.8)));
      float bands = 0.5 + 0.5 * sin((length(p - vec2(0.9, -1.1)) + 0.03 * sin(angle * 5.0)) * 44.0 + vSeed * 9.0);
      vec3 paper = mix(vec3(0.3, 0.24, 0.2), vec3(0.52, 0.46, 0.4), bands);
      paper *= 0.72 + 0.6 * light + 0.35 * (1.0 - far);
      // The light under the cap shines through the paper and out of its cracks.
      float ray = abs(fract(angle * 1.1141 + vSeed) - 0.5) * 2.0;
      float crack = smoothstep(0.93 - 0.18 * warn, 1.0, ray) * smoothstep(0.1, 0.5, far) * smoothstep(0.35, 0.9, warn);
      paper = mix(paper, hot * 0.8, clamp(0.06 + 0.3 * warn * warn + crack, 0.0, 1.0));
      paper += hot * crack * 0.7 + vec3(1.0, 0.7, 0.8) * flicker * 0.1;
      float ring = (1.0 - smoothstep(0.0, 0.13, abs(far - 0.96))) * (0.35 + 1.2 * warn);
      // Not brighter than this: many cells glow together, and their light must not flood the hall.
      vec4 glow = vec4(hot * (0.55 + 0.4 * warn + flicker * 0.35), clamp(ring + 0.3 * warn * step(far, 1.0), 0.0, 1.0) * grow);
      vec4 dome = vec4(paper, 1.0);
      // A dark line around the cap.
      dome.rgb *= 1.0 - 0.75 * (1.0 - smoothstep(0.0, 0.03, abs(far - swell + 0.02)));
      vec4 now = mix(glow, dome, cap);
      now.a = max(now.a, cap) * grow;
      color = mix(color, now, now.a);
      color.a = max(color.a, now.a);
    }

    // The burst.
    if (since >= 0.0 && since < 0.42) {
      float part = since / ${COMB.burstSeconds.toFixed(2)};
      float strong = part < 1.0 ? 1.0 : 1.0 - smoothstep(0.24, 0.42, since);
      float rays = 0.62 + 0.38 * sin(angle * 12.0 + vSeed * 6.0 + since * 24.0);
      float inside = 1.0 - smoothstep(0.82, 1.02 + 0.18 * rays, far);
      vec3 jet = mix(hot * 0.95, vec3(1.0, 0.8, 0.88), smoothstep(0.62, 0.05, far + 0.3 * part * rays));
      color = mix(color, vec4(jet, 1.0), inside * strong * (0.55 + 0.45 * rays));
    }
    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

export function createCombCellsMesh(): CombCellsMesh {
  // A hexagon, not a square: the cells cover most of the field, and a square draws 80 % more pixels with nothing in them.
  const plane = new CircleGeometry(REACH, 6, Math.PI / 6);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.getAttribute("position"));
  const places = new InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
  const looks = new InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
  places.setUsage(DynamicDrawUsage);
  looks.setUsage(DynamicDrawUsage);
  geometry.setAttribute("place", places);
  geometry.setAttribute("look", looks);
  geometry.instanceCount = 0;
  const uniforms = { time: { value: 0 } };
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "comb-cells";
  mesh.frustumCulled = false;
  return {
    mesh,
    update(cells, time) {
      uniforms.time.value = time;
      const shown = cellLooks(cells).slice(0, MOST);
      geometry.instanceCount = shown.length;
      mesh.visible = shown.length > 0;
      shown.forEach(({ x, y, warn, since, broken }, index) => {
        places.setXYZ(index, x, y, 0);
        looks.setXYZ(index, warn, since, broken ? 1 : 0);
      });
      places.needsUpdate = true;
      looks.needsUpdate = true;
    },
    dispose() {
      plane.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
