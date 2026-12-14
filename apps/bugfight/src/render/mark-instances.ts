import {
  AdditiveBlending,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  NormalBlending,
  ShaderMaterial,
  type BufferGeometry,
} from "three";

/**
 * Many marks with a shader of their own in one draw call: the marks of the giant mosquito, the spouts of the water
 * striders. Each frame, the caller puts all marks in again: `clear()`, `add()` for each one, `done()`.
 */

/** The place of one mark: its middle, its size, its turn, and four values for its shader. */
export const MARK_VERTEX = /* glsl */ `
  attribute vec4 place;
  attribute float turn;
  attribute vec4 look;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  void main() {
    vUv = uv;
    vLook = look;
    vSize = place.zw;
    vec2 flat_ = position.xy * place.zw;
    vec2 turned = vec2(flat_.x * cos(turn) - flat_.y * sin(turn), flat_.x * sin(turn) + flat_.y * cos(turn));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(turned + place.xy, 0.0, 1.0);
  }
`;

export type Instances = {
  mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  /** Starts a new list for this picture. */
  clear: () => void;
  add: (
    place: readonly [number, number, number, number],
    turn: number,
    look: readonly [number, number, number, number],
  ) => void;
  /** The list is complete: it goes to the graphics card. */
  done: () => void;
  dispose: () => void;
};

/** A group of equal marks. `base` is the shape of one of them. */
export function createInstances(
  base: BufferGeometry,
  most: number,
  vertexShader: string,
  fragmentShader: string,
  time: { value: number },
  additive = false,
): Instances {
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(base.index);
  for (const name of ["position", "uv"]) {
    const attribute = base.getAttribute(name);
    if (base.hasAttribute(name)) geometry.setAttribute(name, attribute);
  }
  const attribute = (size: number) => {
    const made = new InstancedBufferAttribute(new Float32Array(most * size), size);
    made.setUsage(DynamicDrawUsage);
    return made;
  };
  const place = attribute(4);
  const turn = attribute(1);
  const look = attribute(4);
  geometry.setAttribute("place", place);
  geometry.setAttribute("turn", turn);
  geometry.setAttribute("look", look);
  geometry.instanceCount = 0;
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: additive ? AdditiveBlending : NormalBlending,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  let count = 0;
  return {
    mesh,
    clear() {
      count = 0;
    },
    add(at, angle, values) {
      if (count >= most) return;
      place.setXYZW(count, ...at);
      turn.setX(count, angle);
      look.setXYZW(count, ...values);
      count += 1;
    },
    done() {
      geometry.instanceCount = count;
      for (const each of [place, turn, look]) each.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
