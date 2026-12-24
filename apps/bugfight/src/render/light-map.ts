import { CanvasTexture, Color, LinearFilter, Mesh, PlaneGeometry, ShaderMaterial } from "three";
import { FIELD } from "../sim/field.ts";
import { context2d } from "./paint-canvas.ts";

/**
 * The dark over the whole picture, and the light in it. All lights of a frame go into one small picture (a map of the light):
 * each light is one stamp in it. The graphics card draws the dark one time over the field and leaves it out where the map is
 * light. Thus twenty rings of light cost no more than one.
 */
export type LightMap = {
  mesh: Mesh;
  begin: () => void;
  /** A soft round light. `strength`: from 0 to 1. */
  spot: (x: number, y: number, radius: number, strength: number) => void;
  /** A ring of light: a bright front, and a weak light behind it. */
  ring: (x: number, y: number, radius: number, strength: number) => void;
  /** Shows the dark. `dark`: from 0 (none) to 1. */
  end: (dark: number) => void;
  dispose: () => void;
};

/** The dark reaches over the edges: the camera shakes. */
const MARGIN = 60;
const WIDE = FIELD.width + 2 * MARGIN;
const HIGH = FIELD.height + 2 * MARGIN;
/** One pixel of the map is this large in the field. The light has no hard edges, so a coarse map is enough. */
const PIXEL = 8;
const STAMP = 64;
/** It is never fully black: this much of the dark is left out everywhere. */
const REST = 0.045;
/** The dark of the cave: nearly black, with a little green. */
const NIGHT = new Color("#020706");

/** A round stamp. `parts`: its light from the middle to the edge. */
function stampOf(parts: readonly number[]): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = STAMP;
  canvas.height = STAMP;
  const context = context2d(canvas);
  const half = STAMP / 2;
  const light = context.createRadialGradient(half, half, 0, half, half, half);
  parts.forEach((part, index) => {
    light.addColorStop(index / (parts.length - 1), `rgba(255, 255, 255, ${String(part)})`);
  });
  context.fillStyle = light;
  context.fillRect(0, 0, STAMP, STAMP);
  return canvas;
}

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  }
`;
const FRAGMENT = /* glsl */ `
  uniform sampler2D map;
  uniform vec3 night;
  uniform float dark;
  varying vec2 vUv;
  void main() {
    float light = texture2D( map, vUv ).r;
    float cover = dark * ( 1.0 - ${REST.toFixed(3)} ) * ( 1.0 - smoothstep( 0.0, 1.0, light ) );
    gl_FragColor = vec4( night, cover );
  }
`;

export function createLightMap(name: string): LightMap {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(WIDE / PIXEL);
  canvas.height = Math.round(HIGH / PIXEL);
  const context = context2d(canvas);
  const soft = stampOf([1, 0.86, 0.6, 0.32, 0.12, 0.03, 0]);
  const front = stampOf([0.3, 0.32, 0.34, 0.38, 0.44, 0.52, 0.64, 0.85, 0.7, 0.2, 0]);
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  const dark = { value: 0 };
  const material = new ShaderMaterial({
    ...{ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false },
    uniforms: { map: { value: texture }, night: { value: NIGHT }, dark },
  });
  const mesh = new Mesh(new PlaneGeometry(WIDE, HIGH), material);
  mesh.name = name;
  const stamp = (
    picture: HTMLCanvasElement,
    x: number,
    y: number,
    radius: number,
    strength: number,
  ) => {
    if (strength <= 0.01 || radius <= 0) return;
    context.globalAlpha = Math.min(strength, 1);
    const size = (radius * 2) / PIXEL;
    context.drawImage(
      picture,
      ...([(x + WIDE / 2 - radius) / PIXEL, (HIGH / 2 - y - radius) / PIXEL, size, size] as const),
    );
  };
  return {
    mesh,
    begin() {
      context.globalCompositeOperation = "source-over";
      context.globalAlpha = 1;
      context.fillStyle = "#000";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.globalCompositeOperation = "lighter";
    },
    spot(x, y, radius, strength) {
      stamp(soft, x, y, radius, strength);
    },
    ring(x, y, radius, strength) {
      stamp(front, x, y, radius, strength);
    },
    end(value) {
      dark.value = value;
      mesh.visible = value > 0.002;
      texture.needsUpdate = true;
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
