import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DataTexture,
  Mesh,
  NearestFilter,
  NoColorSpace,
  RepeatWrapping,
  ShaderMaterial,
} from "three";
import { FROST } from "../content/frost.ts";
import { PLATES } from "../sim/frost-plates.ts";
import type { Frost } from "../sim/state.ts";
import { FROST_TILE, paintCracks, paintFerns } from "./frost-painter.ts";
import { TO_LINEAR } from "./glsl.ts";

/**
 * The ice of "The First Frost" in one draw call: all plates are one mesh, and a small texture tells the shader how far each
 * plate is grown, cracked and hit. The ice comes over a plate from the direction in which it grows, with a front of needles.
 */
export type IceMesh = {
  mesh: Mesh<BufferGeometry, ShaderMaterial>;
  /** `warned`: how clear the warning is on each plate of a coming cold breath. `sun`: the light of the sun, 0 to 1. */
  update: (frost: Frost, warned: ReadonlyMap<number, number>, sun: number) => void;
  dispose: () => void;
};

const COUNT = PLATES.length;

const VERTEX = /* glsl */ `
  attribute vec2 middle;
  attribute float edge;
  attribute float plate;
  attribute float beside;
  uniform sampler2D state;
  varying vec2 vPlace;
  varying vec2 vOff;
  varying float vEdge;
  varying vec4 vState;
  varying float vWarn;
  varying float vOpen;
  void main() {
    vPlace = position.xy;
    vOff = position.xy - middle;
    vEdge = edge;
    float at = (plate + 0.5) / ${COUNT.toFixed(1)};
    vState = texture2D(state, vec2(at, 0.25));
    vWarn = texture2D(state, vec2(at, 0.75)).r;
    // Beside a plate without ice, the edge is ragged.
    float next = texture2D(state, vec2((beside + 0.5) / ${COUNT.toFixed(1)}, 0.25)).r;
    vOpen = beside < -0.5 ? 0.0 : 1.0 - smoothstep(0.35, 0.8, next);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// `vState`: how far it is grown, cracked and flashes, and the direction of its growth.
const FRAGMENT = /* glsl */ `
  uniform sampler2D ferns;
  uniform sampler2D cracks;
  uniform float sun;
  varying vec2 vPlace;
  varying vec2 vOff;
  varying float vEdge;
  varying vec4 vState;
  varying float vWarn;
  varying float vOpen;
  ${TO_LINEAR}
  void main() {
    if (vState.r < 0.004 && vWarn < 0.004) discard;
    vec2 at = vPlace / ${FROST_TILE.toFixed(1)};
    float fern = texture2D(ferns, at).r;
    float fine = texture2D(ferns, at * 2.3 + 0.37).r;
    float angle = vState.a * 6.2831853;
    float along = dot(vOff, vec2(cos(angle), sin(angle))) / 84.0;
    // The front: long needles run ahead of the thick ice.
    float front = vState.r * 2.75 - 1.35 - along;
    float needles = smoothstep(0.0, 0.5, front + (fern - 0.42) * 1.5 + (fine - 0.4) * 0.5);
    float thick = smoothstep(0.1, 0.75, front + (fine - 0.4) * 0.4);
    float shine = fern * 0.75 + fine * 0.25;
    // Dull gray green: dark and thin between the ferns, pale on them.
    vec3 color = mix(vec3(0.27, 0.325, 0.315), vec3(0.67, 0.715, 0.67), smoothstep(0.22, 0.9, shine));
    // The light comes from the top left: a fine relief.
    float beside = texture2D(ferns, at + vec2(-0.005, 0.005)).r;
    color += (fern - beside) * 0.22;
    float alpha = needles * (0.3 + 0.34 * thick + 0.36 * smoothstep(0.3, 0.8, shine));
    // The ragged edge: crystals of all sizes, and a light rim where the ice is broken.
    float inside = (1.0 - vEdge) * 3.2 + (fern - 0.45) * 0.5 + (fine - 0.45) * 0.55;
    float ragged = mix(1.0, smoothstep(0.04, 0.16, inside), vOpen);
    float lit = vOpen * smoothstep(0.42, 0.1, inside) * thick;
    color = mix(color, vec3(0.82, 0.86, 0.8), lit * 0.5);
    // The seam between two plates: a thin pale line on a soft dark one.
    float seam = smoothstep(0.955, 0.99, vEdge) * thick * (1.0 - vOpen);
    color = mix(color, color * 0.72, smoothstep(0.86, 0.96, vEdge) * thick * 0.5 * (1.0 - vOpen));
    color = mix(color, vec3(0.8, 0.84, 0.79), seam * 0.32);
    // The cracks: the main ones first, then the fine ones.
    float line = texture2D(cracks, at * 1.7).r;
    float broken = smoothstep(1.02 - vState.g * 1.0, 1.1 - vState.g * 1.0, line + 0.06) * step(0.01, vState.g);
    color = mix(color, vec3(0.13, 0.16, 0.15), broken * 0.85);
    float lip = smoothstep(1.02 - vState.g, 1.1 - vState.g, texture2D(cracks, at * 1.7 + vec2(0.004, -0.004)).r + 0.06)
      * step(0.01, vState.g) * (1.0 - broken);
    color = mix(color, vec3(0.88, 0.91, 0.86), lip * 0.7);
    alpha = max(alpha, broken * 0.8 * thick) * ragged;
    color += vState.b * 0.12;
    // The warning of a cold breath: a pale rime of single needles that comes and goes.
    float rime = vWarn * smoothstep(0.5, 0.82, fern) * 0.55;
    alpha = max(alpha, rime);
    // The sun: the ice gets warm and thin before it breaks.
    color = mix(color, color * vec3(1.2, 1.0, 0.74), sun);
    alpha *= 1.0 - 0.2 * sun;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(toLinear(clamp(color, 0.0, 1.0)), alpha);
    #include <colorspace_fragment>
  }
`;

/** All plates as fans around their middles. */
function plateGeometry(): BufferGeometry {
  const place: number[] = [];
  const middle: number[] = [];
  const edge: number[] = [];
  const plate: number[] = [];
  const beside: number[] = [];
  PLATES.forEach(({ x, y, corners, neighbors }, index) => {
    corners.forEach((corner, at) => {
      const next = corners[(at + 1) % corners.length] ?? corner;
      place.push(x, y, 0, corner.x, corner.y, 0, next.x, next.y, 0);
      edge.push(0, 1, 1);
      // The neighbor on this edge: its middle is as far from both corners as the own one.
      const other = neighbors.find((candidate) => {
        const { x: farX = 0, y: farY = 0 } = PLATES[candidate] ?? {};
        const gap = (point: { x: number; y: number }) =>
          Math.abs(
            Math.hypot(point.x - x, point.y - y) - Math.hypot(point.x - farX, point.y - farY),
          );
        return gap(corner) < 0.01 && gap(next) < 0.01;
      });
      for (let turn = 0; turn < 3; turn++) {
        middle.push(x, y);
        plate.push(index);
        beside.push(other ?? -1);
      }
    });
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(place), 3));
  geometry.setAttribute("middle", new BufferAttribute(new Float32Array(middle), 2));
  geometry.setAttribute("edge", new BufferAttribute(new Float32Array(edge), 1));
  geometry.setAttribute("beside", new BufferAttribute(new Float32Array(beside), 1));
  geometry.setAttribute("plate", new BufferAttribute(new Float32Array(plate), 1));
  return geometry;
}

function tileOf(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  return texture;
}

export function createIceMesh(): IceMesh {
  const ferns = tileOf(paintFerns());
  const cracks = tileOf(paintCracks());
  const data = new Uint8Array(COUNT * 2 * 4);
  const state = new DataTexture(data, COUNT, 2);
  state.minFilter = NearestFilter;
  state.magFilter = NearestFilter;
  const sunlight = { value: 0 };
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...{ ferns: { value: ferns }, cracks: { value: cracks }, state: { value: state } },
      sun: sunlight,
    },
  });
  const mesh = new Mesh(plateGeometry(), material);
  mesh.name = "frostIce";
  mesh.frustumCulled = false;
  const byte = (part: number) => Math.round(Math.min(Math.max(part, 0), 1) * 255);
  return {
    mesh,
    update(frost, warned, sun) {
      frost.plates.forEach((plate, index) => {
        const turn = plate.way / (2 * Math.PI);
        data[index * 4] = byte(plate.growth);
        data[index * 4 + 1] = byte(plate.growth > 0 ? 1 - plate.hitPoints / FROST.hitPoints : 0);
        data[index * 4 + 2] = byte(1 - plate.hitTicks / 12);
        data[index * 4 + 3] = byte(turn - Math.floor(turn));
        data[(COUNT + index) * 4] = byte(warned.get(index) ?? 0);
      });
      state.needsUpdate = true;
      sunlight.value = sun;
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
      for (const texture of [ferns, cracks, state]) texture.dispose();
    },
  };
}
